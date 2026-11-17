'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { useAuth } from '@/components/AuthProvider';
import { useDialog } from '@/components/DialogProvider';
import { ApiError } from '@/lib/api';
import { getAdminKyc, reviewAdminKyc, type AdminKycUser, type Pagination } from '@/lib/admin';
import { formatDateTime } from '@/lib/orders';

const kycLabels: Record<string, string> = {
  not_started: 'Sin iniciar',
  pending: 'Pendiente',
  approved: 'Aprobada',
  rejected: 'Rechazada',
  manual_review: 'Revisión manual',
  expired: 'Vencida',
};

function AdminKyc() {
  const { user } = useAuth();
  const { confirm, prompt } = useDialog();
  const [users, setUsers] = useState<AdminKycUser[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 20, total: 0 });
  const [status, setStatus] = useState('manual_review');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const allowed = user?.role === 'admin' || user?.role === 'support';

  async function load() {
    if (!allowed) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await getAdminKyc({
        status,
        q: query || undefined,
        page,
        limit: 20,
      });
      setUsers(result.users);
      setPagination(result.pagination);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'No pudimos cargar verificaciones.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allowed, status, query, page]);

  async function approve(item: AdminKycUser) {
    const accepted = await confirm({
      title: 'Aprobar verificación',
      message: `¿Aprobar la identidad de ${item.email}?`,
      confirmLabel: 'Aprobar',
    });

    if (!accepted) {
      return;
    }

    await review(item, 'approved');
  }

  async function reject(item: AdminKycUser) {
    const reason = await prompt({
      title: 'Rechazar verificación',
      message: `Motivo para rechazar a ${item.email}.`,
      label: 'Motivo',
      placeholder: 'No pudimos validar los datos del documento',
      multiline: true,
      confirmLabel: 'Rechazar',
    });

    if (!reason?.trim()) {
      return;
    }

    await review(item, 'rejected', reason.trim());
  }

  async function review(item: AdminKycUser, decision: 'approved' | 'rejected', reason?: string) {
    setBusyId(item.userId);
    setError(null);
    setMessage(null);

    try {
      await reviewAdminKyc(item.userId, { status: decision, reason });
      setMessage(decision === 'approved' ? 'Verificación aprobada.' : 'Verificación rechazada.');
      await load();
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : 'No pudimos actualizar la verificación.'
      );
    } finally {
      setBusyId(null);
    }
  }

  if (!allowed) {
    return (
      <section className="rounded-2xl border border-neutral-200 bg-white p-6">
        <h1 className="text-lg font-black text-neutral-900">Sin permisos</h1>
        <p className="mt-2 text-sm text-neutral-600">
          Verificaciones está disponible para admin y soporte.
        </p>
      </section>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-400">
            Confianza
          </p>
          <h1 className="mt-1 text-2xl font-black tracking-tight text-neutral-900">
            Verificaciones
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Revisá identidades que quedaron en revisión manual.
          </p>
        </div>
        <p className="text-xs text-neutral-500">{pagination.total} caso(s)</p>
      </header>

      <section className="flex flex-col gap-2 rounded-2xl border border-neutral-200 bg-white p-3 shadow-sm sm:flex-row">
        <input
          className="min-w-0 flex-1 rounded-xl border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-teal-700"
          placeholder="Buscar email o nombre"
          value={query}
          onChange={(event) => {
            setPage(1);
            setQuery(event.target.value);
          }}
        />
        <select
          className="rounded-xl border border-neutral-300 px-3 py-2 text-sm"
          value={status}
          onChange={(event) => {
            setPage(1);
            setStatus(event.target.value);
          }}
        >
          <option value="manual_review">Revisión manual</option>
          <option value="pending">Pendientes</option>
          <option value="rejected">Rechazadas</option>
          <option value="approved">Aprobadas</option>
        </select>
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
        <p className="text-sm text-neutral-500">Cargando verificaciones.</p>
      ) : users.length === 0 ? (
        <p className="rounded-2xl border border-neutral-200 bg-white p-5 text-sm text-neutral-500">
          No hay verificaciones con esos filtros.
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {users.map((item) => (
            <article
              className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm"
              key={item.userId}
            >
              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-bold text-neutral-900">{item.fullName}</h2>
                    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                      {kycLabels[item.kycStatus] ?? item.kycStatus}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-neutral-500">{item.email}</p>
                  <p className="mt-1 text-[11px] text-neutral-400">
                    {item.latestStatus ? `Último intento: ${item.latestStatus}` : 'Sin intento'} ·{' '}
                    {formatDateTime(item.updatedAt)}
                  </p>
                  {item.reason ? (
                    <p className="mt-2 rounded-lg bg-neutral-50 px-2 py-1 text-xs text-neutral-600">
                      {item.reason}
                    </p>
                  ) : null}
                </div>

                <div className="flex flex-wrap gap-2">
                  <Link
                    className="rounded-xl border border-neutral-300 px-3 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
                    href={`/admin/usuarios/${item.userId}`}
                  >
                    Ver usuario
                  </Link>
                  <button
                    className="rounded-xl bg-teal-700 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
                    disabled={busyId === item.userId || item.kycStatus !== 'manual_review'}
                    type="button"
                    onClick={() => void approve(item)}
                  >
                    Aprobar
                  </button>
                  <button
                    className="rounded-xl border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                    disabled={busyId === item.userId || item.kycStatus !== 'manual_review'}
                    type="button"
                    onClick={() => void reject(item)}
                  >
                    Rechazar
                  </button>
                </div>
              </div>
            </article>
          ))}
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

export default function AdminKycPage() {
  return (
    <ProtectedRoute>
      <AdminKyc />
    </ProtectedRoute>
  );
}
