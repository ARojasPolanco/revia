import { Router } from 'express';
import { protect, restrictTo } from '../../middlewares/auth.js';
import * as controller from './config.controller.js';

export const configRouter = Router();

configRouter.get('/public', controller.getPublic);

configRouter.use(protect, restrictTo('admin'));

configRouter.get('/', controller.getAdmin);
