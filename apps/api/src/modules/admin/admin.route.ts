import { Router } from 'express';
import { protect, restrictTo } from '../../middlewares/auth.js';
import { validateBody } from '../../middlewares/validate.js';
import * as controller from './admin.controller.js';
import {
  broadcastNotificationSchema,
  confirmPaymentSchema,
  refundOrderSchema,
  retryPaymentSchema,
  reviewKycSchema,
  updateAdminUserSchema,
} from './admin.schema.js';

export const adminRouter = Router();

adminRouter.use(protect);

adminRouter.get('/metrics', restrictTo('admin'), controller.metrics);

adminRouter.get('/users', restrictTo('admin'), controller.listUsers);
adminRouter.get('/users/:id', restrictTo('admin'), controller.getUser);
adminRouter.patch(
  '/users/:id',
  restrictTo('admin'),
  validateBody(updateAdminUserSchema),
  controller.updateUser
);

adminRouter.get('/kyc', restrictTo('admin', 'support'), controller.listKyc);
adminRouter.post(
  '/kyc/:userId/review',
  restrictTo('admin', 'support'),
  validateBody(reviewKycSchema),
  controller.reviewKyc
);

adminRouter.get('/payments', restrictTo('admin', 'support', 'finance'), controller.listPayments);
adminRouter.get(
  '/payments/:orderId',
  restrictTo('admin', 'support', 'finance'),
  controller.getPayment
);
adminRouter.post(
  '/payments/:orderId/start',
  restrictTo('admin', 'finance'),
  controller.startPayment
);
adminRouter.post(
  '/payments/:orderId/confirm',
  restrictTo('admin', 'finance'),
  validateBody(confirmPaymentSchema),
  controller.confirmPayment
);
adminRouter.post(
  '/payments/:orderId/retry',
  restrictTo('admin', 'finance'),
  validateBody(retryPaymentSchema),
  controller.retryPayment
);
adminRouter.post(
  '/payments/:orderId/notify-seller',
  restrictTo('admin', 'finance'),
  controller.notifyPaymentSeller
);

adminRouter.get('/orders', restrictTo('admin', 'support', 'finance'), controller.listOrders);
adminRouter.get('/orders/:id', restrictTo('admin', 'support', 'finance'), controller.getOrder);
adminRouter.post(
  '/orders/:id/refund',
  restrictTo('admin', 'finance'),
  validateBody(refundOrderSchema),
  controller.refundOrder
);

adminRouter.post(
  '/notifications/broadcast',
  restrictTo('admin'),
  validateBody(broadcastNotificationSchema),
  controller.broadcast
);

adminRouter.get('/audit-logs', restrictTo('admin'), controller.listAudit);
