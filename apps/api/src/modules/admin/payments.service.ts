import type { Includeable } from 'sequelize';
import {
  DISPUTE_STATUS_LABELS,
  ORDER_EVENT_LABELS,
  PAYOUT_BLOCK_REASON_LABELS,
  PAYOUT_EVENT_LABELS,
  type DisputeStatus,
  type PayoutBlockReason,
} from '@revia/shared';
import { decryptString } from '../../utils/encryption.js';
import { AppError } from '../../errors/appError.js';
import { createNotification } from '../notifications/notifications.service.js';
import { Dispute } from '../disputes/dispute.model.js';
import { DisputeEvent } from '../disputes/disputeEvent.model.js';
import { Order } from '../orders/order.model.js';
import { OrderEvent } from '../orders/orderEvent.model.js';
import { Payment } from '../payments/payment.model.js';
import { Refund } from '../payments/refund.model.js';
import {
  ensurePayoutsForCompletedOrders,
  markPayoutPaid,
  markPayoutProcessing,
} from '../payouts/payoutRecords.service.js';
import { Payout } from '../payouts/payout.model.js';
import { PayoutAccount } from '../payouts/payoutAccount.model.js';
import { PayoutEvent } from '../payouts/payoutEvent.model.js';
import { maskPayoutAccount } from '../payouts/payouts.service.js';
import { User } from '../users/user.model.js';
import { recordAudit } from './audit.service.js';
import type { AdminPaymentsQuery, ConfirmPaymentInput, RetryPaymentInput } from './admin.schema.js';

export type PaymentTab = 'ready' | 'processing' | 'attention' | 'no_pay' | 'paid' | 'all';
export type PaymentSeverity = 'green' | 'yellow' | 'red' | 'blue' | 'gray';
export type OperationalStatus =
  | 'sin_pago'
  | 'pago_en_revision'
  | 'en_custodia'
  | 'ventana_reclamo'
  | 'preparando_pago'
  | 'listo_para_pagar'
  | 'pago_en_proceso'
  | 'requiere_accion'
  | 'pago_fallido'
  | 'no_pagar'
  | 'pagado'
  | 'reembolsado'
  | 'cerrado';

export type PaymentAction =
  'start_payment' | 'confirm_payment' | 'retry_payment' | 'notify_seller' | 'open_case' | 'none';

export interface PaymentPerson {
  id: string;
  email: string;
  fullName: string;
  role: string;
}

export interface PaymentAccount {
  method: string;
  accountMasked: string;
  accountFull?: string;
  holderName: string;
  holderMatchesKyc: boolean;
  status: string;
}

export interface PaymentBlockReason {
  code: string;
  label: string;
}

export interface PaymentAmounts {
  itemPriceArs: number;
  midpointFeeArs: number;
  tasaAmountArs: number;
  totalAmountArs: number;
  sellerPayoutArs: number;
  refundedAmountArs: number;
}

export interface PaymentListItem {
  orderId: string;
  listingTitle: string;
  orderStatus: string;
  operationalStatus: OperationalStatus;
  operationalLabel: string;
  explanation: string;
  severity: PaymentSeverity;
  tab: Exclude<PaymentTab, 'all'>;
  primaryAction: PaymentAction;
  blockReasons: PaymentBlockReason[];
  buyer: PaymentPerson | null;
  seller: PaymentPerson | null;
  account: PaymentAccount | null;
  amounts: PaymentAmounts;
  paymentStatus: string | null;
  payoutId: string | null;
  payoutStatus: string | null;
  disputeId: string | null;
  disputeStatus: string | null;
  refundStatus: string | null;
  createdAt: Date;
  completedAt: Date | null;
  claimWindowEndsAt: Date | null;
  slaDueAt: Date | null;
  slaState: 'none' | 'ok' | 'due_soon' | 'overdue';
  paidAt: Date | null;
}

