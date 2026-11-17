import { Router } from 'express';
import { protect } from '../../middlewares/auth.js';
import * as controller from './push.controller.js';

export const pushRouter = Router();

pushRouter.use(protect);

pushRouter.get('/public-key', controller.getPublicKey);
pushRouter.post('/subscribe', controller.subscribe);
pushRouter.delete('/subscribe', controller.unsubscribe);
pushRouter.post('/test', controller.sendTest);
