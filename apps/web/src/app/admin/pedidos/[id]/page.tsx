'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { useAuth } from '@/components/AuthProvider';
import { ApiError } from '@/lib/api';
import { getAdminOrder, type AdminOrderDetail } from '@/lib/admin';
import { formatArs } from '@/lib/listings';
import { formatDateTime, orderEventLabel, orderStatusLabel } from '@/lib/orders';

function AdminOrderDetailPage() {
  const params = useParams<{ id: string }>();
  const { user } = useAuth();
  const [order, setOrder] = useState<AdminOrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const canView = user ? ['admin', 'support', 'finance'].includes(user.role) : false;
  const id = params?.id;

  async function load() {
    if (!canView || !id) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await getAdminOrder(id);
      setOrder(result.order);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'No pudimos cargar el pedido.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canView, id]);

  if (!canView) {
    return (
      <section className="rounded-2xl border border-neutral-200 bg-white p-6">
        <h1 className="text-lg font-black text-neutral-900">Sin permisos</h1>
      </section>
    );
  }

  if (loading) {
    return <p className="text-sm text-neutral-500">Cargando pedido.</p>;
  }

  if (error && !order) {
    return (
      <div className="flex flex-col gap-3">
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </p>
        <Link className="text-sm font-semibold text-teal-700" href="/admin/pedidos">
          Volver a pedidos
        </Link>
      </div>
    );
  }

  if (!order) {
    return null;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            className="text-xs font-semibold text-teal-700 hover:text-teal-800"
            href="/admin/pedidos"
          >
            Volver a pedidos
          </Link>
          <h1 className="mt-2 text-2xl font-black tracking-tight text-neutral-900">
            {order.listingTitle}
          </h1>
          <p className="mt-1 text-xs text-neutral-500">
            Pedido {order.id} · {formatDateTime(order.createdAt)}
          </p>
        </div>
        <span className="w-fit rounded-full bg-neutral-100 px-3 py-1 text-xs font-bold text-neutral-700">
          {orderStatusLabel(order.status)}
        </span>
      </div>

      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </p>
      ) : null}

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-neutral-200 bg-white p-4">
          <p className="text-[11px] uppercase tracking-wide text-neutral-400">Total</p>
          <p className="mt-1 text-xl font-black text-neutral-900">
            {formatArs(order.totalAmountArs)}
          </p>
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-4">
          <p className="text-[11px] uppercase tracking-wide text-neutral-400">Tasa REBIA</p>
          <p className="mt-1 text-xl font-black text-neutral-900">
            {formatArs(order.tasaAmountArs)}
          </p>
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-4">
          <p className="text-[11px] uppercase tracking-wide text-neutral-400">Payout vendedor</p>
          <p className="mt-1 text-xl font-black text-neutral-900">
            {formatArs(order.sellerPayoutArs)}
          </p>
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-4">
          <p className="text-[11px] uppercase tracking-wide text-neutral-400">Entrega</p>
          <p className="mt-1 text-sm font-bold text-neutral-900">{order.deliveryMode}</p>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-bold text-neutral-900">Partes</h2>
          <div className="mt-3 flex flex-col gap-2 text-sm">
            <p>
              <span className="text-neutral-500">Comprador:</span>{' '}
              <span className="font-semibold text-neutral-800">{order.buyer?.fullName ?? '-'}</span>{' '}
              <span className="text-xs text-neutral-500">{order.buyer?.email}</span>
            </p>
            <p>
              <span className="text-neutral-500">Vendedor:</span>{' '}
              <span className="font-semibold text-neutral-800">
                {order.seller?.fullName ?? '-'}
              </span>{' '}
              <span className="text-xs text-neutral-500">{order.seller?.email}</span>
            </p>
          </div>

          <h2 className="mt-5 text-sm font-bold text-neutral-900">Pago y payout</h2>
          <div className="mt-2 flex flex-col gap-1 text-xs text-neutral-600">
            <p>
              Pago:{' '}
              {order.payment
                ? `${order.payment.status} · ${formatArs(order.payment.amountArs)}`
                : 'Sin pago'}
            </p>
            <p>
              Payout:{' '}
              {order.payout
                ? `${order.payout.status} · ${formatArs(order.payout.amountArs)}`
                : 'Sin payout'}
            </p>
            {order.payout?.blockReason ? <p>Bloqueo: {order.payout.blockReason}</p> : null}
            {order.dispute ? <p>Disputa: {order.dispute.status}</p> : null}
          </div>
        </div>

        <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-bold text-neutral-900">Reembolsos</h2>
          {order.refunds.length === 0 ? (
            <p className="mt-2 text-sm text-neutral-500">Sin reembolsos.</p>
          ) : (
            <div className="mt-2 flex flex-col gap-2">
              {order.refunds.map((refund) => (
                <div className="rounded-xl bg-neutral-50 px-3 py-2 text-xs" key={refund.id}>
                  <p className="font-bold text-neutral-800">
                    {refund.refundType} · {formatArs(refund.amountArs)} · {refund.status}
                  </p>
                  <p className="mt-1 text-neutral-500">
                    {refund.reason ?? 'Sin motivo'} · {formatDateTime(refund.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          )}

          <p className="mt-3 text-[11px] leading-relaxed text-neutral-500">
            Los reembolsos se gestionan desde la disputa correspondiente.
          </p>
        </div>
      </section>

      <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
        <h2 className="text-sm font-bold text-neutral-900">Historial</h2>
        <div className="mt-3 flex flex-col gap-2">
          {order.events.map((event) => (
            <div className="rounded-xl bg-neutral-50 px-3 py-2 text-xs" key={event.id}>
              <p className="font-semibold text-neutral-800">{orderEventLabel(event.type)}</p>
              <p className="mt-1 text-neutral-500">
                {formatDateTime(event.createdAt)} · {event.actor?.email ?? 'Sistema'}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default function AdminOrderDetailRoute() {
  return (
    <ProtectedRoute>
      <AdminOrderDetailPage />
    </ProtectedRoute>
  );
}
