'use client';

import { useState } from 'react';
import Link from 'next/link';
import { RotateCcw } from 'lucide-react';
import { PersonalizingLoader } from '@/components/loading/PersonalizingLoader';

export function LoadingDemo() {
  const [run, setRun] = useState(0);

  return (
    <div className="relative">
      <PersonalizingLoader key={run} />

      <span className="pointer-events-none fixed left-4 top-4 z-20 rounded-full bg-neutral-900/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-neutral-500 sm:left-6 sm:top-6">
        Demo · Pantalla de carga
      </span>

      <button
        className="fixed right-4 top-4 z-20 flex items-center gap-2 rounded-full border border-neutral-200 bg-white/90 px-4 py-2 text-sm font-semibold text-neutral-800 shadow-sm backdrop-blur transition-colors hover:bg-white sm:right-6 sm:top-6"
        onClick={() => setRun((value) => value + 1)}
        type="button"
      >
        <RotateCcw aria-hidden="true" className="h-4 w-4" strokeWidth={2} />
        Repetir
      </button>

      <p className="fixed inset-x-0 bottom-5 z-20 text-center text-xs text-neutral-400">
        <Link className="font-semibold text-teal-700 hover:text-teal-800" href="/">
          Volver al inicio
        </Link>
      </p>
    </div>
  );
}
