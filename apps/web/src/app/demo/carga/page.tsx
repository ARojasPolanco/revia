import type { Metadata } from 'next';
import { LoadingDemo } from '@/components/loading/LoadingDemo';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: 'Pantalla de carga',
};

export default function LoadingDemoPage() {
  return <LoadingDemo />;
}
