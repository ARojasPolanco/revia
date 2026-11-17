import { Router } from 'express';
import { protect } from '../middlewares/auth.js';
import { uploadRateLimit } from '../middlewares/rateLimits.js';
import { avatarUpload } from '../middlewares/upload.js';
import { adminRouter } from '../modules/admin/admin.route.js';
import { authRouter } from '../modules/auth/auth.route.js';
import { categoriesRouter } from '../modules/categories/categories.route.js';
import { configRouter } from '../modules/config/config.route.js';
import { meCouponsRouter } from '../modules/coupons/coupons.route.js';
import {
  adminDisputesRouter,
  disputesRouter,
  orderDisputesRouter,
} from '../modules/disputes/disputes.route.js';
import { conversationsRouter } from '../modules/chat/chat.route.js';
import { kycRouter } from '../modules/kyc/kyc.route.js';
import {
  adminListingsRouter,
  adminReportsRouter,
  feedRouter,
  listingsRouter,
  meListingsRouter,
} from '../modules/listings/listings.route.js';
import { notificationsRouter } from '../modules/notifications/notifications.route.js';
import { meOffersRouter, offersRouter } from '../modules/offers/offers.route.js';
import { meOrdersRouter, ordersRouter } from '../modules/orders/orders.route.js';
import { adminPayoutsRouter, payoutsRouter } from '../modules/payouts/payouts.route.js';
import { pushRouter } from '../modules/push/push.route.js';
import {
  adminReviewsRouter,
  orderReviewsRouter,
  reviewsRouter,
} from '../modules/reviews/reviews.route.js';
import { uploadAvatar } from '../modules/users/users.controller.js';
import { meFollowsRouter, usersRouter } from '../modules/users/users.route.js';
import { webhooksRouter } from '../modules/webhooks/webhooks.route.js';

export const apiRouter = Router();

apiRouter.get('/', (_req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'REVIA API v1',
  });
});

apiRouter.use('/auth', authRouter);
apiRouter.use('/users', usersRouter);
apiRouter.use('/categories', categoriesRouter);
apiRouter.use('/config', configRouter);
apiRouter.use('/listings', listingsRouter);
apiRouter.use('/feed', feedRouter);
apiRouter.use('/offers', offersRouter);
apiRouter.use('/orders', ordersRouter);
apiRouter.use('/orders', orderDisputesRouter);
apiRouter.use('/orders', orderReviewsRouter);
apiRouter.use('/disputes', disputesRouter);
apiRouter.use('/reviews', reviewsRouter);
apiRouter.use('/conversations', conversationsRouter);
apiRouter.use('/notifications', notificationsRouter);
apiRouter.use('/kyc', kycRouter);
apiRouter.use('/me', payoutsRouter);
apiRouter.use('/me', meListingsRouter);
apiRouter.use('/me', meFollowsRouter);
apiRouter.use('/me', meOffersRouter);
apiRouter.use('/me', meOrdersRouter);
apiRouter.use('/me', meCouponsRouter);
apiRouter.post('/me/avatar', protect, uploadRateLimit, avatarUpload.single('avatar'), uploadAvatar);
apiRouter.use('/push', pushRouter);
apiRouter.use('/admin', adminRouter);
apiRouter.use('/admin/payouts', adminPayoutsRouter);
apiRouter.use('/admin/disputes', adminDisputesRouter);
apiRouter.use('/admin/reviews', adminReviewsRouter);
apiRouter.use('/admin/listings', adminListingsRouter);
apiRouter.use('/admin/reports', adminReportsRouter);
apiRouter.use('/webhooks', webhooksRouter);
