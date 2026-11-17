import { Op, type WhereOptions } from 'sequelize';
import { logger } from '../../config/logger.js';
import { User } from '../users/user.model.js';
import { AuditLog } from './auditLog.model.js';

export interface AuditInput {
  actorId: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  summary: string;
  data?: Record<string, unknown>;
  ip?: string | null;
  userAgent?: string | null;
}

export interface AuditLogView {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  summary: string;
  data: Record<string, unknown>;
  actor: {
    id: string;
    email: string;
    fullName: string;
    role: string;
  } | null;
  ip: string | null;
  userAgent: string | null;
  createdAt: Date;
}

type AuditWithActor = AuditLog & { actor?: User | null };

export async function recordAudit(input: AuditInput): Promise<void> {
  try {
    await AuditLog.create({
      actorId: input.actorId,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      summary: input.summary.slice(0, 500),
      data: input.data ?? {},
      ip: input.ip ?? null,
      userAgent: input.userAgent?.slice(0, 500) ?? null,
    });
  } catch (error) {
    logger.error('No se pudo registrar la auditoría', {
      action: input.action,
      entityType: input.entityType,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

export async function listAuditLogs(input: {
  page: number;
  limit: number;
  action?: string;
  entityType?: string;
  actorId?: string;
  q?: string;
}): Promise<{
  logs: AuditLogView[];
  pagination: { page: number; limit: number; total: number };
}> {
  const where: WhereOptions = {};

  if (input.action) {
    where.action = input.action;
  }

  if (input.entityType) {
    where.entityType = input.entityType;
  }

  if (input.actorId) {
    where.actorId = input.actorId;
  }

  if (input.q) {
    where.summary = { [Op.iLike]: `%${input.q}%` };
  }

  const result = await AuditLog.findAndCountAll({
    where,
    include: [
      {
        model: User,
        as: 'actor',
        required: false,
        attributes: ['id', 'email', 'fullName', 'role'],
      },
    ],
    order: [['createdAt', 'DESC']],
    limit: input.limit,
    offset: (input.page - 1) * input.limit,
    distinct: true,
  });

  return {
    logs: result.rows.map((row) => {
      const log = row as AuditWithActor;

      return {
        id: String(log.id),
        action: log.action,
        entityType: log.entityType,
        entityId: log.entityId,
        summary: log.summary,
        data: log.data,
        actor: log.actor
          ? {
              id: log.actor.id,
              email: log.actor.email,
              fullName: log.actor.fullName,
              role: log.actor.role,
            }
          : null,
        ip: log.ip,
        userAgent: log.userAgent,
        createdAt: log.createdAt,
      };
    }),
    pagination: {
      page: input.page,
      limit: input.limit,
      total: result.count,
    },
  };
}
