import bcrypt from 'bcryptjs';
import { sequelize } from '../config/database.js';
import { logger } from '../config/logger.js';
import { Category } from '../modules/categories/category.model.js';
import { Dispute } from '../modules/disputes/dispute.model.js';
import { DisputeEvent } from '../modules/disputes/disputeEvent.model.js';
import { Listing } from '../modules/listings/listing.model.js';
import { Order } from '../modules/orders/order.model.js';
import { OrderEvent } from '../modules/orders/orderEvent.model.js';
import { Payment } from '../modules/payments/payment.model.js';
import { Refund } from '../modules/payments/refund.model.js';
import { Payout } from '../modules/payouts/payout.model.js';
import { PayoutAccount } from '../modules/payouts/payoutAccount.model.js';
import { PayoutEvent } from '../modules/payouts/payoutEvent.model.js';
import { User } from '../modules/users/user.model.js';
import { encryptString } from '../utils/encryption.js';
import { seedCategories } from './categories.js';

const DEMO_PASSWORD = 'revia12345';
const PREFIX = 'DEMO PAGOS';

interface UserInput {
  email: string;
  fullName: string;
  role?: string;
  kycStatus?: string;
  sellerVerified?: boolean;
}

interface CaseInput {
  title: string;
  description: string;
  seller: User;
  buyer: User;
  status: string;
  payoutStatus: string | null;
  payoutBlockReason?: string | null;
  operationId?: string | null;
  dispute?: boolean;
  refund?: boolean;
  claimWindowFuture?: boolean;
  priceArs: number;
}

async function ensureUser(input: UserInput): Promise<User> {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);
  const existing = await User.findOne({ where: { email: input.email } });
  const values = {
    passwordHash,
    fullName: input.fullName,
    birthDate: '1990-01-01',
    role: input.role ?? 'user',
    emailVerified: true,
    emailVerifiedAt: new Date(),
    isSuspended: false,
    acceptedTermsAt: new Date(),
    onboardingCompleted: true,
    kycStatus: input.kycStatus ?? 'approved',
    sellerVerifiedAt: input.sellerVerified ? new Date() : null,
    isDeleted: false,
  };

  if (existing) {
    await existing.update(values);
    return existing;
  }

  return User.create({ email: input.email, ...values });
}

async function ensurePayoutAccount(user: User): Promise<void> {
  const existing = await PayoutAccount.findOne({ where: { userId: user.id } });
  const values = {
    method: 'alias',
    accountEncrypted: encryptString(`demo.${user.id.slice(0, 8)}.cobros`),
    holderName: user.fullName,
    holderMatchesKyc: true,
    status: 'active',
  };

  if (existing) {
    await existing.update(values);
    return;
  }

  await PayoutAccount.create({ userId: user.id, ...values });
}

async function ensureListing(input: {
  seller: User;
  title: string;
  description: string;
  priceArs: number;
}): Promise<Listing> {
  const existing = await Listing.findOne({ where: { title: input.title } });

  if (existing) {
    return existing;
  }

  const category = await Category.findOne({ where: { slug: 'moda-mujer' } });

  if (!category) {
    throw new Error('Falta la categoría moda-mujer');
  }

  return Listing.create({
    sellerId: input.seller.id,
    categoryId: category.id,
    title: input.title,
    description: input.description,
    condition: 'very_good',
    priceArs: input.priceArs,
    deliveryModes: ['pickup_home'],
    midpointFeeArs: 0,
    allowOffers: true,
    location: 'Bahía Blanca',
    attributes: {},
    status: 'sold',
    publishedAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000),
  });
}

async function ensureOrder(input: CaseInput, listing: Listing): Promise<Order> {
  const existing = await Order.findOne({ where: { listingId: listing.id } });

  if (existing) {
    return existing;
  }

  const now = Date.now();
  const completedAt = input.claimWindowFuture ? null : new Date(now - 3 * 24 * 60 * 60 * 1000);
  const deliveredAt = new Date(now - (input.claimWindowFuture ? 12 : 4) * 60 * 60 * 1000);

  return Order.create({
    buyerId: input.buyer.id,
    sellerId: input.seller.id,
    listingId: listing.id,
    deliveryMode: 'pickup_home',
    status: input.status,
    itemPriceArs: input.priceArs,
    midpointFeeArs: 0,
    tasaPercent: 7,
    tasaFixedArs: 500,
    tasaAmountArs: Math.round(input.priceArs * 0.07) + 500,
    totalAmountArs: input.priceArs + Math.round(input.priceArs * 0.07) + 500,
    sellerPayoutArs: input.priceArs,
    listingTitleSnapshot: input.title,
    paidAt: new Date(now - 5 * 24 * 60 * 60 * 1000),
    deliveredAt,
    completedAt,
    claimWindowEndsAt: input.claimWindowFuture
      ? new Date(now + 36 * 60 * 60 * 1000)
      : new Date(now - 60 * 60 * 1000),
  });
}

