import { PageHeader } from '@/components/PageHeader';
import { PushSettings } from '@/components/PushSettings';

export default function AdminPushPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col gap-6 px-5 py-12">
      <PageHeader
        description="Activá avisos en este dispositivo para enterarte cuando una publicación entra en revisión."
        title="Notificaciones push"
      />

      <section className="rounded-2xl border border-teal-200 bg-teal-50 p-4 text-sm leading-relaxed text-teal-900">
        <p>
          Con las notificaciones activas, recibís un push cuando alguien envía una publicación a
          revisión. Funciona con la pestaña cerrada, siempre que el navegador y el sistema permitan
          las notificaciones. En iPhone requiere iOS 16.4 o superior y agregar REBIA a la pantalla
          de inicio.
        </p>
      </section>

      <PushSettings />
    </main>
  );
}
