import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../app.js';
import { sequelize } from '../config/database.js';
import { migrateUp } from '../config/migrator.js';
import { Category } from '../modules/categories/category.model.js';
import { Dispute } from '../modules/disputes/dispute.model.js';
import { Listing } from '../modules/listings/listing.model.js';
import { Notification } from '../modules/notifications/notification.model.js';
import { Order } from '../modules/orders/order.model.js';
import { Payment } from '../modules/payments/payment.model.js';
import { Refund } from '../modules/payments/refund.model.js';
import { Payout } from '../modules/payouts/payout.model.js';
import { PayoutAccount } from '../modules/payouts/payoutAccount.model.js';
import { User } from '../modules/users/user.model.js';
import { seedCategories } from '../seeders/categories.js';

const taloMock = vi.hoisted(() => ({
  createTaloPayment: vi.fn(),
  getTaloPayment: vi.fn(),
  simulateTaloTransfer: vi.fn(),
  createTaloRefund: vi.fn(),
  buildTaloWebhookUrl: vi.fn(() => null),
  taloBaseUrl: vi.fn(() => 'https://sandbox-api.talo.com.ar'),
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
  const agent = await registerVerifyAndLogin(email, `Staff ${role}`);
  await User.update({ role }, { where: { email } });
  return agent;
}

async function createSeller(email: string, fullName: string, withAccount = true) {
  const agent = await registerVerifyAndLogin(email, fullName);
  await agent.post('/api/v1/kyc/session');
  await agent.post('/api/v1/kyc/dev/verify').send({ status: 'approved' });

  if (withAccount) {
    await agent.put('/api/v1/me/payout-account').send({
      method: 'alias',
      account: 'revia.pagos.test',
      holderName: fullName,
    });
  }

  const user = await User.findOne({ where: { email } });

  if (!user) {
    throw new Error('No se creó el vendedor');
  }

  return { agent, user };
}

async function createOrder(input: {
  sellerId: string;
  buyerId: string;
  title: string;
  status?: string;
}) {
  const category = await Category.findOne({ where: { slug: 'moda-mujer' } });

  if (!category) {
    throw new Error('Falta la categoría de prueba');
  }

  const listing = await Listing.create({
    sellerId: input.sellerId,
    categoryId: category.id,
    title: input.title,
    description: 'Publicación creada para probar la bandeja de pagos.',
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
  const now = new Date();
  const order = await Order.create({
    buyerId: input.buyerId,
    sellerId: input.sellerId,
    listingId: listing.id,
    deliveryMode: 'pickup_home',
    status: input.status ?? 'completed',
    itemPriceArs: 20_000,
    midpointFeeArs: 0,
    tasaPercent: 7,
    tasaFixedArs: 500,
    tasaAmountArs: 1_900,
    totalAmountArs: 21_900,
    sellerPayoutArs: 20_000,
    listingTitleSnapshot: listing.title,
    paidAt: now,
    deliveredAt: input.status === 'delivered' ? now : now,
    completedAt: input.status === 'completed' ? now : null,
    claimWindowEndsAt: new Date(now.getTime() + 48 * 60 * 60 * 1000),
  });
  const payment = await Payment.create({
    orderId: order.id,
    providerPaymentId: `talo-${order.id}`,
    externalId: order.id,
    status: 'SUCCESS',
    amountArs: order.totalAmountArs,
    paidAt: now,
  });

  return { order, payment };
}

async function createPendingPayout(order: Order, blockReason: string | null = null) {
  const account = await PayoutAccount.findOne({ where: { userId: order.sellerId } });

  return Payout.create({
    orderId: order.id,
    sellerId: order.sellerId,
    payoutAccountId: account?.id ?? null,
    amountArs: order.sellerPayoutArs,
    status: 'pending',
    blockReason,
    slaDueAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
  });
}

describe('bandeja operativa de pagos', () => {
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
      id: 'talo-refund',
      payment_status: 'SUCCESS',
      price: { amount: 5_000, currency: 'ARS' },
      refunds: [
        {
          refund_id: 'refund-payments-1',
          refund_type: 'PARTIAL',
          refund_status: 'SUCCESS',
          amount: '5000',
          currency: 'ARS',
          creation_timestamp: new Date().toISOString(),
        },
      ],
    });
  });

  afterAll(async () => {
    await sequelize.close();
  });

  it('muestra listos, inicia el pago y confirma la transferencia', async () => {
    const finance = await createUserWithRole('finance-pagos@revia.test', 'finance');
    await registerVerifyAndLogin('buyer-pagos@revia.test', 'Comprador Pagos');
    const buyerUser = await User.findOne({ where: { email: 'buyer-pagos@revia.test' } });
    const seller = await createSeller('seller-pagos@revia.test', 'Vendedor Pagos');

    if (!buyerUser) {
      throw new Error('No se creó el comprador');
    }

    const { order } = await createOrder({
      sellerId: seller.user.id,
      buyerId: buyerUser.id,
      title: 'Campera pagos',
    });
    await createPendingPayout(order);

    const list = await finance.get('/api/v1/admin/payments?tab=ready');
    expect(list.status).toBe(200);
    expect(list.body.payments[0].orderId).toBe(order.id);
    expect(list.body.payments[0].severity).toBe('green');
    expect(list.body.payments[0].primaryAction).toBe('start_payment');

    const start = await finance.post(`/api/v1/admin/payments/${order.id}/start`);
    expect(start.status).toBe(200);

    const detail = await finance.get(`/api/v1/admin/payments/${order.id}`);
    expect(detail.body.payment.operationalStatus).toBe('pago_en_proceso');
    expect(detail.body.payment.permissions.canConfirmPayment).toBe(true);

    const confirm = await finance.post(`/api/v1/admin/payments/${order.id}/confirm`).send({
      operationId: 'OP-PAGOS-001',
    });
    expect(confirm.status).toBe(200);

    const reloaded = await Order.findByPk(order.id);
    expect(reloaded?.status).toBe('paid_out');
    expect((await Payout.findOne({ where: { orderId: order.id } }))?.status).toBe('paid');
  });

  it('explica la ventana de 48 h y cuándo está listo para transferir', async () => {
    const finance = await createUserWithRole('finance-48h@revia.test', 'finance');
    await registerVerifyAndLogin('buyer-48h@revia.test', 'Comprador 48h');
    const buyerUser = await User.findOne({ where: { email: 'buyer-48h@revia.test' } });
    const seller = await createSeller('seller-48h@revia.test', 'Vendedor 48h');

    if (!buyerUser) {
      throw new Error('No se creó el comprador');
    }

    const { order } = await createOrder({
      sellerId: seller.user.id,
      buyerId: buyerUser.id,
      title: 'Campera 48 horas',
      status: 'delivered',
    });

    const waiting = await finance.get('/api/v1/admin/payments?tab=processing');
    expect(waiting.status).toBe(200);
    expect(waiting.body.payments[0].operationalStatus).toBe('ventana_reclamo');
    expect(waiting.body.payments[0].explanation).toContain('48 h');
    expect(waiting.body.payments[0].claimWindowEndsAt).toBeTruthy();

    await order.update({
      status: 'completed',
      completedAt: new Date(),
      claimWindowEndsAt: new Date(Date.now() - 1_000),
    });
    await createPendingPayout(order);

    const ready = await finance.get('/api/v1/admin/payments?tab=ready');
    expect(ready.status).toBe(200);
    expect(ready.body.payments[0].operationalStatus).toBe('listo_para_pagar');
    expect(ready.body.payments[0].explanation).toContain('48 h');
    expect(ready.body.payments[0].explanation).toContain('Podés transferir');
  });
  it('deja que soporte vea pagos pero no los opere', async () => {
    const support = await createUserWithRole('support-pagos@revia.test', 'support');
    await registerVerifyAndLogin('buyer-support@revia.test', 'Comprador Soporte');
    const buyerUser = await User.findOne({ where: { email: 'buyer-support@revia.test' } });
    const seller = await createSeller('seller-support@revia.test', 'Vendedor Soporte');

    if (!buyerUser) {
      throw new Error('No se creó el comprador');
    }

    const { order } = await createOrder({
      sellerId: seller.user.id,
      buyerId: buyerUser.id,
      title: 'Campera soporte',
    });
    await createPendingPayout(order);

    const list = await support.get('/api/v1/admin/payments?tab=ready');
    expect(list.status).toBe(200);
    expect(list.body.payments[0].account.accountFull).toBeUndefined();
    expect(list.body.payments[0].primaryAction).toBe('none');

    const start = await support.post(`/api/v1/admin/payments/${order.id}/start`);
    expect(start.status).toBe(403);
  });

  it('muestra un bloqueo por cuenta faltante y permite avisar al vendedor', async () => {
    const finance = await createUserWithRole('finance-atencion@revia.test', 'finance');
    await registerVerifyAndLogin('buyer-atencion@revia.test', 'Comprador Atención');
    const buyerUser = await User.findOne({ where: { email: 'buyer-atencion@revia.test' } });
    const seller = await createSeller('seller-atencion@revia.test', 'Vendedor Atención', false);

    if (!buyerUser) {
      throw new Error('No se creó el comprador');
    }

    const { order } = await createOrder({
      sellerId: seller.user.id,
      buyerId: buyerUser.id,
      title: 'Campera atención',
    });
    await createPendingPayout(order, 'payout_account_missing');

    const list = await finance.get('/api/v1/admin/payments?tab=attention');
    expect(list.status).toBe(200);
    expect(list.body.payments[0].severity).toBe('yellow');
    expect(list.body.payments[0].primaryAction).toBe('notify_seller');

    const notify = await finance.post(`/api/v1/admin/payments/${order.id}/notify-seller`);
    expect(notify.status).toBe(200);
    expect(await Notification.count({ where: { userId: seller.user.id } })).toBeGreaterThan(0);
  });

  it('mueve una disputa abierta a no pagar', async () => {
    const finance = await createUserWithRole('finance-disputa-pago@revia.test', 'finance');
    const support = await createUserWithRole('support-disputa-pago@revia.test', 'support');
    const buyer = await registerVerifyAndLogin(
      'buyer-disputa-pago@revia.test',
      'Comprador Disputa'
    );
    const buyerUser = await User.findOne({ where: { email: 'buyer-disputa-pago@revia.test' } });
    const seller = await createSeller('seller-disputa-pago@revia.test', 'Vendedor Disputa');

    if (!buyerUser) {
      throw new Error('No se creó el comprador');
    }

    const { order } = await createOrder({
      sellerId: seller.user.id,
      buyerId: buyerUser.id,
      title: 'Campera disputa',
    });
    await createPendingPayout(order);
    const dispute = await Dispute.create({
      orderId: order.id,
      buyerId: buyerUser.id,
      sellerId: seller.user.id,
      reason: 'not_as_described',
      description: 'La campera no coincide con la publicación.',
      status: 'open',
      slaDueAt: new Date(Date.now() + 72 * 60 * 60 * 1000),
    });

    const list = await finance.get('/api/v1/admin/payments?tab=no_pay');
    expect(list.status).toBe(200);
    expect(list.body.payments[0].severity).toBe('red');
    expect(list.body.payments[0].operationalStatus).toBe('no_pagar');

    const detail = await support.get(`/api/v1/admin/payments/${order.id}`);
    expect(detail.status).toBe(200);
    expect(detail.body.payment.buyer.email).toBe('buyer-disputa-pago@revia.test');
    expect(detail.body.payment.explanation).toContain('No transfieras');
    expect(detail.body.payment.permissions.canResolveDispute).toBe(true);

    const buyerEvidence = await buyer
      .post(`/api/v1/disputes/${dispute.id}/evidence`)
      .send({ kind: 'text', body: 'Evidencia cargada por el comprador.' });
    expect(buyerEvidence.status).toBe(200);

    const staffEvidence = await support
      .post(`/api/v1/disputes/${dispute.id}/evidence`)
      .send({ kind: 'text', body: 'Soporte no debería cargar evidencia.' });
    expect(staffEvidence.status).toBe(404);

    const staffSharedMessage = await support
      .post(`/api/v1/disputes/${dispute.id}/messages`)
      .send({ body: 'Soporte no debería usar el mensaje general.' });
    expect(staffSharedMessage.status).toBe(404);

    const adminDetail = await support.get(`/api/v1/admin/disputes/${dispute.id}`);
    expect(adminDetail.status).toBe(200);
    expect(adminDetail.body.buyer.email).toBe('buyer-disputa-pago@revia.test');
    expect(adminDetail.body.seller.email).toBe('seller-disputa-pago@revia.test');

    const staffPrivate = await support
      .post(`/api/v1/admin/disputes/${dispute.id}/private-messages`)
      .send({ party: 'buyer', body: 'Soporte necesita una foto adicional.' });
    expect(staffPrivate.status).toBe(201);

    const buyerThread = await buyer.get(`/api/v1/disputes/${dispute.id}/private-messages`);
    expect(buyerThread.status).toBe(200);
    expect(
      buyerThread.body.messages.some((message: { body: string }) =>
        message.body.includes('foto adicional')
      )
    ).toBe(true);
    expect(
      await Notification.count({ where: { userId: buyerUser.id, type: 'dispute_support_message' } })
    ).toBeGreaterThan(0);

    const sellerThread = await seller.agent.get(`/api/v1/disputes/${dispute.id}/private-messages`);
    expect(sellerThread.status).toBe(200);
    expect(
      sellerThread.body.messages.some((message: { body: string }) =>
        message.body.includes('foto adicional')
      )
    ).toBe(false);

    const buyerReply = await buyer
      .post(`/api/v1/disputes/${dispute.id}/private-messages`)
      .send({ body: 'Adjunto la foto por este medio.' });
    expect(buyerReply.status).toBe(201);

    const afterReply = await support.get(`/api/v1/admin/disputes/${dispute.id}`);
    expect(
      afterReply.body.threads.buyer.some((message: { body: string }) =>
        message.body.includes('Adjunto la foto')
      )
    ).toBe(true);
    expect(
      afterReply.body.threads.seller.some((message: { body: string }) =>
        message.body.includes('Adjunto la foto')
      )
    ).toBe(false);
  });

  it('permite un reembolso parcial fuera de disputa en una orden entregada', async () => {
    const finance = await createUserWithRole('finance-parcial@revia.test', 'finance');
    await registerVerifyAndLogin('buyer-parcial@revia.test', 'Comprador Parcial');
    const buyerUser = await User.findOne({ where: { email: 'buyer-parcial@revia.test' } });
    const seller = await createSeller('seller-parcial@revia.test', 'Vendedor Parcial');

    if (!buyerUser) {
      throw new Error('No se creó el comprador');
    }

    const { order } = await createOrder({
      sellerId: seller.user.id,
      buyerId: buyerUser.id,
      title: 'Campera parcial',
      status: 'delivered',
    });

    const refund = await finance.post(`/api/v1/admin/orders/${order.id}/refund`).send({
      amountArs: 5_000,
      reason: 'Acuerdo parcial con el comprador',
    });

    expect(refund.status).toBe(200);
    expect(refund.body.refundType).toBe('PARTIAL');
    expect(refund.body.amountArs).toBe(5_000);
    expect(await Refund.count({ where: { orderId: order.id } })).toBe(1);

    const reloaded = await Order.findByPk(order.id);
    expect(reloaded?.status).toBe('delivered');
  });
});
