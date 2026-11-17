import { Op, QueryTypes, type Includeable, type WhereOptions } from 'sequelize';
import { sequelize } from '../../config/database.js';
import { logger } from '../../config/logger.js';
import { createTaloRefund } from '../../config/talo.js';
import { AppError } from '../../errors/appError.js';
import { resolveManualKyc } from '../kyc/kyc.service.js';
import { KycVerification } from '../kyc/kycVerification.model.js';
import { Listing } from '../listings/listing.model.js';
import { ListingReport } from '../listings/listingReport.model.js';
import { createNotification } from '../notifications/notifications.service.js';
import { mailService } from '../notifications/email.service.js';
import { Notification } from '../notifications/notification.model.js';
import { Order } from '../orders/order.model.js';
import { OrderEvent } from '../orders/orderEvent.model.js';
import { Payment } from '../payments/payment.model.js';
import { Refund } from '../payments/refund.model.js';
import { Payout } from '../payouts/payout.model.js';
import { voidPayoutForOrder } from '../payouts/payoutRecords.service.js';
import { sendPushToUser } from '../push/push.service.js';
import { Dispute } from '../disputes/dispute.model.js';
import { User } from '../users/user.model.js';
import { recordAudit } from './audit.service.js';
import type {
  AdminKycQuery,
  AdminOrdersQuery,
  AdminUsersQuery,
  BroadcastNotificationInput,
  RefundOrderInput,
  UpdateAdminUserInput,
} from './admin.schema.js';

const userAttributes = [
  'id',
  'email',
  'fullName',
  'role',
  'emailVerified',
  'kycStatus',
  'isSuspended',
  'sellerVerifiedAt',
  'onboardingCompleted',
  'createdAt',
  'lastLoginAt',
];

const orderUserAttributes = ['id', 'email', 'fullName', 'role'];

type UserWithKyc = User & { kycVerifications?: KycVerification[] };
type OrderWithRelations = Order & {
  buyer?: User | null;
  seller?: User | null;
  payment?: Payment | null;
  refunds?: Refund[];
  payout?: Payout | null;
  dispute?: Dispute | null;
  events?: (OrderEvent & { actor?: User | null })[];
};

export interface AdminUserView {
  id: string;
  email: string;
  fullName: string;
  role: string;
  emailVerified: boolean;
  kycStatus: string;
  isSuspended: boolean;
  sellerVerified: boolean;
  onboardingCompleted: boolean;
  createdAt: Date;
  lastLoginAt: Date | null;
}

export interface AdminUserDetail extends AdminUserView {
  kyc: {
    status: string;
    providerStatus: string | null;
    reason: string | null;
    updatedAt: Date;
  } | null;
  stats: {
    listings: number;
    purchases: number;
    sales: number;
    payouts: number;
  };
  recentOrders: {
    id: string;
    status: string;
    title: string;
    totalAmountArs: number;
    createdAt: Date;
    role: 'buyer' | 'seller';
  }[];
}

export interface AdminKycView {
  userId: string;
  email: string;
  fullName: string;
  role: string;
  kycStatus: string;
  latestStatus: string | null;
  providerStatus: string | null;
  reason: string | null;
  updatedAt: Date | null;
}

export interface AdminOrderUser {
  id: string;
  email: string;
  fullName: string;
  role: string;
}

export interface AdminOrderView {
  id: string;
  status: string;
  deliveryMode: string;
  itemPriceArs: number;
  midpointFeeArs: number;
  tasaAmountArs: number;
  totalAmountArs: number;
  sellerPayoutArs: number;
  listingTitle: string;
  buyer: AdminOrderUser | null;
  seller: AdminOrderUser | null;
  createdAt: Date;
  paidAt: Date | null;
  deliveredAt: Date | null;
  completedAt: Date | null;
  disputeStatus: string | null;
}

export interface AdminOrderDetail extends AdminOrderView {
  payment: {
    status: string;
    amountArs: number;
    createdAt: Date;
    paidAt: Date | null;
  } | null;
  refunds: {
    id: string;
    refundType: string;
    amountArs: number;
    status: string;
    reason: string | null;
    createdAt: Date;
  }[];
  payout: {
    id: string;
    status: string;
    amountArs: number;
    blockReason: string | null;
    paidAt: Date | null;
  } | null;
  dispute: {
    id: string;
    status: string;
    reason: string;
    createdAt: Date;
  } | null;
  events: {
    id: string;
    type: string;
    actor: AdminOrderUser | null;
    data: Record<string, unknown>;
    createdAt: Date;
  }[];
}

