'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Mail, ShieldCheck, UserRound } from 'lucide-react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { useAuth } from '@/components/AuthProvider';
import { useDialog } from '@/components/DialogProvider';
import { startAdminDisputeMediation } from '@/lib/admin';
import { ApiError } from '@/lib/api';
import {
  getAdminDispute,
  sendAdminPrivateMessage,
  type AdminDisputeDetail,
  type AdminPrivateDisputeMessage,
} from '@/lib/admin';
import { disputeStatusLabel } from '@/lib/disputes';
import { formatArs } from '@/lib/listings';
import { formatDateTime } from '@/lib/orders';

function MessageThread({
  title,
  subtitle,
  messages,
  value,
  onChange,
  onSend,
  busy,
}: {
  title: string;
  subtitle: string;
  messages: AdminPrivateDisputeMessage[];
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  busy: boolean;
}) {
  return (
    <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
      <h2 className="text-sm font-bold text-neutral-900">{title}</h2>
      <p className="mt-1 text-xs text-neutral-500">{subtitle}</p>

      <div className="mt-3 flex max-h-72 flex-col gap-2 overflow-y-auto rounded-xl bg-neutral-50 p-2">
        {messages.length === 0 ? (
          <p className="px-2 py-3 text-xs text-neutral-500">Todavía no hay mensajes privados.</p>
        ) : (
          messages.map((message) => {
            const fromParty = message.senderRole === 'buyer' || message.senderRole === 'seller';

            return (
              <div
                className={`rounded-xl px-3 py-2 text-xs ${
                  fromParty ? 'bg-white text-neutral-700' : 'bg-teal-50 text-teal-900'
                }`}
                key={message.id}
              >
                <p className="font-bold">
                  {fromParty
                    ? (message.senderName ?? 'Parte')
                    : `Soporte${message.senderName ? ` · ${message.senderName}` : ''}`}
                </p>
                <p className="mt-1 whitespace-pre-line">{message.body}</p>
                <p className="mt-1 text-[10px] opacity-60">{formatDateTime(message.createdAt)}</p>
              </div>
            );
          })
        )}
      </div>

      <div className="mt-3 flex flex-col gap-2">
        <textarea
          className="min-h-20 rounded-xl border border-neutral-300 px-3 py-2 text-sm"
          maxLength={2000}
          placeholder={`Mensaje privado para ${title.toLowerCase()}`}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
        <button
          className="w-fit rounded-xl bg-teal-700 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
          disabled={busy || !value.trim()}
          type="button"
          onClick={onSend}
        >
          {busy ? 'Enviando.' : 'Enviar mensaje privado'}
        </button>
      </div>
    </section>
  );
}

