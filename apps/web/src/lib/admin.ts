import { apiFetch } from './api';
import type { Dispute } from './disputes';

export interface AdminUser {
  id: string;
  email: string;
  fullName: string;
  role: string;
  emailVerified: boolean;
  kycStatus: string;
  isSuspended: boolean;
  sellerVerified: boolean;
  onboardingCompleted: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface AdminUserDetail extends AdminUser {
  kyc: {
    status: string;
    providerStatus: string | null;
    reason: string | null;
    updatedAt: string;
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
    createdAt: string;
    role: 'buyer' | 'seller';
  }[];
}

export interface AdminKycUser {
  userId: string;
  email: string;
  fullName: string;
  role: string;
  kycStatus: string;
  latestStatus: string | null;
  providerStatus: string | null;
  reason: string | null;
  updatedAt: string | null;
}

export interface AdminOrderUser {
  id: string;
  email: string;
  fullName: string;
  role: string;
}

export interface AdminOrder {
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
  createdAt: string;
  paidAt: string | null;
  deliveredAt: string | null;
  completedAt: string | null;
  disputeStatus: string | null;
}

export interface AdminOrderDetail extends AdminOrder {
  payment: {
    status: string;
    amountArs: number;
    createdAt: string;
    paidAt: string | null;
  } | null;
  refunds: {
    id: string;
    refundType: string;
    amountArs: number;
    status: string;
    reason: string | null;
    createdAt: string;
  }[];
  payout: {
    id: string;
    status: string;
    amountArs: number;
    blockReason: string | null;
    paidAt: string | null;
  } | null;
  dispute: {
    id: string;
    status: string;
    reason: string;
    createdAt: string;
  } | null;
  events: {
    id: string;
    type: string;
    actor: AdminOrderUser | null;
    data: Record<string, unknown>;
    createdAt: string;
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

export interface AdminDeletedListing {
  id: string;
  listingId: string;
  title: string;
  priceArs: number;
  reasonCode: string;
  reasonLabel: string;
  reasonNote: string | null;
  createdAt: string;
  seller: { id: string; fullName: string; email: string } | null;
  category: { id: string; name: string } | null;
}

export interface AdminDeletedListingsResponse {
  deletions: AdminDeletedListing[];
  summary: {
    total: number;
    totalAmountArs: number;
    byReason: Record<string, number>;
    byReasonAmountArs: Record<string, number>;
  };
  pagination: Pagination;
}

export interface AdminAuditLog {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  summary: string;
  data: Record<string, unknown>;
  actor: {
    id: string;
    email: string;
    fullName: string;
    role: string;
  } | null;
  ip: string | null;
  userAgent: string | null;
  createdAt: string;
}

export interface AdminConfigRow {
  key: string;
  value: number;
  updatedAt: string | null;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
}

function queryString(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') {
      search.set(key, String(value));
    }
  }

