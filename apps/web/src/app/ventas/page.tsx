'use client';

import { useCallback, useEffect, useState } from 'react';
import { Stagger, StaggerItem } from '@/components/Motion';
import { OrderCard } from '@/components/OrderCard';
import { PageHeader } from '@/components/PageHeader';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { ApiError, apiFetch } from '@/lib/api';
import type { Order } from '@/lib/orders';

function SalesContent() {
  const [orders, setOrders] = useState<Order[]>([]);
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

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-4xl flex-col gap-6 px-5 py-12">
      <PageHeader description="Gestioná entregas, códigos y cobros." title="Mis ventas" />

      {loading ? <p className="text-sm text-neutral-500">Cargando ventas.</p> : null}

      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      {!loading && orders.length === 0 ? (
        <p className="rounded-2xl border border-neutral-200 bg-white p-6 text-sm text-neutral-600">
          Todavía no tenés ventas.
        </p>
      ) : null}

      <Stagger className="flex flex-col gap-3">
        {orders.map((order) => (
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
