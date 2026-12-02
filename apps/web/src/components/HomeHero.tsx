'use client';

import { useState } from 'react';
import Link from 'next/link';

export function HomeHero() {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <section className="relative isolate overflow-hidden rounded-[28px] border border-neutral-200 bg-[linear-gradient(105deg,#f4f7f3_0%,#edf2ec_50%,#e2eae2_100%)] shadow-sm">
      <div className="relative h-[360px] w-full overflow-hidden lg:hidden">
        {!imageFailed ? (
          <img
            alt="Mujer con anteojos, top crema y pantalón oliva en un living con el logo de REBIA, lista para vender lo que ya no usa."
            className="absolute inset-0 h-full w-full object-cover object-right"
            onError={() => setImageFailed(true)}
            src="/banner-hero.webp"
          />
        ) : null}
      </div>

      <div className="absolute inset-0 hidden lg:block">
        {!imageFailed ? (
          <img
            alt="Mujer con anteojos, top crema y pantalón oliva en un living con el logo de REBIA, lista para vender lo que ya no usa."
            className="h-full w-full object-cover"
            onError={() => setImageFailed(true)}
            src="/banner-hero.webp"
          />
        ) : null}
      </div>

      <div className="relative -mt-36 p-4 lg:mt-0 lg:flex lg:min-h-[620px] lg:items-end lg:p-10">
        <div className="w-full max-w-md rounded-[24px] border border-neutral-200/80 bg-surface p-6 shadow-2xl sm:p-7">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-mustard">
            Bahía Blanca
          </p>
          <h1 className="mt-2 text-[28px] font-black leading-[1.06] tracking-tight text-neutral-900 sm:text-4xl">
            Comprá y vendé usado cerca de casa.
          </h1>
          <p className="mt-3 hidden text-sm leading-relaxed text-neutral-600 sm:block">
            Artículos de segunda mano entre particulares, con pago protegido y vendedores
            verificados.
          </p>

          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            <Link
              className="inline-flex flex-1 items-center justify-center rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-teal-800"
              href="/registro?next=%2Fpublicar"
            >
              Vender ya
            </Link>
            <Link
              className="inline-flex flex-1 items-center justify-center rounded-xl border border-neutral-300 bg-white/80 px-4 py-2.5 text-sm font-bold text-neutral-900 transition-colors hover:bg-white"
              href="/como-funciona"
            >
              ¿Cómo funciona?
            </Link>
          </div>

          <div className="mt-5 hidden flex-wrap gap-x-4 gap-y-1 text-[11px] font-semibold text-neutral-500 sm:flex">
            <span>Pago protegido</span>
            <span>Vendedores verificados</span>
            <span>Soporte local</span>
          </div>
        </div>
      </div>
    </section>
  );
}
