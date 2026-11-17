import type { Request, Response } from 'express';
import type { ZodTypeAny } from 'zod';
import { AppError } from '../../errors/appError.js';
import { catchAsync } from '../../errors/catchAsync.js';
import { listAuditLogs } from './audit.service.js';
import * as adminService from './admin.service.js';
import * as paymentsService from './payments.service.js';
import {
  adminAuditQuerySchema,
  adminKycQuerySchema,
  adminOrdersQuerySchema,
  adminPaymentsQuerySchema,
  adminUsersQuerySchema,
  type AdminAuditQuery,
  type AdminKycQuery,
  type AdminOrdersQuery,
  type AdminPaymentsQuery,
  type AdminUsersQuery,
  type BroadcastNotificationInput,
  type ConfirmPaymentInput,
  type RefundOrderInput,
  type RetryPaymentInput,
  type ReviewKycInput,
  type UpdateAdminUserInput,
} from './admin.schema.js';

function parseQuery<T>(schema: ZodTypeAny, query: unknown): T {
  const parsed = schema.safeParse(query);

  if (!parsed.success) {
    throw new AppError(parsed.error.issues[0]?.message ?? 'Revisá los filtros.', 422);
  }

  return parsed.data as T;
}

function param(req: Request, key: string): string {
  const value = req.params[key];

  if (!value) {
    throw new AppError('Falta un dato obligatorio.', 400);
  }

  return value;
}

function context(req: Request): { ip: string | null; userAgent: string | null } {
  return {
    ip: req.ip ?? null,
    userAgent: typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : null,
  };
}

export const metrics = catchAsync(async (_req: Request, res: Response) => {
  const metrics = await adminService.getAdminMetrics();

  res.status(200).json({ status: 'success', metrics });
});

export const listUsers = catchAsync(async (req: Request, res: Response) => {
  const query = parseQuery<AdminUsersQuery>(adminUsersQuerySchema, req.query);
  const result = await adminService.listAdminUsers(query);

  res.status(200).json({ status: 'success', ...result });
});

export const getUser = catchAsync(async (req: Request, res: Response) => {
  const result = await adminService.getAdminUserDetail(param(req, 'id'));

  res.status(200).json({ status: 'success', user: result });
});

export const updateUser = catchAsync(async (req: Request, res: Response) => {
  const result = await adminService.updateAdminUser(
    req.user!.id,
    param(req, 'id'),
    req.body as UpdateAdminUserInput,
    context(req)
  );

  res.status(200).json({ status: 'success', user: result, message: 'Usuario actualizado.' });
});

export const listKyc = catchAsync(async (req: Request, res: Response) => {
  const query = parseQuery<AdminKycQuery>(adminKycQuerySchema, req.query);
  const result = await adminService.listAdminKyc(query);

  res.status(200).json({ status: 'success', ...result });
});

export const reviewKyc = catchAsync(async (req: Request, res: Response) => {
  const result = await adminService.reviewAdminKyc(
    req.user!.id,
    param(req, 'userId'),
    req.body as ReviewKycInput,
    context(req)
  );

  res.status(200).json({
    status: 'success',
    userId: result.userId,
    kycStatus: result.status,
    message: 'Verificación actualizada.',
  });
});

export const listPayments = catchAsync(async (req: Request, res: Response) => {
  const query = parseQuery<AdminPaymentsQuery>(adminPaymentsQuerySchema, req.query);
  const result = await paymentsService.listOperationalPayments(query, req.user!.role);

  res.status(200).json({ status: 'success', ...result });
});

export const getPayment = catchAsync(async (req: Request, res: Response) => {
  const payment = await paymentsService.getOperationalPayment(
    param(req, 'orderId'),
    req.user!.role
  );

  res.status(200).json({ status: 'success', payment });
});

export const startPayment = catchAsync(async (req: Request, res: Response) => {
  const result = await paymentsService.startAdminPayment(
    req.user!.id,
    param(req, 'orderId'),
    context(req)
  );

  res.status(200).json({ status: 'success', ...result });
});

export const confirmPayment = catchAsync(async (req: Request, res: Response) => {
  const result = await paymentsService.confirmAdminPayment(
    req.user!.id,
    param(req, 'orderId'),
    req.body as ConfirmPaymentInput,
    context(req)
  );

  res.status(200).json({ status: 'success', ...result });
});

export const retryPayment = catchAsync(async (req: Request, res: Response) => {
  const result = await paymentsService.retryAdminPayment(
    req.user!.id,
    param(req, 'orderId'),
    req.body as RetryPaymentInput,
    context(req)
  );

  res.status(200).json({ status: 'success', ...result });
});

export const notifyPaymentSeller = catchAsync(async (req: Request, res: Response) => {
  const result = await paymentsService.notifySellerAboutPayment(
    req.user!.id,
    param(req, 'orderId'),
    context(req)
  );

  res.status(200).json({ status: 'success', ...result });
});

export const listOrders = catchAsync(async (req: Request, res: Response) => {
  const query = parseQuery<AdminOrdersQuery>(adminOrdersQuerySchema, req.query);
  const result = await adminService.listAdminOrders(query);

  res.status(200).json({ status: 'success', ...result });
});

export const getOrder = catchAsync(async (req: Request, res: Response) => {
  const result = await adminService.getAdminOrderDetail(param(req, 'id'));

  res.status(200).json({ status: 'success', order: result });
});

export const refundOrder = catchAsync(async (req: Request, res: Response) => {
  const result = await adminService.refundAdminOrder(
    req.user!.id,
    param(req, 'id'),
    req.body as RefundOrderInput,
    context(req)
  );

  res.status(200).json({
    status: 'success',
    ...result,
    message: 'Reembolso iniciado.',
  });
});

export const broadcast = catchAsync(async (req: Request, res: Response) => {
  const result = await adminService.broadcastAdminNotification(
    req.user!.id,
    req.body as BroadcastNotificationInput,
    context(req)
  );

  res.status(200).json({
    status: 'success',
    ...result,
    message: 'Aviso enviado.',
  });
});

export const listAudit = catchAsync(async (req: Request, res: Response) => {
  const query = parseQuery<AdminAuditQuery>(adminAuditQuerySchema, req.query);
  const result = await listAuditLogs(query);

  res.status(200).json({ status: 'success', ...result });
});