export interface PaymentTimelineEntry {
  id: string;
  source: 'order' | 'payout' | 'dispute' | 'refund';
  type: string;
  label: string;
  actor: PaymentPerson | null;
  data: Record<string, unknown>;
  createdAt: Date;
}

export interface PaymentPermissions {
  canStartPayment: boolean;
  canConfirmPayment: boolean;
  canRetryPayment: boolean;
  canNotifySeller: boolean;
  canRefund: boolean;
  canResolveDispute: boolean;
}

export interface PaymentDetail extends PaymentListItem {
  payment: {
    status: string;
    amountArs: number;
    createdAt: Date;
    paidAt: Date | null;
    expiresAt: Date | null;
  } | null;
  payout: {
    id: string;
    status: string;
    amountArs: number;
    blockReason: string | null;
    blockReasonLabel: string | null;
    operationId: string | null;
    receiptUrl: string | null;
    slaDueAt: Date;
    paidAt: Date | null;
    failedAt: Date | null;
    failureReason: string | null;
    createdAt: Date;
  } | null;
  dispute: {
    id: string;
    status: string;
    statusLabel: string;
    reason: string;
    description: string;
    resolutionNotes: string | null;
    createdAt: Date;
    resolvedAt: Date | null;
    slaDueAt: Date;
  } | null;
  refunds: {
    id: string;
    refundType: string;
    amountArs: number;
    status: string;
    reason: string | null;
    createdAt: Date;
  }[];
  permissions: PaymentPermissions;
  timeline: PaymentTimelineEntry[];
}

const operationalLabels: Record<OperationalStatus, string> = {
  sin_pago: 'Esperando pago del comprador',
  pago_en_revision: 'Pago en revisión',
  en_custodia: 'En custodia, esperando entrega',
  ventana_reclamo: 'Entregado, ventana de reclamo',
  preparando_pago: 'Preparando pago',
  listo_para_pagar: 'Listo para pagar',
  pago_en_proceso: 'Pago en proceso',
  requiere_accion: 'Falta algo para pagar',
  pago_fallido: 'Pago fallido',
  no_pagar: 'No pagar',
  pagado: 'Pagado al vendedor',
  reembolsado: 'Reembolsado al comprador',
  cerrado: 'Cancelado o vencido',
};

const explanationByStatus: Record<OperationalStatus, string> = {
  sin_pago: 'El comprador todavía no pagó. No hay nada que transferir.',
  pago_en_revision: 'El pago del comprador está en revisión. Esperá la conciliación.',
  en_custodia: 'El comprador ya pagó. El dinero está en custodia hasta la entrega.',
  ventana_reclamo: 'El producto fue entregado. La ventana de reclamo de 48 h todavía está abierta.',
  preparando_pago: 'La ventana de 48 h ya terminó. El pago se está preparando.',
  listo_para_pagar: 'La ventana de 48 h ya terminó. Podés transferirle al vendedor.',
  pago_en_proceso: 'La transferencia ya fue iniciada. Confirmala cuando la hayas hecho.',
  requiere_accion: 'La ventana de 48 h ya terminó, pero falta un dato del vendedor.',
  pago_fallido: 'La transferencia falló. Revisá el motivo y reintentá.',
  no_pagar: 'No transfieras: hay una disputa o un reembolso en curso.',
  pagado: 'La transferencia al vendedor ya fue realizada.',
  reembolsado: 'El dinero fue devuelto al comprador.',
  cerrado: 'La venta se cerró sin transferencia al vendedor.',
};

const severityByStatus: Record<OperationalStatus, PaymentSeverity> = {
  sin_pago: 'gray',
  pago_en_revision: 'yellow',
  en_custodia: 'gray',
  ventana_reclamo: 'blue',
  preparando_pago: 'blue',
  listo_para_pagar: 'green',
  pago_en_proceso: 'blue',
  requiere_accion: 'yellow',
  pago_fallido: 'yellow',
  no_pagar: 'red',
  pagado: 'gray',
  reembolsado: 'gray',
  cerrado: 'gray',
};

