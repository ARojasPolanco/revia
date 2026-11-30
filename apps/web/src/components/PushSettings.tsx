'use client';

import { useEffect, useState } from 'react';
import { Bell, Check, Loader2 } from 'lucide-react';
import {
  disablePush,
  enablePush,
  getPushState,
  sendTestPush,
  syncPushSubscription,
  type PushState,
} from '@/lib/push';

export function PushSettings() {
  const [state, setState] = useState<PushState | 'loading'>('loading');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getPushState()
      .then(setState)
      .catch(() => setState('unsupported'));
  }, []);

  async function toggle() {
    setBusy(true);
    setError(null);
    setMessage(null);

    try {
      if (state === 'subscribed') {
        await disablePush();
        setState('available');
        setMessage('Notificaciones push desactivadas en este dispositivo.');
      } else {
        await enablePush();
        setState('subscribed');
        setMessage('Notificaciones push activadas en este dispositivo.');
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No se pudo actualizar el permiso.');
    } finally {
      setBusy(false);
    }
  }

  async function testPush() {
    setBusy(true);
    setError(null);
    setMessage(null);

    try {
      const synced = await syncPushSubscription();

      if (!synced) {
        await enablePush();
      }

      setState('subscribed');
      const result = await sendTestPush();

      if (result.sent > 0) {
        setMessage(
          result.sent === 1
            ? 'Push de prueba enviado a este dispositivo.'
            : `Push de prueba enviado a ${result.sent} dispositivos.`
        );
      } else if (result.failed > 0) {
        setError('No se pudo entregar el push. Revisá la configuración del navegador.');
      } else if (result.pruned > 0) {
        setError('La suscripción de este dispositivo venció. Desactivala y activala de nuevo.');
      } else {
        setError('No hay una suscripción activa para este usuario.');
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No se pudo enviar el push de prueba.');
    } finally {
      setBusy(false);
    }
  }

  const active = state === 'subscribed';

  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
      <div className="flex items-start gap-3">
        <span
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
            active ? 'bg-teal-50 text-teal-700' : 'bg-neutral-100 text-neutral-500'
          }`}
        >
          {active ? (
            <Check className="h-5 w-5" strokeWidth={1.75} />
          ) : (
            <Bell className="h-5 w-5" strokeWidth={1.75} />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-bold text-neutral-900">Notificaciones push</h2>
          <p className="mt-1 text-sm leading-relaxed text-neutral-600">
            Recibí avisos de compras, ventas, publicaciones pendientes, entregas y disputas en este
            dispositivo.
          </p>

          {state === 'unsupported' ? (
            <p className="mt-2 text-xs text-neutral-500">
              Este navegador no soporta Web Push. En iPhone requiere iOS 16.4+ y agregar REBIA a la
              pantalla de inicio.
            </p>
          ) : null}

          {state === 'unavailable' ? (
            <p className="mt-2 text-xs text-neutral-500">
              Las notificaciones push no están configuradas en este entorno.
            </p>
          ) : null}

          {state === 'denied' ? (
            <p className="mt-2 text-xs text-amber-800">
              Bloqueaste las notificaciones. Podés habilitarlas desde la configuración del
              navegador.
            </p>
          ) : null}
        </div>
      </div>

      {state !== 'unsupported' && state !== 'unavailable' && state !== 'denied' ? (
        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            className={`w-full rounded-xl px-4 py-2.5 text-sm font-semibold disabled:opacity-60 sm:w-fit ${
              active
                ? 'border border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-50'
                : 'bg-teal-700 text-white hover:bg-teal-800'
            }`}
            type="button"
            onClick={() => void toggle()}
            disabled={busy || state === 'loading'}
          >
            {busy || state === 'loading' ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} />
                Guardando.
              </span>
            ) : active ? (
              'Desactivar notificaciones'
            ) : (
              'Activar notificaciones'
            )}
          </button>

          {active ? (
            <button
              className="w-full rounded-xl border border-teal-700 px-4 py-2.5 text-sm font-semibold text-teal-700 hover:bg-teal-50 disabled:opacity-60 sm:w-fit"
              type="button"
              onClick={() => void testPush()}
              disabled={busy}
            >
              Enviar push de prueba
            </button>
          ) : null}
        </div>
      ) : null}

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
    </section>
  );
}
