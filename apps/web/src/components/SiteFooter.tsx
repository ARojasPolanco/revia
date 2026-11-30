import Link from 'next/link';
import { LEGAL_CONDITION, LEGAL_CUIL, LEGAL_NAME } from '@/lib/legal';
import { BrandLogo } from './Brand';

const links = [
  { href: '/como-funciona', label: 'Cómo funciona' },
  { href: '/faq', label: 'Preguntas frecuentes' },
  { href: '/quienes-somos', label: 'Quiénes somos' },
  { href: '/terminos', label: 'Términos y condiciones' },
  { href: '/privacidad', label: 'Privacidad' },
  { href: '/cookies', label: 'Cookies' },
  { href: '/arrepentimiento', label: 'Arrepentimiento' },
];

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-10 border-t border-neutral-200 bg-neutral-50">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-6 text-xs text-neutral-500 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <BrandLogo markClassName="h-8 w-8" wordmarkClassName="text-lg" />
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {links.map((link) => (
              <Link
                className="font-semibold text-neutral-600 hover:text-teal-700"
                href={link.href}
                key={link.href}
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-1 border-t border-neutral-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p>
            REBIA · {LEGAL_NAME} · CUIL {LEGAL_CUIL} · {LEGAL_CONDITION}
          </p>
          <p>Comprá · Vendé · Descubrí · Bahía Blanca</p>
        </div>
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} REBIA. Todos los derechos reservados.</p>
          <a
            className="font-semibold text-neutral-600 hover:text-teal-700"
            href="mailto:soporte@marketdesign.shop"
          >
            soporte@marketdesign.shop
          </a>
        </div>
      </div>
    </footer>
  );
}
