'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';

export function AppChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith('/admin');
  const isPaletteLab = pathname === '/paletas' || pathname.startsWith('/paletas/');
  const isBare = isAdmin || isPaletteLab;

  return (
    <>
      {isBare ? null : <SiteHeader />}
      {children}
      {isBare ? null : <SiteFooter />}
    </>
  );
}