export interface AdminMetrics {
  users: {
    total: number;
    newThisMonth: number;
    suspended: number;
    kycPending: number;
    kycManualReview: number;
  };
  listings: {
    active: number;
    pending: number;
    sold: number;
    openReports: number;
  };
  orders: {
    total: number;
    completed: number;
    disputed: number;
    refunded: number;
    gmvArs: number;
    tasaArs: number;
    averageTicketArs: number;
  };
  payouts: {
    pendingCount: number;
    pendingAmountArs: number;
    overdueCount: number;
  };
  refunds: {
    pendingCount: number;
  };
  disputes: {
    open: number;
    underReview: number;
  };
  series: {
    date: string;
    orders: number;
    completed: number;
    gmvArs: number;
    tasaArs: number;
  }[];
}

function toAdminUserView(user: User): AdminUserView {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    emailVerified: user.emailVerified,
    kycStatus: user.kycStatus,
    isSuspended: user.isSuspended,
    sellerVerified: Boolean(user.sellerVerifiedAt),
    onboardingCompleted: user.onboardingCompleted,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt,
  };
}

function toAdminOrderUser(user: User | null | undefined): AdminOrderUser | null {
  if (!user) {
    return null;
  }

  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
  };
}

function toAdminOrderView(order: Order): AdminOrderView {
  const related = order as OrderWithRelations;

  return {
    id: order.id,
    status: order.status,
    deliveryMode: order.deliveryMode,
    itemPriceArs: order.itemPriceArs,
    midpointFeeArs: order.midpointFeeArs,
    tasaAmountArs: order.tasaAmountArs,
    totalAmountArs: order.totalAmountArs,
    sellerPayoutArs: order.sellerPayoutArs,
    listingTitle: order.listingTitleSnapshot,
    buyer: toAdminOrderUser(related.buyer),
    seller: toAdminOrderUser(related.seller),
    createdAt: order.createdAt,
    paidAt: order.paidAt,
    deliveredAt: order.deliveredAt,
    completedAt: order.completedAt,
    disputeStatus: related.dispute?.status ?? null,
  };
}

