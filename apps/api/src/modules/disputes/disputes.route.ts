import { Router } from 'express';
import {
  adminDisputePrivateMessageSchema,
  disputeEvidenceImageSchema,
  disputeEvidenceSchema,
  disputeMessageSchema,
  disputeOfferSchema,
  disputePrivateMessageSchema,
  mediateDisputeSchema,
  openDisputeSchema,
  resolveDisputeSchema,
} from '@revia/shared';
import {
  protect,
  requireOnboardingCompleted,
  requireVerifiedEmail,
  restrictTo,
} from '../../middlewares/auth.js';
import { uploadRateLimit } from '../../middlewares/rateLimits.js';
import { validateBody } from '../../middlewares/validate.js';
import { disputeEvidenceUpload } from '../../middlewares/upload.js';
import * as controller from './disputes.controller.js';

export const disputesRouter = Router();

disputesRouter.use(protect, requireVerifiedEmail);

disputesRouter.get('/', controller.listMyDisputes);
disputesRouter.get('/:id', controller.getDispute);
disputesRouter.post('/:id/messages', validateBody(disputeMessageSchema), controller.addMessage);
disputesRouter.post('/:id/evidence', validateBody(disputeEvidenceSchema), controller.addEvidence);
disputesRouter.post(
  '/:id/evidence/image',
  uploadRateLimit,
  disputeEvidenceUpload.single('image'),
  validateBody(disputeEvidenceImageSchema),
  controller.addEvidenceImage
);
disputesRouter.post('/:id/offer', validateBody(disputeOfferSchema), controller.sellerOffer);
disputesRouter.get('/:id/private-messages', controller.getPrivateMessages);
disputesRouter.post(
  '/:id/private-messages',
  validateBody(disputePrivateMessageSchema),
  controller.sendPrivateMessage
);

export const orderDisputesRouter = Router();

orderDisputesRouter.post(
  '/:id/dispute',
  protect,
  requireVerifiedEmail,
  requireOnboardingCompleted,
  validateBody(openDisputeSchema),
  controller.openDispute
);

export const adminDisputesRouter = Router();

adminDisputesRouter.use(protect, restrictTo('support', 'admin'));

adminDisputesRouter.get('/', controller.listAdminDisputes);
adminDisputesRouter.get('/:id', controller.getAdminDispute);
adminDisputesRouter.post(
  '/:id/private-messages',
  validateBody(adminDisputePrivateMessageSchema),
  controller.sendStaffPrivateMessage
);
adminDisputesRouter.post(
  '/:id/mediate',
  validateBody(mediateDisputeSchema),
  controller.startMediation
);
adminDisputesRouter.post(
  '/:id/resolve',
  validateBody(resolveDisputeSchema),
  controller.resolveDispute
);
