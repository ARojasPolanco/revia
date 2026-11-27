'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ActionLink, PageHeader } from '@/components/PageHeader';
import { PayoutCard } from '@/components/PayoutCard';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { ApiError, apiFetch } from '@/lib/api';
import { formatArs } from '@/lib/listings';
import { formatDateTime } from '@/lib/orders';
import type { Payout, PayoutSummary } from '@/lib/payouts';

const emptySummary: PayoutSummary = {
  pendingCount: 0,
  pendingAmountArs: 0,
  processingCount: 0,
  processingAmountArs: 0,
  paidCount: 0,
  paidAmountArs: 0,
  failedCount: 0,
  blockedCount: 0,
  overdueCount: 0,
  nextDueAt: null,
};

function cobrosLabel(count: number, adjective?: string): string {
  const noun = count === 1 ? 'cobro' : 'cobros';

  if (!adjective) {
    return `${count} ${noun}`;
  }

  const suffix = count === 1 ? 'o' : 'os';

  return `${count} ${noun} ${adjective}${suffix}`;
}

function PayoutsContent() {
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [summary, setSummary] = useState<PayoutSummary>(emptySummary);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [payoutList, payoutSummary] = await Promise.all([
        apiFetch<{ payouts: Payout[] }>('/me/payouts'),
        apiFetch<{ summary: PayoutSummary }>('/me/payouts/summary'),
      ]);
      setPayouts(payoutList.payouts);
      setSummary(payoutSummary.summary);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'No se pudieron cargar tus cobros.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-4xl flex-col gap-6 px-5 py-12">
      <PageHeader
        actions={
          <ActionLink href="/configuracion" variant="secondary">
            Cuenta de cobro
          </ActionLink>
        }
        description="Seguí tus cobros y descargá los comprobantes cuando estén transferidos."
        title="Mis cobros"
      />

      <section className="rounded-2xl border border-teal-200 bg-teal-50 p-4">
        <h2 className="text-sm font-bold text-teal-950">¿Cuándo cobro?</h2>
        <ol className="mt-3 grid gap-2 text-xs leading-relaxed text-teal-900 sm:grid-cols-4">
          <li className="rounded-xl bg-white/60 px-3 py-2">
            <span className="font-black">1.</span> El comprador recibe el artículo.
          </li>
          <li className="rounded-xl bg-white/60 px-3 py-2">
            <span className="font-black">2.</span> Esperamos 48 h desde la entrega.
          </li>
          <li className="rounded-xl bg-white/60 px-3 py-2">
            <span className="font-black">3.</span> La venta se completa.
          </li>
          <li className="rounded-xl bg-white/60 px-3 py-2">
            <span className="font-black">4.</span> Transferimos antes del plazo máximo de cada
            cobro.
          </li>
        </ol>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        <article className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-neutral-400">
            Pendiente de transferir
          </p>
          <p className="mt-1 text-2xl font-black text-neutral-900">
            {formatArs(summary.pendingAmountArs)}
          </p>
          <p className="text-xs text-neutral-500">{cobrosLabel(summary.pendingCount)}</p>
        </article>
        <article className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-neutral-400">
            En proceso
          </p>
          <p className="mt-1 text-2xl font-black text-neutral-900">
            {formatArs(summary.processingAmountArs)}
          </p>
          <p className="text-xs text-neutral-500">{cobrosLabel(summary.processingCount)}</p>
        </article>
        <article className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-neutral-400">Cobrado</p>
          <p className="mt-1 text-2xl font-black text-neutral-900">
            {formatArs(summary.paidAmountArs)}
          </p>
          <p className="text-xs text-neutral-500">{cobrosLabel(summary.paidCount)}</p>
        </article>
      </section>

      {summary.blockedCount > 0 ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Tenés {cobrosLabel(summary.blockedCount, 'bloquead')}.{' '}
          <Link className="font-semibold underline" href="/configuracion">
            Revisá tu cuenta de cobro
          </Link>
          .
        </p>
      ) : null}

      {summary.overdueCount > 0 ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          Hay {cobrosLabel(summary.overdueCount, 'demorad')}. Finanzas los está revisando.
        </p>
      ) : null}

      {summary.nextDueAt ? (
        <p className="text-xs text-neutral-500">
          Fecha límite más próxima: {formatDateTime(summary.nextDueAt)}
        </p>
      ) : null}

      {loading ? <p className="text-sm text-neutral-500">Cargando cobros.</p> : null}

      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      {!loading && payouts.length === 0 ? (
        <div className="rounded-2xl border border-neutral-200 bg-white p-6">
          <p className="text-sm text-neutral-600">Todavía no tenés cobros.</p>
          <p className="mt-1 text-xs text-neutral-500">
            Cuando se complete una venta, el cobro aparece acá.
          </p>
        </div>
      ) : null}

      <div className="flex flex-col gap-3">
        {payouts.map((payout) => (
          <PayoutCard key={payout.id} payout={payout} />
        ))}
      </div>
    </main>
  );
}

export default function PayoutsPage() {
  return (
    <ProtectedRoute>
      <PayoutsContent />
    </ProtectedRoute>
  );
}
