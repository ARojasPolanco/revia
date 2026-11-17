import { AppError } from '../../errors/appError.js';
import { logger } from '../../config/logger.js';
import { getVapidPublicKey, isPushConfigured, sendNotification } from '../../config/push.js';
import { PushSubscription } from './pushSubscription.model.js';

export interface PushSubscriptionInput {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

export function getPushPublicKey(): string | null {
  return getVapidPublicKey();
}

export async function savePushSubscription(
  userId: string,
  input: PushSubscriptionInput,
  userAgent?: string
): Promise<void> {
  if (!isPushConfigured()) {
    throw new AppError('Las notificaciones push no están disponibles en este entorno.', 503);
  }

  const endpoint = input.endpoint.trim();
  const p256dh = input.keys.p256dh.trim();
  const auth = input.keys.auth.trim();

  if (!endpoint || !p256dh || !auth) {
    throw new AppError('La suscripción push está incompleta.', 422);
  }

  const existing = await PushSubscription.findOne({ where: { endpoint } });
  const values = {
    userId,
    endpoint,
    p256dh,
    auth,
    userAgent: userAgent?.slice(0, 500) ?? null,
  };

  if (existing) {
    await existing.update(values);
    return;
  }

  await PushSubscription.create(values);
}

export async function removePushSubscription(userId: string, endpoint: string): Promise<void> {
  await PushSubscription.destroy({ where: { userId, endpoint } });
}

export async function sendPushToUser(
  userId: string,
  input: {
    title: string;
    body: string;
    url?: string;
    tag?: string;
  }
): Promise<{ sent: number; failed: number; pruned: number }> {
  const result = { sent: 0, failed: 0, pruned: 0 };

  if (!isPushConfigured()) {
    return result;
  }

  let subscriptions: PushSubscription[];

  try {
    subscriptions = await PushSubscription.findAll({ where: { userId } });
  } catch (error) {
    logger.error('No se pudieron cargar las suscripciones push', {
      error: error instanceof Error ? error.message : String(error),
    });
    return result;
  }

  if (subscriptions.length === 0) {
    return result;
  }

  const payload = JSON.stringify({
    title: input.title.slice(0, 140),
    body: input.body.slice(0, 180),
    url: input.url ?? '/notificaciones',
    tag: input.tag,
  });

  await Promise.all(
    subscriptions.map(async (subscription) => {
      try {
        await sendNotification(
          {
            endpoint: subscription.endpoint,
            keys: {
              p256dh: subscription.p256dh,
              auth: subscription.auth,
            },
          },
          payload,
          { TTL: 60 * 60, urgency: 'normal' }
        );
        result.sent += 1;
      } catch (error) {
        const statusCode = (error as { statusCode?: number }).statusCode;

        if (statusCode === 404 || statusCode === 410) {
          await subscription.destroy();
          result.pruned += 1;
          return;
        }

        result.failed += 1;
        logger.warn('No se pudo enviar una notificación push', {
          statusCode: statusCode ?? null,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    })
  );

  return result;
}
