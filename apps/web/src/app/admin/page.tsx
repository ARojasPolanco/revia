'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BadgeCheck,
  CircleDollarSign,
  Package,
  ReceiptText,
  Scale,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { useAuth } from '@/components/AuthProvider';
import { ApiError } from '@/lib/api';
import { getAdminMetrics, type AdminMetrics } from '@/lib/admin';
import { formatArs } from '@/lib/listings';

function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
}: {
  label: string;
  value: string;
  hint?: string;
  icon: typeof Users;
}) {
  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-400">
            {label}
          </p>
          <p className="mt-2 text-2xl font-black tracking-tight text-neutral-900">{value}</p>
          {hint ? <p className="mt-1 text-xs text-neutral-500">{hint}</p> : null}
        </div>
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-50 text-teal-700">
          <Icon className="h-4 w-4" strokeWidth={1.75} />
        </span>
      </div>
    </div>
  );
}

function AdminDashboard() {
  const { user } = useAuth();
  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [error, setError] = useState<string | null>(null);

  const allowed = user?.role === 'admin';

  useEffect(() => {
    if (!allowed) {
      return;
    }

    let cancelled = false;

    getAdminMetrics()
      .then((data) => {
        if (!cancelled) {
          setMetrics(data.metrics);
        }
      })
      .catch((caught) => {
        if (!cancelled) {
          setError(caught instanceof ApiError ? caught.message : 'No pudimos cargar las métricas.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [allowed]);

  if (!allowed) {
    return (
      <section className="rounded-2xl border border-neutral-200 bg-white p-6">
        <h1 className="text-lg font-black text-neutral-900">Sin permisos</h1>
        <p className="mt-2 text-sm text-neutral-600">El resumen está disponible para admin.</p>
      </section>
    );
  }

  const maxGmv = Math.max(1, ...(metrics?.series.map((item) => item.gmvArs) ?? [0]));

  return (
    <div className="flex flex-col gap-5">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-400">
          Panel interno
        </p>
        <h1 className="mt-1 text-2xl font-black tracking-tight text-neutral-900">
          Resumen de REVIA
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Operación, custodia y confianza en Bahía Blanca.
        </p>
      </header>

      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </p>
      ) : null}

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Usuarios"
          value={metrics ? String(metrics.users.total) : '-'}
          hint={metrics ? `${metrics.users.newThisMonth} nuevos este mes` : undefined}
          icon={Users}
        />
        <KpiCard
          label="Publicaciones activas"
          value={metrics ? String(metrics.listings.active) : '-'}
          hint={metrics ? `${metrics.listings.pending} pendientes de moderación` : undefined}
          icon={Package}
        />
        <KpiCard
          label="Órdenes completadas"
          value={metrics ? String(metrics.orders.completed) : '-'}
          hint={metrics ? `${metrics.orders.total} órdenes totales` : undefined}
          icon={ReceiptText}
        />
        <KpiCard
          label="GMV completado"
          value={metrics ? formatArs(metrics.orders.gmvArs) : '-'}
          hint={
            metrics ? `Ticket promedio ${formatArs(metrics.orders.averageTicketArs)}` : undefined
          }
          icon={TrendingUp}
        />
        <KpiCard
          label="Tasa de REVIA"
          value={metrics ? formatArs(metrics.orders.tasaArs) : '-'}
          hint="Órdenes completadas"
          icon={CircleDollarSign}
        />
        <KpiCard
          label="Payouts pendientes"
          value={metrics ? String(metrics.payouts.pendingCount) : '-'}
          hint={metrics ? formatArs(metrics.payouts.pendingAmountArs) : undefined}
          icon={Wallet}
        />
        <KpiCard
          label="Disputas"
          value={metrics ? String(metrics.disputes.open + metrics.disputes.underReview) : '-'}
          hint={metrics ? `${metrics.disputes.open} abiertas` : undefined}
          icon={Scale}
        />
        <KpiCard
          label="Verificaciones"
          value={metrics ? String(metrics.users.kycManualReview) : '-'}
          hint={metrics ? `${metrics.users.kycPending} pendientes` : undefined}
          icon={BadgeCheck}
        />
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-[1.4fr_0.6fr]">
        <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-neutral-900">Últimos 14 días</h2>
            <p className="text-[11px] uppercase tracking-wide text-neutral-400">GMV por día</p>
          </div>
          <div className="mt-5 flex h-44 items-end gap-1.5">
            {(metrics?.series ?? []).map((item) => (
              <div className="flex min-w-0 flex-1 flex-col items-center gap-1" key={item.date}>
                <div
                  className="w-full rounded-t-md bg-teal-600/80"
                  style={{ height: `${Math.max(4, (item.gmvArs / maxGmv) * 100)}%` }}
                  title={`${item.date}: ${formatArs(item.gmvArs)} · ${item.orders} órdenes`}
                />
                <span className="text-[9px] text-neutral-400">{item.date.slice(8)}</span>
              </div>
            ))}
          </div>
          {!metrics ? <p className="mt-3 text-xs text-neutral-500">Cargando serie.</p> : null}
        </div>

        <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-bold text-neutral-900">Atención operativa</h2>
          <div className="mt-3 flex flex-col gap-2 text-sm">
            <Link
              className="flex items-center justify-between rounded-xl bg-neutral-50 px-3 py-2 hover:bg-neutral-100"
              href="/admin/publicaciones"
            >
              <span className="font-semibold text-neutral-700">Moderación pendiente</span>
              <span className="font-black text-neutral-900">
                {metrics?.listings.pending ?? '-'}
              </span>
            </Link>
            <Link
              className="flex items-center justify-between rounded-xl bg-neutral-50 px-3 py-2 hover:bg-neutral-100"
              href="/admin/verificaciones"
            >
              <span className="font-semibold text-neutral-700">KYC manual</span>
              <span className="font-black text-neutral-900">
                {metrics?.users.kycManualReview ?? '-'}
              </span>
            </Link>
            <Link
              className="flex items-center justify-between rounded-xl bg-neutral-50 px-3 py-2 hover:bg-neutral-100"
              href="/admin/disputas"
            >
              <span className="font-semibold text-neutral-700">Disputas abiertas</span>
              <span className="font-black text-neutral-900">{metrics?.disputes.open ?? '-'}</span>
            </Link>
            <Link
              className="flex items-center justify-between rounded-xl bg-neutral-50 px-3 py-2 hover:bg-neutral-100"
              href="/admin/finanzas"
            >
              <span className="font-semibold text-neutral-700">Payouts vencidos</span>
              <span className="font-black text-neutral-900">
                {metrics?.payouts.overdueCount ?? '-'}
              </span>
            </Link>
            <Link
              className="flex items-center justify-between rounded-xl bg-neutral-50 px-3 py-2 hover:bg-neutral-100"
              href="/admin/pedidos"
            >
              <span className="font-semibold text-neutral-700">Reembolsos pendientes</span>
              <span className="font-black text-neutral-900">
                {metrics?.refunds.pendingCount ?? '-'}
              </span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <ProtectedRoute>
      <AdminDashboard />
    </ProtectedRoute>
  );
}
