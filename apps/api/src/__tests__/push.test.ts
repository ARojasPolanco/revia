import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../app.js';
import { sequelize } from '../config/database.js';
import { migrateUp } from '../config/migrator.js';
import { createNotification } from '../modules/notifications/notifications.service.js';
import { PushSubscription } from '../modules/push/pushSubscription.model.js';
import { sendPushToUser } from '../modules/push/push.service.js';
import { User } from '../modules/users/user.model.js';

const pushMock = vi.hoisted(() => ({
  sendNotification: vi.fn(),
}));

vi.mock('../config/push.js', () => ({
  isPushConfigured: () => true,
  getVapidPublicKey: () => 'test-vapid-public-key',
  sendNotification: pushMock.sendNotification,
}));

const baseUser = {
  email: 'push@revia.test',
  password: 'password12345',
  fullName: 'Usuario Push',
  birthDate: '1990-01-01',
  acceptTerms: true as const,
};

async function loginUser() {
  const registration = await request(app).post('/api/v1/auth/register').send(baseUser);

  await request(app)
    .post('/api/v1/auth/verify-email')
    .send({ token: registration.body.devVerificationToken });

  const agent = request.agent(app);
  await agent.post('/api/v1/auth/login').send({
    email: baseUser.email,
    password: baseUser.password,
  });

  return agent;
}

beforeAll(async () => {
  await migrateUp();
});

beforeEach(async () => {
  await sequelize.query(
    'TRUNCATE TABLE push_subscriptions, password_reset_tokens, email_verification_tokens, auth_identities, users RESTART IDENTITY CASCADE'
  );
  pushMock.sendNotification.mockReset();
  pushMock.sendNotification.mockResolvedValue({ statusCode: 201 });
});

afterAll(async () => {
  await sequelize.close();
});

describe('web push', () => {
  it('expone la clave pública y permite suscribir y desuscribir un dispositivo', async () => {
    const agent = await loginUser();
    const subscription = {
      endpoint: 'https://push.example/subscription-1',
      keys: {
        p256dh: 'p256dh-key',
        auth: 'auth-key',
      },
    };

    const publicKey = await agent.get('/api/v1/push/public-key');
    expect(publicKey.status).toBe(200);
    expect(publicKey.body.enabled).toBe(true);
    expect(publicKey.body.publicKey).toBe('test-vapid-public-key');

    const subscribed = await agent.post('/api/v1/push/subscribe').send(subscription);
    expect(subscribed.status).toBe(200);
    expect(await PushSubscription.count()).toBe(1);

    const stored = await PushSubscription.findOne();
    expect(stored?.p256dh).toBe('p256dh-key');
    expect(stored?.auth).toBe('auth-key');

    const testPush = await agent.post('/api/v1/push/test');
    expect(testPush.status).toBe(200);
    expect(testPush.body.sent).toBe(1);
    expect(pushMock.sendNotification).toHaveBeenCalledTimes(1);

    const removed = await agent
      .delete('/api/v1/push/subscribe')
      .send({ endpoint: subscription.endpoint });
    expect(removed.status).toBe(200);
    expect(await PushSubscription.count()).toBe(0);
  });

  it('envía push y poda suscripciones vencidas con 404/410', async () => {
    await loginUser();
    const user = await User.findOne({ where: { email: baseUser.email } });

    if (!user) {
      throw new Error('No se creó el usuario de prueba');
    }

    await PushSubscription.bulkCreate([
      {
        userId: user.id,
        endpoint: 'https://push.example/active',
        p256dh: 'active-p256dh',
        auth: 'active-auth',
      },
      {
        userId: user.id,
        endpoint: 'https://push.example/expired',
        p256dh: 'expired-p256dh',
        auth: 'expired-auth',
      },
    ]);

    pushMock.sendNotification
      .mockResolvedValueOnce({ statusCode: 201 })
      .mockRejectedValueOnce({ statusCode: 410 });

    const result = await sendPushToUser(user.id, {
      title: 'Venta completada',
      body: 'Tu venta quedó completada.',
      url: '/ventas',
      tag: 'order_completed',
    });

    expect(result.sent).toBe(1);
    expect(result.pruned).toBe(1);
    expect(await PushSubscription.count()).toBe(1);
    expect(await PushSubscription.findOne()).toMatchObject({
      endpoint: 'https://push.example/active',
    });
  });

  it('envía push después de persistir una notificación', async () => {
    await loginUser();
    const user = await User.findOne({ where: { email: baseUser.email } });

    if (!user) {
      throw new Error('No se creó el usuario de prueba');
    }

    await PushSubscription.create({
      userId: user.id,
      endpoint: 'https://push.example/order',
      p256dh: 'order-p256dh',
      auth: 'order-auth',
    });

    await createNotification({
      userId: user.id,
      type: 'order_completed',
      title: 'Compra completada',
      body: 'La compra quedó completada.',
      data: { orderId: 'order-id', role: 'buyer' },
    });

    await vi.waitFor(() => {
      expect(pushMock.sendNotification).toHaveBeenCalledTimes(1);
    });

    const payload = JSON.parse(pushMock.sendNotification.mock.calls[0]?.[1] as string) as Record<
      string,
      unknown
    >;
    expect(payload.title).toBe('Compra completada');
    expect(payload.url).toBe('/notificaciones');
  });
});
