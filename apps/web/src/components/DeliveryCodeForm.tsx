'use client';

import { useState } from 'react';
import type { FormEvent } from 'react';
import { useDialog } from '@/components/DialogProvider';
import { ApiError, apiFetch } from '@/lib/api';

interface Props {
  orderId: string;
  onValidated: () => void;
  embedded?: boolean;
}

export function DeliveryCodeForm({ orderId, onValidated, embedded = false }: Props) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { alert } = useDialog();

  async function showHelp() {
    await alert({
      title: 'Cómo funciona la entrega',
      message:
        'El código es del comprador, es de un solo uso y te lo muestra en persona cuando recibe el artículo. No te lo va a enviar por chat ni por foto.\n\nCuando lo validás, la entrega queda registrada y corren 48 horas antes de liberar tu cobro. Después la venta se completa y se habilita la transferencia.',
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    try {
      await apiFetch(`/me/orders/${orderId}/validate-delivery`, {
        method: 'POST',
        body: JSON.stringify({ code }),
      });
      setCode('');
      onValidated();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'No se pudo validar el código.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      className={
        embedded
          ? 'flex flex-col gap-3 border-t border-neutral-200 pt-4'
          : 'flex flex-col gap-3 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm'
      }
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-neutral-900">Validar entrega</h2>
          <p className="mt-1 text-xs text-neutral-500">
            Pedile el código al comprador cuando le entregues el artículo en persona.
          </p>
        </div>
        <button
          className="text-xs font-semibold text-teal-700 underline underline-offset-2"
          type="button"
          onClick={() => void showHelp()}
        >
          Cómo funciona
        </button>
      </div>

      <form className="flex flex-col gap-2 sm:flex-row" onSubmit={submit}>
        <input
          className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-center text-lg font-black tracking-[0.4em] outline-none focus:border-teal-600 sm:max-w-[220px]"
          inputMode="numeric"
          pattern="\d{6}"
          maxLength={6}
          value={code}
          onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
          placeholder="000000"
          required
        />
        <button
          className="rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          type="submit"
          disabled={busy || code.length !== 6}
        >
          {busy ? 'Validando.' : 'Validar entrega'}
        </button>
      </form>

      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </p>
      ) : null}
    </section>
  );
}