  const result = search.toString();
  return result ? `?${result}` : '';
}

export function getAdminMetrics(): Promise<{ metrics: AdminMetrics }> {
  return apiFetch('/admin/metrics');
}

export function getAdminDeletedListings(params: {
  reasonCode?: string;
  page?: number;
  limit?: number;
}): Promise<AdminDeletedListingsResponse> {
  return apiFetch(`/admin/listings/deleted${queryString(params)}`);
}

export function getAdminUsers(params: {
  q?: string;
  role?: string;
  status?: string;
  kycStatus?: string;
  page?: number;
  limit?: number;
}): Promise<{ users: AdminUser[]; pagination: Pagination }> {
  return apiFetch(`/admin/users${queryString(params)}`);
}

export function getAdminUser(id: string): Promise<{ user: AdminUserDetail }> {
  return apiFetch(`/admin/users/${id}`);
}

export function updateAdminUser(
  id: string,
  input: { isSuspended?: boolean; role?: string; reason?: string }
): Promise<{ user: AdminUser; message: string }> {
  return apiFetch(`/admin/users/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function getAdminKyc(params: {
  q?: string;
  status?: string;
  page?: number;
  limit?: number;
}): Promise<{ users: AdminKycUser[]; pagination: Pagination }> {
  return apiFetch(`/admin/kyc${queryString(params)}`);
}

export function reviewAdminKyc(
  userId: string,
  input: { status: 'approved' | 'rejected'; reason?: string }
): Promise<{ userId: string; kycStatus: string; message: string }> {
  return apiFetch(`/admin/kyc/${userId}/review`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function getAdminOrders(params: {
  q?: string;
  status?: string;
  page?: number;
  limit?: number;
}): Promise<{ orders: AdminOrder[]; pagination: Pagination }> {
  return apiFetch(`/admin/orders${queryString(params)}`);
}

export function getAdminOrder(id: string): Promise<{ order: AdminOrderDetail }> {
  return apiFetch(`/admin/orders/${id}`);
}

export function refundAdminOrder(
  id: string,
  input: { amountArs?: number; reason: string }
): Promise<{
  orderId: string;
  refundId: string;
  amountArs: number;
  refundType: string;
  message: string;
}> {
  return apiFetch(`/admin/orders/${id}/refund`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function getAdminConfig(): Promise<{
  readOnly: boolean;
  values: Record<string, number>;
  rows: AdminConfigRow[];
}> {
  return apiFetch('/config');
}

export function broadcastAdminNotification(input: {
  audience: 'all' | 'buyers' | 'sellers' | 'role';
  role?: string;
  title: string;
  body: string;
  url?: string;
}): Promise<{ recipients: number; notificationsCreated: number; message: string }> {
  return apiFetch('/admin/notifications/broadcast', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function getAdminAuditLogs(params: {
  q?: string;
  action?: string;
  entityType?: string;
  actorId?: string;
  page?: number;
  limit?: number;
}): Promise<{ logs: AdminAuditLog[]; pagination: Pagination }> {
  return apiFetch(`/admin/audit-logs${queryString(params)}`);
}
export type PaymentTab = 'ready' | 'processing' | 'attention' | 'no_pay' | 'paid' | 'all';
export type PaymentSeverity = 'green' | 'yellow' | 'red' | 'blue' | 'gray';
export type PaymentAction =
  'start_payment' | 'confirm_payment' | 'retry_payment' | 'notify_seller' | 'open_case' | 'none';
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

export interface AdminPayment {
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
  createdAt: string;
  completedAt: string | null;
  claimWindowEndsAt: string | null;
  slaDueAt: string | null;
  slaState: 'none' | 'ok' | 'due_soon' | 'overdue';
  paidAt: string | null;
}

export interface PaymentTimelineEntry {
  id: string;
  source: 'order' | 'payout' | 'dispute' | 'refund';
  type: string;
  label: string;
  actor: PaymentPerson | null;
  data: Record<string, unknown>;
  createdAt: string;
}

export interface PaymentPermissions {
  canStartPayment: boolean;
  canConfirmPayment: boolean;
  canRetryPayment: boolean;
  canNotifySeller: boolean;
  canRefund: boolean;
  canResolveDispute: boolean;
}

export interface AdminPaymentDetail extends AdminPayment {
  payment: {
    status: string;
    amountArs: number;
    createdAt: string;
    paidAt: string | null;
    expiresAt: string | null;
  } | null;
  payout: {
    id: string;
    status: string;
    amountArs: number;
    blockReason: string | null;
    blockReasonLabel: string | null;
    operationId: string | null;
    receiptUrl: string | null;
    slaDueAt: string;
    paidAt: string | null;
    failedAt: string | null;
    failureReason: string | null;
    createdAt: string;
  } | null;
  dispute: {
    id: string;
    status: string;
    statusLabel: string;
    reason: string;
    description: string;
    resolutionNotes: string | null;
    createdAt: string;
    resolvedAt: string | null;
    slaDueAt: string;
  } | null;
  refunds: {
    id: string;
    refundType: string;
    amountArs: number;
    status: string;
    reason: string | null;
    createdAt: string;
  }[];
  permissions: PaymentPermissions;
  timeline: PaymentTimelineEntry[];
}

export function getAdminPayments(params: {
  tab?: PaymentTab;
  q?: string;
  page?: number;
  limit?: number;
}): Promise<{
  payments: AdminPayment[];
  counts: Record<PaymentTab, number>;
  pagination: Pagination;
}> {
  return apiFetch(`/admin/payments${queryString(params)}`);
}

export function getAdminPayment(orderId: string): Promise<{ payment: AdminPaymentDetail }> {
  return apiFetch(`/admin/payments/${orderId}`);
}

export function startAdminPayment(orderId: string): Promise<{ message: string }> {
  return apiFetch(`/admin/payments/${orderId}/start`, { method: 'POST' });
}

export function confirmAdminPayment(
  orderId: string,
  input: { operationId: string; receiptUrl?: string; note?: string }
): Promise<{ message: string }> {
  return apiFetch(`/admin/payments/${orderId}/confirm`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function retryAdminPayment(
  orderId: string,
  input: { reason: string }
): Promise<{ message: string }> {
  return apiFetch(`/admin/payments/${orderId}/retry`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function notifyPaymentSeller(orderId: string): Promise<{ message: string }> {
  return apiFetch(`/admin/payments/${orderId}/notify-seller`, { method: 'POST' });
}

export function startAdminDisputeMediation(
  disputeId: string,
  input: { notes?: string } = {}
): Promise<{ dispute: Dispute }> {
  return apiFetch(`/admin/disputes/${disputeId}/mediate`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function resolveAdminDispute(
  disputeId: string,
  input: {
    resolution: 'refund_money' | 'refund_coupon' | 'reject';
    notes?: string;
    amountArs?: number;
  }
): Promise<{ message?: string }> {
  return apiFetch(`/admin/disputes/${disputeId}/resolve`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}
export interface AdminDisputeProfile {
  id: string;
  email: string;
  fullName: string;
  role: string;
  avatarUrl: string | null;
  kycStatus: string;
  createdAt: string;
}

export interface AdminPrivateDisputeMessage {
  id: string;
  body: string;
  senderRole: string;
  senderName: string | null;
  createdAt: string;
}

export interface AdminDisputeDetail {
  dispute: Dispute;
  buyer: AdminDisputeProfile;
  seller: AdminDisputeProfile;
  threads: {
    buyer: AdminPrivateDisputeMessage[];
    seller: AdminPrivateDisputeMessage[];
  };
}

export function getAdminDispute(disputeId: string): Promise<AdminDisputeDetail> {
  return apiFetch(`/admin/disputes/${disputeId}`);
}

export function sendAdminPrivateMessage(
  disputeId: string,
  party: 'buyer' | 'seller',
  body: string
): Promise<{ message: AdminPrivateDisputeMessage }> {
  return apiFetch(`/admin/disputes/${disputeId}/private-messages`, {
    method: 'POST',
    body: JSON.stringify({ party, body }),
  });
}
