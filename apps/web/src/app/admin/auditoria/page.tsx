'use client';

import { useEffect, useState } from 'react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { useAuth } from '@/components/AuthProvider';
import { ApiError } from '@/lib/api';
import { getAdminAuditLogs, type AdminAuditLog, type Pagination } from '@/lib/admin';
import { formatDateTime } from '@/lib/orders';

const actionLabels: Record<string, string> = {
  'listing.approved': 'Publicación aprobada',
  'listing.rejected': 'Publicación rechazada',
  'listing.deleted': 'Publicación eliminada',
  'listing.archived': 'Publicación archivada',
  'listing_report.resolved': 'Denuncia resuelta',
  'listing_report.dismissed': 'Denuncia desestimada',
  'review.hidden': 'Reseña oculta',
  'review.shown': 'Reseña visible',
  'review_report.resolved': 'Denuncia de reseña resuelta',
  'review_report.dismissed': 'Denuncia de reseña desestimada',
  'dispute.mediation_started': 'Disputa en mediación',
  'dispute.refund_money': 'Disputa con reembolso',
  'dispute.refund_coupon': 'Disputa con cupón',
  'dispute.reject': 'Disputa rechazada',
  'payout.processing': 'Payout en proceso',
  'payout.paid': 'Payout pagado',
  'payout.failed': 'Payout fallido',
  'payout.reconciled': 'Conciliación Talo',
  'user.updated': 'Usuario actualizado',
  'kyc.approved': 'Verificación de identidad aprobada',
  'kyc.rejected': 'Verificación de identidad rechazada',
  'order.refunded': 'Orden reembolsada',
  'config.updated': 'Configuración actualizada',
  'notifications.broadcast': 'Aviso masivo',
};

function AdminAudit() {
  const { user } = useAuth();
  const [logs, setLogs] = useState<AdminAuditLog[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 30, total: 0 });
  const [query, setQuery] = useState('');
  const [action, setAction] = useState('');
  const [entityType, setEntityType] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const allowed = user?.role === 'admin';

  async function load() {
    if (!allowed) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await getAdminAuditLogs({
        q: query || undefined,
        action: action || undefined,
        entityType: entityType || undefined,
        page,
        limit: 30,
      });
      setLogs(result.logs);
      setPagination(result.pagination);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'No pudimos cargar la auditoría.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allowed, query, action, entityType, page]);

  if (!allowed) {
    return (
      <section className="rounded-2xl border border-neutral-200 bg-white p-6">
        <h1 className="text-lg font-black text-neutral-900">Sin permisos</h1>
        <p className="mt-2 text-sm text-neutral-600">Auditoría está disponible para admin.</p>
      </section>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-400">
            Control interno
          </p>
          <h1 className="mt-1 text-2xl font-black tracking-tight text-neutral-900">Auditoría</h1>
          <p className="mt-1 text-sm text-neutral-600">
            Registro de acciones administrativas y financieras.
          </p>
        </div>
        <p className="text-xs text-neutral-500">{pagination.total} evento(s)</p>
      </header>

      <section className="grid grid-cols-1 gap-2 rounded-2xl border border-neutral-200 bg-white p-3 shadow-sm sm:grid-cols-[1fr_auto_auto]">
        <input
          className="rounded-xl border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-teal-700"
          placeholder="Buscar en el resumen"
          value={query}
          onChange={(event) => {
            setPage(1);
            setQuery(event.target.value);
          }}
        />
        <input
          className="rounded-xl border border-neutral-300 px-3 py-2 text-sm"
          placeholder="Acción exacta"
          value={action}
          onChange={(event) => {
            setPage(1);
            setAction(event.target.value);
          }}
        />
        <input
          className="rounded-xl border border-neutral-300 px-3 py-2 text-sm"
          placeholder="Entidad"
          value={entityType}
          onChange={(event) => {
            setPage(1);
            setEntityType(event.target.value);
          }}
        />
      </section>

      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p className="text-sm text-neutral-500">Cargando auditoría.</p>
      ) : logs.length === 0 ? (
        <p className="rounded-2xl border border-neutral-200 bg-white p-5 text-sm text-neutral-500">
          No hay eventos con esos filtros.
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {logs.map((log) => (
            <article
              className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm"
              key={log.id}
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-neutral-900">
                    {actionLabels[log.action] ?? log.action}
                  </p>
                  <p className="mt-1 text-sm text-neutral-600">{log.summary}</p>
                  <p className="mt-1 text-[11px] text-neutral-400">
                    {log.actor ? `${log.actor.fullName} · ${log.actor.email}` : 'Sistema'} ·{' '}
                    {log.entityType}
                    {log.entityId ? ` · ${log.entityId.slice(0, 8)}` : ''}
                  </p>
                </div>
                <p className="shrink-0 text-xs text-neutral-500">{formatDateTime(log.createdAt)}</p>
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

export default function AdminAuditPage() {
  return (
    <ProtectedRoute>
      <AdminAudit />
    </ProtectedRoute>
  );
}
