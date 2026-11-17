'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { AlignLeft, ExternalLink, ImagePlus, Link2, Upload, X } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import { useDialog } from '@/components/DialogProvider';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { ApiError, apiFetch } from '@/lib/api';
import {
  disputeEventLabel,
  disputeStatusLabel,
  getPrivateDisputeMessages,
  sendPrivateDisputeMessage,
  type Dispute,
  type PrivateDisputeMessage,
} from '@/lib/disputes';
import { formatArs } from '@/lib/listings';
import { formatDateTime } from '@/lib/orders';

const evidenceTabs = [
  { value: 'image', label: 'Foto', icon: ImagePlus },
  { value: 'link', label: 'Enlace', icon: Link2 },
  { value: 'text', label: 'Texto', icon: AlignLeft },
] as const;

type EvidenceKind = (typeof evidenceTabs)[number]['value'];

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function DisputeDetailContent() {
  const params = useParams<{ id: string }>();
  const disputeId = typeof params.id === 'string' ? params.id : '';
  const { user } = useAuth();
  const { prompt } = useDialog();
  const [dispute, setDispute] = useState<Dispute | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [messageBusy, setMessageBusy] = useState(false);
  const [evidenceKind, setEvidenceKind] = useState<EvidenceKind>('image');
  const [evidenceFile, setEvidenceFile] = useState<File | null>(null);
  const [evidencePreview, setEvidencePreview] = useState<string | null>(null);
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [evidenceBody, setEvidenceBody] = useState('');
  const [evidenceBusy, setEvidenceBusy] = useState(false);
  const [evidenceError, setEvidenceError] = useState<string | null>(null);
  const evidenceFileInput = useRef<HTMLInputElement>(null);
  const [offerBusy, setOfferBusy] = useState(false);
  const [privateMessages, setPrivateMessages] = useState<PrivateDisputeMessage[]>([]);
  const [privateMessage, setPrivateMessage] = useState('');
  const [privateBusy, setPrivateBusy] = useState(false);

  const load = useCallback(async () => {
    if (!disputeId) {
      return;
    }

    try {
      const data = await apiFetch<{ dispute: Dispute }>(`/disputes/${disputeId}`);
      setDispute(data.dispute);

      if (user?.role !== 'admin' && user?.role !== 'support') {
        setPrivateMessages(await getPrivateDisputeMessages(disputeId));
      }
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'No se pudo cargar la disputa.');
    } finally {
      setLoading(false);
    }
  }, [disputeId, user?.role]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!evidenceFile) {
      setEvidencePreview(null);
      return;
    }

    const preview = URL.createObjectURL(evidenceFile);
    setEvidencePreview(preview);

    return () => URL.revokeObjectURL(preview);
  }, [evidenceFile]);

  function selectEvidenceFile(file: File | null) {
    setEvidenceError(null);

    if (!file) {
      setEvidenceFile(null);
      return;
    }

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setEvidenceError('Formato no válido. Usá JPG, PNG o WebP.');
      setEvidenceFile(null);

      if (evidenceFileInput.current) {
        evidenceFileInput.current.value = '';
      }

      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setEvidenceError('La imagen supera los 5 MB.');
      setEvidenceFile(null);

      if (evidenceFileInput.current) {
        evidenceFileInput.current.value = '';
      }

      return;
    }

    setEvidenceFile(file);
  }

  function changeEvidenceKind(kind: EvidenceKind) {
    setEvidenceKind(kind);
    setEvidenceError(null);

    if (kind !== 'image') {
      setEvidenceFile(null);

      if (evidenceFileInput.current) {
        evidenceFileInput.current.value = '';
      }
    }
  }

  function clearEvidenceFile() {
    setEvidenceFile(null);
    setEvidenceError(null);

    if (evidenceFileInput.current) {
      evidenceFileInput.current.value = '';
    }
  }

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessageBusy(true);
    setError(null);

    try {
      await apiFetch(`/disputes/${disputeId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ body: message }),
      });
      setMessage('');
      await load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'No se pudo enviar el mensaje.');
    } finally {
      setMessageBusy(false);
    }
  }

  async function sendPrivateSupportMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPrivateBusy(true);
    setError(null);

    try {
      await sendPrivateDisputeMessage(disputeId, privateMessage);
      setPrivateMessage('');
      await load();
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : 'No se pudo enviar el mensaje privado.'
      );
    } finally {
      setPrivateBusy(false);
    }
  }
  async function sendEvidence(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (evidenceKind === 'image' && !evidenceFile) {
      setEvidenceError('Elegí una imagen para subir como evidencia.');
      return;
    }

    if (evidenceKind === 'text' && !evidenceBody.trim()) {
      setEvidenceError('Escribí una descripción de la evidencia.');
      return;
    }

    if (evidenceKind === 'link' && !evidenceUrl.trim() && !evidenceBody.trim()) {
      setEvidenceError('Agregá un enlace o una descripción.');
      return;
    }

    setEvidenceBusy(true);
    setEvidenceError(null);

    try {
      if (evidenceKind === 'image' && evidenceFile) {
        const formData = new FormData();
        formData.append('image', evidenceFile);

        if (evidenceBody.trim()) {
          formData.append('body', evidenceBody.trim());
        }

        await apiFetch(`/disputes/${disputeId}/evidence/image`, {
          method: 'POST',
          body: formData,
        });
        clearEvidenceFile();
      } else {
        await apiFetch(`/disputes/${disputeId}/evidence`, {
          method: 'POST',
          body: JSON.stringify({
            kind: evidenceKind,
            url: evidenceUrl || undefined,
            body: evidenceBody || undefined,
          }),
        });
      }

      setEvidenceUrl('');
      setEvidenceBody('');
      await load();
    } catch (caught) {
      setEvidenceError(
        caught instanceof ApiError ? caught.message : 'No se pudo agregar la evidencia.'
      );
    } finally {
      setEvidenceBusy(false);
    }
  }

  async function sellerOffer(type: 'partial_refund' | 'cover_return') {
    let amountArs: number | undefined;

    if (type === 'partial_refund') {
      const raw = await prompt({
        title: 'Ofrecer reembolso parcial',
        message: `El comprador verá la oferta en la disputa. Total de la orden: ${formatArs(
          dispute?.order.totalAmountArs ?? 0
        )}.`,
        label: 'Monto en ARS',
        inputType: 'number',
        confirmLabel: 'Enviar oferta',
      });

      if (!raw?.trim()) {
        return;
      }

      amountArs = Number(raw);

      if (!Number.isFinite(amountArs) || amountArs <= 0) {
        setError('Ingresá un monto válido.');
        return;
      }
    }

    setOfferBusy(true);
    setError(null);

    try {
      await apiFetch(`/disputes/${disputeId}/offer`, {
        method: 'POST',
        body: JSON.stringify({ type, amountArs }),
      });
      await load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'No se pudo enviar la oferta.');
    } finally {
      setOfferBusy(false);
    }
  }

  if (loading) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-3xl items-center justify-center px-5">
        <p className="text-sm text-neutral-500">Cargando disputa.</p>
      </main>
    );
  }

  if (!dispute) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center gap-4 px-5 py-12">
        <h1 className="text-2xl font-black tracking-tight text-neutral-900">
          No encontramos esa disputa
        </h1>
        <Link className="text-sm font-semibold text-teal-700" href="/disputas">
          Volver a mis disputas
        </Link>
        {error ? <p className="text-sm text-red-700">{error}</p> : null}
      </main>
    );
  }

  const isSeller = user?.id === dispute.seller?.id;
  const isStaff = user?.role === 'admin' || user?.role === 'support';
  const closed = ['resolved_refund', 'resolved_coupon', 'resolved_rejected', 'cancelled'].includes(
    dispute.status
  );

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col gap-5 px-5 py-12">
      <Link
        className="text-sm font-semibold text-teal-700"
        href={isStaff ? '/admin/disputas' : '/disputas'}
      >
        ← {isStaff ? 'Volver a disputas' : 'Volver a mis disputas'}
      </Link>

      <section className="flex flex-col gap-3 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-xs uppercase tracking-wide text-neutral-400">Disputa</p>
            <h1 className="text-2xl font-black tracking-tight text-neutral-900">
              {dispute.order.title}
            </h1>
            <p className="mt-1 text-xs text-neutral-500">
              {dispute.reasonLabel} · {formatArs(dispute.order.totalAmountArs)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
              {disputeStatusLabel(dispute.status)}
            </span>
            {dispute.inMediation ? (
              <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-800">
                En mediación
              </span>
            ) : null}
          </div>
        </div>

        <p className="whitespace-pre-line text-sm text-neutral-600">{dispute.description}</p>
        <p className="text-[11px] text-neutral-400">
          Abierta: {formatDateTime(dispute.createdAt)} · SLA: {formatDateTime(dispute.slaDueAt)}
        </p>

        {dispute.resolutionNotes ? (
          <p className="rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs text-neutral-600">
            Resolución: {dispute.resolutionNotes}
          </p>
        ) : null}

        {dispute.refund ? (
          <p className="rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs text-teal-900">
            Reembolso {dispute.refund.refundType} de {formatArs(dispute.refund.amountArs)} ·{' '}
            {dispute.refund.status}
          </p>
        ) : null}

        {dispute.coupon ? (
          <p className="rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs text-teal-900">
            Cupón emitido: <strong>{dispute.coupon.code}</strong> por{' '}
            {formatArs(dispute.coupon.amountArs)}
          </p>
        ) : null}
      </section>

      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-bold text-neutral-900">Actividad de la disputa</h2>
        <p className="mt-1 text-xs text-neutral-500">
          Mensajes compartidos entre comprador y vendedor, evidencia y cambios de estado. Los
          mensajes privados con soporte están más abajo.
        </p>
        <ol className="mt-3 flex flex-col gap-3">
          {dispute.events.map((event) => (
            <li className="flex gap-3" key={event.id}>
              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-amber-500" />
              <div>
                <p className="text-sm font-semibold text-neutral-800">
                  {disputeEventLabel(event.type)}
                </p>
                {event.message ? <p className="text-xs text-neutral-600">{event.message}</p> : null}
                <p className="text-[11px] text-neutral-400">
                  {formatDateTime(event.createdAt)}
                  {event.actor ? ` · ${event.actor.fullName}` : ''}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
        <div className="flex items-start gap-3 border-b border-neutral-100 px-5 py-4 sm:px-6">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <ImagePlus className="h-5 w-5" strokeWidth={1.75} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-black tracking-tight text-neutral-900">Evidencia</h2>
              <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[11px] font-semibold text-neutral-500">
                {dispute.evidence.length}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-neutral-500">
              Fotos, enlaces y descripciones que respaldan el caso.
            </p>
          </div>
        </div>

        <div className="px-5 py-5 sm:px-6">
          {dispute.evidence.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-neutral-200 bg-neutral-50/70 px-5 py-9 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-neutral-400 shadow-sm">
                <ImagePlus className="h-5 w-5" strokeWidth={1.75} />
              </span>
              <p className="mt-3 text-sm font-bold text-neutral-900">Todavía no hay evidencia</p>
              <p className="mt-1 max-w-sm text-xs leading-relaxed text-neutral-500">
                Adjuntá una foto clara, un enlace o una descripción para que soporte pueda revisar
                el caso.
              </p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {dispute.evidence.map((item) => (
                <article
                  className="group flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white"
                  key={item.id}
                >
                  {item.kind === 'image' && item.url ? (
                    <a
                      className="block overflow-hidden bg-neutral-100"
                      href={item.url}
                      rel="noreferrer"
                      target="_blank"
                    >
                      <img
                        alt="Evidencia de la disputa"
                        className="h-44 w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                        loading="lazy"
                        src={item.url}
                      />
                    </a>
                  ) : null}

                  <div className="flex flex-1 flex-col gap-2.5 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-neutral-100 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-neutral-500">
                        {item.kind === 'image' ? (
                          <ImagePlus className="h-3 w-3" strokeWidth={2} />
                        ) : item.kind === 'link' ? (
                          <Link2 className="h-3 w-3" strokeWidth={2} />
                        ) : (
                          <AlignLeft className="h-3 w-3" strokeWidth={2} />
                        )}
                        {item.kind === 'image' ? 'Foto' : item.kind === 'link' ? 'Enlace' : 'Texto'}
                      </span>
                      <span className="text-[10px] text-neutral-400">
                        {formatDateTime(item.createdAt)}
                      </span>
                    </div>

                    {item.body ? (
                      <p className="text-sm leading-relaxed text-neutral-700">{item.body}</p>
                    ) : null}

                    {item.url && item.kind !== 'image' ? (
                      <a
                        className="mt-auto inline-flex w-fit items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-800"
                        href={item.url}
                        rel="noreferrer"
                        target="_blank"
                      >
                        <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Abrir enlace
                      </a>
                    ) : null}

                    <p className="mt-auto text-[11px] text-neutral-400">
                      Subido por {item.uploader?.fullName ?? 'Usuario'}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          )}

          {isStaff ? (
            <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              Vista de soporte: la evidencia y los mensajes los cargan el comprador y el vendedor.
            </p>
          ) : null}

          {!closed && !isStaff ? (
            <div className="mt-5 rounded-2xl border border-neutral-200 bg-neutral-50/80 p-4 sm:p-5">
              <div>
                <h3 className="text-sm font-black text-neutral-900">Agregar evidencia</h3>
                <p className="mt-1 text-xs text-neutral-500">
                  Subí una foto o dejá un enlace o una descripción.
                  {dispute.inMediation
                    ? ' Podés seguir agregando evidencia durante la mediación.'
                    : ''}
                </p>
              </div>

              <form className="mt-4 flex flex-col gap-3" onSubmit={sendEvidence}>
                <div className="inline-flex w-fit rounded-xl border border-neutral-200 bg-white p-1 shadow-sm">
                  {evidenceTabs.map((tab) => {
                    const Icon = tab.icon;
                    const active = evidenceKind === tab.value;

                    return (
                      <button
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                          active
                            ? 'bg-teal-50 text-teal-800'
                            : 'text-neutral-500 hover:text-neutral-800'
                        }`}
                        key={tab.value}
                        onClick={() => changeEvidenceKind(tab.value)}
                        type="button"
                      >
                        <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                {evidenceKind === 'image' ? (
                  <div>
                    <input
                      ref={evidenceFileInput}
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      onChange={(event) => {
                        selectEvidenceFile(event.target.files?.[0] ?? null);
                        event.target.value = '';
                      }}
                      type="file"
                    />

                    {evidencePreview && evidenceFile ? (
                      <div className="relative overflow-hidden rounded-2xl border border-neutral-200 bg-white">
                        <img
                          alt="Vista previa de la evidencia"
                          className="h-56 w-full object-cover sm:h-64"
                          src={evidencePreview}
                        />
                        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-[#160d1a]/75 px-3 py-3">
                          <div className="min-w-0 text-white">
                            <p className="truncate text-xs font-bold">{evidenceFile.name}</p>
                            <p className="mt-0.5 text-[10px] text-white/70">
                              {formatFileSize(evidenceFile.size)} · Lista para subir
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <button
                              className="rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-bold text-neutral-900 hover:bg-neutral-100"
                              onClick={() => evidenceFileInput.current?.click()}
                              type="button"
                            >
                              Cambiar
                            </button>
                            <button
                              aria-label="Quitar imagen"
                              className="rounded-lg bg-white/15 p-1.5 text-white hover:bg-white/25"
                              onClick={clearEvidenceFile}
                              type="button"
                            >
                              <X className="h-4 w-4" strokeWidth={2} />
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <button
                        className="flex w-full flex-col items-center justify-center rounded-2xl border border-dashed border-neutral-300 bg-white px-5 py-9 text-center transition-colors hover:border-teal-400 hover:bg-teal-50/40"
                        onClick={() => evidenceFileInput.current?.click()}
                        type="button"
                      >
                        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-teal-50 text-teal-700">
                          <Upload className="h-5 w-5" strokeWidth={1.75} />
                        </span>
                        <span className="mt-3 text-sm font-bold text-neutral-900">
                          Subir una foto
                        </span>
                        <span className="mt-1 text-xs text-neutral-500">
                          JPG, PNG o WebP · hasta 5 MB
                        </span>
                      </button>
                    )}
                  </div>
                ) : null}

                {evidenceKind === 'link' ? (
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-neutral-700">Enlace</span>
                    <input
                      className="rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-800 shadow-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                      onChange={(event) => setEvidenceUrl(event.target.value)}
                      placeholder="https://..."
                      type="url"
                      value={evidenceUrl}
                    />
                  </label>
                ) : null}

                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold text-neutral-700">
                    {evidenceKind === 'text' ? 'Descripción' : 'Descripción (opcional)'}
                  </span>
                  <textarea
                    className="min-h-24 resize-y rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-800 shadow-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                    maxLength={2000}
                    onChange={(event) => setEvidenceBody(event.target.value)}
                    placeholder={
                      evidenceKind === 'text'
                        ? 'Contanos qué pasó y qué querés resolver.'
                        : 'Agregá contexto para soporte.'
                    }
                    value={evidenceBody}
                  />
                </label>

                {evidenceError ? (
                  <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    {evidenceError}
                  </p>
                ) : null}

                <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-[11px] leading-relaxed text-neutral-400">
                    La evidencia queda visible para ambas partes y soporte.
                  </p>
                  <button
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
                    disabled={
                      evidenceBusy ||
                      (evidenceKind === 'image'
                        ? !evidenceFile
                        : evidenceKind === 'text'
                          ? !evidenceBody.trim()
                          : !evidenceUrl.trim() && !evidenceBody.trim())
                    }
                    type="submit"
                  >
                    <Upload className="h-4 w-4" strokeWidth={1.75} />
                    {evidenceBusy ? 'Subiendo...' : 'Agregar evidencia'}
                  </button>
                </div>
              </form>
            </div>
          ) : null}
        </div>
      </section>

      {!closed ? (
        <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-neutral-900">Mensajes</h2>
          {isStaff ? (
            <p className="mt-2 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs text-teal-900">
              Tus mensajes los ven el comprador y el vendedor.
            </p>
          ) : null}

          {dispute.canExchangeMessages ? (
            <form className="mt-3 flex flex-col gap-2" onSubmit={sendMessage}>
              <textarea
                className="min-h-20 rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                maxLength={2000}
                placeholder={
                  isStaff
                    ? 'Escribí un mensaje para el comprador y el vendedor.'
                    : 'Escribí un mensaje para la otra parte.'
                }
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                required
              />
              <button
                className="w-fit rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                type="submit"
                disabled={messageBusy}
              >
                {messageBusy ? 'Enviando.' : 'Enviar mensaje'}
              </button>
            </form>
          ) : (
            <p className="mt-3 rounded-xl border border-sky-200 bg-sky-50 px-3 py-3 text-xs leading-relaxed text-sky-900">
              La conversación directa está cerrada porque la disputa entró en mediación. Podés
              seguir comunicándote con soporte desde el canal privado.
            </p>
          )}

          {isSeller ? (
            <div className="mt-4 flex flex-wrap gap-2 border-t border-neutral-200 pt-3">
              <button
                className="rounded-lg border border-teal-700 px-3 py-1.5 text-xs font-semibold text-teal-700 disabled:opacity-60"
                type="button"
                onClick={() => void sellerOffer('partial_refund')}
                disabled={offerBusy}
              >
                Ofrecer reembolso parcial
              </button>
              <button
                className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-semibold text-neutral-800 disabled:opacity-60"
                type="button"
                onClick={() => void sellerOffer('cover_return')}
                disabled={offerBusy}
              >
                Cubrir envío de devolución
              </button>
            </div>
          ) : null}
        </section>
      ) : null}

      {!isStaff ? (
        <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-neutral-900">
            {dispute.inMediation ? 'Mediación con soporte' : 'Mensajes privados con soporte'}
          </h2>
          <p className="mt-1 text-xs text-neutral-500">
            {dispute.inMediation
              ? 'Soporte está mediando el caso. Este hilo es privado y la otra parte no puede leerlo.'
              : 'Este hilo es privado entre vos y soporte. La otra parte no puede verlo.'}
          </p>

          <div className="mt-3 flex max-h-72 flex-col gap-2 overflow-y-auto rounded-xl bg-neutral-50 p-2">
            {privateMessages.length === 0 ? (
              <p className="px-2 py-3 text-xs text-neutral-500">
                Todavía no hay mensajes privados.
              </p>
            ) : (
              privateMessages.map((item) => {
                const fromStaff = item.senderRole === 'support' || item.senderRole === 'admin';

                return (
                  <div
                    className={`rounded-xl px-3 py-2 text-xs ${
                      fromStaff ? 'bg-teal-50 text-teal-900' : 'bg-white text-neutral-700'
                    }`}
                    key={item.id}
                  >
                    <p className="font-bold">{fromStaff ? 'Soporte de REVIA' : 'Vos'}</p>
                    <p className="mt-1 whitespace-pre-line">{item.body}</p>
                    <p className="mt-1 text-[10px] opacity-60">{formatDateTime(item.createdAt)}</p>
                  </div>
                );
              })
            )}
          </div>

          {!closed ? (
            <form className="mt-3 flex flex-col gap-2" onSubmit={sendPrivateSupportMessage}>
              <textarea
                className="min-h-20 rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                maxLength={2000}
                placeholder="Escribí un mensaje privado para soporte."
                value={privateMessage}
                onChange={(event) => setPrivateMessage(event.target.value)}
                required
              />
              <button
                className="w-fit rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                type="submit"
                disabled={privateBusy}
              >
                {privateBusy ? 'Enviando.' : 'Enviar a soporte'}
              </button>
            </form>
          ) : null}
        </section>
      ) : null}
    </main>
  );
}

export default function DisputeDetailPage() {
  return (
    <ProtectedRoute>
      <DisputeDetailContent />
    </ProtectedRoute>
  );
}
