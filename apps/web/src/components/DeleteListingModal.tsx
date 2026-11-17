'use client';

import { useEffect, useState } from 'react';
import {
  LISTING_DELETION_REASON_LABELS,
  LISTING_DELETION_REASONS,
  type ListingDeletionReason,
} from '@revia/shared';
import { Modal } from './Modal';
import { formatArs, type Listing } from '@/lib/listings';

interface DeleteListingModalProps {
  listing: Listing | null;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: (reasonCode: ListingDeletionReason, reasonNote: string) => Promise<void>;
}

export function DeleteListingModal({
  listing,
  busy,
  error,
  onClose,
  onConfirm,
}: DeleteListingModalProps) {
  const [reasonCode, setReasonCode] = useState<ListingDeletionReason | ''>('');
  const [reasonNote, setReasonNote] = useState('');

  useEffect(() => {
    if (listing) {
      setReasonCode('');
      setReasonNote('');
    }
  }, [listing]);

  const needsNote = reasonCode === 'other';
  const canSubmit = Boolean(reasonCode) && (!needsNote || reasonNote.trim().length > 0);

  return (
    <Modal
      description="Nos ayuda a entender qué pasó con el artículo. No se muestra en tu perfil."
      footer={
        <>
          <button
            className="rounded-xl border border-neutral-300 px-4 py-2 text-sm font-semibold text-neutral-700 disabled:opacity-60"
            disabled={busy}
            onClick={onClose}
            type="button"
          >
            Cancelar
          </button>
          <button
            className="rounded-xl bg-red-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            disabled={busy || !canSubmit}
            onClick={() => {
              if (reasonCode) {
                void onConfirm(reasonCode, reasonNote.trim());
              }
            }}
            type="button"
          >
            {busy ? 'Eliminando...' : 'Eliminar publicación'}
          </button>
        </>
      }
      onClose={onClose}
      open={Boolean(listing)}
      size="md"
      title="Eliminar publicación"
      tone="danger"
    >
      {listing ? (
        <div className="flex flex-col gap-4">
          <div className="rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2">
            <p className="text-sm font-bold text-neutral-900">{listing.title}</p>
            <p className="mt-0.5 text-xs text-neutral-500">{formatArs(listing.priceArs)}</p>
          </div>

          <label className="flex flex-col gap-1.5 text-sm font-semibold text-neutral-800">
            ¿Por qué la eliminás?
            <select
              className="rounded-xl border border-neutral-300 bg-white px-3 py-2 text-sm font-normal outline-none focus:border-teal-700"
              disabled={busy}
              onChange={(event) => setReasonCode(event.target.value as ListingDeletionReason)}
              value={reasonCode}
            >
              <option disabled value="">
                Elegí un motivo
              </option>
              {LISTING_DELETION_REASONS.map((reason) => (
                <option key={reason} value={reason}>
                  {LISTING_DELETION_REASON_LABELS[reason]}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-sm font-semibold text-neutral-800">
            {needsNote ? 'Contanos brevemente' : 'Comentario (opcional)'}
            <textarea
              className="min-h-24 rounded-xl border border-neutral-300 px-3 py-2 text-sm font-normal outline-none focus:border-teal-700"
              disabled={busy}
              maxLength={500}
              onChange={(event) => setReasonNote(event.target.value)}
              placeholder={
                needsNote ? 'Ejemplo: ya no vivo en Bahía Blanca.' : 'Podés dejarlo vacío.'
              }
              value={reasonNote}
            />
          </label>

          {error ? (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </p>
          ) : null}
        </div>
      ) : null}
    </Modal>
  );
}
