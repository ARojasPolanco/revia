'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Banknote, CircleAlert, Clock3, Wallet } from 'lucide-react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { useAuth } from '@/components/AuthProvider';
import { useDialog } from '@/components/DialogProvider';
import { ApiError } from '@/lib/api';
import {
  confirmAdminPayment,
  getAdminPayments,
  notifyPaymentSeller,
  retryAdminPayment,
  startAdminPayment,
  type AdminPayment,
  type PaymentSeverity,
  type PaymentTab,
  type Pagination,
} from '@/lib/admin';
import { formatArs } from '@/lib/listings';
import { formatDateTime, orderStatusLabel } from '@/lib/orders';

const tabs: { id: PaymentTab; label: string }[] = [
  { id: 'ready', label: 'Listos' },
  { id: 'processing', label: 'En proceso' },
  { id: 'attention', label: 'Con atención' },
  { id: 'no_pay', label: 'No pagar' },
  { id: 'paid', label: 'Pagados' },
  { id: 'all', label: 'Todos' },
];

const severityStyles: Record<PaymentSeverity, string> = {
  green: 'border-teal-200 bg-teal-50 text-teal-800',
  yellow: 'border-amber-200 bg-amber-50 text-amber-900',
  red: 'border-red-200 bg-red-50 text-red-700',
  blue: 'border-sky-200 bg-sky-50 text-sky-800',
  gray: 'border-neutral-200 bg-neutral-50 text-neutral-600',
};

const severityDot: Record<PaymentSeverity, string> = {
  green: 'bg-teal-500',
  yellow: 'bg-amber-500',
  red: 'bg-red-500',
  blue: 'bg-sky-500',
  gray: 'bg-neutral-400',
};

function slaBadge(payment: AdminPayment) {
  if (payment.slaState === 'overdue') {
    return { label: 'SLA vencido', className: 'bg-red-50 text-red-700' };
  }
  if (payment.slaState === 'due_soon') {
    return { label: 'Vence pronto', className: 'bg-amber-50 text-amber-900' };
  }
  if (payment.slaState === 'ok') {
    return { label: 'En plazo', className: 'bg-neutral-100 text-neutral-600' };
  }
  return null;
}

