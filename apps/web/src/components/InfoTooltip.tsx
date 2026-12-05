'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { CircleAlert } from 'lucide-react';

export function InfoTooltip({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLSpanElement>(null);
  const tooltipId = useId();

  useEffect(() => {
    if (!open) {
      return;
    }

    function handlePointerDown(event: PointerEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener('pointerdown', handlePointerDown);

    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [open]);

  return (
    <span className="relative inline-flex align-middle" ref={containerRef}>
      <button
        aria-describedby={open ? tooltipId : undefined}
        aria-expanded={open}
        aria-label="Más información"
        className="ml-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-neutral-400 transition-colors hover:text-teal-700 focus-visible:text-teal-700"
        onBlur={() => setOpen(false)}
        onClick={() => setOpen((value) => !value)}
        onFocus={(event) => {
          if (event.currentTarget.matches(':focus-visible')) {
            setOpen(true);
          }
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            setOpen(false);
          }
        }}
        onPointerEnter={(event) => {
          if (event.pointerType === 'mouse') {
            setOpen(true);
          }
        }}
        onPointerLeave={(event) => {
          if (event.pointerType === 'mouse') {
            setOpen(false);
          }
        }}
        type="button"
      >
        <CircleAlert aria-hidden="true" className="h-4 w-4" strokeWidth={2} />
      </button>
      {open ? (
        <span
          className="absolute left-1/2 top-8 z-20 w-64 max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-lg border border-neutral-200 bg-white p-2 text-xs leading-relaxed text-neutral-600 shadow-md"
          id={tooltipId}
          role="tooltip"
        >
          {text}
        </span>
      ) : null}
    </span>
  );
}
