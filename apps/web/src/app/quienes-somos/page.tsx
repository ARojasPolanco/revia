import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, HeartHandshake, Lock, MapPin, ShieldCheck, Store, Users } from 'lucide-react';
import {
  LEGAL_CONDITION,
  LEGAL_CUIL,
  LEGAL_NAME,
  SUPPORT_EMAIL,
  SUPPORT_MAILTO,
} from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Quiénes somos',
  description:
    'REBIA es un marketplace local de segunda mano en Bahía Blanca. Conocé nuestra misión, cómo nos sostenemos y quién está detrás.',
};

const values = [
  {
    icon: ShieldCheck,
    title: 'Confianza',
    body: 'Moderación previa, pago retenido y un código de entrega que protege a ambas partes.',
  },
  {
    icon: MapPin,
    title: 'Cerca',
    body: 'Un marketplace pensado para Bahía Blanca, con entregas coordinadas en la ciudad.',
  },
  {
    icon: HeartHandshake,
    title: 'Trato humano',
    body: 'Soporte real para resolver dudas, disputas y problemas, sin laberintos automáticos.',
  },
  {
    icon: Lock,
    title: 'Privacidad',
    body: 'Solo pedimos los datos necesarios. No vendemos información ni hacemos publicidad con ella.',
  },
];

