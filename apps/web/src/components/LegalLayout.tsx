import Link from 'next/link';
import type { ReactNode } from 'react';
import {
  LEGAL_CONDITION,
  LEGAL_CUIL,
  LEGAL_LAST_UPDATED,
  LEGAL_NAME,
  SUPPORT_EMAIL,
  SUPPORT_MAILTO,
} from '@/lib/legal';

export interface LegalSectionLink {
  id: string;
  title: string;
}

const relatedLinks = [
  { href: '/como-funciona', label: 'Cómo funciona' },
  { href: '/faq', label: 'Preguntas frecuentes' },
  { href: '/terminos', label: 'Términos y condiciones' },
  { href: '/privacidad', label: 'Política de privacidad' },
  { href: '/cookies', label: 'Política de cookies' },
  { href: '/arrepentimiento', label: 'Botón de arrepentimiento' },
];

function SectionLinks({ sections }: { sections: LegalSectionLink[] }) {
  return (
    <ul className="flex flex-col gap-1.5 text-sm">
      {sections.map((section) => (
        <li key={section.id}>
          <a
            className="block rounded-lg px-2 py-1 text-neutral-600 transition-colors hover:bg-neutral-50 hover:text-teal-800"
            href={`#${section.id}`}
          >
            {section.title}
          </a>
        </li>
      ))}
    </ul>
  );
}

export function LegalLayout({
  eyebrow,
  title,
  description,
  sections,
  updated = LEGAL_LAST_UPDATED,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  sections: LegalSectionLink[];
  updated?: string;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link className="text-sm font-semibold text-teal-700 hover:text-teal-800" href="/">
          ← Volver al inicio
        </Link>
        <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
          REBIA
        </span>
      </div>

      <header className="mt-8 max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-mustard">{eyebrow}</p>
        <h1 className="mt-2 text-3xl font-black leading-tight tracking-tight text-neutral-900 sm:text-4xl">
          {title}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-neutral-600">{description}</p>
        <p className="mt-4 text-xs font-semibold text-neutral-500">
          Última actualización: {updated}
        </p>
      </header>

      <details className="mt-8 rounded-2xl border border-neutral-200 bg-surface p-4 shadow-sm lg:hidden">
        <summary className="cursor-pointer list-none text-sm font-bold text-neutral-900 [&::-webkit-details-marker]:hidden">
          En esta página
        </summary>
        <div className="mt-3">
          <SectionLinks sections={sections} />
        </div>
      </details>

      <div className="mt-8 grid gap-10 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-12">
        <aside className="hidden lg:block">
          <nav
            aria-label="Contenido de la página"
            className="sticky top-28 max-h-[calc(100vh-8rem)] overflow-y-auto pr-2"
          >
            <p className="px-2 text-[11px] font-bold uppercase tracking-[0.16em] text-neutral-400">
              En esta página
            </p>
            <div className="mt-3">
              <SectionLinks sections={sections} />
            </div>
            <div className="mt-6 border-t border-neutral-200 px-2 pt-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-neutral-400">
                Ver también
              </p>
              <ul className="mt-2 flex flex-col gap-1.5 text-xs">
                {relatedLinks
                  .filter((link) => !title.startsWith(link.label))
                  .map((link) => (
                    <li key={link.href}>
                      <Link
                        className="font-semibold text-neutral-600 hover:text-teal-800"
                        href={link.href}
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
              </ul>
            </div>
          </nav>
        </aside>

        <article className="legal-prose min-w-0">{children}</article>
      </div>

      <section className="mt-12 rounded-[28px] border border-neutral-200 bg-surface p-6 shadow-sm sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-mustard">Contacto</p>
        <h2 className="mt-2 text-xl font-black tracking-tight text-neutral-900">
          ¿Te quedó una duda?
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-neutral-600">
          Escribinos y te respondemos con el detalle que necesites. Para reclamos sobre una compra,
          incluí el número de orden y las fotos o pruebas que ayuden a revisar el caso.
        </p>
        <a
          className="mt-4 inline-flex min-h-11 items-center justify-center rounded-xl bg-teal-700 px-4 text-sm font-bold text-white transition-colors hover:bg-teal-800"
          href={SUPPORT_MAILTO}
        >
          {SUPPORT_EMAIL}
        </a>
        <p className="mt-5 border-t border-neutral-200 pt-4 text-xs leading-relaxed text-neutral-500">
          REBIA es operada por {LEGAL_NAME}, CUIL {LEGAL_CUIL}, {LEGAL_CONDITION.toLowerCase()}.
        </p>
      </section>
    </main>
  );
}
