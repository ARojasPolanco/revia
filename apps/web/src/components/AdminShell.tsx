'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Archive,
  Banknote,
  Bell,
  BellRing,
  LayoutDashboard,
  LogOut,
  Megaphone,
  ReceiptText,
  Scale,
  ScrollText,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  TrendingUp,
  Users,
} from 'lucide-react';
import { BrandLogo } from './Brand';
import { useAuth } from './AuthProvider';
import { useDialog } from './DialogProvider';

const links = [
  { href: '/admin', label: 'Resumen', roles: ['admin'], icon: LayoutDashboard },
  {
    href: '/admin/pagos',
    label: 'Pagos',
    roles: ['admin', 'finance', 'support'],
    icon: Banknote,
  },
  {
    href: '/admin/publicaciones',
    label: 'Moderación',
    roles: ['admin', 'moderator'],
    icon: ShieldCheck,
  },
  {
    href: '/admin/eliminadas',
    label: 'Eliminadas',
    roles: ['admin', 'moderator'],
    icon: Archive,
  },
  { href: '/admin/usuarios', label: 'Usuarios', roles: ['admin'], icon: Users },
  {
    href: '/admin/pedidos',
    label: 'Pedidos',
    roles: ['admin', 'support'],
    icon: ReceiptText,
  },
  {
    href: '/admin/ganancias',
    label: 'Ganancias',
    roles: ['admin', 'finance'],
    icon: TrendingUp,
  },
  { href: '/admin/disputas', label: 'Disputas', roles: ['admin', 'support'], icon: Scale },
  { href: '/admin/resenas', label: 'Reseñas', roles: ['admin', 'support'], icon: Star },
  {
    href: '/notificaciones',
    label: 'Notificaciones',
    roles: ['admin', 'moderator'],
    icon: Bell,
  },
  {
    href: '/admin/notificaciones-push',
    label: 'Notificaciones push',
    roles: ['admin', 'moderator'],
    icon: BellRing,
  },
  {
    href: '/admin/configuracion',
    label: 'Configuración',
    roles: ['admin'],
    icon: SlidersHorizontal,
  },
  {
    href: '/admin/notificaciones',
    label: 'Avisos masivos',
    roles: ['admin'],
    icon: Megaphone,
  },
  {
    href: '/admin/auditoria',
    label: 'Auditoría',
    roles: ['admin'],
    icon: ScrollText,
  },
];

const staffRoles = ['admin', 'moderator', 'support', 'finance'];

export function AdminShell({ children }: { children: ReactNode }) {
  const { user, loading, logout } = useAuth();
  const { confirm } = useDialog();
  const pathname = usePathname();
  const router = useRouter();

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-neutral-50 px-5">
        <p className="text-sm text-neutral-500">Cargando panel.</p>
      </main>
    );
  }

  if (!user) {
    return <>{children}</>;
  }

  if (!staffRoles.includes(user.role)) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-neutral-50 px-5">
        <div className="max-w-sm rounded-2xl border border-neutral-200 bg-white p-6 text-center">
          <h1 className="text-lg font-black text-neutral-900">Sin permisos</h1>
          <p className="mt-2 text-sm text-neutral-600">
            Esta cuenta no tiene acceso al panel de administración.
          </p>
          <Link
            className="mt-4 inline-flex rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
            href="/"
          >
            Volver a REBIA
          </Link>
        </div>
      </main>
    );
  }

  const visible = links.filter((link) => link.roles.includes(user.role));

  async function handleLogout() {
    const accepted = await confirm({
      title: 'Cerrar sesión',
      message: '¿Querés salir del panel de administración?',
      confirmLabel: 'Cerrar sesión',
      tone: 'danger',
    });

    if (!accepted) {
      return;
    }

    await logout();
    router.push('/ingresar');
  }

  return (
    <div className="min-h-screen bg-neutral-50">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <BrandLogo markClassName="h-8 w-8" wordmarkClassName="text-lg" />
            <span className="hidden rounded-full bg-teal-50 px-2.5 py-1 text-[11px] font-bold text-teal-800 sm:inline">
              Panel interno
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="hidden text-right sm:block">
              <p className="max-w-52 truncate text-xs font-bold text-neutral-900">
                {user.fullName}
              </p>
              <p className="text-[11px] uppercase tracking-wide text-neutral-400">{user.role}</p>
            </div>
            <Link
              className="rounded-xl border border-neutral-300 px-3 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
              href="/"
            >
              Ver sitio
            </Link>
            <button
              aria-label="Cerrar sesión"
              className="rounded-xl border border-neutral-300 p-2 text-neutral-600 hover:bg-neutral-50 hover:text-red-700"
              type="button"
              onClick={() => void handleLogout()}
            >
              <LogOut className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 lg:grid lg:grid-cols-[220px_1fr] lg:gap-6 lg:py-6">
        <nav
          aria-label="Secciones de administración"
          className="flex gap-1 overflow-x-auto rounded-2xl border border-neutral-200 bg-white p-1.5 shadow-sm lg:sticky lg:top-6 lg:h-fit lg:flex-col lg:overflow-visible"
        >
          {visible.map((link) => {
            const Icon = link.icon;
            const active =
              pathname === link.href ||
              (link.href !== '/admin' && pathname.startsWith(`${link.href}/`));

            return (
              <Link
                className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-teal-50 text-teal-800'
                    : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900'
                }`}
                href={link.href}
                key={link.href}
              >
                <Icon className="h-4 w-4" strokeWidth={1.75} />
                {link.label}
              </Link>
            );
          })}
        </nav>

        <main className="min-w-0 pb-10">{children}</main>
      </div>
    </div>
  );
}
