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
import { formatDateTime } from '@/lib/orders';

const tabs: { id: PaymentTab; label: string }[] = [
  { id: 'ready', label: 'Pagar ahora' },
  { id: 'processing', label: 'Por confirmar' },
  { id: 'waiting', label: 'Esperando' },
  { id: 'attention', label: 'Revisar' },
  { id: 'no_pay', label: 'No transferir' },
  { id: 'paid', label: 'Transferidos' },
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

function payableFrom(payment: AdminPayment): string | null {
  if (payment.operationalStatus === 'ventana_reclamo') {
    return payment.claimWindowEndsAt;
  }

  return payment.completedAt;
}

function payableHint(payment: AdminPayment): string {
  if (payment.operationalStatus === 'sin_pago') {
    return 'Cuando el comprador pague';
  }
  if (payment.operationalStatus === 'pago_en_revision') {
    return 'Cuando se confirme el pago';
  }
  if (payment.operationalStatus === 'en_custodia') {
    return 'Después de la entrega + 48 h';
  }
  if (payment.operationalStatus === 'ventana_reclamo') {
    return 'Cuando termine el plazo de reclamo';
  }
  if (payment.operationalStatus === 'preparando_pago') {
    return 'En preparación';
  }

  return 'Sin fecha estimada';
}

function deadlineVisible(payment: AdminPayment): boolean {
  return Boolean(
    payment.slaDueAt &&
    !payment.paidAt &&
    !['pagado', 'reembolsado', 'cerrado'].includes(payment.operationalStatus)
  );
}

function AdminPayments() {
  const { user } = useAuth();
  const { confirm, prompt } = useDialog();
  const router = useRouter();
  const [payments, setPayments] = useState<AdminPayment[]>([]);
  const [counts, setCounts] = useState<Record<PaymentTab, number>>({
    ready: 0,
    processing: 0,
    waiting: 0,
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
          title: 'Preparar transferencia',
          message: `Vas a preparar la transferencia de ${formatArs(
            payment.amounts.sellerPayoutArs
          )} a ${payment.seller?.fullName ?? 'el vendedor'}. Todavía no se mueve dinero.`,
          confirmLabel: 'Preparar',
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
          message: `Confirmá solo si ya transferiste ${formatArs(
            payment.amounts.sellerPayoutArs
          )} a ${payment.seller?.fullName ?? 'el vendedor'}.`,
          label: 'ID de operación bancaria',
          defaultValue: `REBIA-${payment.orderId.slice(0, 8)}`,
          confirmLabel: 'Continuar',
        });

        if (!operationId?.trim()) {
          return;
        }

        const accepted = await confirm({
          title: 'Confirmar transferencia',
          message: 'La venta quedará como transferida y el vendedor verá el comprobante.',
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
          title: 'Reintentar transferencia',
          message: 'Indicá por qué se reintenta la transferencia.',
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
            Transferí solo ventas completadas, sin disputa y con la cuenta de cobro lista. Cada caso
            muestra desde cuándo y hasta cuándo pagar.
          </p>
        </div>
        <p className="text-xs text-neutral-500">
          {counts.ready} para pagar ahora · {counts.all} en total
        </p>
      </header>

      <section className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-teal-200 bg-teal-50 p-3">
          <p className="text-[10px] font-bold uppercase tracking-wide text-teal-700">Pagar ahora</p>
          <p className="mt-1 text-xl font-black text-teal-900">{counts.ready}</p>
        </div>
        <div className="rounded-2xl border border-sky-200 bg-sky-50 p-3">
          <p className="text-[10px] font-bold uppercase tracking-wide text-sky-700">
            Por confirmar
          </p>
          <p className="mt-1 text-xl font-black text-sky-900">{counts.processing}</p>
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-3">
          <p className="text-[10px] font-bold uppercase tracking-wide text-neutral-400">
            Esperando
          </p>
          <p className="mt-1 text-xl font-black text-neutral-900">{counts.waiting}</p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3">
          <p className="text-[10px] font-bold uppercase tracking-wide text-amber-800">
            Revisar / no transferir
          </p>
          <p className="mt-1 text-xl font-black text-amber-900">
            {counts.attention + counts.no_pay}
          </p>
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
            const actionDisabled =
              payment.primaryAction === 'none' ||
              (payment.primaryAction !== 'open_case' && !isFinance);
            const from = payableFrom(payment);
            const showDeadline = deadlineVisible(payment);
            const showDates = !['no_pagar', 'reembolsado', 'cerrado', 'pagado'].includes(
              payment.operationalStatus
            );
            const overdue = payment.slaState === 'overdue';
            const dueSoon = payment.slaState === 'due_soon';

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
                      {overdue ? (
                        <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-bold text-red-700">
                          Pago demorado
                        </span>
                      ) : null}
                      {!overdue && dueSoon ? (
                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                          Vence pronto
                        </span>
                      ) : null}
                    </div>

                    <p className="mt-2 text-2xl font-black tracking-tight text-neutral-900">
                      {formatArs(payment.amounts.sellerPayoutArs)}
                    </p>
                    <p className="text-xs text-neutral-500">
                      al vendedor · {payment.seller?.fullName ?? 'Vendedor'}
                    </p>

                    <h2 className="mt-2 text-base font-black tracking-tight text-neutral-900">
                      {payment.listingTitle}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-neutral-600">
                      {payment.explanation}
                    </p>

                    {showDates ? (
                      <div className="mt-3 grid gap-2 rounded-xl bg-neutral-50 px-3 py-2 text-xs sm:grid-cols-2">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wide text-neutral-400">
                            Se puede pagar desde
                          </p>
                          <p className="mt-0.5 font-semibold text-neutral-800">
                            {from ? formatDateTime(from) : payableHint(payment)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wide text-neutral-400">
                            Pagar antes del
                          </p>
                          <p
                            className={`mt-0.5 font-semibold ${
                              overdue ? 'text-red-700' : 'text-neutral-800'
                            }`}
                          >
                            {showDeadline ? formatDateTime(payment.slaDueAt) : '—'}
                          </p>
                        </div>
                      </div>
                    ) : null}
                  </div>

                  <div className="flex shrink-0 flex-col items-stretch gap-2 sm:flex-row lg:flex-col lg:items-end">
                    <Link
                      className="inline-flex items-center justify-center gap-1 rounded-xl border border-neutral-300 px-3 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
                      href={`/admin/pagos/${payment.orderId}`}
                    >
                      Ver detalle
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
                            Preparar transferencia
                          </>
                        ) : null}
                        {payment.primaryAction === 'confirm_payment' ? (
                          <>
                            <Wallet className="h-3.5 w-3.5" strokeWidth={1.75} />
                            Confirmar transferencia
                          </>
                        ) : null}
                        {payment.primaryAction === 'retry_payment' ? (
                          <>
                            <Clock3 className="h-3.5 w-3.5" strokeWidth={1.75} />
                            Reintentar transferencia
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
