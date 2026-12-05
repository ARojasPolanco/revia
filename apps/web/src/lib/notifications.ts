export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  body: string;
  data: Record<string, unknown>;
  readAt: string | null;
  createdAt: string;
}

export const NOTIFICATIONS_CHANGED_EVENT = 'revia:notifications-changed';

export function broadcastNotificationsChanged(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT));
  }
}

export function notificationHref(notification: NotificationItem): string {
  const conversationId = notification.data.conversationId;
  const listingId = notification.data.listingId;
  const orderId = notification.data.orderId;
  const role = notification.data.role;

  if (
    notification.type === 'payment_confirmed' &&
    role === 'seller' &&
    typeof orderId === 'string'
  ) {
    return `/ventas/${orderId}`;
  }

  if (
    (notification.type === 'new_message' || notification.type === 'payment_confirmed') &&
    typeof conversationId === 'string'
  ) {
    return `/chat/${conversationId}`;
  }

  if (notification.type.startsWith('offer_')) {
    return '/ofertas';
  }

  if (notification.type === 'listing_pending') {
    return '/admin/publicaciones';
  }

  if (notification.type.startsWith('listing_')) {
    return listingId ? '/mis-publicaciones' : '/mis-publicaciones';
  }

  if (notification.type.startsWith('payout_')) {
    return '/cobros';
  }

  if (notification.type.startsWith('dispute_')) {
    const disputeId = notification.data.disputeId;
    return typeof disputeId === 'string' ? `/disputas/${disputeId}` : '/disputas';
  }

  if (notification.type === 'review_received' && typeof orderId === 'string') {
    return role === 'seller' ? `/ventas/${orderId}` : `/compras/${orderId}`;
  }

  if (
    notification.type.startsWith('payment_') ||
    notification.type.startsWith('order_') ||
    notification.type.startsWith('delivery_') ||
    notification.type.startsWith('seller_')
  ) {
    const base = role === 'seller' ? '/ventas' : '/compras';
    return typeof orderId === 'string' ? `${base}/${orderId}` : base;
  }

  if (notification.type.startsWith('kyc_')) {
    return '/verificacion';
  }

  return '/';
}
