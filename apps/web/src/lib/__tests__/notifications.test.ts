import { describe, expect, it } from 'vitest';
import { notificationHref, type NotificationItem } from '../notifications';

function item(type: string, data: Record<string, unknown> = {}): NotificationItem {
  return {
    id: 'notification-1',
    type,
    title: 'Notificación',
    body: 'Cuerpo',
    data,
    readAt: null,
    createdAt: '2026-11-25T12:00:00.000Z',
  };
}

describe('notificationHref', () => {
  it('lleva los mensajes nuevos y los pagos confirmados al chat del comprador', () => {
    expect(notificationHref(item('new_message', { conversationId: 'chat-1' }))).toBe(
      '/chat/chat-1'
    );
    expect(notificationHref(item('payment_confirmed', { conversationId: 'chat-1' }))).toBe(
      '/chat/chat-1'
    );
    expect(
      notificationHref(
        item('payment_confirmed', {
          conversationId: 'chat-1',
          orderId: 'order-1',
          role: 'buyer',
        })
      )
    ).toBe('/chat/chat-1');
  });

  it('lleva la venta pagada del vendedor directo al detalle de la venta', () => {
    expect(
      notificationHref(
        item('payment_confirmed', {
          conversationId: 'chat-1',
          orderId: 'order-1',
          role: 'seller',
        })
      )
    ).toBe('/ventas/order-1');
  });

  it('lleva las ofertas y publicaciones a sus secciones', () => {
    expect(notificationHref(item('offer_received'))).toBe('/ofertas');
    expect(notificationHref(item('listing_approved', { listingId: 'listing-1' }))).toBe(
      '/mis-publicaciones'
    );
    expect(notificationHref(item('listing_pending', { listingId: 'listing-1' }))).toBe(
      '/admin/publicaciones'
    );
  });

  it('lleva payouts, disputas y KYC a la sección correcta', () => {
    expect(notificationHref(item('payout_sent'))).toBe('/cobros');
    expect(notificationHref(item('dispute_opened', { disputeId: 'dispute-1' }))).toBe(
      '/disputas/dispute-1'
    );
    expect(notificationHref(item('kyc_approved'))).toBe('/verificacion');
  });

  it('usa el rol para elegir compras o ventas', () => {
    expect(notificationHref(item('review_received', { orderId: 'order-1', role: 'seller' }))).toBe(
      '/ventas/order-1'
    );
    expect(notificationHref(item('order_completed', { orderId: 'order-1' }))).toBe(
      '/compras/order-1'
    );
  });

  it('vuelve al inicio cuando no hay destino conocido', () => {
    expect(notificationHref(item('unknown_notification'))).toBe('/');
  });
});
