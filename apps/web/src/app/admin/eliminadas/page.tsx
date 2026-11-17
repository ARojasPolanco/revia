'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  LISTING_DELETION_REASON_LABELS,
  LISTING_DELETION_REASONS,
  type ListingDeletionReason,
} from '@revia/shared';
import { useAuth } from '@/components/AuthProvider';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import {
  getAdminDeletedListings,
  type AdminDeletedListing,
  type AdminDeletedListingsResponse,
} from '@/lib/admin';
import { ApiError } from '@/lib/api';
import { formatArs } from '@/lib/listings';
import { formatDateTime } from '@/lib/orders';

const emptyData: AdminDeletedListingsResponse = {
  deletions: [],
  summary: { total: 0, totalAmountArs: 0, byReason: {}, byReasonAmountArs: {} },
  pagination: { page: 1, limit: 20, total: 0 },
};

function AdminDeletedListings() {
  const { user } = useAuth();
  const [data, setData] = useState<AdminDeletedListingsResponse>(emptyData);
  const [reasonCode, setReasonCode] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const allowed = user?.role === 'admin' || user?.role === 'moderator';

  const load = useCallback(async () => {
    if (!allowed) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await getAdminDeletedListings({
        reasonCode: reasonCode || undefined,
        page,
        limit: 20,
      });
      setData(result);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'No pudimos cargar las eliminadas.');
    } finally {
      setLoading(false);
    }
  }, [allowed, page, reasonCode]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!allowed) {
    return (
      <section className="rounded-2xl border border-neutral-200 bg-white p-6">
        <h1 className="text-lg font-black text-neutral-900">Sin permisos</h1>
        <p className="mt-2 text-sm text-neutral-600">
          Esta sección es solo para administración y moderación.
        </p>
      </section>
    );
  }

  const pages = Math.max(1, Math.ceil(data.pagination.total / data.pagination.limit));
  const soldElsewhere = data.summary.byReason.sold_elsewhere ?? 0;
  const soldElsewhereAmount = data.summary.byReasonAmountArs.sold_elsewhere ?? 0;

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-400">
            Moderación
          </p>
          <h1 className="mt-1 text-2xl font-black tracking-tight text-neutral-900">
            Publicaciones eliminadas
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Motivos de eliminación para detectar demanda que no llega a concretarse.
          </p>
        </div>
        <p className="text-xs text-neutral-500">{data.pagination.total} publicación(es)</p>
      </header>

      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
            Eliminadas
          </p>
          <p className="mt-1 text-2xl font-black text-neutral-900">{data.summary.total}</p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
            Vendidas en otra plataforma
          </p>
          <p className="mt-1 text-2xl font-black text-amber-900">{soldElsewhere}</p>
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
            Valor publicado eliminado
          </p>
          <p className="mt-1 text-2xl font-black text-neutral-900">
            {formatArs(data.summary.totalAmountArs)}
          </p>
          <p className="mt-1 text-[11px] text-neutral-500">
            Otra plataforma: {formatArs(soldElsewhereAmount)}
          </p>
        </div>
      </section>

      <section className="flex flex-col gap-2 rounded-2xl border border-neutral-200 bg-white p-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <label className="flex flex-col gap-1 text-xs font-semibold text-neutral-600 sm:flex-row sm:items-center sm:gap-2">
          Motivo
          <select
            className="rounded-xl border border-neutral-300 bg-white px-3 py-2 text-sm font-normal text-neutral-800"
            onChange={(event) => {
              setPage(1);
              setReasonCode(event.target.value);
            }}
            value={reasonCode}
          >
            <option value="">Todos</option>
            {LISTING_DELETION_REASONS.map((reason: ListingDeletionReason) => (
              <option key={reason} value={reason}>
                {LISTING_DELETION_REASON_LABELS[reason]} ({data.summary.byReason[reason] ?? 0})
              </option>
            ))}
          </select>
        </label>
        <p className="text-xs text-neutral-500">
          Página {data.pagination.page} de {pages}
        </p>
      </section>

      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p className="text-sm text-neutral-500">Cargando eliminadas.</p>
      ) : data.deletions.length === 0 ? (
        <p className="rounded-2xl border border-neutral-200 bg-white p-5 text-sm text-neutral-500">
          No hay publicaciones eliminadas con esos filtros.
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {data.deletions.map((deletion: AdminDeletedListing) => (
            <article
              className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm"
              key={deletion.id}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-bold text-neutral-900">{deletion.title}</h2>
                    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                      {deletion.reasonLabel}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-neutral-800">
                    {formatArs(deletion.priceArs)}
                  </p>
                  <p className="mt-1 text-xs text-neutral-500">
                    {deletion.category?.name ?? 'Sin categoría'} ·{' '}
                    {deletion.seller
                      ? `${deletion.seller.fullName} (${deletion.seller.email})`
                      : 'Vendedor no disponible'}
                  </p>
                  {deletion.reasonNote ? (
                    <p className="mt-2 rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs text-neutral-600">
                      {deletion.reasonNote}
                    </p>
                  ) : null}
                </div>
                <p className="shrink-0 text-[11px] text-neutral-400">
                  {formatDateTime(deletion.createdAt)}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between">
        <button
          className="rounded-xl border border-neutral-300 px-3 py-2 text-xs font-semibold text-neutral-700 disabled:opacity-50"
          disabled={page <= 1 || loading}
          onClick={() => setPage((current) => Math.max(1, current - 1))}
          type="button"
        >
          Anterior
        </button>
        <button
          className="rounded-xl border border-neutral-300 px-3 py-2 text-xs font-semibold text-neutral-700 disabled:opacity-50"
          disabled={page >= pages || loading}
          onClick={() => setPage((current) => current + 1)}
          type="button"
        >
          Siguiente
        </button>
      </div>
    </div>
  );
}

export default function AdminDeletedListingsPage() {
  return (
    <ProtectedRoute>
      <AdminDeletedListings />
    </ProtectedRoute>
  );
}
