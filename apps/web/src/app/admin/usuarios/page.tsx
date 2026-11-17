'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { USER_ROLES } from '@revia/shared';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { useAuth } from '@/components/AuthProvider';
import { useDialog } from '@/components/DialogProvider';
import { ApiError } from '@/lib/api';
import { getAdminUsers, updateAdminUser, type AdminUser, type Pagination } from '@/lib/admin';
import { formatDateTime } from '@/lib/orders';

const roleLabels: Record<string, string> = {
  user: 'Usuario',
  moderator: 'Moderador',
  support: 'Soporte',
  finance: 'Finanzas',
  admin: 'Admin',
};

const kycLabels: Record<string, string> = {
  not_started: 'Sin iniciar',
  pending: 'Pendiente',
  approved: 'Aprobada',
  rejected: 'Rechazada',
  manual_review: 'Revisión manual',
  expired: 'Vencida',
};

function badgeClass(value: string): string {
  if (['approved', 'active'].includes(value)) {
    return 'bg-teal-50 text-teal-800';
  }
  if (['manual_review', 'pending'].includes(value)) {
    return 'bg-amber-50 text-amber-900';
  }
  if (['rejected', 'suspended'].includes(value)) {
    return 'bg-red-50 text-red-700';
  }
  return 'bg-neutral-100 text-neutral-600';
}

