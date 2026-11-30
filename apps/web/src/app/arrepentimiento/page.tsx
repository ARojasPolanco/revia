import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalLayout } from '@/components/LegalLayout';
import { LegalSection } from '@/components/LegalSection';
import { LEGAL_CUIL, LEGAL_NAME, SUPPORT_EMAIL, SUPPORT_MAILTO } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Botón de arrepentimiento',
  description:
    'Cómo ejercer el derecho de revocación de una compra a distancia en REBIA dentro de los 10 días corridos, conforme a la Ley 24.240.',
};

const sections = [
  { id: 'derecho', title: 'Tu derecho' },
  { id: 'como', title: 'Cómo solicitarlo' },
  { id: 'plazo', title: 'Plazo' },
  { id: 'efectos', title: 'Qué pasa después' },
  { id: 'excepciones', title: 'Excepciones' },
  { id: 'contacto', title: 'Contacto' },
];

const mailto = `${SUPPORT_MAILTO}?subject=${encodeURIComponent(
  'Solicitud de arrepentimiento - REBIA'
)}&body=${encodeURIComponent(
  'Hola, quiero ejercer el derecho de revocación de una compra.\n\nNombre y apellido:\nEmail de la cuenta:\nNúmero de orden:\nArtículo:\nFecha de compra o entrega:\nMotivo (opcional):\n'
)}`;

export default function RevocationPage() {
  return (
    <LegalLayout
      description="Si una compra califica como venta a distancia alcanzada por la Ley 24.240, podés solicitar la revocación dentro de los 10 días corridos. Acá te explicamos cómo."
      eyebrow="Legal"
      sections={sections}
      title="Botón de arrepentimiento"
    >
      <LegalSection id="derecho" title="1. Tu derecho">
        <p>
          La Ley 24.240 de Defensa del Consumidor reconoce, en determinadas ventas a distancia, el
          derecho de revocación dentro de los <strong>10 días corridos</strong> desde la celebración
          del contrato o desde la entrega, lo que ocurra último. El derecho se ejerce sin costo y
          sin necesidad de expresar un motivo.
        </p>
        <p>
          En REBIA la compra se celebra entre particulares. Si la operación califica como venta a
          distancia alcanzada por la ley, podés usar este canal. Si no califica, igual podés
          escribirnos y evaluamos el caso según la política de disputas.
        </p>
      </LegalSection>

      <LegalSection id="como" title="2. Cómo solicitarlo">
        <p>
          Enviá un email a <a href={mailto}>{SUPPORT_EMAIL}</a> con el asunto “Solicitud de
          arrepentimiento” y estos datos:
        </p>
        <ul>
          <li>Nombre y apellido.</li>
          <li>Email de la cuenta.</li>
          <li>Número de orden.</li>
          <li>Artículo comprado.</li>
          <li>Fecha de compra o de entrega.</li>
          <li>Motivo, si querés contarlo (no es obligatorio).</li>
        </ul>
        <p>
          También podés abrir una disputa desde la compra y avisarnos que querés ejercer el derecho
          de revocación. Si el plazo legal está vigente, lo gestionamos por ese canal.
        </p>
        <a
          className="inline-flex min-h-11 items-center justify-center rounded-xl bg-teal-700 px-4 text-sm font-bold text-white hover:bg-teal-800"
          href={mailto}
        >
          Escribir la solicitud
        </a>
      </LegalSection>

      <LegalSection id="plazo" title="3. Plazo">
        <p>
          El plazo es de 10 días corridos. Para que la solicitud quede en término, alcanza con que
          la envíes antes de que venza, aunque la devolución física se coordine después.
        </p>
        <p>
          Si la compra ya está completada y el cobro al vendedor fue transferido, igual evaluamos la
          solicitud y, si corresponde, iniciamos la recuperación del dinero.
        </p>
      </LegalSection>

      <LegalSection id="efectos" title="4. Qué pasa después">
        <ol>
          <li>Revisamos que la solicitud esté en plazo y que la operación califique.</li>
          <li>
            Coordinamos con el vendedor la devolución del artículo, que debe volver en el estado
            recibido, con accesorios y embalaje.
          </li>
          <li>
            Si la ley o la resolución del caso lo indican, el costo del envío de devolución corre
            por cuenta de quien corresponda.
          </li>
          <li>
            Una vez recibido y verificado el artículo, reintegramos el importe por el mismo medio de
            pago o por el que acordemos.
          </li>
          <li>
            Si elegís un cupón en lugar del dinero, se aplican las reglas de la{' '}
            <Link href="/terminos">Términos y condiciones</Link>: valor del artículo sin Tasa, 90
            días, un solo uso.
          </li>
        </ol>
      </LegalSection>

      <LegalSection id="excepciones" title="5. Excepciones">
        <p>
          El derecho de revocación no aplica a bienes personalizados, perecederos, sellados por
          razones de higiene o a operaciones excluidas por la ley. Tampoco corresponde cuando el
          artículo fue usado o dañado por el comprador más allá de una revisión razonable.
        </p>
        <p>
          Si el artículo no coincide con la publicación o no llegó, el camino es la disputa por los
          motivos del artículo, no el arrepentimiento. Ambos canales buscan resolver el problema; no
          se duplican reembolsos por la misma orden.
        </p>
      </LegalSection>

      <LegalSection id="contacto" title="6. Contacto">
        <p>
          Para consultas sobre este derecho, escribí a <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a>.
          REBIA es operada por {LEGAL_NAME}, CUIL {LEGAL_CUIL}.
        </p>
        <p className="text-xs text-neutral-500">
          Este canal es informativo y no reemplaza el asesoramiento legal que puedas necesitar.
        </p>
      </LegalSection>
    </LegalLayout>
  );
}