function startOfArtMonth(now: Date): Date {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Argentina/Buenos_Aires',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(now);
  const year = parts.find((part) => part.type === 'year')?.value;
  const month = parts.find((part) => part.type === 'month')?.value;

  return new Date(`${year}-${month}-01T00:00:00-03:00`);
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function chunk<T>(items: T[], size: number): T[][] {
  const result: T[][] = [];

  for (let index = 0; index < items.length; index += size) {
    result.push(items.slice(index, index + size));
  }

  return result;
}

export async function getAdminMetrics(): Promise<AdminMetrics> {
  const monthStart = startOfArtMonth(new Date());
  const completedStatuses = ['completed', 'payout_pending', 'paid_out'];
  const completedWhere: WhereOptions = {
    status: { [Op.in]: completedStatuses },
    completedAt: { [Op.not]: null },
  };

  const [
    usersTotal,
    usersNew,
    usersSuspended,
    kycPending,
    kycManualReview,
    listingsActive,
    listingsPending,
    listingsSold,
    openListingReports,
    ordersTotal,
    ordersCompleted,
    ordersDisputed,
    ordersRefunded,
    gmvArs,
    tasaArs,
    payoutsPending,
    payoutsPendingAmount,
    payoutsOverdue,
    refundsPending,
    disputesOpen,
    disputesUnderReview,
  ] = await Promise.all([
    User.count({ where: { isDeleted: false } }),
    User.count({ where: { isDeleted: false, createdAt: { [Op.gte]: monthStart } } }),
    User.count({ where: { isDeleted: false, isSuspended: true } }),
    User.count({ where: { isDeleted: false, kycStatus: 'pending' } }),
    User.count({ where: { isDeleted: false, kycStatus: 'manual_review' } }),
    Listing.count({ where: { isDeleted: false, status: 'active' } }),
    Listing.count({ where: { isDeleted: false, status: 'pending' } }),
    Listing.count({ where: { isDeleted: false, status: 'sold' } }),
    ListingReport.count({ where: { status: 'open' } }),
    Order.count(),
    Order.count({ where: { status: { [Op.in]: completedStatuses } } }),
    Order.count({ where: { status: 'disputed' } }),
    Order.count({ where: { status: 'refunded' } }),
    Order.sum('totalAmountArs', { where: completedWhere }),
    Order.sum('tasaAmountArs', { where: completedWhere }),
    Payout.count({ where: { status: { [Op.in]: ['pending', 'processing'] } } }),
    Payout.sum('amountArs', { where: { status: { [Op.in]: ['pending', 'processing'] } } }),
    Payout.count({
      where: {
        status: { [Op.in]: ['pending', 'processing'] },
        slaDueAt: { [Op.lt]: new Date() },
      },
    }),
    Refund.count({ where: { status: 'PENDING' } }),
    Dispute.count({ where: { status: 'open' } }),
    Dispute.count({ where: { status: 'under_review' } }),
  ]);

  const series = await sequelize.query<{
    date: string;
    orders: string;
    completed: string;
    gmv_ars: string;
    tasa_ars: string;
  }>(
    `WITH days AS (
       SELECT generate_series(
         (timezone('America/Argentina/Buenos_Aires', now())::date - 13),
         timezone('America/Argentina/Buenos_Aires', now())::date,
         interval '1 day'
       )::date AS day
     ),
     created AS (
       SELECT
         timezone('America/Argentina/Buenos_Aires', created_at)::date AS day,
         count(*)::text AS orders
       FROM orders
       GROUP BY 1
     ),
     completed AS (
       SELECT
         timezone('America/Argentina/Buenos_Aires', completed_at)::date AS day,
         count(*)::text AS completed,
         coalesce(sum(total_amount_ars), 0)::text AS gmv_ars,
         coalesce(sum(tasa_amount_ars), 0)::text AS tasa_ars
       FROM orders
       WHERE status IN ('completed', 'payout_pending', 'paid_out')
         AND completed_at IS NOT NULL
       GROUP BY 1
     )
     SELECT
       to_char(days.day, 'YYYY-MM-DD') AS date,
       coalesce(created.orders, '0') AS orders,
       coalesce(completed.completed, '0') AS completed,
       coalesce(completed.gmv_ars, '0') AS gmv_ars,
       coalesce(completed.tasa_ars, '0') AS tasa_ars
     FROM days
     LEFT JOIN created ON created.day = days.day
     LEFT JOIN completed ON completed.day = days.day
     ORDER BY days.day ASC`,
    { type: QueryTypes.SELECT }
  );

  const completedCount = Number(ordersCompleted);
  const totalGmv = Number(gmvArs ?? 0);

  return {
    users: {
      total: usersTotal,
      newThisMonth: usersNew,
      suspended: usersSuspended,
      kycPending,
      kycManualReview,
    },
    listings: {
      active: listingsActive,
      pending: listingsPending,
      sold: listingsSold,
      openReports: openListingReports,
    },
    orders: {
      total: ordersTotal,
      completed: completedCount,
      disputed: ordersDisputed,
      refunded: ordersRefunded,
      gmvArs: totalGmv,
      tasaArs: Number(tasaArs ?? 0),
      averageTicketArs: completedCount > 0 ? Math.round(totalGmv / completedCount) : 0,
    },
    payouts: {
      pendingCount: payoutsPending,
      pendingAmountArs: Number(payoutsPendingAmount ?? 0),
      overdueCount: payoutsOverdue,
    },
    refunds: {
      pendingCount: refundsPending,
    },
    disputes: {
      open: disputesOpen,
      underReview: disputesUnderReview,
    },
    series: series.map((row) => ({
      date: row.date,
      orders: Number(row.orders),
      completed: Number(row.completed),
      gmvArs: Number(row.gmv_ars),
      tasaArs: Number(row.tasa_ars),
    })),
  };
}

export async function listAdminUsers(input: AdminUsersQuery): Promise<{
  users: AdminUserView[];
  pagination: { page: number; limit: number; total: number };
}> {
  const where: WhereOptions = {
    isDeleted: false,
    ...(input.q
      ? {
          [Op.or]: [
            { email: { [Op.iLike]: `%${input.q}%` } },
            { fullName: { [Op.iLike]: `%${input.q}%` } },
          ],
        }
      : {}),
    ...(input.role ? { role: input.role } : {}),
    ...(input.status ? { isSuspended: input.status === 'suspended' } : {}),
    ...(input.kycStatus ? { kycStatus: input.kycStatus } : {}),
  };

  const result = await User.findAndCountAll({
    where,
    attributes: userAttributes,
    order: [['createdAt', 'DESC']],
    limit: input.limit,
    offset: (input.page - 1) * input.limit,
  });

  return {
    users: result.rows.map(toAdminUserView),
    pagination: { page: input.page, limit: input.limit, total: result.count },
  };
}

export async function getAdminUserDetail(userId: string): Promise<AdminUserDetail> {
  const user = await User.findByPk(userId);

  if (!user || user.isDeleted) {
    throw new AppError('No encontramos ese usuario.', 404);
  }

  const [kyc, listings, purchases, sales, payouts, recentOrders] = await Promise.all([
    KycVerification.findOne({ where: { userId }, order: [['createdAt', 'DESC']] }),
    Listing.count({ where: { sellerId: userId, isDeleted: false } }),
    Order.count({ where: { buyerId: userId } }),
    Order.count({ where: { sellerId: userId } }),
    Payout.count({ where: { sellerId: userId } }),
    Order.findAll({
      where: { [Op.or]: [{ buyerId: userId }, { sellerId: userId }] },
      attributes: [
        'id',
        'status',
        'listingTitleSnapshot',
        'totalAmountArs',
        'createdAt',
        'buyerId',
      ],
      order: [['createdAt', 'DESC']],
      limit: 8,
    }),
  ]);

  return {
    ...toAdminUserView(user),
    kyc: kyc
      ? {
          status: kyc.status,
          providerStatus: kyc.providerStatus,
          reason: kyc.reason,
          updatedAt: kyc.updatedAt,
        }
      : null,
    stats: { listings, purchases, sales, payouts },
    recentOrders: recentOrders.map((order) => ({
      id: order.id,
      status: order.status,
      title: order.listingTitleSnapshot,
      totalAmountArs: order.totalAmountArs,
      createdAt: order.createdAt,
      role: order.buyerId === userId ? 'buyer' : 'seller',
    })),
  };
}

export async function updateAdminUser(
  actorId: string,
  userId: string,
  input: UpdateAdminUserInput,
  context: { ip?: string | null; userAgent?: string | null }
): Promise<AdminUserView> {
  const user = await User.findByPk(userId);

  if (!user || user.isDeleted) {
    throw new AppError('No encontramos ese usuario.', 404);
  }

  if (user.id === actorId && (input.isSuspended !== undefined || input.role !== undefined)) {
    throw new AppError('No podés suspender ni cambiar el rol de tu propia cuenta.', 409);
  }

  if (input.role && input.role !== 'admin' && user.role === 'admin') {
    const adminCount = await User.count({ where: { role: 'admin', isDeleted: false } });

    if (adminCount <= 1) {
      throw new AppError('Tiene que quedar al menos una cuenta administradora.', 409);
    }
  }

  const updates: { isSuspended?: boolean; role?: string } = {};

  if (input.isSuspended !== undefined) {
    updates.isSuspended = input.isSuspended;
  }

  if (input.role) {
    updates.role = input.role;
  }

  const wasSuspended = user.isSuspended;

  await user.update(updates);

  if (updates.isSuspended === true && !wasSuspended) {
    await createNotification({
      userId: user.id,
      type: 'account_suspended',
      title: 'Tu cuenta fue suspendida',
      body: `Motivo: ${input.reason ?? 'Revisá el correo que te enviamos.'}`,
    });
    void mailService.sendSuspensionEmail({
      to: user.email,
      name: user.fullName,
      reason: input.reason ?? 'Incumplimiento de las condiciones de REVIA.',
    });
  }

  if (updates.isSuspended === false && wasSuspended) {
    await createNotification({
      userId: user.id,
      type: 'account_reactivated',
      title: 'Tu cuenta fue reactivada',
      body: 'Ya podés volver a usar REVIA.',
    });
  }

  await recordAudit({
    actorId,
    action: 'user.updated',
    entityType: 'user',
    entityId: user.id,
    summary: `Actualizó la cuenta de ${user.email}.`,
    data: {
      changes: updates,
      reason: input.reason ?? null,
    },
    ip: context.ip,
    userAgent: context.userAgent,
  });

  return toAdminUserView(user);
}

export async function listAdminKyc(input: AdminKycQuery): Promise<{
  users: AdminKycView[];
  pagination: { page: number; limit: number; total: number };
}> {
  const where: WhereOptions = {
    isDeleted: false,
    kycStatus: input.status,
    ...(input.q
      ? {
          [Op.or]: [
            { email: { [Op.iLike]: `%${input.q}%` } },
            { fullName: { [Op.iLike]: `%${input.q}%` } },
          ],
        }
      : {}),
  };

  const result = await User.findAndCountAll({
    where,
    attributes: userAttributes,
    include: [
      {
        model: KycVerification,
        as: 'kycVerifications',
        required: false,
        separate: true,
        limit: 1,
        order: [['createdAt', 'DESC']],
      },
    ],
    order: [['createdAt', 'DESC']],
    limit: input.limit,
    offset: (input.page - 1) * input.limit,
    distinct: true,
  });

  return {
    users: result.rows.map((row) => {
      const user = row as UserWithKyc;
      const latest = user.kycVerifications?.[0];

      return {
        userId: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        kycStatus: user.kycStatus,
        latestStatus: latest?.status ?? null,
        providerStatus: latest?.providerStatus ?? null,
        reason: latest?.reason ?? null,
        updatedAt: latest?.updatedAt ?? null,
      };
    }),
    pagination: { page: input.page, limit: input.limit, total: result.count },
  };
}

export async function reviewAdminKyc(
  actorId: string,
  userId: string,
  input: { status: 'approved' | 'rejected'; reason?: string },
  context: { ip?: string | null; userAgent?: string | null }
): Promise<{ userId: string; status: string }> {
  const user = await User.findByPk(userId);

  if (!user || user.isDeleted) {
    throw new AppError('No encontramos ese usuario.', 404);
  }

  const saved = await resolveManualKyc(
    userId,
    input.status,
    input.reason ?? (input.status === 'approved' ? null : 'No pudimos validar los datos.')
  );

  await recordAudit({
    actorId,
    action: `kyc.${input.status}`,
    entityType: 'user',
    entityId: userId,
    summary: `Resolvió la verificación de ${user.email} como ${input.status}.`,
    data: { status: input.status, reason: input.reason ?? null },
    ip: context.ip,
    userAgent: context.userAgent,
  });

  return { userId, status: saved.status };
}

export async function listAdminOrders(input: AdminOrdersQuery): Promise<{
  orders: AdminOrderView[];
  pagination: { page: number; limit: number; total: number };
}> {
  const search: WhereOptions[] = [];

  if (input.q) {
    search.push({ listingTitleSnapshot: { [Op.iLike]: `%${input.q}%` } });

    if (isUuid(input.q)) {
      search.push({ id: input.q });
    }
  }

  const where: WhereOptions = {
    ...(input.status ? { status: input.status } : {}),
    ...(search.length > 0 ? { [Op.or]: search } : {}),
  };

  const includes: Includeable[] = [
    { model: User, as: 'buyer', attributes: orderUserAttributes, required: false },
    { model: User, as: 'seller', attributes: orderUserAttributes, required: false },
    {
      model: Dispute,
      as: 'dispute',
      required: false,
      attributes: ['id', 'status', 'reason', 'createdAt'],
    },
  ];

  const result = await Order.findAndCountAll({
    where,
    include: includes,
    order: [['createdAt', 'DESC']],
    limit: input.limit,
    offset: (input.page - 1) * input.limit,
    distinct: true,
    subQuery: false,
  });

  return {
    orders: result.rows.map(toAdminOrderView),
    pagination: { page: input.page, limit: input.limit, total: result.count },
  };
}

export async function getAdminOrderDetail(orderId: string): Promise<AdminOrderDetail> {
  const order = await Order.findByPk(orderId, {
    include: [
      { model: User, as: 'buyer', attributes: orderUserAttributes, required: false },
      { model: User, as: 'seller', attributes: orderUserAttributes, required: false },
      { model: Payment, as: 'payment', required: false },
      {
        model: Refund,
        as: 'refunds',
        required: false,
        separate: true,
        order: [['createdAt', 'DESC']],
      },
      { model: Payout, as: 'payout', required: false },
      { model: Dispute, as: 'dispute', required: false },
      {
        model: OrderEvent,
        as: 'events',
        required: false,
        separate: true,
        order: [['createdAt', 'ASC']],
        include: [{ model: User, as: 'actor', attributes: orderUserAttributes, required: false }],
      },
    ],
  });

  if (!order) {
    throw new AppError('No encontramos esa orden.', 404);
  }

  const related = order as OrderWithRelations;
  const base = toAdminOrderView(order);
  const payment = related.payment;
  const payout = related.payout;
  const dispute = related.dispute;

  return {
    ...base,
    payment: payment
      ? {
          status: payment.status,
          amountArs: payment.amountArs,
          createdAt: payment.createdAt,
          paidAt: payment.paidAt,
        }
      : null,
    refunds: (related.refunds ?? []).map((refund) => ({
      id: refund.id,
      refundType: refund.refundType,
      amountArs: refund.amountArs,
      status: refund.status,
      reason: refund.reason,
      createdAt: refund.createdAt,
    })),
    payout: payout
      ? {
          id: payout.id,
          status: payout.status,
          amountArs: payout.amountArs,
          blockReason: payout.blockReason,
          paidAt: payout.paidAt,
        }
      : null,
    dispute: dispute
      ? {
          id: dispute.id,
          status: dispute.status,
          reason: dispute.reason,
          createdAt: dispute.createdAt,
        }
      : null,
    events: (related.events ?? []).map((event) => ({
      id: event.id,
      type: event.type,
      actor: toAdminOrderUser(event.actor),
      data: event.data,
      createdAt: event.createdAt,
    })),
  };
}

export async function refundAdminOrder(
  actorId: string,
  orderId: string,
  input: RefundOrderInput,
  context: { ip?: string | null; userAgent?: string | null }
): Promise<{
  orderId: string;
  refundId: string;
  amountArs: number;
  refundType: 'FULL' | 'PARTIAL';
}> {
  const order = await Order.findByPk(orderId);
  const payment = await Payment.findOne({
    where: { orderId, status: 'SUCCESS' },
    order: [['createdAt', 'DESC']],
  });

  if (!order) {
    throw new AppError('No encontramos esa orden.', 404);
  }

  if (!payment) {
    throw new AppError('No encontramos un pago acreditado para reembolsar.', 409);
  }

  if (['refunded', 'cancelled', 'expired', 'paid_out', 'disputed'].includes(order.status)) {
    throw new AppError(
      order.status === 'disputed'
        ? 'Resolvé la disputa pendiente desde la bandeja de disputas.'
        : 'Esta orden no se puede reembolsar en su estado actual.',
      409
    );
  }

  const pendingRefund = await Refund.findOne({
    where: { paymentId: payment.id, status: 'PENDING' },
  });

  if (pendingRefund) {
    throw new AppError('Ya hay un reembolso pendiente para esta orden.', 409);
  }

  const amountArs = input.amountArs ?? order.totalAmountArs;

  if (!Number.isInteger(amountArs) || amountArs <= 0 || amountArs > order.totalAmountArs) {
    throw new AppError('El monto del reembolso no es válido.', 422);
  }

  const refundType = amountArs === order.totalAmountArs ? 'FULL' : 'PARTIAL';

  if (refundType === 'PARTIAL' && ['completed', 'payout_pending'].includes(order.status)) {
    throw new AppError(
      'Para reembolsos parciales después de completar la orden, abrí una disputa.',
      409
    );
  }

  let taloPayment;

  try {
    taloPayment = await createTaloRefund(
      payment.providerPaymentId,
      refundType === 'FULL' ? { type: 'FULL' } : { type: 'PARTIAL', amountArs }
    );
  } catch (error) {
    logger.error('No se pudo crear el reembolso administrativo en Talo', {
      orderId,
      error: error instanceof Error ? error.message : String(error),
    });
    throw new AppError('No pudimos iniciar el reembolso. Intentá nuevamente.', 503);
  }

  const taloRefund = taloPayment.refunds?.[taloPayment.refunds.length - 1];

  if (!taloRefund) {
    throw new AppError('El proveedor no devolvió el reembolso creado.', 503);
  }

  const refund = await sequelize.transaction(async (transaction) => {
    const lockedOrder = await Order.findByPk(orderId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!lockedOrder) {
      throw new AppError('No encontramos esa orden.', 404);
    }

    if (['refunded', 'cancelled', 'expired', 'paid_out', 'disputed'].includes(lockedOrder.status)) {
      throw new AppError('La orden cambió de estado. Actualizá la pantalla.', 409);
    }

    const created = await Refund.create(
      {
        orderId,
        paymentId: payment.id,
        providerRefundId: taloRefund.refund_id,
        refundType,
        amountArs,
        currency: 'ARS',
        status: taloRefund.refund_status,
        reason: input.reason,
        requestedBy: actorId,
      },
      { transaction }
    );

    if (refundType === 'FULL') {
      await lockedOrder.update({ status: 'refunded' }, { transaction });
    }

    await OrderEvent.create(
      {
        orderId,
        type: 'order_refunded',
        actorId,
        data: { amountArs, refundType, reason: input.reason },
      },
      { transaction }
    );

    return created;
  });

  if (refundType === 'FULL') {
    await voidPayoutForOrder(orderId, 'refund_pending', actorId, 'admin_refund');
  }

  await createNotification({
    userId: order.buyerId,
    type: 'order_refunded',
    title: 'Reembolso procesado',
    body:
      refundType === 'FULL'
        ? 'Se procesó el reembolso total de tu compra.'
        : `Se procesó un reembolso parcial de ${amountArs} ARS.`,
    data: { orderId, url: `/compras/${orderId}` },
  });

  await createNotification({
    userId: order.sellerId,
    type: 'order_refunded',
    title: 'Reembolso en una venta',
    body: `Se procesó un reembolso de ${amountArs} ARS en la venta "${order.listingTitleSnapshot}".`,
    data: { orderId, url: `/ventas/${orderId}` },
  });

  await recordAudit({
    actorId,
    action: 'order.refunded',
    entityType: 'order',
    entityId: orderId,
    summary: `Reembolsó ${amountArs} ARS de la orden ${order.listingTitleSnapshot}.`,
    data: { amountArs, refundType, reason: input.reason, refundId: refund.id },
    ip: context.ip,
    userAgent: context.userAgent,
  });

  return { orderId, refundId: refund.id, amountArs, refundType };
}

export async function broadcastAdminNotification(
  actorId: string,
  input: BroadcastNotificationInput,
  context: { ip?: string | null; userAgent?: string | null }
): Promise<{ recipients: number; notificationsCreated: number; audience: string }> {
  const where: WhereOptions = {
    isDeleted: false,
    isSuspended: false,
    ...(input.audience === 'role' ? { role: input.role } : {}),
    ...(input.audience === 'buyers'
      ? { id: { [Op.in]: sequelize.literal('(SELECT DISTINCT buyer_id FROM orders)') } }
      : {}),
    ...(input.audience === 'sellers'
      ? {
          id: {
            [Op.in]: sequelize.literal(
              '(SELECT DISTINCT seller_id FROM listings WHERE is_deleted = false)'
            ),
          },
        }
      : {}),
  };

  const recipients = await User.findAll({
    where,
    attributes: ['id'],
    limit: 5000,
  });

  if (recipients.length === 0) {
    return { recipients: 0, notificationsCreated: 0, audience: input.audience };
  }

  const data = {
    url: input.url ?? '/notificaciones',
    audience: input.audience,
    role: input.role ?? null,
    source: 'admin_broadcast',
  };
  let notificationsCreated = 0;

  for (const batch of chunk(recipients, 500)) {
    const created = await Notification.bulkCreate(
      batch.map((user) => ({
        userId: user.id,
        type: 'admin_broadcast',
        title: input.title,
        body: input.body,
        data,
      }))
    );
    notificationsCreated += created.length;
  }

  void (async () => {
    for (const batch of chunk(recipients, 50)) {
      await Promise.all(
        batch.map((user) =>
          sendPushToUser(user.id, {
            title: input.title,
            body: input.body,
            url: input.url ?? '/notificaciones',
            tag: 'admin_broadcast',
          })
        )
      );
    }
  })();

  await recordAudit({
    actorId,
    action: 'notifications.broadcast',
    entityType: 'notification',
    entityId: null,
    summary: `Envió un aviso masivo a ${recipients.length} cuenta(s).`,
    data: {
      audience: input.audience,
      role: input.role ?? null,
      title: input.title,
      recipients: recipients.length,
    },
    ip: context.ip,
    userAgent: context.userAgent,
  });

  return { recipients: recipients.length, notificationsCreated, audience: input.audience };
}
