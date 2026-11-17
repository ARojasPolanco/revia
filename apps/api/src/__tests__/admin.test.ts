import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../app.js';
import { sequelize } from '../config/database.js';
import { migrateUp } from '../config/migrator.js';
import { AuditLog } from '../modules/admin/auditLog.model.js';
import { Category } from '../modules/categories/category.model.js';
import { Listing } from '../modules/listings/listing.model.js';
import { Notification } from '../modules/notifications/notification.model.js';
import { Order } from '../modules/orders/order.model.js';
import { Payment } from '../modules/payments/payment.model.js';
import { Refund } from '../modules/payments/refund.model.js';
import { User } from '../modules/users/user.model.js';
import { seedCategories } from '../seeders/categories.js';

const taloMock = vi.hoisted(() => ({
  createTaloRefund: vi.fn(),
}));

vi.mock('../config/talo.js', () => taloMock);

const password = 'password12345';

async function registerVerifyAndLogin(email: string, fullName: string) {
  const registration = await request(app).post('/api/v1/auth/register').send({
    email,
    password,
    fullName,
    birthDate: '1990-01-01',
    acceptTerms: true,
  });

  await request(app)
    .post('/api/v1/auth/verify-email')
    .send({ token: registration.body.devVerificationToken });

  const agent = request.agent(app);
  await agent.post('/api/v1/auth/login').send({ email, password });

  return agent;
}

async function createUserWithRole(email: string, role: string) {
  const agent = await registerVerifyAndLogin(email, `Admin ${role}`);
  await User.update({ role }, { where: { email } });
  return agent;
}

async function createManualKycUser() {
  const agent = await registerVerifyAndLogin('kyc-manual@revia.test', 'KYC Manual');
  await agent.post('/api/v1/kyc/session');
  await agent.post('/api/v1/kyc/dev/verify').send({ status: 'manual_review' });
  const user = await User.findOne({ where: { email: 'kyc-manual@revia.test' } });

  if (!user) {
    throw new Error('No se creó el usuario KYC');
  }

  return { agent, user };
}

async function createPaidOrder() {
  const buyer = await User.findOne({ where: { email: 'buyer-admin@revia.test' } });
  const seller = await User.findOne({ where: { email: 'seller-admin@revia.test' } });
  const category = await Category.findOne({ where: { slug: 'moda-mujer' } });

  if (!buyer || !seller || !category) {
    throw new Error('Faltan datos para la orden de prueba');
  }

  const listing = await Listing.create({
    sellerId: seller.id,
    categoryId: category.id,
    title: 'Campera admin',
    description: 'Publicación de prueba para reembolsos administrativos.',
    condition: 'very_good',
    priceArs: 20_000,
    deliveryModes: ['pickup_home'],
    midpointFeeArs: 0,
    allowOffers: true,
    location: 'Bahía Blanca',
    attributes: {},
    status: 'sold',
    publishedAt: new Date(),
  });

  const order = await Order.create({
    buyerId: buyer.id,
    sellerId: seller.id,
    listingId: listing.id,
    deliveryMode: 'pickup_home',
    status: 'delivered',
    itemPriceArs: 20_000,
    midpointFeeArs: 0,
    tasaPercent: 7,
    tasaFixedArs: 500,
    tasaAmountArs: 1_900,
    totalAmountArs: 21_900,
    sellerPayoutArs: 20_000,
    listingTitleSnapshot: listing.title,
    paidAt: new Date(),
    deliveredAt: new Date(),
    claimWindowEndsAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
  });

  const payment = await Payment.create({
    orderId: order.id,
    providerPaymentId: 'talo-admin-refund',
    externalId: order.id,
    status: 'SUCCESS',
    amountArs: order.totalAmountArs,
    paidAt: new Date(),
  });

  return { order, payment };
}

