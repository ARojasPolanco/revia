'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Banknote, CircleAlert, Clock3, Wallet } from 'lucide-react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { useAuth } from '@/components/AuthProvider';
import { useDialog } from '@/components/DialogProvider';
import { ApiError } from '@/lib/api';
import {
  confirmAdminPayment,
  getAdminPayment,
  notifyPaymentSeller,
  refundAdminOrder,
  resolveAdminDispute,
  retryAdminPayment,
  startAdminPayment,
  type AdminPaymentDetail,
  type PaymentSeverity,
} from '@/lib/admin';
import { formatArs } from '@/lib/listings';
import { formatDateTime, orderStatusLabel } from '@/lib/orders';
import { payoutStatusLabel } from '@/lib/payouts';

const severityStyles: Record<PaymentSeverity, string> = {
  green: 'border-teal-200 bg-teal-50 text-teal-800',
  yellow: 'border-amber-200 bg-amber-50 text-amber-900',
  red: 'border-red-200 bg-red-50 text-red-700',
  blue: 'border-sky-200 bg-sky-50 text-sky-800',
  gray: 'border-neutral-200 bg-neutral-50 text-neutral-600',
};

function AdminPaymentDetailPage() {
  const params = useParams<{ orderId: string }>();
  const { user } = useAuth();
  const { confirm, prompt } = useDialog();
  const [payment, setPayment] = useState<AdminPaymentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');

  const orderedId = params?.orderId;
  const allowed = user ? ['admin', 'finance', 'support'].includes(user.role) : false;

  async function load() {
    if (!allowed || !orderedId) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await getAdminPayment(orderedId);
      setPayment(result.payment);
      setRefundAmount(String(result.payment.amounts.totalAmountArs));
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'No pudimos cargar el pago.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allowed, orderedId]);

  async function run(action: () => Promise<{ message: string }>) {
    setBusy(true);
    setError(null);
    setMessage(null);

    try {
      const result = await action();
      setMessage(result.message);
      await load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'No pudimos completar la acción.');
    } finally {
      setBusy(false);
    }
  }

  async function startPayment() {
    if (!payment) {
      return;
    }

    const accepted = await confirm({
      title: 'Iniciar pago',
      message: `Vas a iniciar el pago de ${formatArs(payment.amounts.sellerPayoutArs)} a ${
        payment.seller?.fullName ?? 'el vendedor'
      }. Esto todavía no transfiere el dinero.`,
      confirmLabel: 'Iniciar pago',
    });

    if (!accepted) {
      return;
    }

    await run(() => startAdminPayment(payment.orderId));
  }

  async function confirmPayment() {
    if (!payment) {
      return;
    }

    const operationId = await prompt({
      title: 'Confirmar transferencia',
      message: `Confirmá solo si ya transferiste ${formatArs(payment.amounts.sellerPayoutArs)}.`,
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

    await run(() => confirmAdminPayment(payment.orderId, { operationId: operationId.trim() }));
  }

  async function retryPayment() {
    if (!payment) {
      return;
    }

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

    await run(() => retryAdminPayment(payment.orderId, { reason: reason.trim() }));
  }

  async function notifySeller() {
    if (!payment) {
      return;
    }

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

    await run(() => notifyPaymentSeller(payment.orderId));
  }

  async function resolveDispute(resolution: 'refund_money' | 'refund_coupon' | 'reject') {
    if (!payment?.dispute) {
      return;
    }

    const notes = await prompt({
      title: 'Resolver disputa',
      message: 'Agregá una nota interna sobre la resolución.',
      label: 'Notas',
      multiline: true,
      confirmLabel: 'Continuar',
    });

    if (!notes?.trim()) {
      return;
    }

    const accepted = await confirm({
      title: 'Confirmar resolución',
      message:
        resolution === 'refund_money'
          ? 'Se reembolsará el dinero al comprador.'
          : resolution === 'refund_coupon'
            ? 'Se emitirá un cupón al comprador.'
            : 'Se rechazará la disputa y se habilitará el pago al vendedor.',
      confirmLabel: 'Resolver',
      tone: resolution === 'refund_money' ? 'danger' : 'default',
    });

    if (!accepted) {
      return;
    }

    await run(async () => {
      await resolveAdminDispute(payment.dispute!.id, {
        resolution,
        notes: notes.trim(),
      });
      return { message: 'Disputa resuelta.' };
    });
  }

  async function refund() {
    if (!payment) {
      return;
    }

    const parsedAmount = Number(refundAmount);

    if (!Number.isInteger(parsedAmount) || parsedAmount <= 0) {
      setError('Ingresá un monto válido.');
      return;
    }

    if (refundReason.trim().length < 5) {
      setError('Indicá un motivo de al menos 5 caracteres.');
      return;
    }

    const accepted = await confirm({
      title: 'Reembolsar comprador',
      message: `Se devolverán ${formatArs(parsedAmount)} al comprador por el pago original.`,
      confirmLabel: 'Reembolsar',
      tone: 'danger',
    });

    if (!accepted) {
      return;
    }

    await run(async () => {
      const result = await refundAdminOrder(payment.orderId, {
        amountArs: parsedAmount === payment.amounts.totalAmountArs ? undefined : parsedAmount,
        reason: refundReason.trim(),
      });
      setRefundReason('');
      return { message: result.message };
    });
  }

  if (!allowed) {
    return (
      <section className="rounded-2xl border border-neutral-200 bg-white p-6">
        <h1 className="text-lg font-black text-neutral-900">Sin permisos</h1>
      </section>
    );
  }

  if (loading) {
    return <p className="text-sm text-neutral-500">Cargando pago.</p>;
  }

  if (error && !payment) {
    return (
      <div className="flex flex-col gap-3">
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </p>
        <Link className="text-sm font-semibold text-teal-700" href="/admin/pagos">
          Volver a pagos
        </Link>
      </div>
    );
  }

  if (!payment) {
    return null;
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <Link
          className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800"
          href="/admin/pagos"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
          Volver a pagos
        </Link>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-black tracking-tight text-neutral-900">
              {payment.listingTitle}
            </h1>
            <p className="mt-1 text-xs text-neutral-500">
              Pedido {payment.orderId} · {formatDateTime(payment.createdAt)}
            </p>
          </div>
          <span
            className={`inline-flex w-fit items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${severityStyles[payment.severity]}`}
          >
            {payment.operationalLabel}
          </span>
        </div>
      </div>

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

      <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
        <p className="text-sm font-bold text-neutral-900">Siguiente paso</p>
        <p className="mt-1 text-sm text-neutral-600">{payment.explanation}</p>
        {payment.claimWindowEndsAt && payment.operationalStatus === 'ventana_reclamo' ? (
          <p className="mt-1 text-xs font-semibold text-sky-800">
            Reclamo hasta: {formatDateTime(payment.claimWindowEndsAt)}
          </p>
        ) : null}

        {payment.blockReasons.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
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

        <div className="mt-4 flex flex-wrap gap-2">
          {payment.permissions.canStartPayment ? (
            <button
              className="rounded-xl bg-teal-700 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
              disabled={busy}
              type="button"
              onClick={() => void startPayment()}
            >
              <Banknote className="mr-1 inline h-3.5 w-3.5" strokeWidth={1.75} />
              Iniciar pago
            </button>
          ) : null}
          {payment.permissions.canConfirmPayment ? (
            <button
              className="rounded-xl bg-teal-700 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
              disabled={busy}
              type="button"
              onClick={() => void confirmPayment()}
            >
              <Wallet className="mr-1 inline h-3.5 w-3.5" strokeWidth={1.75} />
              Confirmar transferencia
            </button>
          ) : null}
          {payment.permissions.canRetryPayment ? (
            <button
              className="rounded-xl border border-amber-300 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-50 disabled:opacity-50"
              disabled={busy}
              type="button"
              onClick={() => void retryPayment()}
            >
              <Clock3 className="mr-1 inline h-3.5 w-3.5" strokeWidth={1.75} />
              Reintentar pago
            </button>
          ) : null}
          {payment.permissions.canNotifySeller ? (
            <button
              className="rounded-xl border border-amber-300 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-50 disabled:opacity-50"
              disabled={busy}
              type="button"
              onClick={() => void notifySeller()}
            >
              <CircleAlert className="mr-1 inline h-3.5 w-3.5" strokeWidth={1.75} />
              Avisar al vendedor
            </button>
          ) : null}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-neutral-200 bg-white p-4">
          <p className="text-[11px] uppercase tracking-wide text-neutral-400">Vendedor recibe</p>
          <p className="mt-1 text-xl font-black text-neutral-900">
            {formatArs(payment.amounts.sellerPayoutArs)}
          </p>
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-4">
          <p className="text-[11px] uppercase tracking-wide text-neutral-400">Comprador pagó</p>
          <p className="mt-1 text-xl font-black text-neutral-900">
            {formatArs(payment.amounts.totalAmountArs)}
          </p>
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-4">
          <p className="text-[11px] uppercase tracking-wide text-neutral-400">Tasa REVIA</p>
          <p className="mt-1 text-xl font-black text-neutral-900">
            {formatArs(payment.amounts.tasaAmountArs)}
          </p>
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-4">
          <p className="text-[11px] uppercase tracking-wide text-neutral-400">Reembolsado</p>
          <p className="mt-1 text-xl font-black text-neutral-900">
            {formatArs(payment.amounts.refundedAmountArs)}
          </p>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-bold text-neutral-900">Partes y cuenta</h2>
          <div className="mt-3 flex flex-col gap-2 text-sm text-neutral-600">
            <p>
              <span className="text-neutral-400">Comprador:</span>{' '}
              <span className="font-semibold text-neutral-800">
                {payment.buyer?.fullName ?? '-'}
              </span>{' '}
              <span className="text-xs">{payment.buyer?.email}</span>
            </p>
            <p>
              <span className="text-neutral-400">Vendedor:</span>{' '}
              <span className="font-semibold text-neutral-800">
                {payment.seller?.fullName ?? '-'}
              </span>{' '}
              <span className="text-xs">{payment.seller?.email}</span>
            </p>
            <p>
              <span className="text-neutral-400">Cuenta:</span>{' '}
              {payment.account
                ? `${payment.account.accountFull ?? payment.account.accountMasked} · ${
                    payment.account.holderName
                  }`
                : 'Sin cuenta de cobro'}
            </p>
            <p>
              <span className="text-neutral-400">Titular:</span>{' '}
              {payment.account?.holderMatchesKyc ? 'Coincide con KYC' : 'Revisar'}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-bold text-neutral-900">Pago del comprador y transferencia</h2>
          <div className="mt-3 flex flex-col gap-1 text-sm text-neutral-600">
            <p>Pago original: {payment.payment?.status ?? 'Sin pago'}</p>
            {payment.payment ? <p>Monto: {formatArs(payment.payment.amountArs)}</p> : null}
            <p>
              Transferencia:{' '}
              {payment.payout ? payoutStatusLabel(payment.payout.status) : 'Sin transferencia'}
            </p>
            {payment.payout ? <p>Fecha límite: {formatDateTime(payment.payout.slaDueAt)}</p> : null}
            {payment.payout?.blockReasonLabel ? (
              <p>Bloqueo: {payment.payout.blockReasonLabel}</p>
            ) : null}
            {payment.payout?.operationId ? <p>Operación: {payment.payout.operationId}</p> : null}
            {payment.payout?.failureReason ? <p>Fallo: {payment.payout.failureReason}</p> : null}
          </div>
        </div>
      </section>

      {payment.dispute ? (
        <section className="rounded-2xl border border-red-200 bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-sm font-bold text-red-800">Disputa</h2>
              <p className="mt-1 text-sm text-neutral-700">{payment.dispute.description}</p>
              <p className="mt-1 text-xs text-neutral-500">
                {payment.dispute.statusLabel} · SLA {formatDateTime(payment.dispute.slaDueAt)}
              </p>
            </div>
          </div>

          {payment.permissions.canResolveDispute ? (
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                className="rounded-xl border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                disabled={busy}
                type="button"
                onClick={() => void resolveDispute('refund_money')}
              >
                Reembolsar dinero
              </button>
              <button
                className="rounded-xl border border-amber-300 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-50 disabled:opacity-50"
                disabled={busy}
                type="button"
                onClick={() => void resolveDispute('refund_coupon')}
              >
                Emitir cupón
              </button>
              <button
                className="rounded-xl border border-neutral-300 px-3 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 disabled:opacity-50"
                disabled={busy}
                type="button"
                onClick={() => void resolveDispute('reject')}
              >
                Rechazar disputa
              </button>
            </div>
          ) : null}
        </section>
      ) : null}

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-bold text-neutral-900">Devoluciones al comprador</h2>
          <p className="mt-1 text-xs text-neutral-500">
            Se devuelve a {payment.buyer?.fullName ?? 'el comprador'}
            {payment.buyer?.email ? ` · ${payment.buyer.email}` : ''}.
          </p>
          {payment.refunds.length === 0 ? (
            <p className="mt-2 text-sm text-neutral-500">Sin reembolsos.</p>
          ) : (
            <div className="mt-2 flex flex-col gap-2">
              {payment.refunds.map((refund) => (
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

          {payment.permissions.canRefund ? (
            <div className="mt-4 flex flex-col gap-2 border-t border-neutral-100 pt-4">
              <h3 className="text-xs font-bold uppercase tracking-wide text-neutral-400">
                Devolver dinero
              </h3>
              <input
                className="rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                inputMode="numeric"
                placeholder="Monto ARS"
                value={refundAmount}
                onChange={(event) => setRefundAmount(event.target.value)}
              />
              <textarea
                className="min-h-20 rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                placeholder="Motivo del reembolso"
                value={refundReason}
                onChange={(event) => setRefundReason(event.target.value)}
              />
              <button
                className="rounded-xl border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                disabled={busy}
                type="button"
                onClick={() => void refund()}
              >
                Reembolsar al comprador
              </button>
            </div>
          ) : null}
        </div>

        <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-bold text-neutral-900">Historial</h2>
          <div className="mt-3 flex flex-col gap-2">
            {payment.timeline.map((event) => (
              <div
                className="rounded-xl bg-neutral-50 px-3 py-2 text-xs"
                key={`${event.source}-${event.id}`}
              >
                <p className="font-semibold text-neutral-800">{event.label}</p>
                <p className="mt-1 text-neutral-500">
                  {formatDateTime(event.createdAt)} · {event.actor?.email ?? 'Sistema'}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <details className="rounded-2xl border border-neutral-200 bg-white p-4 text-xs text-neutral-500">
        <summary className="cursor-pointer font-semibold text-neutral-700">Detalle técnico</summary>
        <p className="mt-2">Estado de orden: {orderStatusLabel(payment.orderStatus)}</p>
        <p className="mt-1">
          Estado de transferencia: {payment.payout?.status ?? 'sin transferencia'}
        </p>
        <p className="mt-1">Estado de disputa: {payment.dispute?.status ?? 'sin disputa'}</p>
      </details>
    </div>
  );
}

export default function AdminPaymentDetailRoute() {
  return (
    <ProtectedRoute>
      <AdminPaymentDetailPage />
    </ProtectedRoute>
  );
}
