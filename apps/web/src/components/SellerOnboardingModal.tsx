'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight, Camera, Check, ShieldCheck, Sparkles, Store } from 'lucide-react';
import { Modal } from './Modal';

const STEPS = [
  {
    icon: Store,
    eyebrow: 'Paso 1',
    title: 'Vendé lo que ya no usás',
    body: 'Publicá gratis y llegá a personas de Bahía Blanca. El comprador paga la Tasa de REBIA; vos no pagás comisión.',
  },
  {
    icon: ShieldCheck,
    eyebrow: 'Paso 2',
    title: 'Verificá tu identidad',
    body: 'Antes de publicar necesitamos confirmar que sos vos. Es un paso único y protege a compradores y vendedores.',
  },
  {
    icon: Camera,
    eyebrow: 'Paso 3',
    title: 'Prepará tu publicación',
    body: 'Armá un aviso claro con buenas fotos. Lo revisamos antes de publicarlo para cuidar la confianza del marketplace.',
  },
] as const;

const KYC_LABELS: Record<string, string> = {
  not_started: 'Sin iniciar',
  pending: 'En proceso',
  approved: 'Aprobada',
  rejected: 'Rechazada',
  manual_review: 'En revisión',
  expired: 'Vencida',
};

function verificationCta(status: string): string {
  if (status === 'pending' || status === 'manual_review') {
    return 'Ver estado de verificación';
  }

  if (status === 'rejected' || status === 'expired') {
    return 'Reintentar verificación';
  }

  return 'Iniciar verificación';
}

export function SellerOnboardingModal({
  onClose,
  open,
  kycStatus,
}: {
  onClose: () => void;
  open: boolean;
  kycStatus: string;
}) {
  const [step, setStep] = useState(0);
  const reduceMotion = useReducedMotion();
  const current = STEPS[step] ?? STEPS[0];
  const Icon = current.icon;
  const isLast = step === STEPS.length - 1;

  useEffect(() => {
    if (open) {
      setStep(0);
    }
  }, [open]);

  return (
    <Modal
      description="Tres pasos simples para publicar tu primer artículo en REBIA."
      footer={
        <>
          <button
            className="w-full rounded-xl border border-neutral-300 px-4 py-2.5 text-sm font-semibold text-neutral-800 sm:w-auto"
            onClick={() => {
              if (step === 0) {
                onClose();
                return;
              }

              setStep((value) => value - 1);
            }}
            type="button"
          >
            {step === 0 ? 'Ahora no' : 'Atrás'}
          </button>

          {isLast ? (
            <Link
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#C9933B] px-4 py-2.5 text-sm font-bold text-[#2C2110] shadow-sm hover:bg-[#D6A44A] sm:w-auto"
              href="/verificacion"
              onClick={onClose}
            >
              {verificationCta(kycStatus)}
              <ArrowRight aria-hidden="true" size={16} />
            </Link>
          ) : (
            <button
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#C9933B] px-4 py-2.5 text-sm font-bold text-[#2C2110] shadow-sm hover:bg-[#D6A44A] sm:w-auto"
              onClick={() => setStep((value) => value + 1)}
              type="button"
            >
              Continuar
              <ArrowRight aria-hidden="true" size={16} />
            </button>
          )}
        </>
      }
      icon={<Sparkles aria-hidden="true" className="h-5 w-5" strokeWidth={1.75} />}
      onClose={onClose}
      open={open}
      size="md"
      title="Empezar a vender"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-teal-700">
          {current.eyebrow} de {STEPS.length}
        </p>
        {step > 0 && !isLast ? (
          <button
            className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-500 hover:text-neutral-800"
            onClick={() => setStep(STEPS.length - 1)}
            type="button"
          >
            Saltar
            <ArrowRight aria-hidden="true" size={13} />
          </button>
        ) : null}
      </div>

      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-neutral-100">
        <motion.div
          animate={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
          className="h-full rounded-full bg-[#C9933B]"
          initial={false}
          transition={{ duration: reduceMotion ? 0 : 0.28, ease: 'easeOut' }}
        />
      </div>

      <div className="relative mt-5 min-h-[240px] overflow-hidden">
        <AnimatePresence initial={false} mode="wait">
          <motion.div
            animate={{ opacity: 1, x: 0 }}
            className="flex flex-col gap-5"
            exit={{ opacity: 0, x: reduceMotion ? 0 : -16 }}
            initial={{ opacity: 0, x: reduceMotion ? 0 : 16 }}
            key={step}
            transition={{ duration: reduceMotion ? 0 : 0.22, ease: 'easeOut' }}
          >
            <div className="flex items-start gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
                <Icon aria-hidden="true" size={22} strokeWidth={1.75} />
              </span>
              <div>
                <h3 className="text-xl font-black tracking-tight text-neutral-900">
                  {current.title}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-neutral-600">{current.body}</p>
              </div>
            </div>

            {step === 0 ? (
              <div className="grid gap-2 sm:grid-cols-3">
                {['Publicás gratis', '0% comisión', 'Compra protegida'].map((item) => (
                  <div
                    className="rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2.5 text-center text-[11px] font-bold text-neutral-700"
                    key={item}
                  >
                    {item}
                  </div>
                ))}
              </div>
            ) : null}

            {step === 1 ? (
              <div className="rounded-xl border border-teal-200 bg-teal-50 p-3">
                <p className="text-[11px] font-bold uppercase tracking-wide text-teal-800">
                  Estado actual
                </p>
                <p className="mt-1 text-sm font-bold text-teal-950">
                  {KYC_LABELS[kycStatus] ?? 'Sin iniciar'}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-teal-900">
                  La verificación se hace una vez. Si ya la empezaste, podés continuar desde acá.
                </p>
              </div>
            ) : null}

            {step === 2 ? (
              <ul className="flex flex-col gap-2">
                {[
                  'Título y descripción claros',
                  'Entre 3 y 10 fotos reales',
                  'Categoría, estado y precio',
                  'Forma de entrega en Bahía Blanca',
                ].map((item) => (
                  <li
                    className="flex items-center gap-2 rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs font-semibold text-neutral-700"
                    key={item}
                  >
                    <Check aria-hidden="true" className="text-teal-700" size={14} />
                    {item}
                  </li>
                ))}
              </ul>
            ) : null}
          </motion.div>
        </AnimatePresence>
      </div>

      {step > 0 ? (
        <p className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-neutral-500">
          <ArrowLeft aria-hidden="true" size={13} />
          Podés volver al paso anterior cuando quieras.
        </p>
      ) : null}
    </Modal>
  );
}