async function ensurePayment(order: Order, buyer: User): Promise<void> {
  const existing = await Payment.findOne({ where: { orderId: order.id } });

  if (existing) {
    return;
  }

  await Payment.create({
    orderId: order.id,
    providerPaymentId: `demo-payment-${order.id}`,
    externalId: order.id,
    status: 'SUCCESS',
    amountArs: order.totalAmountArs,
    currency: 'ARS',
    paidAt: order.paidAt ?? new Date(),
    metadata: { demo: true, buyer: buyer.email },
  });
}

async function ensurePayout(
  order: Order,
  input: CaseInput,
  account: PayoutAccount | null,
  admin: User | null
): Promise<Payout | null> {
  if (!input.payoutStatus) {
    return null;
  }

  const existing = await Payout.findOne({ where: { orderId: order.id } });

  if (existing) {
    return existing;
  }

  const now = Date.now();
  const payout = await Payout.create({
    orderId: order.id,
    sellerId: order.sellerId,
    payoutAccountId: account?.id ?? null,
    amountArs: order.sellerPayoutArs,
    status: input.payoutStatus,
    blockReason: input.payoutBlockReason ?? null,
    operationId: input.operationId ?? null,
    processedBy:
      input.payoutStatus === 'processing' || input.payoutStatus === 'paid'
        ? (admin?.id ?? null)
        : null,
    paidAt: input.payoutStatus === 'paid' ? new Date(now - 24 * 60 * 60 * 1000) : null,
    slaDueAt: new Date(now + 2 * 24 * 60 * 60 * 1000),
  });

  await PayoutEvent.create({
    payoutId: payout.id,
    type: 'payout_created',
    actorId: admin?.id ?? null,
    data: { demo: true },
    createdAt: new Date(now - 2 * 24 * 60 * 60 * 1000),
  });

  if (input.payoutStatus === 'processing') {
    await PayoutEvent.create({
      payoutId: payout.id,
      type: 'payout_processing',
      actorId: admin?.id ?? null,
      data: { demo: true },
      createdAt: new Date(now - 12 * 60 * 60 * 1000),
    });
  }

  if (input.payoutStatus === 'paid') {
    await PayoutEvent.create({
      payoutId: payout.id,
      type: 'payout_paid',
      actorId: admin?.id ?? null,
      data: { demo: true, operationId: input.operationId ?? null },
      createdAt: new Date(now - 24 * 60 * 60 * 1000),
    });
  }

  return payout;
}

async function ensureDispute(order: Order, input: CaseInput): Promise<void> {
  if (!input.dispute) {
    return;
  }

  const existing = await Dispute.findOne({ where: { orderId: order.id } });

  if (existing) {
    return;
  }

  const now = Date.now();
  const dispute = await Dispute.create({
    orderId: order.id,
    buyerId: order.buyerId,
    sellerId: order.sellerId,
    reason: 'not_as_described',
    description: 'El producto recibido no coincide con lo publicado. Necesita revisión de soporte.',
    status: 'open',
    slaDueAt: new Date(now + 72 * 60 * 60 * 1000),
  });

  await DisputeEvent.create({
    disputeId: dispute.id,
    type: 'opened',
    actorId: order.buyerId,
    message: dispute.description,
    data: { demo: true },
    createdAt: new Date(now - 12 * 60 * 60 * 1000),
  });
}

async function ensureRefund(order: Order, input: CaseInput, admin: User | null): Promise<void> {
  if (!input.refund) {
    return;
  }

  const existing = await Refund.findOne({ where: { orderId: order.id } });

  if (existing) {
    return;
  }

  await Refund.create({
    orderId: order.id,
    paymentId: (await Payment.findOne({ where: { orderId: order.id } }))!.id,
    providerRefundId: `demo-refund-${order.id}`,
    refundType: 'FULL',
    amountArs: order.totalAmountArs,
    currency: 'ARS',
    status: 'PENDING',
    reason: 'Devolución solicitada para probar el flujo de reembolso.',
    requestedBy: admin?.id ?? null,
  });
}