export default function AboutPage() {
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

      <section className="mt-8 grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-mustard">
            Quiénes somos
          </p>
          <h1 className="mt-2 text-3xl font-black leading-tight tracking-tight text-neutral-900 sm:text-4xl">
            Confianza para el usado, cerca de casa.
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-neutral-600">
            REBIA nace en Bahía Blanca para que comprar y vender objetos usados sea simple, seguro y
            local. Creemos que lo que ya no usás puede tener una segunda vida, y que esa segunda
            vida merece reglas claras, pago protegido y alguien que responda cuando algo no sale
            bien.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Link
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-bold text-white hover:bg-teal-800"
              href="/como-funciona"
            >
              Ver cómo funciona
              <ArrowRight aria-hidden="true" size={16} strokeWidth={1.8} />
            </Link>
            <Link
              className="inline-flex min-h-11 items-center rounded-xl border border-neutral-300 bg-white px-4 text-sm font-bold text-neutral-900 hover:bg-neutral-50"
              href="/publicar"
            >
              Vender un artículo
            </Link>
          </div>
        </div>

        <div className="rounded-[28px] border border-neutral-200 bg-surface p-6 shadow-sm sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-neutral-400">
            Lo que nos importa
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {values.map((value) => {
              const Icon = value.icon;

              return (
                <div key={value.title}>
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-50 text-teal-800">
                    <Icon aria-hidden="true" size={18} strokeWidth={1.75} />
                  </span>
                  <p className="mt-2 text-sm font-bold text-neutral-900">{value.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-neutral-600">{value.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="mt-12 grid gap-6 md:grid-cols-2">
        <article className="rounded-[28px] border border-neutral-200 bg-surface p-6 shadow-sm sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-mustard">Por qué</p>
          <h2 className="mt-2 text-2xl font-black tracking-tight text-neutral-900">
            El usado ya era local. La confianza no.
          </h2>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-neutral-600">
            <p>
              Comprar usado cerca de casa tiene ventajas enormes: menos traslados, menos packaging,
              menos consumo. Pero también tiene riesgos: no saber si el artículo existe, si llega,
              si es lo que dice ser o si el pago se pierde en el camino.
            </p>
            <p>
              REBIA ordena ese intercambio. Modera las publicaciones antes de que salgan, retiene el
              pago hasta la entrega y da un canal claro para reclamar. No prometemos perfección:
              prometemos reglas visibles y soporte humano cuando algo falla.
            </p>
          </div>
        </article>

        <article className="rounded-[28px] border border-neutral-200 bg-surface p-6 shadow-sm sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-mustard">
            Cómo nos sostenemos
          </p>
          <h2 className="mt-2 text-2xl font-black tracking-tight text-neutral-900">
            Una Tasa clara, sin comisión al vendedor.
          </h2>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-neutral-600">
            <p>
              El comprador paga una Tasa de REBIA del <strong>7% + $500</strong> sobre el precio del
              artículo. Esa Tasa financia el procesamiento del pago, la custodia, los reembolsos, el
              soporte y el mantenimiento de la plataforma.
            </p>
            <p>
              El vendedor paga <strong>0%</strong>. No hay cargos ocultos ni descuentos sorpresa: el
              total y el desglose se muestran antes de pagar.
            </p>
            <p>
              No hay publicidad de terceros, ni venta de datos, ni planes premium en el MVP. Si el
              modelo cambia, lo vas a saber antes.
            </p>
          </div>
        </article>
      </section>

      <section className="mt-12 rounded-[28px] border border-neutral-200 bg-surface p-6 shadow-sm sm:p-8">
        <div className="grid gap-8 lg:grid-cols-[1fr_0.9fr]">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-mustard">
              Detrás de REBIA
            </p>
            <h2 className="mt-2 text-2xl font-black tracking-tight text-neutral-900">
              Un proyecto local, con nombre y responsabilidad.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-neutral-600">
              REBIA es liderada por <strong>{LEGAL_NAME}</strong>, con base en Bahía Blanca. No
              somos una tienda ni un intermediario anónimo: hay una persona responsable detrás de la
              plataforma, con datos fiscales públicos y un canal de contacto directo.
            </p>
            <div className="mt-5 rounded-2xl border border-neutral-200 bg-paper p-4 text-sm">
              <p className="font-bold text-neutral-900">{LEGAL_NAME}</p>
              <p className="mt-1 text-neutral-600">CUIL {LEGAL_CUIL}</p>
              <p className="text-neutral-600">{LEGAL_CONDITION}</p>
              <p className="mt-2 text-neutral-600">
                Contacto:{' '}
                <a className="font-semibold text-teal-700" href={SUPPORT_MAILTO}>
                  {SUPPORT_EMAIL}
                </a>
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            <div className="flex gap-3 rounded-2xl border border-neutral-200 bg-paper p-4">
              <Users
                aria-hidden="true"
                className="mt-0.5 h-5 w-5 shrink-0 text-teal-700"
                strokeWidth={1.75}
              />
              <div>
                <p className="text-sm font-bold text-neutral-900">Comunidad local</p>
                <p className="mt-1 text-xs leading-relaxed text-neutral-600">
                  Personas de Bahía Blanca que compran y venden entre sí, con reputación visible.
                </p>
              </div>
            </div>
            <div className="flex gap-3 rounded-2xl border border-neutral-200 bg-paper p-4">
              <Store
                aria-hidden="true"
                className="mt-0.5 h-5 w-5 shrink-0 text-teal-700"
                strokeWidth={1.75}
              />
              <div>
                <p className="text-sm font-bold text-neutral-900">Solo particulares</p>
                <p className="mt-1 text-xs leading-relaxed text-neutral-600">
                  No hay tiendas ni vendedores profesionales: el marketplace es entre personas.
                </p>
              </div>
            </div>
            <div className="flex gap-3 rounded-2xl border border-neutral-200 bg-paper p-4">
              <ShieldCheck
                aria-hidden="true"
                className="mt-0.5 h-5 w-5 shrink-0 text-teal-700"
                strokeWidth={1.75}
              />
              <div>
                <p className="text-sm font-bold text-neutral-900">Reglas visibles</p>
                <p className="mt-1 text-xs leading-relaxed text-neutral-600">
                  Términos, privacidad, FAQ y una guía de cómo funciona disponibles para todos.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mt-12 rounded-[28px] border border-teal-200 bg-teal-50 p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-black tracking-tight text-teal-950">
              ¿Querés probar REBIA?
            </h2>
            <p className="mt-1 text-sm text-teal-900">
              Publicá lo que ya no usás o encontrá algo cerca. Si tenés dudas, estamos para
              ayudarte.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              className="inline-flex min-h-11 items-center rounded-xl bg-teal-700 px-4 text-sm font-bold text-white hover:bg-teal-800"
              href="/publicar"
            >
              Vender ya
            </Link>
            <Link
              className="inline-flex min-h-11 items-center rounded-xl border border-teal-300 bg-white px-4 text-sm font-bold text-teal-900 hover:bg-teal-100"
              href="/faq"
            >
              Preguntas frecuentes
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
