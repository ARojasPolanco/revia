'use client';

import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { markIntroDocumentConsumed } from '@/lib/introSession';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';

export function AppChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith('/admin');
  const isPaletteLab = pathname === '/paletas' || pathname.startsWith('/paletas/');
  const isDemo = pathname === '/demo' || pathname.startsWith('/demo/');
  const isBare = isAdmin || isPaletteLab || isDemo;

  useEffect(() => {
    markIntroDocumentConsumed();
  }, []);

  return (
    <>
      {isBare ? null : <SiteHeader />}
      {children}
      {isBare ? null : <SiteFooter />}
    </>
  );
}