const yellowBlockReasons = new Set<PayoutBlockReason>([
  'kyc_not_approved',
  'payout_account_missing',
  'payout_account_pending_review',
  'holder_mismatch',
  'seller_unavailable',
]);

const disputeEventLabels: Record<string, string> = {
  opened: 'Disputa abierta',
  message: 'Mensaje en la disputa',
  evidence: 'Evidencia agregada',
  seller_offer: 'Oferta del vendedor',
  resolved_refund: 'Disputa resuelta con reembolso',
  resolved_coupon: 'Disputa resuelta con cupón',
  resolved_rejected: 'Disputa rechazada',
};

const userAttributes = ['id', 'email', 'fullName', 'role'];

type PaymentRelations = Order & {
  buyer?: User | null;
  seller?: User | null;
  payment?: Payment | null;
  payout?:
    | (Payout & {
        account?: PayoutAccount | null;
        events?: (PayoutEvent & { actor?: User | null })[];
      })
    | null;
  dispute?: (Dispute & { events?: (DisputeEvent & { actor?: User | null })[] }) | null;
  refunds?: (Refund & { requester?: User | null })[];
  events?: (OrderEvent & { actor?: User | null })[];
};

const paymentListIncludes: Includeable[] = [
  { model: User, as: 'buyer', attributes: userAttributes, required: false },
  { model: User, as: 'seller', attributes: userAttributes, required: false },
  { model: Payment, as: 'payment', required: false },
  {
    model: Payout,
    as: 'payout',
    required: false,
    include: [{ model: PayoutAccount, as: 'account', required: false }],
  },
  {
    model: Dispute,
    as: 'dispute',
    required: false,
    attributes: ['id', 'status', 'reason', 'createdAt'],
  },
  {
    model: Refund,
    as: 'refunds',
    required: false,
    separate: true,
    order: [['createdAt', 'DESC']],
  },
];

const paymentDetailIncludes: Includeable[] = [
  { model: User, as: 'buyer', attributes: userAttributes, required: false },
  { model: User, as: 'seller', attributes: userAttributes, required: false },
  { model: Payment, as: 'payment', required: false },
  {
    model: Payout,
    as: 'payout',
    required: false,
    include: [
      { model: PayoutAccount, as: 'account', required: false },
      {
        model: PayoutEvent,
        as: 'events',
        required: false,
        separate: true,
        order: [['createdAt', 'ASC']],
        include: [{ model: User, as: 'actor', attributes: userAttributes, required: false }],
      },
    ],
  },
  {
    model: Dispute,
    as: 'dispute',
    required: false,
    include: [
      {
        model: DisputeEvent,
        as: 'events',
        required: false,
        separate: true,
        order: [['createdAt', 'ASC']],
        include: [{ model: User, as: 'actor', attributes: userAttributes, required: false }],
      },
    ],
  },
  {
    model: Refund,
    as: 'refunds',
    required: false,
    include: [{ model: User, as: 'requester', attributes: userAttributes, required: false }],
  },
  {
    model: OrderEvent,
    as: 'events',
    required: false,
    separate: true,
    order: [['createdAt', 'ASC']],
    include: [{ model: User, as: 'actor', attributes: userAttributes, required: false }],
  },
];

