import { KYC_STATUSES, ORDER_STATUSES, USER_ROLES } from '@revia/shared';
import { z } from 'zod';

const pagination = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
};

export const adminUsersQuerySchema = z
  .object({
    ...pagination,
    q: z.string().trim().max(120).optional(),
    role: z.enum(USER_ROLES).optional(),
    status: z.enum(['active', 'suspended']).optional(),
    kycStatus: z.enum(KYC_STATUSES).optional(),
  })
  .strict();

export const adminKycQuerySchema = z
  .object({
    ...pagination,
    q: z.string().trim().max(120).optional(),
    status: z.enum(KYC_STATUSES).default('manual_review'),
  })
  .strict();

export const adminOrdersQuerySchema = z
  .object({
    ...pagination,
    q: z.string().trim().max(120).optional(),
    status: z.enum(ORDER_STATUSES).optional(),
  })
  .strict();

export const PAYMENT_TABS = ['ready', 'processing', 'attention', 'no_pay', 'paid', 'all'] as const;

export const adminPaymentsQuerySchema = z
  .object({
    ...pagination,
    tab: z.enum(PAYMENT_TABS).default('ready'),
    q: z.string().trim().max(120).optional(),
  })
  .strict();

export const confirmPaymentSchema = z
  .object({
    operationId: z.string().trim().min(3).max(120),
    receiptUrl: z.string().trim().url().max(500).optional(),
    note: z.string().trim().max(500).optional(),
  })
  .strict();

export const retryPaymentSchema = z
  .object({
    reason: z.string().trim().min(5).max(300),
  })
  .strict();

export const adminAuditQuerySchema = z
  .object({
    ...pagination,
    q: z.string().trim().max(120).optional(),
    action: z.string().trim().max(80).optional(),
    entityType: z.string().trim().max(80).optional(),
    actorId: z.string().uuid().optional(),
  })
  .strict();

export const updateAdminUserSchema = z
  .object({
    isSuspended: z.boolean().optional(),
    role: z.enum(USER_ROLES).optional(),
    reason: z.string().trim().min(3).max(500).optional(),
  })
  .strict()
  .refine((input) => input.isSuspended !== undefined || input.role !== undefined, {
    message: 'Enviá al menos un cambio para el usuario.',
  })
  .refine((input) => input.isSuspended !== true || Boolean(input.reason), {
    message: 'Indicá el motivo de la suspensión.',
  });

export const reviewKycSchema = z
  .object({
    status: z.enum(['approved', 'rejected']),
    reason: z.string().trim().min(3).max(500).optional(),
  })
  .strict()
  .refine((input) => input.status !== 'rejected' || Boolean(input.reason), {
    message: 'Indicá el motivo del rechazo.',
  });

export const refundOrderSchema = z
  .object({
    amountArs: z.number().int().min(1).optional(),
    reason: z.string().trim().min(5).max(500),
  })
  .strict();

export const broadcastNotificationSchema = z
  .object({
    audience: z.enum(['all', 'buyers', 'sellers', 'role']),
    role: z.enum(USER_ROLES).optional(),
    title: z.string().trim().min(3).max(140),
    body: z.string().trim().min(3).max(500),
    url: z
      .string()
      .trim()
      .max(200)
      .refine((value) => value.startsWith('/'), {
        message: 'La URL debe ser interna.',
      })
      .optional(),
  })
  .strict()
  .refine((input) => input.audience !== 'role' || Boolean(input.role), {
    message: 'Elegí el rol destinatario.',
  });

export type AdminUsersQuery = z.infer<typeof adminUsersQuerySchema>;
export type AdminKycQuery = z.infer<typeof adminKycQuerySchema>;
export type AdminOrdersQuery = z.infer<typeof adminOrdersQuerySchema>;
export type AdminPaymentsQuery = z.infer<typeof adminPaymentsQuerySchema>;
export type ConfirmPaymentInput = z.infer<typeof confirmPaymentSchema>;
export type RetryPaymentInput = z.infer<typeof retryPaymentSchema>;
export type AdminAuditQuery = z.infer<typeof adminAuditQuerySchema>;
export type UpdateAdminUserInput = z.infer<typeof updateAdminUserSchema>;
export type ReviewKycInput = z.infer<typeof reviewKycSchema>;
export type RefundOrderInput = z.infer<typeof refundOrderSchema>;
export type BroadcastNotificationInput = z.infer<typeof broadcastNotificationSchema>;
