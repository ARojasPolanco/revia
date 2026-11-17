import type { Request, Response } from 'express';
import { z } from 'zod';
import { catchAsync } from '../../errors/catchAsync.js';
import * as pushService from './push.service.js';

const subscriptionSchema = z
  .object({
    endpoint: z.string().trim().min(1).max(2000),
    keys: z
      .object({
        p256dh: z.string().trim().min(1).max(500),
        auth: z.string().trim().min(1).max(200),
      })
      .strict(),
  })
  .strict();

export const getPublicKey = catchAsync(async (_req: Request, res: Response) => {
  const publicKey = pushService.getPushPublicKey();

  res.status(200).json({
    status: 'success',
    enabled: Boolean(publicKey),
    publicKey,
  });
});

export const subscribe = catchAsync(async (req: Request, res: Response) => {
  const parsed = subscriptionSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(422).json({
      status: 'fail',
      message: 'La suscripción push no es válida.',
    });
    return;
  }

  await pushService.savePushSubscription(
    req.user!.id,
    parsed.data,
    typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : undefined
  );

  res.status(200).json({
    status: 'success',
    message: 'Notificaciones push activadas.',
  });
});

export const unsubscribe = catchAsync(async (req: Request, res: Response) => {
  const endpoint = typeof req.body?.endpoint === 'string' ? req.body.endpoint.trim() : '';

  if (!endpoint) {
    res.status(422).json({
      status: 'fail',
      message: 'Falta el endpoint de la suscripción.',
    });
    return;
  }

  await pushService.removePushSubscription(req.user!.id, endpoint);

  res.status(200).json({
    status: 'success',
    message: 'Notificaciones push desactivadas.',
  });
});

export const sendTest = catchAsync(async (req: Request, res: Response) => {
  const result = await pushService.sendPushToUser(req.user!.id, {
    title: 'Prueba de REVIA',
    body: 'Las notificaciones push están funcionando.',
    url: '/notificaciones',
    tag: 'push_test',
  });

  res.status(200).json({
    status: 'success',
    ...result,
  });
});
