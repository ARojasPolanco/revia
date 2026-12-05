import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  BadgeCheck,
  Clock3,
  MapPin,
  MessageSquare,
  ShieldCheck,
  ShoppingBag,
  Store,
  Truck,
  Wallet,
} from 'lucide-react';
import { LegalLayout } from '@/components/LegalLayout';
import { LegalSection } from '@/components/LegalSection';
import { LEGAL_NAME, SUPPORT_EMAIL, SUPPORT_MAILTO } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Cómo funciona',
  description:
    'Cómo comprar y vender usado en REBIA: Tasa, pago protegido, entrega, código de 6 dígitos, ventana de 48 horas, disputas y cobros.',
};

const sections = [
  { id: 'resumen', title: 'Resumen en 3 pasos' },
  { id: 'comprar', title: 'Comprar' },
  { id: 'vender', title: 'Vender' },
  { id: 'tasa', title: 'La Tasa, claro' },
  { id: 'entrega', title: 'Entrega y código' },
  { id: 'proteccion', title: 'Protección y disputas' },
  { id: 'cobros', title: 'Cobros del vendedor' },
  { id: 'seguridad', title: 'Seguridad' },
];

const buySteps = [
  {
    title: 'Creá tu cuenta',
    body: 'Necesitás ser mayor de 18 años, un email válido y aceptar los términos. Después verificás el email.',
  },
  {
    title: 'Elegí el artículo',
    body: 'Explorá por rubro, filtrá por zona, precio o entrega. Guardá favoritos y seguí vendedores.',
  },
  {
    title: 'Ofertá o comprá',
    body: 'Podés ofertar hasta un 30% menos, o comprar al precio publicado. La oferta no reserva el artículo.',
  },
  {
    title: 'Pagá por transferencia',
    body: 'Vas a ver el detalle completo antes de pagar: artículo, punto medio si corresponde y Tasa de REBIA.',
  },
  {
    title: 'Coordiná la entrega',
    body: 'El chat de la orden queda abierto para acordar retiro, punto medio o envío por Uber/Didi.',
  },
  {
    title: 'Recibí y confirmá',
    body: 'Revisá el artículo y mostrale el código de 6 dígitos al vendedor en persona. También podés confirmar la recepción desde la app.',
  },
];

const sellSteps = [
  {
    title: 'Creá tu cuenta',
    body: 'Verificá tu email y completá tu perfil. Hoy la verificación de identidad está desactivada; puede activarse más adelante.',
  },
  {
    title: 'Publicá con fotos reales',
    body: 'Mínimo 3 y máximo 10 fotos. Título, descripción, categoría, condición, precio, zona y formas de entrega.',
  },
  {
    title: 'Esperá la moderación',
    body: 'La revisión es el mismo día: en horario de atención suele ser casi inmediata. Si la enviás fuera de horario, queda para la próxima revisión. Te avisamos por notificación. Si después detectamos un problema, moderación puede retirarla.',
  },
  {
    title: 'Respondé ofertas',
    body: 'Podés aceptar, rechazar o contraofertar. Las ofertas duran 24 horas y no reservan el artículo.',
  },
  {
    title: 'Entregá y validá el código',
    body: 'Cuando el comprador recibe el artículo, te muestra su código de 6 dígitos. Ingresalo para marcar la entrega.',
  },
  {
    title: 'Cobrá',
    body: 'La venta se completa a las 48 horas o cuando el comprador confirma. Después transferimos tu cobro.',
  },
];

const deliveryModes = [
  {
    icon: MapPin,
    title: 'Retiro en el domicilio',
    price: '$0',
    body: 'El comprador retira en la dirección que indiques. La dirección exacta se coordina por el chat de la orden.',
  },
  {
    icon: MessageSquare,
    title: 'Punto medio céntrico',
    price: '$2.200',
    body: 'Un punto fijo en el centro de Bahía Blanca. La tarifa la cobra el vendedor; REBIA no la retiene.',
  },
  {
    icon: Truck,
    title: 'Envío por Uber/Didi',
    price: 'A coordinar',
    body: 'REBIA solo facilita el chat. El viaje lo paga el comprador por fuera y no está garantizado por REBIA.',
  },
];