async function ensureOrderEvents(order: Order): Promise<void> {
  const count = await OrderEvent.count({ where: { orderId: order.id } });

  if (count > 0) {
    return;
  }

  const base = Date.now() - 5 * 24 * 60 * 60 * 1000;
  await OrderEvent.bulkCreate([
    {
      orderId: order.id,
      type: 'order_created',
      actorId: order.buyerId,
      data: { demo: true },
      createdAt: new Date(base),
    },
    {
      orderId: order.id,
      type: 'payment_confirmed',
      actorId: null,
      data: { demo: true },
      createdAt: new Date(base + 60 * 60 * 1000),
    },
    {
      orderId: order.id,
      type: 'order_completed',
      actorId: null,
      data: { demo: true, automatic: true },
      createdAt: order.completedAt ?? new Date(base + 4 * 24 * 60 * 60 * 1000),
    },
  ]);
}

async function main(): Promise<void> {
  await seedCategories();

  const admin = await User.findOne({ where: { email: 'admin@revia.test' } });
  const buyer = await ensureUser({
    email: 'comprador.pagos@revia.test',
    fullName: 'Comprador Pagos Demo',
  });
  const seller = await ensureUser({
    email: 'vendedor.pagos@revia.test',
    fullName: 'Vendedor Pagos Demo',
    kycStatus: 'approved',
    sellerVerified: true,
  });
  const sellerWithoutAccount = await ensureUser({
    email: 'vendedor.sin.cuenta@revia.test',
    fullName: 'Vendedor Sin Cuenta Demo',
    kycStatus: 'approved',
    sellerVerified: true,
  });

  await ensurePayoutAccount(seller);

  const cases: CaseInput[] = [
    {
      title: `${PREFIX} - Listo para transferir`,
      description: 'Caso verde para probar una transferencia normal al vendedor.',
      seller,
      buyer,
      status: 'completed',
      payoutStatus: 'pending',
      priceArs: 18_000,
    },
    {
      title: `${PREFIX} - Falta cuenta de cobro`,
      description: 'Caso amarillo: la venta está completa, pero el vendedor no cargó su cuenta.',
      seller: sellerWithoutAccount,
      buyer,
      status: 'completed',
      payoutStatus: 'pending',
      payoutBlockReason: 'payout_account_missing',
      priceArs: 22_000,
    },
    {
      title: `${PREFIX} - Transferencia en proceso`,
      description: 'Caso azul: la transferencia ya fue iniciada y falta confirmarla.',
      seller,
      buyer,
      status: 'payout_pending',
      payoutStatus: 'processing',
      priceArs: 30_000,
    },
    {
      title: `${PREFIX} - Disputa abierta`,
      description: 'Caso rojo para probar una disputa y su resolución.',
      seller,
      buyer,
      status: 'completed',
      payoutStatus: 'pending',
      payoutBlockReason: 'dispute_open',
      dispute: true,
      priceArs: 16_000,
    },
    {
      title: `${PREFIX} - Necesita reembolso`,
      description: 'Caso entregado para probar el reembolso manual al comprador.',
      seller,
      buyer,
      status: 'delivered',
      payoutStatus: null,
      claimWindowFuture: true,
      priceArs: 12_000,
    },
    {
      title: `${PREFIX} - Reembolso en curso`,
      description: 'Caso rojo con un reembolso pendiente de confirmación.',
      seller,
      buyer,
      status: 'completed',
      payoutStatus: 'pending',
      payoutBlockReason: 'refund_pending',
      refund: true,
      priceArs: 14_000,
    },
    {
      title: `${PREFIX} - Pago realizado`,
      description: 'Caso cerrado para probar el historial de una transferencia realizada.',
      seller,
      buyer,
      status: 'paid_out',
      payoutStatus: 'paid',
      operationId: 'DEMO-TRANSFER-001',
      priceArs: 25_000,
    },
  ];

  for (const item of cases) {
    const listing = await ensureListing({
      seller: item.seller,
      title: item.title,
      description: item.description,
      priceArs: item.priceArs,
    });
    const order = await ensureOrder(item, listing);
    await ensurePayment(order, item.buyer);
    const account = await PayoutAccount.findOne({ where: { userId: item.seller.id } });
    await ensurePayout(order, item, account, admin);
    await ensureDispute(order, item);
    await ensureRefund(order, item, admin);
    await ensureOrderEvents(order);
    logger.info(`Caso demo listo: ${item.title}`, { orderId: order.id });
  }

  logger.info('Seed de pagos demo completado', {
    buyer: buyer.email,
    seller: seller.email,
    sellerWithoutAccount: sellerWithoutAccount.email,
  });
}

void main()
  .catch((error) => {
    logger.error('No se pudo generar el seed de pagos demo', {
      error: error instanceof Error ? error.message : String(error),
    });
    process.exitCode = 1;
  })
  .finally(async () => {
    await sequelize.close();
  });
