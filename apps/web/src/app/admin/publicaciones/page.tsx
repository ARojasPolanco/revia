'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/components/AuthProvider';
import { useDialog } from '@/components/DialogProvider';
import { PageHeader } from '@/components/PageHeader';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { ApiError, apiFetch } from '@/lib/api';
import { formatArs, listingCover, type Listing } from '@/lib/listings';

interface Report {
  id: string;
  reason: string;
  status: string;
  createdAt: string;
  listing: { id: string; title: string; status: string } | null;
  reporter: { id: string; fullName: string } | null;
}

function ModerationContent() {
  const { user } = useAuth();
  const { prompt } = useDialog();
  const [listings, setListings] = useState<Listing[]>([]);
  const [activeListings, setActiveListings] = useState<Listing[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const allowed = user?.role === 'admin' || user?.role === 'moderator';

  const load = useCallback(async () => {
    if (!allowed) {
      setLoading(false);
      return;
    }

    try {
      const [pending, active, openReports] = await Promise.all([
        apiFetch<{ listings: Listing[] }>('/admin/listings?status=pending'),
        apiFetch<{ listings: Listing[] }>('/admin/listings?status=active'),
        apiFetch<{ reports: Report[] }>('/admin/reports?status=open'),
      ]);
      setListings(pending.listings);
      setActiveListings(active.listings);
      setReports(openReports.reports);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'No se pudo cargar la moderación');
    } finally {
      setLoading(false);
    }
  }, [allowed]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!allowed) {
      return;
    }

    const interval = setInterval(() => {
      void load();
    }, 30_000);

    return () => clearInterval(interval);
  }, [allowed, load]);

  async function runAction(id: string, action: () => Promise<unknown>) {
    setBusyId(id);
    setError(null);
    setMessage(null);

    try {
      await action();
      await load();
      setMessage('Acción realizada.');
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'No se pudo completar la acción');
    } finally {
      setBusyId(null);
    }
  }

  async function reject(listingId: string) {
    const reason = await prompt({
      title: 'Rechazar publicación',
      message: 'El motivo será visible para el vendedor. Sé claro y respetuoso.',
      label: 'Motivo del rechazo',
      multiline: true,
      placeholder: 'Ejemplo: las fotos no muestran el artículo completo.',
      confirmLabel: 'Rechazar',
    });

    if (!reason?.trim()) {
      return;
    }

    await runAction(listingId, () =>
      apiFetch(`/admin/listings/${listingId}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason: reason.trim() }),
      })
    );
  }

  async function removeListing(listingId: string) {
    const reason = await prompt({
      title: 'Retirar publicación',
      message:
        'La publicación dejará de ser visible y el vendedor recibirá el motivo. Usalo para contenido falso, prohibido o que incumpla las normas.',
      label: 'Motivo de la retirada',
      multiline: true,
      placeholder: 'Ejemplo: las fotos no corresponden al artículo o son de catálogo.',
      confirmLabel: 'Retirar',
    });

    if (!reason?.trim()) {
      return;
    }

    await runAction(listingId, () =>
      apiFetch(`/admin/listings/${listingId}/remove`, {
        method: 'POST',
        body: JSON.stringify({ reason: reason.trim() }),
      })
    );
  }

  if (!allowed) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center gap-4 px-5 py-12">
        <h1 className="text-2xl font-black tracking-tight text-neutral-900">Sin permisos</h1>
        <p className="text-sm text-neutral-600">
          Esta sección es solo para moderación y administración de REBIA.
        </p>
        <Link className="text-sm font-semibold text-teal-700" href="/">
          Volver al inicio
        </Link>
      </main>
    );
  }

  const normalizedSearch = search.trim().toLowerCase();
  const filteredActive = activeListings
    .filter((listing) => {
      if (!normalizedSearch) {
        return true;
      }

      return [listing.title, listing.seller?.fullName, listing.location]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(normalizedSearch));
    })
    .slice(0, 30);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-4xl flex-col gap-6 px-5 py-12">
      <PageHeader
        description="Aprobá o rechazá pendientes, retirá publicaciones activas y revisá denuncias."
        title="Moderación de publicaciones"
      />

      {loading ? <p className="text-sm text-neutral-500">Cargando…</p> : null}

      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      {message ? (
        <p className="rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-sm text-teal-800">
          {message}
        </p>
      ) : null}

      <section className="flex flex-col gap-4">
        <h2 className="text-sm font-bold uppercase tracking-wide text-neutral-500">
          Pendientes ({listings.length})
        </h2>

        {!loading && listings.length === 0 ? (
          <p className="rounded-2xl border border-neutral-200 bg-white p-5 text-sm text-neutral-600">
            No hay publicaciones pendientes.
          </p>
        ) : null}

        {listings.map((listing) => {
          const cover = listingCover(listing);
          const busy = busyId === listing.id;

          return (
            <article
              className="flex flex-col gap-4 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm sm:flex-row"
              key={listing.id}
            >
              {cover ? (
                <img
                  src={cover}
                  alt={listing.title}
                  className="h-32 w-full rounded-xl object-cover sm:w-40"
                />
              ) : (
                <div className="flex h-32 w-full items-center justify-center rounded-xl bg-neutral-100 text-sm text-neutral-400 sm:w-40">
                  Sin foto
                </div>
              )}

              <div className="flex flex-1 flex-col gap-2">
                <h3 className="text-lg font-bold text-neutral-900">{listing.title}</h3>
                <p className="text-sm font-semibold text-neutral-800">
                  {formatArs(listing.priceArs)}
                </p>
                <p className="text-xs text-neutral-500">
                  {listing.category?.parent?.name} · {listing.category?.name} ·{' '}
                  {listing.photos.length} fotos
                </p>
                <p className="text-xs text-neutral-500">
                  Vendedor: {listing.seller?.fullName ?? '—'} · {listing.location}
                </p>
                <p className="line-clamp-2 text-xs text-neutral-500">{listing.description}</p>

                <div className="mt-auto flex flex-wrap gap-2 pt-2">
                  <button
                    className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
                    type="button"
                    onClick={() =>
                      runAction(listing.id, () =>
                        apiFetch(`/admin/listings/${listing.id}/approve`, { method: 'POST' })
                      )
                    }
                    disabled={busy}
                  >
                    Aprobar
                  </button>
                  <button
                    className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 disabled:opacity-60"
                    type="button"
                    onClick={() => reject(listing.id)}
                    disabled={busy}
                  >
                    Rechazar
                  </button>
                  <button
                    className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-semibold text-neutral-700 disabled:opacity-60"
                    type="button"
                    onClick={() => void removeListing(listing.id)}
                    disabled={busy}
                  >
                    Eliminar
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold uppercase tracking-wide text-neutral-500">
            Publicaciones activas ({activeListings.length})
          </h2>
          <input
            aria-label="Buscar publicación activa"
            className="w-full rounded-xl border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-teal-600 sm:w-64"
            placeholder="Buscar por título, vendedor o zona"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <p className="text-xs text-neutral-500">
          Usá “Eliminar” para retirar publicaciones falsas, prohibidas o que incumplan las normas.
          El vendedor recibe el motivo y la publicación deja de ser visible.
        </p>

        {!loading && activeListings.length === 0 ? (
          <p className="rounded-2xl border border-neutral-200 bg-white p-5 text-sm text-neutral-600">
            No hay publicaciones activas.
          </p>
        ) : null}

        {!loading && activeListings.length > 0 && filteredActive.length === 0 ? (
          <p className="rounded-2xl border border-neutral-200 bg-white p-5 text-sm text-neutral-600">
            No encontramos publicaciones con esa búsqueda.
          </p>
        ) : null}

        {filteredActive.map((listing) => {
          const cover = listingCover(listing);
          const busy = busyId === listing.id;

          return (
            <article
              className="flex flex-col gap-3 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center"
              key={listing.id}
            >
              {cover ? (
                <img
                  alt={listing.title}
                  className="h-20 w-full rounded-xl object-cover sm:w-24"
                  src={cover}
                />
              ) : (
                <div className="flex h-20 w-full items-center justify-center rounded-xl bg-neutral-100 text-xs text-neutral-400 sm:w-24">
                  Sin foto
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-neutral-900">{listing.title}</p>
                <p className="mt-0.5 text-xs text-neutral-500">
                  {formatArs(listing.priceArs)} · {listing.seller?.fullName ?? '—'} ·{' '}
                  {listing.location}
                </p>
                <p className="mt-0.5 text-xs text-neutral-500">
                  {listing.category?.parent?.name} · {listing.category?.name} ·{' '}
                  {listing.photos.length} fotos
                </p>
              </div>
              <button
                className="w-fit rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-semibold text-neutral-700 disabled:opacity-60"
                type="button"
                onClick={() => void removeListing(listing.id)}
                disabled={busy}
              >
                {busy ? 'Retirando…' : 'Eliminar'}
              </button>
            </article>
          );
        })}

        {!loading && activeListings.length > 30 ? (
          <p className="text-xs text-neutral-500">
            Mostrando las últimas 30 publicaciones. Usá la búsqueda para encontrar otra.
          </p>
        ) : null}
      </section>

      <section className="flex flex-col gap-3">
        {!loading && reports.length === 0 ? (
          <p className="rounded-2xl border border-neutral-200 bg-white p-5 text-sm text-neutral-600">
            No hay denuncias abiertas.
          </p>
        ) : null}

        {reports.map((report) => (
          <article
            className="flex flex-col gap-2 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm"
            key={report.id}
          >
            <p className="text-sm font-bold text-neutral-900">
              {report.listing?.title ?? 'Publicación'}
            </p>
            <p className="text-xs text-neutral-500">
              Denunciada por {report.reporter?.fullName ?? '—'}
            </p>
            <p className="text-sm text-neutral-700">{report.reason}</p>
            <div className="flex gap-2">
              <button
                className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-semibold text-neutral-800 disabled:opacity-60"
                type="button"
                onClick={() =>
                  runAction(report.id, () =>
                    apiFetch(`/admin/reports/${report.id}/resolve`, {
                      method: 'POST',
                      body: JSON.stringify({ status: 'resolved' }),
                    })
                  )
                }
                disabled={busyId !== null}
              >
                Resolver
              </button>
              <button
                className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-semibold text-neutral-800 disabled:opacity-60"
                type="button"
                onClick={() =>
                  runAction(report.id, () =>
                    apiFetch(`/admin/reports/${report.id}/resolve`, {
                      method: 'POST',
                      body: JSON.stringify({ status: 'dismissed' }),
                    })
                  )
                }
                disabled={busyId !== null}
              >
                Descartar
              </button>
              {report.listing ? (
                <button
                  className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-semibold text-neutral-700 disabled:opacity-60"
                  type="button"
                  onClick={() => {
                    if (report.listing) {
                      void removeListing(report.listing.id);
                    }
                  }}
                  disabled={busyId !== null}
                >
                  Eliminar publicación
                </button>
              ) : null}
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}

export default function ModerationPage() {
  return (
    <ProtectedRoute>
      <ModerationContent />
    </ProtectedRoute>
  );
}