function AdminUsers() {
  const { user } = useAuth();
  const { confirm, prompt } = useDialog();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 20, total: 0 });
  const [query, setQuery] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const [kycStatus, setKycStatus] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const allowed = user?.role === 'admin';

  async function load() {
    if (!allowed) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await getAdminUsers({
        q: query || undefined,
        role: role || undefined,
        status: status || undefined,
        kycStatus: kycStatus || undefined,
        page,
        limit: 20,
      });
      setUsers(result.users);
      setPagination(result.pagination);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'No pudimos cargar los usuarios.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allowed, page, query, role, status, kycStatus]);

  async function changeRole(target: AdminUser, nextRole: string) {
    if (nextRole === target.role) {
      return;
    }

    const accepted = await confirm({
      title: 'Cambiar rol',
      message: `¿Cambiar el rol de ${target.email} a ${roleLabels[nextRole] ?? nextRole}?`,
      confirmLabel: 'Cambiar rol',
    });

    if (!accepted) {
      return;
    }

    setBusyId(target.id);
    setError(null);
    setMessage(null);

    try {
      await updateAdminUser(target.id, { role: nextRole });
      setMessage('Rol actualizado.');
      await load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'No pudimos cambiar el rol.');
    } finally {
      setBusyId(null);
    }
  }

  async function toggleSuspension(target: AdminUser) {
    if (target.isSuspended) {
      const accepted = await confirm({
        title: 'Reactivar cuenta',
        message: `¿Reactivar la cuenta de ${target.email}?`,
        confirmLabel: 'Reactivar',
      });

      if (!accepted) {
        return;
      }

      await applySuspension(target, false, undefined);
      return;
    }

    const reason = await prompt({
      title: 'Suspender cuenta',
      message: `Motivo para suspender a ${target.email}.`,
      label: 'Motivo',
      placeholder: 'Incumplimiento de las condiciones de REVIA',
      confirmLabel: 'Suspender',
    });

    if (!reason?.trim()) {
      return;
    }

    await applySuspension(target, true, reason.trim());
  }

  async function applySuspension(target: AdminUser, isSuspended: boolean, reason?: string) {
    setBusyId(target.id);
    setError(null);
    setMessage(null);

    try {
      await updateAdminUser(target.id, { isSuspended, reason });
      setMessage(isSuspended ? 'Cuenta suspendida.' : 'Cuenta reactivada.');
      await load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'No pudimos actualizar la cuenta.');
    } finally {
      setBusyId(null);
    }
  }

  if (!allowed) {
    return (
      <section className="rounded-2xl border border-neutral-200 bg-white p-6">
        <h1 className="text-lg font-black text-neutral-900">Sin permisos</h1>
        <p className="mt-2 text-sm text-neutral-600">Usuarios está disponible para admin.</p>
      </section>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-400">
            Administración
          </p>
          <h1 className="mt-1 text-2xl font-black tracking-tight text-neutral-900">Usuarios</h1>
          <p className="mt-1 text-sm text-neutral-600">
            Buscá cuentas, revisá su estado y gestioná roles o suspensiones.
          </p>
        </div>
        <p className="text-xs text-neutral-500">{pagination.total} cuenta(s)</p>
      </header>

      <section className="rounded-2xl border border-neutral-200 bg-white p-3 shadow-sm">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
          <input
            className="rounded-xl border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-teal-700"
            placeholder="Email o nombre"
            value={query}
            onChange={(event) => {
              setPage(1);
              setQuery(event.target.value);
            }}
          />
          <select
            className="rounded-xl border border-neutral-300 px-3 py-2 text-sm"
            value={role}
            onChange={(event) => {
              setPage(1);
              setRole(event.target.value);
            }}
          >
            <option value="">Todos los roles</option>
            {USER_ROLES.map((item) => (
              <option key={item} value={item}>
                {roleLabels[item]}
              </option>
            ))}
          </select>
          <select
            className="rounded-xl border border-neutral-300 px-3 py-2 text-sm"
            value={status}
            onChange={(event) => {
              setPage(1);
              setStatus(event.target.value);
            }}
          >
            <option value="">Todos los estados</option>
            <option value="active">Activas</option>
            <option value="suspended">Suspendidas</option>
          </select>
          <select
            className="rounded-xl border border-neutral-300 px-3 py-2 text-sm"
            value={kycStatus}
            onChange={(event) => {
              setPage(1);
              setKycStatus(event.target.value);
            }}
          >
            <option value="">Toda verificación</option>
            {Object.entries(kycLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <button
            className="rounded-xl border border-neutral-300 px-3 py-2 text-sm font-semibold text-neutral-700 hover:bg-neutral-50"
            type="button"
            onClick={() => void load()}
          >
            Actualizar
          </button>
        </div>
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
        <p className="text-sm text-neutral-500">Cargando usuarios.</p>
      ) : users.length === 0 ? (
        <p className="rounded-2xl border border-neutral-200 bg-white p-5 text-sm text-neutral-500">
          No hay usuarios con esos filtros.
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {users.map((item) => {
            const isSelf = item.id === user?.id;

            return (
              <article
                className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm"
                key={item.id}
              >
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate text-sm font-bold text-neutral-900">
                        {item.fullName}
                      </h2>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${badgeClass(
                          item.isSuspended ? 'suspended' : 'active'
                        )}`}
                      >
                        {item.isSuspended ? 'Suspendida' : 'Activa'}
                      </span>
                      <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[11px] font-bold text-neutral-600">
                        {roleLabels[item.role] ?? item.role}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${badgeClass(
                          item.kycStatus
                        )}`}
                      >
                        KYC: {kycLabels[item.kycStatus] ?? item.kycStatus}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs text-neutral-500">{item.email}</p>
                    <p className="mt-1 text-[11px] text-neutral-400">
                      Alta {formatDateTime(item.createdAt)} · Último ingreso{' '}
                      {formatDateTime(item.lastLoginAt)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      className="rounded-xl border border-neutral-300 px-3 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
                      href={`/admin/usuarios/${item.id}`}
                    >
                      Ver detalle
                    </Link>
                    <select
                      aria-label={`Cambiar rol de ${item.email}`}
                      className="rounded-xl border border-neutral-300 px-2 py-2 text-xs"
                      disabled={isSelf || busyId === item.id}
                      value={item.role}
                      onChange={(event) => void changeRole(item, event.target.value)}
                    >
                      {USER_ROLES.map((value) => (
                        <option key={value} value={value}>
                          {roleLabels[value]}
                        </option>
                      ))}
                    </select>
                    <button
                      className={`rounded-xl border px-3 py-2 text-xs font-semibold disabled:opacity-50 ${
                        item.isSuspended
                          ? 'border-teal-700 text-teal-700 hover:bg-teal-50'
                          : 'border-red-200 text-red-700 hover:bg-red-50'
                      }`}
                      disabled={isSelf || busyId === item.id}
                      type="button"
                      onClick={() => void toggleSuspension(item)}
                    >
                      {item.isSuspended ? 'Reactivar' : 'Suspender'}
                    </button>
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

export default function AdminUsersPage() {
  return (
    <ProtectedRoute>
      <AdminUsers />
    </ProtectedRoute>
  );
}