describe('panel admin', () => {
  beforeAll(async () => {
    await migrateUp();
    await seedCategories();
  });

  beforeEach(async () => {
    await sequelize.query(
      'TRUNCATE TABLE audit_logs, config, push_subscriptions, review_reports, reviews, dispute_evidence, dispute_events, disputes, coupon_redemptions, coupons, payout_events, payouts, refunds, payment_events, payments, delivery_codes, order_events, orders, notifications, messages, conversations, offers, user_reports, user_blocks, favorites, follows, listing_reports, listing_photos, listings, payout_accounts, kyc_verifications, password_reset_tokens, email_verification_tokens, auth_identities, users RESTART IDENTITY CASCADE'
    );
    taloMock.createTaloRefund.mockReset();
    taloMock.createTaloRefund.mockResolvedValue({
      id: 'talo-admin-refund',
      payment_status: 'SUCCESS',
      price: { amount: 21_900, currency: 'ARS' },
      refunds: [
        {
          refund_id: 'refund-admin-1',
          refund_type: 'FULL',
          refund_status: 'SUCCESS',
          amount: '21900',
          currency: 'ARS',
          creation_timestamp: new Date().toISOString(),
        },
      ],
    });
  });

  afterAll(async () => {
    await sequelize.close();
  });

  it('expone métricas solo a admin', async () => {
    const admin = await createUserWithRole('admin-metrics@revia.test', 'admin');
    const support = await createUserWithRole('support-metrics@revia.test', 'support');

    const ok = await admin.get('/api/v1/admin/metrics');
    const denied = await support.get('/api/v1/admin/metrics');

    expect(ok.status).toBe(200);
    expect(ok.body.metrics.users.total).toBeGreaterThanOrEqual(2);
    expect(ok.body.metrics.series).toHaveLength(14);
    expect(denied.status).toBe(403);
  });

  it('lista usuarios, suspende y audita sin permitir auto-suspensión', async () => {
    const admin = await createUserWithRole('admin-users@revia.test', 'admin');
    const adminUser = await User.findOne({ where: { email: 'admin-users@revia.test' } });
    await registerVerifyAndLogin('target-users@revia.test', 'Usuario objetivo');

    if (!adminUser) {
      throw new Error('No se creó el admin');
    }

    const selfSuspension = await admin
      .patch(`/api/v1/admin/users/${adminUser.id}`)
      .send({ isSuspended: true, reason: 'Auto suspensión' });
    expect(selfSuspension.status).toBe(409);

    const list = await admin.get('/api/v1/admin/users?q=target');
    const target = list.body.users[0];

    expect(list.status).toBe(200);
    expect(target.email).toBe('target-users@revia.test');

    const suspended = await admin
      .patch(`/api/v1/admin/users/${target.id}`)
      .send({ isSuspended: true, reason: 'Prueba de suspensión' });

    expect(suspended.status).toBe(200);
    expect(suspended.body.user.isSuspended).toBe(true);

    const self = await admin
      .patch(`/api/v1/admin/users/${target.id}`)
      .send({ isSuspended: false, role: 'admin' });
    expect(self.status).toBe(200);

    const logs = await admin.get('/api/v1/admin/audit-logs?action=user.updated');
    expect(logs.status).toBe(200);
    expect(logs.body.logs.length).toBeGreaterThan(0);
    expect(await AuditLog.count()).toBeGreaterThan(0);
  });

  it('permite a soporte resolver KYC manual', async () => {
    const support = await createUserWithRole('support-kyc@revia.test', 'support');
    const { user } = await createManualKycUser();

    const queue = await support.get('/api/v1/admin/kyc?status=manual_review');
    expect(queue.status).toBe(200);
    expect(queue.body.users.some((item: { userId: string }) => item.userId === user.id)).toBe(true);

    const review = await support
      .post(`/api/v1/admin/kyc/${user.id}/review`)
      .send({ status: 'approved' });

    expect(review.status).toBe(200);
    expect(review.body.kycStatus).toBe('approved');
    expect((await User.findByPk(user.id))?.kycStatus).toBe('approved');
  });

  it('expone la configuración como solo lectura', async () => {
    const admin = await createUserWithRole('admin-config@revia.test', 'admin');

    const read = await admin.get('/api/v1/config');
    expect(read.status).toBe(200);
    expect(read.body.readOnly).toBe(true);
    expect(read.body.values.tasa_percent).toBe(7);
    expect(read.body.rows).toHaveLength(16);

    const publicConfig = await request(app).get('/api/v1/config/public');
    expect(publicConfig.status).toBe(200);
    expect(publicConfig.body.config.tasaPercent).toBe(7);
    expect(publicConfig.body.config.tasaFixedArs).toBe(500);

    const attempt = await admin.put('/api/v1/config').send({
      values: { tasa_percent: 8 },
    });
    expect(attempt.status).toBe(404);
  });

  it('lista pedidos y permite reembolso total a finanzas', async () => {
    const finance = await createUserWithRole('finance-orders@revia.test', 'finance');
    await registerVerifyAndLogin('buyer-admin@revia.test', 'Comprador Admin');
    await registerVerifyAndLogin('seller-admin@revia.test', 'Vendedor Admin');
    const { order } = await createPaidOrder();

    const list = await finance.get('/api/v1/admin/orders?q=Campera');
    expect(list.status).toBe(200);
    expect(list.body.orders[0].id).toBe(order.id);

    const refund = await finance
      .post(`/api/v1/admin/orders/${order.id}/refund`)
      .send({ reason: 'Reembolso de prueba' });

    expect(refund.status).toBe(200);
    expect(refund.body.refundType).toBe('FULL');
    expect(refund.body.amountArs).toBe(order.totalAmountArs);

    const reloaded = await Order.findByPk(order.id);
    expect(reloaded?.status).toBe('refunded');
    expect(await Refund.count({ where: { orderId: order.id } })).toBe(1);
  });

  it('envía avisos masivos y registra auditoría', async () => {
    const admin = await createUserWithRole('admin-broadcast@revia.test', 'admin');
    await registerVerifyAndLogin('broadcast-target@revia.test', 'Broadcast Target');

    const response = await admin.post('/api/v1/admin/notifications/broadcast').send({
      audience: 'all',
      title: 'Aviso de prueba',
      body: 'Este es un aviso masivo de prueba.',
      url: '/notificaciones',
    });

    expect(response.status).toBe(200);
    expect(response.body.recipients).toBeGreaterThanOrEqual(2);
    expect(await Notification.count()).toBeGreaterThanOrEqual(2);

    const logs = await admin.get('/api/v1/admin/audit-logs?action=notifications.broadcast');
    expect(logs.body.logs[0].action).toBe('notifications.broadcast');
  });
});
