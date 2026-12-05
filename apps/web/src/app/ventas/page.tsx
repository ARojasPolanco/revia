'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { DeliveryCodeForm } from '@/components/DeliveryCodeForm';
import { Stagger, StaggerItem } from '@/components/Motion';
import { OrderCard } from '@/components/OrderCard';
import { PageHeader } from '@/components/PageHeader';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { ApiError, apiFetch } from '@/lib/api';
import { DELIVERY_LABELS, formatArs } from '@/lib/listings';
import { orderStatusLabel, type Order } from '@/lib/orders';

type SalesFilter = 'all' | 'pending_delivery';

const PENDING_DELIVERY_STATUSES = ['paid', 'handover_pending'];

function isPendingDelivery(order: Order): boolean {
  return PENDING_DELIVERY_STATUSES.includes(order.status);
}

function PendingDeliveryCard({ order, onValidated }: { order: Order; onValidated: () => void }) {
  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-teal-200 bg-white p-4 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row">
        <Link className="shrink-0" href={`/ventas/${order.id}`}>
          {order.listing.photoUrl ? (
            <img
              src={order.listing.photoUrl}
              alt={order.listing.title}
              className="h-24 w-full rounded-xl object-cover sm:h-20 sm:w-20"
            />
          ) : (
            <div className="flex h-24 w-full items-center justify-center rounded-xl bg-neutral-100 text-xs text-neutral-400 sm:h-20 sm:w-20">
              Sin foto
            </div>
          )}
        </Link>

        <div className="flex flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <Link
              className="text-sm font-bold text-neutral-900 underline-offset-2 hover:underline"
              href={`/ventas/${order.id}`}
            >
              {order.listing.title}
            </Link>
            <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-800">
              {orderStatusLabel(order.status)}
            </span>
          </div>
          <p className="text-xs text-neutral-500">
            Comprador: {order.buyer?.fullName ?? 'Comprador de REBIA'}
          </p>
          <p className="text-xs text-neutral-500">
            {DELIVERY_LABELS[order.deliveryMode] ?? order.deliveryMode} ·{' '}
            {formatArs(order.sellerPayoutArs)} para cobrar
          </p>
          <Link
            className="mt-1 w-fit text-xs font-semibold text-teal-700"
            href={`/ventas/${order.id}`}
          >
            Ver venta completa →
          </Link>
        </div>
      </div>

      <DeliveryCodeForm embedded orderId={order.id} onValidated={onValidated} />
    </article>
  );
}

function SalesContent() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState<SalesFilter>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await apiFetch<{ orders: Order[] }>('/me/sales');
      setOrders(data.orders);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'No se pudieron cargar tus ventas');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const pendingDeliveries = orders.filter(isPendingDelivery);
  const visibleOrders = filter === 'pending_delivery' ? pendingDeliveries : orders;

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-4xl flex-col gap-6 px-5 py-12">
      <PageHeader description="Gestioná entregas, códigos y cobros." title="Mis ventas" />

      {loading ? <p className="text-sm text-neutral-500">Cargando ventas.</p> : null}

      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      {!loading && pendingDeliveries.length > 0 ? (
        <section className="flex flex-col gap-4">
          <div>
            <h2 className="text-lg font-black tracking-tight text-neutral-900">
              Registrar entrega
            </h2>
            <p className="mt-1 text-sm text-neutral-600">
              Estas ventas ya están pagadas. Pedile el código de 6 dígitos al comprador cuando le
              entregues el artículo y validalo acá.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            {pendingDeliveries.map((order) => (
              <PendingDeliveryCard key={order.id} order={order} onValidated={() => void load()} />
            ))}
          </div>
        </section>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <button
          className={`rounded-xl px-4 py-2 text-sm font-semibold ${
            filter === 'all'
              ? 'bg-teal-700 text-white'
              : 'border border-neutral-300 text-neutral-800'
          }`}
          type="button"
          onClick={() => setFilter('all')}
        >
          Todas ({orders.length})
        </button>
        <button
          className={`rounded-xl px-4 py-2 text-sm font-semibold ${
            filter === 'pending_delivery'
              ? 'bg-teal-700 text-white'
              : 'border border-neutral-300 text-neutral-800'
          }`}
          type="button"
          onClick={() => setFilter('pending_delivery')}
        >
          Entregas pendientes ({pendingDeliveries.length})
        </button>
      </div>

      {!loading && visibleOrders.length === 0 ? (
        <p className="rounded-2xl border border-neutral-200 bg-white p-6 text-sm text-neutral-600">
          {filter === 'pending_delivery'
            ? 'No tenés ventas pendientes de entrega.'
            : 'Todavía no tenés ventas.'}
        </p>
      ) : null}

      <Stagger className="flex flex-col gap-3">
        {visibleOrders.map((order) => (
          <StaggerItem key={order.id}>
            <OrderCard order={order} href={`/ventas/${order.id}`} />
          </StaggerItem>
        ))}
      </Stagger>
    </main>
  );
}

export default function SalesPage() {
  return (
    <ProtectedRoute>
      <SalesContent />
    </ProtectedRoute>
  );
}