function AdminDisputeDetailContent() {
  const params = useParams<{ id: string }>();
  const { user } = useAuth();
  const { confirm } = useDialog();
  const [detail, setDetail] = useState<AdminDisputeDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [buyerMessage, setBuyerMessage] = useState('');
  const [sellerMessage, setSellerMessage] = useState('');
  const [busyParty, setBusyParty] = useState<'buyer' | 'seller' | null>(null);
  const [mediateBusy, setMediateBusy] = useState(false);

  const disputeId = params?.id;
  const allowed = user?.role === 'admin' || user?.role === 'support';

  async function load() {
    if (!allowed || !disputeId) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await getAdminDispute(disputeId);
      setDetail(data);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'No pudimos cargar la disputa.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allowed, disputeId]);

  async function mediate() {
    if (!disputeId) {
      return;
    }

    const confirmed = await confirm({
      title: 'Pasar a mediación',
      message:
        'Se cierra la conversación directa entre comprador y vendedor. Desde ese momento solo pueden comunicarse con soporte por los hilos privados.',
      confirmLabel: 'Pasar a mediación',
    });

    if (!confirmed) {
      return;
    }

    setMediateBusy(true);
    setError(null);
    setMessage(null);

    try {
      await startAdminDisputeMediation(disputeId);
      await load();
      setMessage('La disputa pasó a mediación.');
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'No se pudo iniciar la mediación.');
    } finally {
      setMediateBusy(false);
    }
  }

  async function send(party: 'buyer' | 'seller') {
    if (!disputeId) {
      return;
    }

    const body = party === 'buyer' ? buyerMessage : sellerMessage;

    if (!body.trim()) {
      return;
    }

    setBusyParty(party);
    setError(null);
    setMessage(null);

    try {
      await sendAdminPrivateMessage(disputeId, party, body.trim());
      if (party === 'buyer') {
        setBuyerMessage('');
      } else {
        setSellerMessage('');
      }
      setMessage(`Mensaje privado enviado al ${party === 'buyer' ? 'comprador' : 'vendedor'}.`);
      await load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'No pudimos enviar el mensaje.');
    } finally {
      setBusyParty(null);
    }
  }

  if (!allowed) {
    return (
      <section className="rounded-2xl border border-neutral-200 bg-white p-6">
        <h1 className="text-lg font-black text-neutral-900">Sin permisos</h1>
      </section>
    );
  }

  if (loading) {
    return <p className="text-sm text-neutral-500">Cargando disputa.</p>;
  }

  if (!detail) {
    return (
      <div className="flex flex-col gap-3">
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error ?? 'No encontramos la disputa.'}
        </p>
        <Link className="text-sm font-semibold text-teal-700" href="/admin/disputas">
          Volver a disputas
        </Link>
      </div>
    );
  }

  const { dispute } = detail;
  const closed = ['resolved_refund', 'resolved_coupon', 'resolved_rejected', 'cancelled'].includes(
    dispute.status
  );

  return (
    <div className="flex flex-col gap-4">
      <div>
        <Link
          className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800"
          href="/admin/disputas"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
          Volver a disputas
        </Link>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-black tracking-tight text-neutral-900">
              {dispute.order.title}
            </h1>
            <p className="mt-1 text-xs text-neutral-500">
              Disputa {dispute.id.slice(0, 8)} · Orden {dispute.order.id.slice(0, 8)} ·{' '}
              {formatArs(dispute.order.totalAmountArs)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-fit rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
              {disputeStatusLabel(dispute.status)}
            </span>
            {dispute.inMediation ? (
              <span className="w-fit rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-800">
                En mediación
              </span>
            ) : (
              <button
                className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                disabled={mediateBusy || closed}
                onClick={() => void mediate()}
                type="button"
              >
                {mediateBusy ? 'Iniciando...' : 'Pasar a mediación'}
              </button>
            )}
          </div>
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

      <section className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {[
          { label: 'Comprador', profile: detail.buyer },
          { label: 'Vendedor', profile: detail.seller },
        ].map(({ label, profile }) => (
          <article
            className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm"
            key={label}
          >
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-teal-50 text-teal-700">
                <UserRound className="h-5 w-5" strokeWidth={1.75} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold uppercase tracking-wide text-neutral-400">
                  {label}
                </p>
                <h2 className="truncate text-sm font-black text-neutral-900">{profile.fullName}</h2>
                <p className="mt-1 flex items-center gap-1 truncate text-xs text-neutral-600">
                  <Mail className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                  {profile.email}
                </p>
                <p className="mt-1 flex items-center gap-1 text-[11px] text-neutral-500">
                  <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                  KYC: {profile.kycStatus}
                </p>
                <p className="mt-1 text-[11px] text-neutral-400">
                  Alta: {formatDateTime(profile.createdAt)}
                </p>
                <Link
                  className="mt-2 inline-flex text-[11px] font-semibold text-teal-700 hover:text-teal-800"
                  href={`/admin/usuarios/${profile.id}`}
                >
                  Ver perfil completo
                </Link>
              </div>
            </div>
          </article>
        ))}
      </section>

      <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
        <h2 className="text-sm font-bold text-neutral-900">Motivo y plazos</h2>
        <p className="mt-2 text-sm text-neutral-700">{dispute.description}</p>
        <p className="mt-2 text-xs text-neutral-500">
          {dispute.reasonLabel} · SLA: {formatDateTime(dispute.slaDueAt)}
        </p>
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <MessageThread
          busy={busyParty === 'buyer'}
          messages={detail.threads.buyer}
          onSend={() => void send('buyer')}
          onChange={setBuyerMessage}
          subtitle="Solo lo ve el comprador. El vendedor no puede leer este hilo."
          title="Comprador"
          value={buyerMessage}
        />
        <MessageThread
          busy={busyParty === 'seller'}
          messages={detail.threads.seller}
          onSend={() => void send('seller')}
          onChange={setSellerMessage}
          subtitle="Solo lo ve el vendedor. El comprador no puede leer este hilo."
          title="Vendedor"
          value={sellerMessage}
        />
      </section>

      {closed ? (
        <p className="rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs text-neutral-600">
          La disputa está cerrada. Los mensajes privados quedan visibles como historial.
        </p>
      ) : null}

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-bold text-neutral-900">Evidencia</h2>
          {dispute.evidence.length === 0 ? (
            <p className="mt-2 text-sm text-neutral-500">Sin evidencia cargada.</p>
          ) : (
            <div className="mt-2 flex flex-col gap-2">
              {dispute.evidence.map((item) => (
                <div className="rounded-xl bg-neutral-50 px-3 py-2 text-xs" key={item.id}>
                  <p className="font-bold text-neutral-800">
                    {item.kind} · {item.uploader?.fullName ?? 'Usuario'}
                  </p>
                  {item.body ? <p className="mt-1 text-neutral-600">{item.body}</p> : null}
                  {item.url ? (
                    <a
                      className="mt-1 block break-all font-semibold text-teal-700 underline"
                      href={item.url}
                      rel="noreferrer"
                      target="_blank"
                    >
                      {item.url}
                    </a>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-bold text-neutral-900">Actividad de la disputa</h2>
          <p className="mt-1 text-xs text-neutral-500">
            Incluye la apertura, los mensajes entre comprador y vendedor, la evidencia y las
            resoluciones. Los mensajes privados con soporte van aparte.
          </p>
          <div className="mt-2 flex flex-col gap-2">
            {dispute.events.map((event) => (
              <div className="rounded-xl bg-neutral-50 px-3 py-2 text-xs" key={event.id}>
                <p className="font-semibold text-neutral-800">{event.type}</p>
                {event.message ? <p className="mt-1 text-neutral-600">{event.message}</p> : null}
                <p className="mt-1 text-[10px] text-neutral-400">
                  {formatDateTime(event.createdAt)} · {event.actor?.fullName ?? 'Sistema'}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

export default function AdminDisputeDetailPage() {
  return (
    <ProtectedRoute>
      <AdminDisputeDetailContent />
    </ProtectedRoute>
  );
}
