'use client';

import { useEffect, useState } from 'react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { useAuth } from '@/components/AuthProvider';
import { ApiError } from '@/lib/api';
import { getAdminConfig, type AdminConfigRow } from '@/lib/admin';

const labels: Record<string, string> = {
  tasa_percent: 'Tasa de REBIA (%)',
  tasa_fixed_ars: 'Tasa fija (ARS)',
  midpoint_fee_ars: 'Tarifa punto medio (ARS)',
  offer_max_discount_percent: 'Descuento máximo en ofertas (%)',
  offer_ttl_hours: 'Vigencia de oferta (horas)',
  offer_payment_ttl_hours: 'Plazo de pago de oferta (horas)',
  offers_per_buyer_per_day: 'Ofertas por comprador por día',
  offer_max_attempts_per_session: 'Intentos por negociación (oferta + contraofertas)',
  offer_negotiation_cooldown_hours: 'Pausa tras agotar intentos (horas)',
  claim_window_hours: 'Ventana de reclamo (horas)',
  dispute_sla_hours: 'SLA de disputas (horas)',
  payout_sla_business_hours: 'SLA de payout (horas hábiles)',
  return_ship_business_days: 'Días hábiles para devolución',
  coupon_expiry_days: 'Vigencia de cupón (días)',
  min_photos: 'Mínimo de fotos',
  max_photos: 'Máximo de fotos',
  max_photo_mb: 'Tamaño máximo por foto (MB)',
  review_window_days: 'Ventana para reseñar (días)',
};

function AdminConfig() {
  const { user } = useAuth();
  const [rows, setRows] = useState<AdminConfigRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const allowed = user?.role === 'admin';

  useEffect(() => {
    if (!allowed) {
      return;
    }

    let cancelled = false;

    getAdminConfig()
      .then((data) => {
        if (!cancelled) {
          setRows(data.rows);
        }
      })
      .catch((caught) => {
        if (!cancelled) {
          setError(
            caught instanceof ApiError ? caught.message : 'No pudimos cargar la configuración.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [allowed]);

  if (!allowed) {
    return (
      <section className="rounded-2xl border border-neutral-200 bg-white p-6">
        <h1 className="text-lg font-black text-neutral-900">Sin permisos</h1>
        <p className="mt-2 text-sm text-neutral-600">Configuración está disponible para admin.</p>
      </section>
    );
  }

  return (
    <div className="flex max-w-4xl flex-col gap-4">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-400">
          Parámetros
        </p>
        <h1 className="mt-1 text-2xl font-black tracking-tight text-neutral-900">Configuración</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Esta pantalla es de solo lectura. Los valores se cambian en código y requieren deploy.
        </p>
      </header>

      <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
        No se pueden editar desde el panel para evitar cambios accidentales en Tasa, plazos o
        límites.
      </p>

      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p className="text-sm text-neutral-500">Cargando configuración.</p>
      ) : (
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {rows.map((row) => (
            <div
              className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm"
              key={row.key}
            >
              <p className="text-xs font-bold text-neutral-800">{labels[row.key] ?? row.key}</p>
              <p className="mt-1 text-[11px] text-neutral-400">{row.key}</p>
              <p className="mt-3 text-xl font-black tracking-tight text-neutral-900">{row.value}</p>
              <p className="mt-1 text-[10px] text-neutral-400">Definido en código.</p>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

export default function AdminConfigPage() {
  return (
    <ProtectedRoute>
      <AdminConfig />
    </ProtectedRoute>
  );
}
