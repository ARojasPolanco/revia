'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { useAuth } from '@/components/AuthProvider';
import { ApiError } from '@/lib/api';
import { getAdminUser, type AdminUserDetail } from '@/lib/admin';
import { formatArs } from '@/lib/listings';
import { formatDateTime, orderStatusLabel } from '@/lib/orders';

const kycLabels: Record<string, string> = {
  not_started: 'Sin iniciar',
  pending: 'Pendiente',
  approved: 'Aprobada',
  rejected: 'Rechazada',
  manual_review: 'Revisión manual',
  expired: 'Vencida',
};

function AdminUserDetailPage() {
  const params = useParams<{ id: string }>();
  const { user } = useAuth();
  const [detail, setDetail] = useState<AdminUserDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const allowed = user?.role === 'admin';
  const id = params?.id;

  useEffect(() => {
    if (!allowed || !id) {
      return;
    }

    let cancelled = false;

    getAdminUser(id)
      .then((data) => {
        if (!cancelled) {
          setDetail(data.user);
        }
      })
      .catch((caught) => {
        if (!cancelled) {
          setError(caught instanceof ApiError ? caught.message : 'No pudimos cargar el usuario.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [allowed, id]);

  if (!allowed) {
    return (
      <section className="rounded-2xl border border-neutral-200 bg-white p-6">
        <h1 className="text-lg font-black text-neutral-900">Sin permisos</h1>
      </section>
    );
  }

  if (loading) {
    return <p className="text-sm text-neutral-500">Cargando usuario.</p>;
  }

  if (error || !detail) {
    return (
      <div className="flex flex-col gap-3">
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error ?? 'No encontramos el usuario.'}
        </p>
        <Link className="text-sm font-semibold text-teal-700" href="/admin/usuarios">
          Volver a usuarios
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <Link
          className="text-xs font-semibold text-teal-700 hover:text-teal-800"
          href="/admin/usuarios"
        >
          Volver a usuarios
        </Link>
        <h1 className="mt-2 text-2xl font-black tracking-tight text-neutral-900">
          {detail.fullName}
        </h1>
        <p className="text-sm text-neutral-500">{detail.email}</p>
      </div>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-neutral-200 bg-white p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-400">Rol</p>
          <p className="mt-1 text-lg font-black text-neutral-900">{detail.role}</p>
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-400">
            Verificación
          </p>
          <p className="mt-1 text-lg font-black text-neutral-900">
            {kycLabels[detail.kycStatus] ?? detail.kycStatus}
          </p>
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-400">
            Estado
          </p>
          <p className="mt-1 text-lg font-black text-neutral-900">
            {detail.isSuspended ? 'Suspendida' : 'Activa'}
          </p>
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-400">
            Último ingreso
          </p>
          <p className="mt-1 text-sm font-bold text-neutral-900">
            {formatDateTime(detail.lastLoginAt)}
          </p>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-bold text-neutral-900">Actividad</h2>
          <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-neutral-50 p-3">
              <dt className="text-[11px] uppercase tracking-wide text-neutral-400">
                Publicaciones
              </dt>
              <dd className="mt-1 text-xl font-black text-neutral-900">{detail.stats.listings}</dd>
            </div>
            <div className="rounded-xl bg-neutral-50 p-3">
              <dt className="text-[11px] uppercase tracking-wide text-neutral-400">Compras</dt>
              <dd className="mt-1 text-xl font-black text-neutral-900">{detail.stats.purchases}</dd>
            </div>
            <div className="rounded-xl bg-neutral-50 p-3">
              <dt className="text-[11px] uppercase tracking-wide text-neutral-400">Ventas</dt>
              <dd className="mt-1 text-xl font-black text-neutral-900">{detail.stats.sales}</dd>
            </div>
            <div className="rounded-xl bg-neutral-50 p-3">
              <dt className="text-[11px] uppercase tracking-wide text-neutral-400">Payouts</dt>
              <dd className="mt-1 text-xl font-black text-neutral-900">{detail.stats.payouts}</dd>
            </div>
          </dl>
          {detail.kyc ? (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <p className="font-bold">Última verificación</p>
              <p className="mt-1">
                {detail.kyc.status} · {formatDateTime(detail.kyc.updatedAt)}
              </p>
              {detail.kyc.reason ? <p className="mt-1">Motivo: {detail.kyc.reason}</p> : null}
            </div>
          ) : null}
        </div>

        <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-bold text-neutral-900">Últimas órdenes</h2>
          {detail.recentOrders.length === 0 ? (
            <p className="mt-3 text-sm text-neutral-500">Sin órdenes todavía.</p>
          ) : (
            <div className="mt-3 flex flex-col gap-2">
              {detail.recentOrders.map((order) => (
                <Link
                  className="rounded-xl border border-neutral-200 px-3 py-2 hover:bg-neutral-50"
                  href={`/admin/pedidos/${order.id}`}
                  key={order.id}
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="truncate text-sm font-semibold text-neutral-800">{order.title}</p>
                    <span className="shrink-0 text-xs text-neutral-500">
                      {order.role === 'buyer' ? 'Compra' : 'Venta'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-neutral-500">
                    {orderStatusLabel(order.status)} · {formatArs(order.totalAmountArs)} ·{' '}
                    {formatDateTime(order.createdAt)}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export default function AdminUserDetailRoute() {
  return (
    <ProtectedRoute>
      <AdminUserDetailPage />
    </ProtectedRoute>
  );
}
