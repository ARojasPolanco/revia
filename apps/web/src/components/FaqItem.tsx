import { ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';

export function FaqItem({ question, children }: { question: string; children: ReactNode }) {
  return (
    <details className="group rounded-2xl border border-neutral-200 bg-surface px-4 py-3.5 shadow-sm open:shadow-md">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold text-neutral-900 [&::-webkit-details-marker]:hidden">
        <span>{question}</span>
        <ChevronDown
          aria-hidden="true"
          className="h-4 w-4 shrink-0 text-neutral-500 transition-transform group-open:rotate-180"
          strokeWidth={1.8}
        />
      </summary>
      <div className="mt-2.5 text-sm leading-relaxed text-neutral-600">{children}</div>
    </details>
  );
}
