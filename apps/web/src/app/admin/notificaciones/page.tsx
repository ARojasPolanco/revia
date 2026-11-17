'use client';

import { useState } from 'react';
import { USER_ROLES } from '@revia/shared';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { useAuth } from '@/components/AuthProvider';
import { useDialog } from '@/components/DialogProvider';
import { ApiError } from '@/lib/api';
import { broadcastAdminNotification } from '@/lib/admin';

const roleLabels: Record<string, string> = {
  user: 'Usuarios',
  moderator: 'Moderadores',
  support: 'Soporte',
  finance: 'Finanzas',
  admin: 'Administradores',
};

function AdminBroadcast() {
  const { user } = useAuth();
  const { confirm } = useDialog();
  const [audience, setAudience] = useState<'all' | 'buyers' | 'sellers' | 'role'>('all');
  const [role, setRole] = useState('user');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [url, setUrl] = useState('/notificaciones');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const allowed = user?.role === 'admin';

  async function send() {
    if (title.trim().length < 3 || body.trim().length < 3) {
      setError('Completá un título y un mensaje de al menos 3 caracteres.');
      return;
    }

    const accepted = await confirm({
      title: 'Enviar aviso masivo',
      message: `Se enviará a ${
        audience === 'all'
          ? 'todas las cuentas activas'
          : audience === 'buyers'
            ? 'compradores'
            : audience === 'sellers'
              ? 'vendedores'
              : (roleLabels[role] ?? role)
      }. ¿Continuar?`,
      confirmLabel: 'Enviar aviso',
    });

    if (!accepted) {
      return;
    }

    setBusy(true);
    setError(null);
    setMessage(null);

    try {
      const result = await broadcastAdminNotification({
        audience,
        role: audience === 'role' ? role : undefined,
        title: title.trim(),
        body: body.trim(),
        url: url.trim() || undefined,
      });
      setMessage(
        `${result.message} ${result.notificationsCreated} notificación(es) para ${result.recipients} cuenta(s).`
      );
      setTitle('');
      setBody('');
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'No pudimos enviar el aviso.');
    } finally {
      setBusy(false);
    }
  }

  if (!allowed) {
    return (
      <section className="rounded-2xl border border-neutral-200 bg-white p-6">
        <h1 className="text-lg font-black text-neutral-900">Sin permisos</h1>
        <p className="mt-2 text-sm text-neutral-600">Avisos masivos está disponible para admin.</p>
      </section>
    );
  }

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-400">
          Comunicación
        </p>
        <h1 className="mt-1 text-2xl font-black tracking-tight text-neutral-900">Avisos masivos</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Se guarda la notificación in-app y se envía push a los dispositivos suscriptos.
        </p>
      </header>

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

      <section className="flex flex-col gap-3 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
        <label className="flex flex-col gap-1 text-xs font-bold text-neutral-700">
          Destinatarios
          <select
            className="rounded-xl border border-neutral-300 px-3 py-2 text-sm font-normal"
            value={audience}
            onChange={(event) =>
              setAudience(event.target.value as 'all' | 'buyers' | 'sellers' | 'role')
            }
          >
            <option value="all">Todas las cuentas activas</option>
            <option value="buyers">Compradores</option>
            <option value="sellers">Vendedores</option>
            <option value="role">Un rol específico</option>
          </select>
        </label>

        {audience === 'role' ? (
          <label className="flex flex-col gap-1 text-xs font-bold text-neutral-700">
            Rol
            <select
              className="rounded-xl border border-neutral-300 px-3 py-2 text-sm font-normal"
              value={role}
              onChange={(event) => setRole(event.target.value)}
            >
              {USER_ROLES.map((item) => (
                <option key={item} value={item}>
                  {roleLabels[item]}
                </option>
              ))}
            </select>
          </label>
        ) : null}

        <label className="flex flex-col gap-1 text-xs font-bold text-neutral-700">
          Título
          <input
            className="rounded-xl border border-neutral-300 px-3 py-2 text-sm font-normal"
            maxLength={140}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </label>

        <label className="flex flex-col gap-1 text-xs font-bold text-neutral-700">
          Mensaje
          <textarea
            className="min-h-28 rounded-xl border border-neutral-300 px-3 py-2 text-sm font-normal"
            maxLength={500}
            value={body}
            onChange={(event) => setBody(event.target.value)}
          />
        </label>

        <label className="flex flex-col gap-1 text-xs font-bold text-neutral-700">
          Enlace interno (opcional)
          <input
            className="rounded-xl border border-neutral-300 px-3 py-2 text-sm font-normal"
            maxLength={200}
            value={url}
            onChange={(event) => setUrl(event.target.value)}
          />
        </label>

        <div className="flex justify-end">
          <button
            className="rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
            disabled={busy}
            type="button"
            onClick={() => void send()}
          >
            {busy ? 'Enviando.' : 'Enviar aviso'}
          </button>
        </div>
      </section>
    </div>
  );
}

export default function AdminBroadcastPage() {
  return (
    <ProtectedRoute>
      <AdminBroadcast />
    </ProtectedRoute>
  );
}