function AdminPayments() {
  const { user } = useAuth();
  const { confirm, prompt } = useDialog();
  const router = useRouter();
  const [payments, setPayments] = useState<AdminPayment[]>([]);
  const [counts, setCounts] = useState<Record<PaymentTab, number>>({
    ready: 0,
    processing: 0,
    attention: 0,
    no_pay: 0,
    paid: 0,
    all: 0,
  });
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 20, total: 0 });
  const [tab, setTab] = useState<PaymentTab>('ready');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const allowed = user ? ['admin', 'finance', 'support'].includes(user.role) : false;
  const isFinance = user?.role === 'admin' || user?.role === 'finance';

  async function load() {
    if (!allowed) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await getAdminPayments({
        tab,
        q: query || undefined,
        page,
        limit: 20,
      });
      setPayments(result.payments);
      setCounts(result.counts);
      setPagination(result.pagination);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'No pudimos cargar los pagos.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allowed, tab, query, page]);

  async function runAction(payment: AdminPayment) {
    setBusyId(payment.orderId);
    setError(null);
    setMessage(null);

    try {
      if (payment.primaryAction === 'start_payment') {
        const accepted = await confirm({
          title: 'Iniciar pago',
          message: `Vas a iniciar el pago de ${formatArs(payment.amounts.sellerPayoutArs)} a ${
            payment.seller?.fullName ?? 'el vendedor'
          }. La transferencia todavía no se hace en este paso.`,
          confirmLabel: 'Iniciar pago',
        });

        if (!accepted) {
          return;
        }

        const result = await startAdminPayment(payment.orderId);
        setMessage(result.message);
      }

      if (payment.primaryAction === 'confirm_payment') {
        const operationId = await prompt({
          title: 'Confirmar transferencia',
          message: `Confirmá solo si ya transferiste ${formatArs(payment.amounts.sellerPayoutArs)} a ${
            payment.seller?.fullName ?? 'el vendedor'
          }.`,
          label: 'ID de operación bancaria',
          defaultValue: `REVIA-${payment.orderId.slice(0, 8)}`,
          confirmLabel: 'Continuar',
        });

        if (!operationId?.trim()) {
          return;
        }

        const accepted = await confirm({
          title: 'Confirmar pago',
          message: 'La venta quedará como pagada y el vendedor verá el comprobante.',
          confirmLabel: 'Sí, ya transferí',
        });

        if (!accepted) {
          return;
        }

        const result = await confirmAdminPayment(payment.orderId, {
          operationId: operationId.trim(),
        });
        setMessage(result.message);
      }

      if (payment.primaryAction === 'retry_payment') {
        const reason = await prompt({
          title: 'Reintentar pago',
          message: 'Indicá por qué se reintenta el pago.',
          label: 'Motivo',
          multiline: true,
          confirmLabel: 'Reintentar',
        });

        if (!reason?.trim()) {
          return;
        }

        const result = await retryAdminPayment(payment.orderId, { reason: reason.trim() });
        setMessage(result.message);
      }

      if (payment.primaryAction === 'notify_seller') {
        const accepted = await confirm({
          title: 'Avisar al vendedor',
          message: `Le vamos a enviar un aviso a ${
            payment.seller?.fullName ?? 'el vendedor'
          } con lo que falta para cobrar.`,
          confirmLabel: 'Enviar aviso',
        });

        if (!accepted) {
          return;
        }

        const result = await notifyPaymentSeller(payment.orderId);
        setMessage(result.message);
      }

      if (payment.primaryAction === 'open_case') {
        router.push(`/admin/pagos/${payment.orderId}`);
        return;
      }

      await load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'No pudimos completar la acción.');
    } finally {
      setBusyId(null);
    }
  }

  if (!allowed) {
    return (
      <section className="rounded-2xl border border-neutral-200 bg-white p-6">
        <h1 className="text-lg font-black text-neutral-900">Sin permisos</h1>
        <p className="mt-2 text-sm text-neutral-600">
          Pagos está disponible para admin, finanzas y soporte.
        </p>
      </section>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-400">
            Dinero
          </p>
          <h1 className="mt-1 text-2xl font-black tracking-tight text-neutral-900">Pagos</h1>
          <p className="mt-1 text-sm text-neutral-600">
            Todo lo que hay que pagar, revisar o no pagar, en una sola bandeja.
          </p>
        </div>
        <p className="text-xs text-neutral-500">
          {pagination.total} resultado(s) · {counts.ready} listo(s)
        </p>
      </header>

      <section className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
        <div className="rounded-2xl border border-teal-200 bg-teal-50 p-3">
          <p className="text-[10px] font-bold uppercase tracking-wide text-teal-700">Listos</p>
          <p className="mt-1 text-xl font-black text-teal-900">{counts.ready}</p>
        </div>
        <div className="rounded-2xl border border-sky-200 bg-sky-50 p-3">
          <p className="text-[10px] font-bold uppercase tracking-wide text-sky-700">En proceso</p>
          <p className="mt-1 text-xl font-black text-sky-900">{counts.processing}</p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3">
          <p className="text-[10px] font-bold uppercase tracking-wide text-amber-800">
            Con atención
          </p>
          <p className="mt-1 text-xl font-black text-amber-900">{counts.attention}</p>
        </div>
        <div className="rounded-2xl border border-red-200 bg-red-50 p-3">
          <p className="text-[10px] font-bold uppercase tracking-wide text-red-700">No pagar</p>
          <p className="mt-1 text-xl font-black text-red-800">{counts.no_pay}</p>
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-3">
          <p className="text-[10px] font-bold uppercase tracking-wide text-neutral-400">Pagados</p>
          <p className="mt-1 text-xl font-black text-neutral-900">{counts.paid}</p>
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-3">
          <p className="text-[10px] font-bold uppercase tracking-wide text-neutral-400">Todos</p>
          <p className="mt-1 text-xl font-black text-neutral-900">{counts.all}</p>
        </div>
      </section>

      <section className="flex flex-col gap-2 rounded-2xl border border-neutral-200 bg-white p-2 shadow-sm sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 gap-1 overflow-x-auto">
          {tabs.map((item) => (
            <button
              className={`shrink-0 rounded-xl px-3 py-2 text-xs font-semibold ${
                tab === item.id
                  ? 'bg-teal-700 text-[#17261f]'
                  : 'text-neutral-600 hover:bg-neutral-50'
              }`}
              key={item.id}
              type="button"
              onClick={() => {
                setPage(1);
                setTab(item.id);
              }}
            >
              {item.label}
              {item.id !== 'all' ? (
                <span className="ml-1 opacity-70">{counts[item.id]}</span>
              ) : null}
            </button>
          ))}
        </div>
        <input
          className="rounded-xl border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-teal-700 sm:w-64"
          placeholder="Buscar vendedor, comprador o venta"
          value={query}
          onChange={(event) => {
            setPage(1);
            setQuery(event.target.value);
          }}
        />
      </section>

      {message ? (
        <p className="rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs text-teal-800">
          {message}
        </p>
      ) : null}
      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p className="text-sm text-neutral-500">Cargando pagos.</p>
      ) : payments.length === 0 ? (
        <div className="rounded-2xl border border-neutral-200 bg-white p-6">
          <p className="text-sm font-semibold text-neutral-800">No hay pagos en esta bandeja.</p>
          <p className="mt-1 text-xs text-neutral-500">Probá otra pestaña o limpiá la búsqueda.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {payments.map((payment) => {
            const sla = slaBadge(payment);
            const actionDisabled =
              payment.primaryAction === 'none' ||
              (payment.primaryAction !== 'open_case' && !isFinance);

            return (
              <article
                className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm"
                key={payment.orderId}
              >
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${severityStyles[payment.severity]}`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${severityDot[payment.severity]}`}
                        />
                        {payment.operationalLabel}
                      </span>
                      <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-semibold text-neutral-500">
                        {orderStatusLabel(payment.orderStatus)}
                      </span>
                      {sla ? (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${sla.className}`}
                        >
                          {sla.label}
                        </span>
                      ) : null}
                    </div>

                    <h2 className="mt-2 truncate text-base font-black tracking-tight text-neutral-900">
                      {payment.listingTitle}
                    </h2>
                    <p className="mt-1 text-xs text-neutral-500">
                      {payment.buyer?.fullName ?? 'Comprador'} →{' '}
                      {payment.seller?.fullName ?? 'Vendedor'}
                    </p>
                    {payment.buyer?.email ? (
                      <p className="mt-0.5 text-[11px] text-neutral-400">
                        Comprador: {payment.buyer.email}
                      </p>
                    ) : null}
                    <p className="mt-2 rounded-lg bg-neutral-50 px-2 py-1 text-xs text-neutral-600">
                      {payment.explanation}
                    </p>
                    {payment.claimWindowEndsAt &&
                    payment.operationalStatus === 'ventana_reclamo' ? (
                      <p className="mt-1 text-[11px] font-semibold text-sky-800">
                        Reclamo hasta: {formatDateTime(payment.claimWindowEndsAt)}
                      </p>
                    ) : null}

                    <div className="mt-2 grid grid-cols-1 gap-1 text-xs text-neutral-600 sm:grid-cols-2">
                      <p>
                        <span className="text-neutral-400">Vendedor recibe:</span>{' '}
                        <span className="font-bold text-neutral-900">
                          {formatArs(payment.amounts.sellerPayoutArs)}
                        </span>
                      </p>
                      <p>
                        <span className="text-neutral-400">Comprador pagó:</span>{' '}
                        {formatArs(payment.amounts.totalAmountArs)}
                      </p>
                      <p>
                        <span className="text-neutral-400">Cuenta:</span>{' '}
                        {payment.account
                          ? `${payment.account.accountFull ?? payment.account.accountMasked} · ${payment.account.holderName}`
                          : 'Sin cuenta de cobro'}
                      </p>
                      <p>
                        <span className="text-neutral-400">Completada:</span>{' '}
                        {formatDateTime(payment.completedAt)}
                      </p>
                    </div>

                    {payment.blockReasons.length > 0 ? (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {payment.blockReasons.map((reason) => (
                          <span
                            className="rounded-lg bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-900"
                            key={reason.code}
                          >
                            {reason.label}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>

                  <div className="flex shrink-0 flex-col items-stretch gap-2 sm:flex-row lg:flex-col lg:items-end">
                    <Link
                      className="inline-flex items-center justify-center gap-1 rounded-xl border border-neutral-300 px-3 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
                      href={`/admin/pagos/${payment.orderId}`}
                    >
                      Ver caso
                      <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </Link>

                    {payment.primaryAction !== 'none' ? (
                      <button
                        className={`inline-flex items-center justify-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold disabled:opacity-50 ${
                          payment.primaryAction === 'open_case'
                            ? 'border border-red-200 text-red-700 hover:bg-red-50'
                            : 'bg-teal-700 text-white hover:bg-teal-800'
                        }`}
                        disabled={actionDisabled || busyId === payment.orderId}
                        type="button"
                        onClick={() => void runAction(payment)}
                      >
                        {payment.primaryAction === 'start_payment' ? (
                          <>
                            <Banknote className="h-3.5 w-3.5" strokeWidth={1.75} />
                            Iniciar pago
                          </>
                        ) : null}
                        {payment.primaryAction === 'confirm_payment' ? (
                          <>
                            <Wallet className="h-3.5 w-3.5" strokeWidth={1.75} />
                            Confirmar pago
                          </>
                        ) : null}
                        {payment.primaryAction === 'retry_payment' ? (
                          <>
                            <Clock3 className="h-3.5 w-3.5" strokeWidth={1.75} />
                            Reintentar
                          </>
                        ) : null}
                        {payment.primaryAction === 'notify_seller' ? (
                          <>
                            <CircleAlert className="h-3.5 w-3.5" strokeWidth={1.75} />
                            Avisar al vendedor
                          </>
                        ) : null}
                        {payment.primaryAction === 'open_case' ? 'Abrir caso' : null}
                      </button>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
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

export default function AdminPaymentsPage() {
  return (
    <ProtectedRoute>
      <AdminPayments />
    </ProtectedRoute>
  );
}