function toPerson(user: User | null | undefined): PaymentPerson | null {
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

function toAccount(
  account: PayoutAccount | null | undefined,
  revealFull: boolean
): PaymentAccount | null {
  if (!account) {
    return null;
  }

  try {
    const raw = decryptString(account.accountEncrypted);

    return {
      method: account.method,
      accountMasked: maskPayoutAccount(account.method, raw),
      ...(revealFull ? { accountFull: raw } : {}),
      holderName: account.holderName,
      holderMatchesKyc: account.holderMatchesKyc,
      status: account.status,
    };
  } catch {
    return null;
  }
}

function tabFor(status: OperationalStatus): Exclude<PaymentTab, 'all'> {
  switch (status) {
    case 'listo_para_pagar':
      return 'ready';
    case 'pago_en_proceso':
    case 'preparando_pago':
      return 'processing';
    case 'requiere_accion':
    case 'pago_fallido':
    case 'pago_en_revision':
      return 'attention';
    case 'no_pagar':
      return 'no_pay';
    case 'pagado':
    case 'reembolsado':
    case 'cerrado':
      return 'paid';
    default:
      return 'processing';
  }
}

function slaState(
  slaDueAt: Date | null,
  paidAt: Date | null
): 'none' | 'ok' | 'due_soon' | 'overdue' {
  if (!slaDueAt || paidAt) {
    return 'none';
  }

  const diff = slaDueAt.getTime() - Date.now();

  if (diff < 0) {
    return 'overdue';
  }

  if (diff < 24 * 60 * 60 * 1000) {
    return 'due_soon';
  }

  return 'ok';
}

function primaryActionFor(
  status: OperationalStatus,
  role: string,
  blockReason: string | null,
  disputeActive: boolean,
  refundPending: boolean
): PaymentAction {
  const isFinance = role === 'admin' || role === 'finance';
  const isSupport = role === 'admin' || role === 'support';

  if (status === 'listo_para_pagar') {
    return isFinance ? 'start_payment' : 'none';
  }

  if (status === 'pago_en_proceso') {
    return isFinance ? 'confirm_payment' : 'none';
  }

  if (status === 'pago_fallido') {
    return isFinance ? 'retry_payment' : 'none';
  }

  if (status === 'requiere_accion') {
    if (isFinance && blockReason && yellowBlockReasons.has(blockReason as PayoutBlockReason)) {
      return 'notify_seller';
    }
    return 'none';
  }

  if (status === 'no_pagar' && (disputeActive || refundPending) && (isFinance || isSupport)) {
    return 'open_case';
  }

  return 'none';
}

function buildOperationalState(
  order: PaymentRelations,
  role: string
): {
  status: OperationalStatus;
  severity: PaymentSeverity;
  tab: Exclude<PaymentTab, 'all'>;
  primaryAction: PaymentAction;
  explanation: string;
  blockReasons: PaymentBlockReason[];
  disputeActive: boolean;
  refundPending: boolean;
} {
  const payout = order.payout ?? null;
  const dispute = order.dispute ?? null;
  const refunds = order.refunds ?? [];
  const disputeActive = Boolean(dispute && ['open', 'under_review'].includes(dispute.status));
  const refundPending = refunds.some((refund) => refund.status === 'PENDING');
  const refundSucceeded = refunds.some((refund) => refund.status === 'SUCCESS');
  const blockReasons: PaymentBlockReason[] = [];
  const seen = new Set<string>();

  function addReason(code: string, label: string) {
    if (!seen.has(code)) {
      seen.add(code);
      blockReasons.push({ code, label });
    }
  }

  if (payout?.blockReason) {
    addReason(
      payout.blockReason,
      PAYOUT_BLOCK_REASON_LABELS[payout.blockReason as PayoutBlockReason] ?? payout.blockReason
    );
  }

  if (disputeActive) {
    addReason('dispute_open', 'Disputa abierta');
  }

  if (refundPending) {
    addReason('refund_pending', 'Reembolso en curso');
  }

  let status: OperationalStatus;

  if (refundPending) {
    status = 'no_pagar';
  } else if (order.status === 'refunded' || refundSucceeded) {
    status = 'reembolsado';
  } else if (disputeActive || order.status === 'disputed') {
    status = 'no_pagar';
  } else if (order.status === 'cancelled' || order.status === 'expired') {
    status = 'cerrado';
  } else if (payout?.status === 'paid' || order.status === 'paid_out') {
    status = 'pagado';
  } else if (payout?.status === 'processing' || order.status === 'payout_pending') {
    status = 'pago_en_proceso';
  } else if (payout?.status === 'failed') {
    status = 'pago_fallido';
  } else if (order.status === 'completed') {
    if (payout?.status === 'pending') {
      status = payout.blockReason ? 'requiere_accion' : 'listo_para_pagar';
    } else {
      status = 'preparando_pago';
    }
  } else if (order.status === 'delivered') {
    status =
      order.claimWindowEndsAt && order.claimWindowEndsAt.getTime() > Date.now()
        ? 'ventana_reclamo'
        : 'preparando_pago';
  } else if (order.status === 'payment_review') {
    status = 'pago_en_revision';
  } else if (order.status === 'pending_payment') {
    status = 'sin_pago';
  } else {
    status = 'en_custodia';
  }

  let explanation = explanationByStatus[status];

  if (status === 'requiere_accion' && blockReasons.length > 0) {
    explanation = `La ventana de 48 h ya terminó, pero falta: ${blockReasons
      .map((reason) => reason.label.replace(/\.$/, ''))
      .join(', ')}.`;
  }

  if (status === 'no_pagar' && blockReasons.length > 0) {
    explanation = `No transfieras: ${blockReasons
      .map((reason) => reason.label.replace(/\.$/, ''))
      .join(', ')}.`;
  }

  return {
    status,
    severity: severityByStatus[status],
    tab: tabFor(status),
    primaryAction: primaryActionFor(
      status,
      role,
      payout?.blockReason ?? null,
      disputeActive,
      refundPending
    ),
    explanation,
    blockReasons,
    disputeActive,
    refundPending,
  };
}

function toListItem(order: PaymentRelations, role: string): PaymentListItem {
  const state = buildOperationalState(order, role);
  const payout = order.payout ?? null;
  const dispute = order.dispute ?? null;
  const refunds = order.refunds ?? [];
  const revealFull = role === 'admin' || role === 'finance';

  return {
    orderId: order.id,
    listingTitle: order.listingTitleSnapshot,
    orderStatus: order.status,
    operationalStatus: state.status,
    operationalLabel: operationalLabels[state.status],
    explanation: state.explanation,
    severity: state.severity,
    tab: state.tab,
    primaryAction: state.primaryAction,
    blockReasons: state.blockReasons,
    buyer: toPerson(order.buyer),
    seller: toPerson(order.seller),
    account: toAccount(payout?.account, revealFull),
    amounts: {
      itemPriceArs: order.itemPriceArs,
      midpointFeeArs: order.midpointFeeArs,
      tasaAmountArs: order.tasaAmountArs,
      totalAmountArs: order.totalAmountArs,
      sellerPayoutArs: order.sellerPayoutArs,
      refundedAmountArs: refunds
        .filter((refund) => refund.status !== 'FAILED')
        .reduce((total, refund) => total + refund.amountArs, 0),
    },
    paymentStatus: order.payment?.status ?? null,
    payoutId: payout?.id ?? null,
    payoutStatus: payout?.status ?? null,
    disputeId: dispute?.id ?? null,
    disputeStatus: dispute?.status ?? null,
    refundStatus: refunds[0]?.status ?? null,
    createdAt: order.createdAt,
    completedAt: order.completedAt,
    claimWindowEndsAt: order.claimWindowEndsAt,
    slaDueAt: payout?.slaDueAt ?? null,
    slaState: slaState(payout?.slaDueAt ?? null, payout?.paidAt ?? null),
    paidAt: payout?.paidAt ?? null,
  };
}

function sortRows(rows: PaymentListItem[]): PaymentListItem[] {
  const priority: Record<PaymentSeverity, number> = {
    red: 0,
    yellow: 1,
    green: 2,
    blue: 3,
    gray: 4,
  };

  return rows.sort((a, b) => {
    if (a.severity !== b.severity) {
      return priority[a.severity] - priority[b.severity];
    }

    if (a.severity === 'green') {
      return (
        (a.completedAt?.getTime() ?? a.createdAt.getTime()) -
        (b.completedAt?.getTime() ?? b.createdAt.getTime())
      );
    }

    return b.createdAt.getTime() - a.createdAt.getTime();
  });
}

function matchesQuery(row: PaymentListItem, query: string | undefined): boolean {
  if (!query) {
    return true;
  }

  const needle = query.toLowerCase();

  return [
    row.orderId,
    row.listingTitle,
    row.buyer?.email ?? '',
    row.buyer?.fullName ?? '',
    row.seller?.email ?? '',
    row.seller?.fullName ?? '',
  ].some((value) => value.toLowerCase().includes(needle));
}

export async function listOperationalPayments(
  input: AdminPaymentsQuery,
  role: string
): Promise<{
  payments: PaymentListItem[];
  counts: Record<PaymentTab, number>;
  pagination: { page: number; limit: number; total: number };
}> {
  await ensurePayoutsForCompletedOrders();

  const orders = (await Order.findAll({
    include: paymentListIncludes,
    order: [['createdAt', 'DESC']],
  })) as PaymentRelations[];

  const rows = orders
    .map((order) => toListItem(order, role))
    .filter((row) => matchesQuery(row, input.q));
  const counts: Record<PaymentTab, number> = {
    ready: 0,
    processing: 0,
    attention: 0,
    no_pay: 0,
    paid: 0,
    all: rows.length,
  };

  for (const row of rows) {
    counts[row.tab] += 1;
  }

  const filtered = input.tab === 'all' ? rows : rows.filter((row) => row.tab === input.tab);
  const sorted = sortRows(filtered);
  const total = sorted.length;
  const offset = (input.page - 1) * input.limit;

  return {
    payments: sorted.slice(offset, offset + input.limit),
    counts,
    pagination: { page: input.page, limit: input.limit, total },
  };
}

function buildTimeline(order: PaymentRelations): PaymentTimelineEntry[] {
  const entries: PaymentTimelineEntry[] = [];
  const orderEvents = order.events ?? [];
  const payoutEvents = order.payout?.events ?? [];
  const disputeEvents = order.dispute?.events ?? [];
  const refunds = order.refunds ?? [];

  for (const event of orderEvents) {
    entries.push({
      id: event.id,
      source: 'order',
      type: event.type,
      label: ORDER_EVENT_LABELS[event.type] ?? event.type,
      actor: toPerson(event.actor),
      data: event.data,
      createdAt: event.createdAt,
    });
  }

  for (const event of payoutEvents) {
    entries.push({
      id: event.id,
      source: 'payout',
      type: event.type,
      label: PAYOUT_EVENT_LABELS[event.type] ?? event.type,
      actor: toPerson(event.actor),
      data: event.data,
      createdAt: event.createdAt,
    });
  }

  for (const event of disputeEvents) {
    entries.push({
      id: event.id,
      source: 'dispute',
      type: event.type,
      label: disputeEventLabels[event.type] ?? 'Actualización de la disputa',
      actor: toPerson(event.actor),
      data: event.data,
      createdAt: event.createdAt,
    });
  }

  for (const refund of refunds) {
    entries.push({
      id: refund.id,
      source: 'refund',
      type: 'refund_created',
      label:
        refund.status === 'SUCCESS'
          ? 'Reembolso confirmado'
          : refund.status === 'FAILED'
            ? 'Reembolso fallido'
            : 'Reembolso iniciado',
      actor: toPerson(refund.requester),
      data: { amountArs: refund.amountArs, status: refund.status, refundType: refund.refundType },
      createdAt: refund.createdAt,
    });
  }

  return entries.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
}

function permissionsFor(
  order: PaymentRelations,
  status: OperationalStatus,
  role: string
): PaymentPermissions {
  const isFinance = role === 'admin' || role === 'finance';
  const isSupport = role === 'admin' || role === 'support';
  const payout = order.payout ?? null;
  const dispute = order.dispute ?? null;
  const disputeActive = Boolean(dispute && ['open', 'under_review'].includes(dispute.status));
  const refundPending = (order.refunds ?? []).some((refund) => refund.status === 'PENDING');

  return {
    canStartPayment: isFinance && status === 'listo_para_pagar' && payout?.status === 'pending',
    canConfirmPayment: isFinance && status === 'pago_en_proceso' && payout?.status === 'processing',
    canRetryPayment: isFinance && status === 'pago_fallido',
    canNotifySeller:
      isFinance &&
      status === 'requiere_accion' &&
      Boolean(
        payout?.blockReason && yellowBlockReasons.has(payout.blockReason as PayoutBlockReason)
      ),
    canRefund:
      isFinance &&
      Boolean(order.payment?.status === 'SUCCESS') &&
      !disputeActive &&
      !refundPending &&
      !['refunded', 'cancelled', 'expired', 'paid_out', 'disputed'].includes(order.status),
    canResolveDispute: isSupport && disputeActive,
  };
}

export async function getOperationalPayment(orderId: string, role: string): Promise<PaymentDetail> {
  const order = (await Order.findByPk(orderId, {
    include: paymentDetailIncludes,
  })) as PaymentRelations | null;

  if (!order) {
    throw new AppError('No encontramos ese pago.', 404);
  }

  const base = toListItem(order, role);
  const payout = order.payout ?? null;
  const dispute = order.dispute ?? null;

  return {
    ...base,
    payment: order.payment
      ? {
          status: order.payment.status,
          amountArs: order.payment.amountArs,
          createdAt: order.payment.createdAt,
          paidAt: order.payment.paidAt,
          expiresAt: order.payment.expiresAt,
        }
      : null,
    payout: payout
      ? {
          id: payout.id,
          status: payout.status,
          amountArs: payout.amountArs,
          blockReason: payout.blockReason,
          blockReasonLabel: payout.blockReason
            ? (PAYOUT_BLOCK_REASON_LABELS[payout.blockReason as PayoutBlockReason] ??
              payout.blockReason)
            : null,
          operationId: payout.operationId,
          receiptUrl: payout.receiptUrl,
          slaDueAt: payout.slaDueAt,
          paidAt: payout.paidAt,
          failedAt: payout.failedAt,
          failureReason: payout.failureReason,
          createdAt: payout.createdAt,
        }
      : null,
    dispute: dispute
      ? {
          id: dispute.id,
          status: dispute.status,
          statusLabel: DISPUTE_STATUS_LABELS[dispute.status as DisputeStatus] ?? dispute.status,
          reason: dispute.reason,
          description: dispute.description,
          resolutionNotes: dispute.resolutionNotes,
          createdAt: dispute.createdAt,
          resolvedAt: dispute.resolvedAt,
          slaDueAt: dispute.slaDueAt,
        }
      : null,
    refunds: (order.refunds ?? []).map((refund) => ({
      id: refund.id,
      refundType: refund.refundType,
      amountArs: refund.amountArs,
      status: refund.status,
      reason: refund.reason,
      createdAt: refund.createdAt,
    })),
    permissions: permissionsFor(order, base.operationalStatus, role),
    timeline: buildTimeline(order),
  };
}

async function payoutForOrder(orderId: string): Promise<Payout> {
  const payout = await Payout.findOne({ where: { orderId } });

  if (!payout) {
    throw new AppError('Esta venta todavía no tiene un payout.', 409);
  }

  return payout;
}

export async function startAdminPayment(
  actorId: string,
  orderId: string,
  context: { ip?: string | null; userAgent?: string | null }
): Promise<{ message: string }> {
  const payout = await payoutForOrder(orderId);
  await markPayoutProcessing(actorId, payout.id);

  await recordAudit({
    actorId,
    action: 'payment.started',
    entityType: 'order',
    entityId: orderId,
    summary: `Inició el pago de la orden ${orderId}.`,
    data: { payoutId: payout.id, amountArs: payout.amountArs },
    ip: context.ip,
    userAgent: context.userAgent,
  });

  return { message: 'Pago iniciado. Ahora confirmá la transferencia cuando la hayas hecho.' };
}

export async function confirmAdminPayment(
  actorId: string,
  orderId: string,
  input: ConfirmPaymentInput,
  context: { ip?: string | null; userAgent?: string | null }
): Promise<{ message: string }> {
  const payout = await payoutForOrder(orderId);
  await markPayoutPaid(actorId, payout.id, input);

  await recordAudit({
    actorId,
    action: 'payment.confirmed',
    entityType: 'order',
    entityId: orderId,
    summary: `Confirmó la transferencia de la orden ${orderId}.`,
    data: { payoutId: payout.id, amountArs: payout.amountArs, operationId: input.operationId },
    ip: context.ip,
    userAgent: context.userAgent,
  });

  return { message: 'Transferencia confirmada. El vendedor ya puede ver el comprobante.' };
}

export async function retryAdminPayment(
  actorId: string,
  orderId: string,
  input: RetryPaymentInput,
  context: { ip?: string | null; userAgent?: string | null }
): Promise<{ message: string }> {
  const payout = await payoutForOrder(orderId);
  await markPayoutProcessing(actorId, payout.id);

  await recordAudit({
    actorId,
    action: 'payment.retried',
    entityType: 'order',
    entityId: orderId,
    summary: `Reintentó el pago de la orden ${orderId}.`,
    data: { payoutId: payout.id, reason: input.reason },
    ip: context.ip,
    userAgent: context.userAgent,
  });

  return { message: 'Pago reintentado. Ya quedó en proceso.' };
}

function sellerMessageFor(reason: string): { title: string; body: string; url: string } | null {
  if (reason === 'kyc_not_approved') {
    return {
      title: 'Falta tu verificación',
      body: 'Para cobrar esta venta necesitás completar la Verificación de REVIA.',
      url: '/verificacion',
    };
  }

  if (reason === 'payout_account_missing' || reason === 'payout_account_pending_review') {
    return {
      title: 'Revisá tu cuenta de cobro',
      body: 'Necesitamos tu cuenta de cobro para transferirte el dinero.',
      url: '/cobros',
    };
  }

  if (reason === 'holder_mismatch') {
    return {
      title: 'Revisá el titular de tu cuenta',
      body: 'El titular de tu cuenta de cobro no coincide con tu identidad verificada.',
      url: '/cobros',
    };
  }

  if (reason === 'seller_unavailable') {
    return {
      title: 'No pudimos procesar tu pago',
      body: 'Tu cuenta no está disponible para recibir el pago. Escribinos a soporte.',
      url: '/configuracion',
    };
  }

  return null;
}

export async function notifySellerAboutPayment(
  actorId: string,
  orderId: string,
  context: { ip?: string | null; userAgent?: string | null }
): Promise<{ message: string }> {
  const order = await Order.findByPk(orderId, {
    include: [{ model: Payout, as: 'payout', required: false }],
  });
  const payout = (order as PaymentRelations | null)?.payout ?? null;

  if (!order || !payout) {
    throw new AppError('No encontramos ese pago.', 404);
  }

  if (!payout.blockReason || !yellowBlockReasons.has(payout.blockReason as PayoutBlockReason)) {
    throw new AppError('Este pago no requiere avisarle al vendedor.', 409);
  }

  const content = sellerMessageFor(payout.blockReason);

  if (!content) {
    throw new AppError('No hay un mensaje disponible para este bloqueo.', 409);
  }

  await createNotification({
    userId: order.sellerId,
    type: 'payment_action_required',
    title: content.title,
    body: content.body,
    data: { orderId, payoutId: payout.id, url: content.url },
  });

  await recordAudit({
    actorId,
    action: 'payment.seller_notified',
    entityType: 'order',
    entityId: orderId,
    summary: `Avisó al vendedor sobre un dato pendiente para cobrar la orden ${orderId}.`,
    data: { payoutId: payout.id, reason: payout.blockReason },
    ip: context.ip,
    userAgent: context.userAgent,
  });

  return { message: 'Le avisamos al vendedor qué tiene que completar.' };
}
