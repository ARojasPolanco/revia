'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ORDER_STATUSES } from '@revia/shared';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { useAuth } from '@/components/AuthProvider';
import { ApiError } from '@/lib/api';
import { getAdminOrders, type AdminOrder, type Pagination } from '@/lib/admin';
import { formatArs } from '@/lib/listings';
import { formatDateTime, orderStatusLabel } from '@/lib/orders';

function AdminOrders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 20, total: 0 });
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const allowed = user ? ['admin', 'support', 'finance'].includes(user.role) : false;

  async function load() {
    if (!allowed) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await getAdminOrders({
        q: query || undefined,
        status: status || undefined,
        page,
        limit: 20,
      });
      setOrders(result.orders);
      setPagination(result.pagination);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'No pudimos cargar los pedidos.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allowed, query, status, page]);

  if (!allowed) {
    return (
      <section className="rounded-2xl border border-neutral-200 bg-white p-6">
        <h1 className="text-lg font-black text-neutral-900">Sin permisos</h1>
        <p className="mt-2 text-sm text-neutral-600">
          Pedidos está disponible para admin, soporte y finanzas.
        </p>
      </section>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-400">
            Operación
          </p>
          <h1 className="mt-1 text-2xl font-black tracking-tight text-neutral-900">Pedidos</h1>
          <p className="mt-1 text-sm text-neutral-600">
            Seguimiento de compras, pagos, entregas y reembolsos.
          </p>
        </div>
        <p className="text-xs text-neutral-500">{pagination.total} pedido(s)</p>
      </header>

      <section className="grid grid-cols-1 gap-2 rounded-2xl border border-neutral-200 bg-white p-3 shadow-sm sm:grid-cols-[1fr_auto]">
        <input
          className="rounded-xl border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-teal-700"
          placeholder="Buscar por ID o publicación"
          value={query}
          onChange={(event) => {
            setPage(1);
            setQuery(event.target.value);
          }}
        />
        <select
          className="rounded-xl border border-neutral-300 px-3 py-2 text-sm"
          value={status}
          onChange={(event) => {
            setPage(1);
            setStatus(event.target.value);
          }}
        >
          <option value="">Todos los estados</option>
          {ORDER_STATUSES.map((item) => (
            <option key={item} value={item}>
              {orderStatusLabel(item)}
            </option>
          ))}
        </select>
      </section>

      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p className="text-sm text-neutral-500">Cargando pedidos.</p>
      ) : orders.length === 0 ? (
        <p className="rounded-2xl border border-neutral-200 bg-white p-5 text-sm text-neutral-500">
          No hay pedidos con esos filtros.
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {orders.map((order) => (
            <Link
              className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm transition-colors hover:border-teal-200"
              href={`/admin/pedidos/${order.id}`}
              key={order.id}
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate text-sm font-bold text-neutral-900">
                      {order.listingTitle}
                    </h2>
                    <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[11px] font-bold text-neutral-600">
                      {orderStatusLabel(order.status)}
                    </span>
                    {order.disputeStatus ? (
                      <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                        Disputa
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 text-xs text-neutral-500">
                    {order.buyer?.email ?? 'Comprador'} → {order.seller?.email ?? 'Vendedor'}
                  </p>
                  <p className="mt-1 text-[11px] text-neutral-400">
                    {formatDateTime(order.createdAt)} · {order.id.slice(0, 8)}
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-sm font-black text-neutral-900">
                    {formatArs(order.totalAmountArs)}
                  </p>
                  <p className="text-[11px] text-neutral-500">
                    Tasa {formatArs(order.tasaAmountArs)}
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between gap-2">
        <button
          className="rounded-xl border border-neutral-300 px-3 py-2 text-sm font-semibold text-neutral-700 disabled:opacity-40"
          disabled={page <= 1}
          type="button"
          onClick={() => setPage((value) => Math.max(1, value - 1))}
        >
          Anterior
        </button>
        <p className="text-xs text-neutral-500">
          Página {pagination.page} de {Math.max(1, Math.ceil(pagination.total / pagination.limit))}
        </p>
        <button
          className="rounded-xl border border-neutral-300 px-3 py-2 text-sm font-semibold text-neutral-700 disabled:opacity-40"
          disabled={page * pagination.limit >= pagination.total}
          type="button"
          onClick={() => setPage((value) => value + 1)}
        >
          Siguiente
        </button>
      </div>
    </div>
  );
}

export default function AdminOrdersPage() {
  return (
    <ProtectedRoute>
      <AdminOrders />
    </ProtectedRoute>
  );
}
