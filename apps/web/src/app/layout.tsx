import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import type { ReactNode } from 'react';
import { AppChrome } from '@/components/AppChrome';
import { AuthProvider } from '@/components/AuthProvider';
import { DialogProvider } from '@/components/DialogProvider';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { PublicConfigProvider } from '@/components/PublicConfigProvider';
import { ServiceWorkerRegister } from '@/components/ServiceWorkerRegister';
import './globals.css';

const sans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-plus-jakarta',
});

export const metadata: Metadata = {
  title: {
    default: 'REBIA — Marketplace de segunda mano en Bahía Blanca',
    template: '%s · REBIA',
  },
  description:
    'Comprá y vendé artículos de segunda mano entre particulares en Bahía Blanca, con pago protegido y Tasa de REBIA.',
  applicationName: 'REBIA',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/icons/icon.svg', type: 'image/svg+xml' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: '/icons/apple-touch-icon.png',
  },
  appleWebApp: {
    capable: true,
    title: 'REBIA',
    statusBarStyle: 'default',
  },
};

export const viewport: Viewport = {
  themeColor: '#7fa08f',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html className={sans.variable} lang="es-AR">
      <body>
        <ErrorBoundary>
          <ServiceWorkerRegister />
          <AuthProvider>
            <PublicConfigProvider>
              <DialogProvider>
                <AppChrome>{children}</AppChrome>
              </DialogProvider>
            </PublicConfigProvider>
          </AuthProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
