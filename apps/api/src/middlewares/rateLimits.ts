import rateLimit from 'express-rate-limit';
import { envs } from '../config/envs.js';

const isTest = () => envs.NODE_ENV === 'test';

function userOrIp(req: { user?: { id?: string }; ip?: string }): string {
  return req.user?.id ?? req.ip ?? 'anonymous';
}

export const chatRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 900,
  standardHeaders: true,
  legacyHeaders: false,
  skip: isTest,
  keyGenerator: userOrIp,
  message: {
    status: 'fail',
    message: 'Demasiadas solicitudes en el chat. Esperá unos minutos.',
  },
});

export const deliveryCodeRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skip: isTest,
  keyGenerator: (req) => `${req.user?.id ?? req.ip ?? 'anonymous'}:${req.params.id ?? ''}`,
  message: {
    status: 'fail',
    message: 'Demasiados intentos de código. Esperá unos minutos.',
  },
});

export const uploadRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  skip: isTest,
  keyGenerator: userOrIp,
  message: {
    status: 'fail',
    message: 'Demasiadas imágenes en poco tiempo. Esperá unos minutos.',
  },
});