export default function HowItWorksPage() {
  return (
    <LegalLayout
      description="REBIA es un marketplace local para comprar y vender artículos usados entre particulares en Bahía Blanca. Esta guía explica el flujo completo, desde la publicación hasta el cobro."
      eyebrow="Guía"
      sections={sections}
      title="Cómo funciona REBIA"
    >
      <LegalSection id="resumen" title="Resumen en 3 pasos">
        <div className="not-prose mt-4 grid gap-3 sm:grid-cols-3">
          {[
            {
              icon: ShoppingBag,
              title: 'Elegí',
              body: 'Encontrá un artículo cerca y revisá fotos, condición y precio final.',
            },
            {
              icon: ShieldCheck,
              title: 'Pagá protegido',
              body: 'El dinero queda en REBIA hasta que confirmes que recibiste lo que compraste.',
            },
            {
              icon: BadgeCheck,
              title: 'Coordiná',
              body: 'Acordá la entrega por chat, validá el código y listo.',
            },
          ].map((step) => {
            const Icon = step.icon;

            return (
              <div
                className="rounded-2xl border border-neutral-200 bg-surface p-4 shadow-sm"
                key={step.title}
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-50 text-teal-800">
                  <Icon aria-hidden="true" size={18} strokeWidth={1.75} />
                </span>
                <p className="mt-3 text-sm font-bold text-neutral-900">{step.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-neutral-600">{step.body}</p>
              </div>
            );
          })}
        </div>
        <p className="mt-4 text-xs text-neutral-500">
          El marketplace es solo para mayores de 18 años, en Bahía Blanca y en pesos argentinos.
        </p>
      </LegalSection>

      <LegalSection id="comprar" title="Comprar">
        <p>
          Comprar en REBIA es comprar a otra persona, no a una tienda. REBIA media, modera y protege
          el pago, pero el artículo es del vendedor y la entrega se coordina entre ambos.
        </p>
        <ol className="mt-5 grid gap-3">
          {buySteps.map((step, index) => (
            <li
              className="flex gap-3 rounded-2xl border border-neutral-200 bg-surface p-4"
              key={step.title}
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-700 text-xs font-black text-white">
                {index + 1}
              </span>
              <div>
                <p className="text-sm font-bold text-neutral-900">{step.title}</p>
                <p className="mt-0.5 text-sm leading-relaxed text-neutral-600">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link
            className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-bold text-white hover:bg-teal-800"
            href="/publicaciones"
          >
            Explorar artículos
            <ArrowRight aria-hidden="true" size={16} strokeWidth={1.8} />
          </Link>
          <Link
            className="inline-flex min-h-10 items-center rounded-xl border border-neutral-300 bg-white px-4 text-sm font-bold text-neutral-900 hover:bg-neutral-50"
            href="/faq"
          >
            Ver preguntas frecuentes
          </Link>
        </div>
      </LegalSection>

      <LegalSection id="vender" title="Vender">
        <p>
          Podés vender lo que ya no usás sin pagar comisión. El comprador paga la Tasa de REBIA y el
          vendedor recibe el precio del artículo más la tarifa de punto medio, si corresponde.
        </p>
        <ol className="mt-5 grid gap-3">
          {sellSteps.map((step, index) => (
            <li
              className="flex gap-3 rounded-2xl border border-neutral-200 bg-surface p-4"
              key={step.title}
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-mustard text-xs font-black text-white">
                {index + 1}
              </span>
              <div>
                <p className="text-sm font-bold text-neutral-900">{step.title}</p>
                <p className="mt-0.5 text-sm leading-relaxed text-neutral-600">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link
            className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-bold text-white hover:bg-teal-800"
            href="/publicar"
          >
            Publicar un artículo
            <Store aria-hidden="true" size={16} strokeWidth={1.8} />
          </Link>
        </div>
      </LegalSection>

      <LegalSection id="tasa" title="La Tasa, claro">
        <p>
          La Tasa de REBIA la paga <strong>solo el comprador</strong>. Se calcula sobre el precio
          del artículo, nunca sobre la tarifa logística, y se muestra antes de pagar. El vendedor
          paga <strong>0%</strong>.
        </p>
        <p>
          Fórmula: <strong>precio del artículo × 7% + $500</strong>. Los valores son configurables y
          pueden cambiar; el total que ves al pagar es el que se guarda en la orden.
        </p>
        <div className="overflow-x-auto">
          <table>
            <thead>
              <tr>
                <th>Ejemplo con punto medio</th>
                <th>Monto</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Artículo</td>
                <td>$20.000</td>
              </tr>
              <tr>
                <td>Punto medio</td>
                <td>$2.200</td>
              </tr>
              <tr>
                <td>Tasa de REBIA (7% + $500)</td>
                <td>$1.900</td>
              </tr>
              <tr>
                <td>
                  <strong>Total que paga el comprador</strong>
                </td>
                <td>
                  <strong>$24.100</strong>
                </td>
              </tr>
              <tr>
                <td>
                  <strong>Cobro del vendedor</strong>
                </td>
                <td>
                  <strong>$22.200</strong>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="text-xs text-neutral-500">
          En retiro en domicilio no hay tarifa de punto medio: el total es artículo + Tasa.
        </p>
      </LegalSection>

      <LegalSection id="entrega" title="Entrega y código">
        <div className="not-prose mt-4 grid gap-3 sm:grid-cols-3">
          {deliveryModes.map((mode) => {
            const Icon = mode.icon;

            return (
              <div
                className="flex h-full flex-col rounded-2xl border border-neutral-200 bg-surface p-4 shadow-sm"
                key={mode.title}
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-50 text-teal-800">
                  <Icon aria-hidden="true" size={18} strokeWidth={1.75} />
                </span>
                <p className="mt-3 text-sm font-bold text-neutral-900">{mode.title}</p>
                <p className="mt-0.5 text-xs font-bold text-mustard">{mode.price}</p>
                <p className="mt-1 text-xs leading-relaxed text-neutral-600">{mode.body}</p>
              </div>
            );
          })}
        </div>

        <h3>El código de 6 dígitos</h3>
        <p>
          Cuando se confirma el pago, el comprador recibe un código de 6 dígitos. Es{' '}
          <strong>privado y de un solo uso</strong>. Se muestra al vendedor en persona, cuando el
          artículo ya está en manos del comprador. No se comparte por chat, foto ni captura de
          pantalla.
        </p>
        <p>
          El vendedor no recibe el código antes de la entrega: lo valida cuando el comprador se lo
          muestra. Al validarlo, la orden pasa a <strong>entregada</strong> y empiezan las 48 horas
          para reclamar. El comprador también puede confirmar la recepción desde la app y cerrar la
          compra antes.
        </p>
      </LegalSection>

      <LegalSection id="proteccion" title="Protección y disputas">
        <p>
          El dinero queda en custodia de REBIA desde que pagás hasta que confirmás la recepción o
          vencen las 48 horas sin reclamo. Si algo no salió como esperabas, podés abrir una disputa
          dentro de esas 48 horas.
        </p>
        <h3>Motivos válidos</h3>
        <ul>
          <li>
            <strong>No recibiste el artículo.</strong>
          </li>
          <li>
            <strong>El artículo no coincide con la publicación</strong> (estado, talle, modelo,
            faltantes o daños no descritos).
          </li>
        </ul>
        <p>
          No es un motivo válido el arrepentimiento por talle, gusto o cambio de opinión. Si la ley
          aplicable te otorga un derecho irrenunciable, podés escribirnos y lo revisamos.
        </p>

        <h3>Qué pasa cuando abrís una disputa</h3>
        <ol>
          <li>La orden queda suspendida y el dinero sigue retenido.</li>
          <li>Ambas partes ven el motivo y pueden responder y subir pruebas.</li>
          <li>
            Si no hay acuerdo o pasan <strong>72 horas</strong>, el caso pasa a mediación de REBIA.
          </li>
          <li>
            REBIA resuelve con la evidencia disponible. Si corresponde devolución, el comprador
            despacha el artículo en el estado recibido, con accesorios y embalaje, dentro de 5 días
            hábiles.
          </li>
          <li>
            El comprador elige reembolso en dinero por el precio del artículo (sin la Tasa ni el
            punto medio) o cupón por el valor del artículo (sin Tasa, válido 90 días).
          </li>
        </ol>
        <p className="text-xs text-neutral-500">
          El envío de devolución lo paga el comprador por defecto, salvo que el vendedor ofrezca
          cubrirlo o REBIA disponga otra cosa al resolver.
        </p>
      </LegalSection>

      <LegalSection id="cobros" title="Cobros del vendedor">
        <div className="not-prose mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-neutral-200 bg-surface p-4 shadow-sm">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-50 text-teal-800">
              <Clock3 aria-hidden="true" size={18} strokeWidth={1.75} />
            </span>
            <p className="mt-3 text-sm font-bold text-neutral-900">48 a 72 horas hábiles</p>
            <p className="mt-1 text-xs leading-relaxed text-neutral-600">
              Es el plazo para transferirte desde que la orden queda completada. Los cobros son
              manuales y los procesa el equipo de finanzas.
            </p>
          </div>
          <div className="rounded-2xl border border-neutral-200 bg-surface p-4 shadow-sm">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-50 text-teal-800">
              <Wallet aria-hidden="true" size={18} strokeWidth={1.75} />
            </span>
            <p className="mt-3 text-sm font-bold text-neutral-900">Tu cuenta de cobro</p>
            <p className="mt-1 text-xs leading-relaxed text-neutral-600">
              Cargá CBU, CVU o alias y el nombre del titular. El titular debe coincidir con tu
              identidad. Los datos se guardan cifrados y se muestran enmascarados.
            </p>
          </div>
        </div>
        <p className="mt-4">
          Tu cobro se bloquea si hay una disputa abierta, un reembolso pendiente o datos de cuenta
          inválidos. En <Link href="/cobros">Mis cobros</Link> ves el estado, la fecha estimada y el
          comprobante cuando la transferencia se realiza.
        </p>
        <div className="legal-note">
          <p>
            <strong>El vendedor no paga comisión.</strong> La Tasa es del comprador y el costo de la
            transferencia lo absorbe REBIA.
          </p>
        </div>
      </LegalSection>

      <LegalSection id="seguridad" title="Seguridad">
        <ul>
          <li>Coordiná siempre por el chat de la orden y no compartas datos personales de más.</li>
          <li>
            Para entregas presenciales, elegí lugares concurridos y de día. Si vas a un punto medio,
            avisale a alguien.
          </li>
          <li>Revisá el artículo antes de mostrar el código. El código es la prueba de entrega.</li>
          <li>No pagues por fuera de REBIA ni compartas comprobantes o claves por chat.</li>
          <li>
            Si alguien te pide cambiar la operación a otra plataforma, desconfiá y reportalo a{' '}
            <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a>.
          </li>
          <li>Nunca compartas el código antes de tener el artículo en tus manos.</li>
        </ul>
        <div className="legal-note">
          <p>
            <strong>¿Necesitás ayuda?</strong> Escribinos a{' '}
            <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a>. REBIA es operada por {LEGAL_NAME}.
          </p>
        </div>
      </LegalSection>
    </LegalLayout>
  );
}
