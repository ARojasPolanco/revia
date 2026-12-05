import type { Metadata } from 'next';
import Link from 'next/link';
import { FaqItem } from '@/components/FaqItem';
import { LegalLayout } from '@/components/LegalLayout';
import { LegalSection } from '@/components/LegalSection';
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Preguntas frecuentes',
  description:
    'Respuestas sobre cuentas, compras, ventas, Tasa de REBIA, pagos por transferencia, entregas, código de 6 dígitos, disputas, reembolsos, cobros y reseñas.',
};

const sections = [
  { id: 'cuenta', title: 'Cuenta y acceso' },
  { id: 'comprar', title: 'Comprar' },
  { id: 'vender', title: 'Vender' },
  { id: 'pagos', title: 'Pagos y Tasa' },
  { id: 'entrega', title: 'Entrega y código' },
  { id: 'problemas', title: 'Problemas y disputas' },
  { id: 'cobros', title: 'Cobros del vendedor' },
  { id: 'resenas', title: 'Reseñas' },
  { id: 'seguridad', title: 'Seguridad' },
  { id: 'legal', title: 'Legal y datos' },
];

export default function FaqPage() {
  return (
    <LegalLayout
      description="Las respuestas a las dudas más comunes sobre cómo comprar, vender, pagar, coordinar la entrega y resolver problemas en REBIA."
      eyebrow="Ayuda"
      sections={sections}
      title="Preguntas frecuentes"
    >
      <LegalSection id="cuenta" title="Cuenta y acceso">
        <div className="mt-4 flex flex-col gap-3">
          <FaqItem question="¿Cómo creo una cuenta?">
            <p>
              Podés registrarte con email y contraseña o continuar con Google. Necesitás un email
              válido, ser mayor de 18 años y aceptar los términos. Después te enviamos un correo
              para verificar la cuenta.
            </p>
          </FaqItem>
          <FaqItem question="¿Puedo usar REBIA si soy menor de 18?">
            <p>
              No. REBIA es solo para personas mayores de 18 años. La fecha de nacimiento se valida
              al registrarte y las cuentas que no cumplan el requisito se dan de baja.
            </p>
          </FaqItem>
          <FaqItem question="¿Por qué tengo que verificar mi email?">
            <p>
              La verificación protege tu cuenta y habilita comprar, ofertar, vender, chatear y
              reseñar. Sin email verificado podés explorar, pero no operar.
            </p>
          </FaqItem>
          <FaqItem question="¿Cómo entro con Google?">
            <p>
              En la pantalla de ingreso elegí “Continuar con Google”. Si es tu primera vez, te
              pedimos completar fecha de nacimiento y aceptar los términos, porque Google no
              comparte esa información.
            </p>
          </FaqItem>
          <FaqItem question="¿Puedo tener más de una cuenta?">
            <p>
              No. Cada persona debe usar una sola cuenta. Las cuentas duplicadas pueden suspenderse
              para proteger la reputación y evitar abusos.
            </p>
          </FaqItem>
          <FaqItem question="Olvidé mi contraseña, ¿qué hago?">
            <p>
              Usá “Olvidé mi contraseña” en el ingreso. Te enviamos un link para restablecerla, con
              vencimiento de una hora. Por seguridad, la respuesta es siempre genérica.
            </p>
          </FaqItem>
          <FaqItem question="¿Cómo elimino mi cuenta?">
            <p>
              Escribinos a <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a>. Vamos a revisar que no
              queden órdenes, disputas o saldos pendientes. Algunos datos de operaciones se
              conservan por obligaciones legales, fiscales y de defensa de reclamos.
            </p>
          </FaqItem>
          <FaqItem question="¿Qué significa el check de “vendedor verificado”?">
            <p>
              Es un distintivo que se obtiene al completar la primera venta. No es una verificación
              de identidad. La verificación de identidad es un proceso aparte que hoy está
              desactivado; si se activa, te lo vamos a informar antes de exigirlo.
            </p>
          </FaqItem>
        </div>
      </LegalSection>

      <LegalSection id="comprar" title="Comprar">
        <div className="mt-4 flex flex-col gap-3">
          <FaqItem question="¿Cómo compro un artículo?">
            <p>
              Entrá a la publicación, revisá fotos, condición y formas de entrega, y elegí “Comprar
              ahora” u ofertá. Si comprás al precio, se genera una orden y las instrucciones de
              pago.
            </p>
          </FaqItem>
          <FaqItem question="¿El precio que veo es el final?">
            <p>
              Antes de pagar ves el desglose completo: precio del artículo, punto medio si
              corresponde y Tasa de REBIA. Ese total es el que se guarda en la orden.
            </p>
          </FaqItem>
          <FaqItem question="¿Puedo pagar con tarjeta o en cuotas?">
            <p>
              No. En el MVP el único medio es transferencia bancaria. No hay tarjetas, cuotas ni
              pagos en efectivo dentro de la plataforma.
            </p>
          </FaqItem>
          <FaqItem question="¿Puedo comprar si estoy fuera de Bahía Blanca?">
            <p>
              REBIA está pensado para operaciones dentro de Bahía Blanca. Si el artículo y la
              entrega no son viables en la ciudad, la compra puede quedar en revisión o cancelarse.
            </p>
          </FaqItem>
          <FaqItem question="¿La oferta reserva el artículo?">
            <p>
              No. Una oferta no es vinculante y no reserva el artículo. El artículo sigue visible y
              disponible hasta que alguien paga. Si el vendedor acepta tu oferta, tenés 24 horas
              para pagar.
            </p>
          </FaqItem>
          <FaqItem question="¿Cuánto puedo ofertar?">
            <p>
              Hasta un 30% menos del precio publicado. El vendedor puede aceptar, rechazar o
              contraofertar dentro del mismo límite. Hay un tope diario de ofertas para evitar spam.
            </p>
          </FaqItem>
          <FaqItem question="¿Puedo cancelar una compra?">
            <p>
              Si todavía no pagaste, podés cancelar la orden desde el detalle de la compra. Si ya
              pagaste, el camino es abrir una disputa o escribir a soporte; el dinero queda retenido
              hasta resolver el caso.
            </p>
          </FaqItem>
          <FaqItem question="¿Qué son los cupones?">
            <p>
              Son créditos por el valor de un artículo que te devolvimos en una disputa. No incluyen
              la Tasa, duran 90 días, son de un solo uso, no se transfieren y no se combinan con
              ofertas aceptadas.
            </p>
          </FaqItem>
          <FaqItem question="¿Puedo guardar favoritos o seguir vendedores?">
            <p>
              Sí. Los favoritos y los follows son privados y no reservan artículos. Podés ver las
              novedades de los vendedores que seguís en tu inicio.
            </p>
          </FaqItem>
        </div>
      </LegalSection>

      <LegalSection id="vender" title="Vender">
        <div className="mt-4 flex flex-col gap-3">
          <FaqItem question="¿Qué necesito para publicar?">
            <p>
              Email verificado, perfil completo y aceptar los términos. Hoy no se exige verificación
              de identidad para publicar; puede activarse más adelante.
            </p>
          </FaqItem>
          <FaqItem question="¿Cuántas fotos necesita una publicación?">
            <p>
              Mínimo 3 y máximo 10. La primera es la portada. Usá fotos reales, nítidas y del
              artículo que vas a entregar. No se permiten imágenes de catálogo ni réplicas.
            </p>
          </FaqItem>
          <FaqItem question="¿Cuánto tarda la moderación?">
            <p>
              La revisión es el mismo día. En horario de atención suele ser casi inmediata; si la
              enviaste fuera de horario, queda para la próxima revisión. Te avisamos por
              notificación cuando esté aprobada. Si la rechazamos, te mostramos el motivo y podés
              corregirla y reenviarla.
            </p>
          </FaqItem>
          <FaqItem question="¿Puedo editar una publicación activa?">
            <p>
              Las publicaciones activas se pausan antes de editar. Después de corregirlas, vuelven a
              revisión. Una publicación vendida no se elimina: se conserva por la orden, el chat, la
              disputa y las reseñas.
            </p>
          </FaqItem>
          <FaqItem question="¿El vendedor paga comisión?">
            <p>
              No. El vendedor paga 0%. La Tasa de REBIA la paga el comprador. El costo de la
              transferencia de tu cobro lo absorbe REBIA.
            </p>
          </FaqItem>
          <FaqItem question="¿Qué pasa si acepto una oferta y el comprador no paga?">
            <p>
              La oferta vence a las 24 horas y el artículo sigue disponible. No se reserva ni se
              bloquea. Podés aceptar otra oferta o seguir vendiendo.
            </p>
          </FaqItem>
          <FaqItem question="¿Puedo vender un artículo que ya no tengo?">
            <p>
              No. Si no podés entregar, pausá o eliminá la publicación antes de que alguien compre.
              Una venta sin entrega puede terminar en disputa y afectar tu reputación.
            </p>
          </FaqItem>
          <FaqItem question="¿Qué artículos no se pueden publicar?">
            <p>
              Armas, drogas, medicamentos, alimentos, animales vivos, réplicas, artículos robados,
              materiales peligrosos, contenido para adultos, documentos, entradas, criptomonedas,
              tabaco, alcohol, vehículos completos y cualquier producto cuya venta esté prohibida
              por la ley argentina.
            </p>
          </FaqItem>
          <FaqItem question="¿Moderación puede eliminar mi publicación?">
            <p>
              Sí. Si una publicación incumple las normas, usa fotos falsas o no coincide con el
              artículo, moderación puede retirarla. Te avisamos con el motivo y podés corregir y
              publicar de nuevo si corresponde.
            </p>
          </FaqItem>
          <FaqItem question="¿Puedo poner mis datos de contacto en la publicación?">
            <p>
              No. Las publicaciones no pueden incluir teléfonos, emails, redes ni datos de pago. La
              conversación y la coordinación se hacen por el chat de REBIA.
            </p>
          </FaqItem>
        </div>
      </LegalSection>

      <LegalSection id="pagos" title="Pagos y Tasa">
        <div className="mt-4 flex flex-col gap-3">
          <FaqItem question="¿Cómo se paga?">
            <p>
              Por transferencia bancaria. Al crear la orden te mostramos alias, CVU y el total. El
              pago se acredita automáticamente cuando llega a la cuenta de REBIA.
            </p>
          </FaqItem>
          <FaqItem question="¿Cuánto es la Tasa de REBIA?">
            <p>
              7% del precio del artículo + $500, con un mínimo que se muestra antes de pagar. Es
              configurable y la paga el comprador. No se calcula sobre la tarifa de punto medio.
            </p>
          </FaqItem>
          <FaqItem question="¿El precio incluye impuestos?">
            <p>
              El total que ves antes de pagar es el que pagás. El comprobante discrimina los
              impuestos cuando corresponda según tu condición fiscal y la normativa vigente.
            </p>
          </FaqItem>
          <FaqItem question="¿Qué pasa si transfiero un monto distinto?">
            <p>
              Si el pago no coincide, la orden queda en revisión manual. Finanzas la revisa y te
              contacta para resolverlo. No cierres la compra ni coordines la entrega hasta que el
              pago figure como confirmado.
            </p>
          </FaqItem>
          <FaqItem question="¿Cuánto tarda en acreditarse?">
            <p>
              Depende de tu banco. Cuando el pago llega, la orden pasa a pagada y se habilita el
              código de entrega. Si demora más de lo esperado, escribinos con el comprobante.
            </p>
          </FaqItem>
          <FaqItem question="¿Qué pasa si el pago vence?">
            <p>
              Las instrucciones de pago pueden vencer. Si no se acredita el pago, la orden se
              cancela y el artículo vuelve a estar disponible. Podés iniciar la compra de nuevo.
            </p>
          </FaqItem>
          <FaqItem question="¿Dónde veo el detalle de lo que pagué?">
            <p>
              En el detalle de la compra ves artículo, punto medio, Tasa y total. También ves el
              estado del pago y el historial de la orden.
            </p>
          </FaqItem>
          <FaqItem question="¿REBIA cobra por usar la plataforma?">
            <p>
              Solo la Tasa del comprador en cada compra. Publicar, explorar, chatear y ofertar no
              tienen costo. El vendedor no paga comisión.
            </p>
          </FaqItem>
          <FaqItem question="¿Puedo pedir factura?">
            <p>
              Sí. Escribí a <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a> con tus datos fiscales y el
              número de orden. REBIA es operada por un responsable inscripto y emite el comprobante
              que corresponda según tu condición fiscal.
            </p>
          </FaqItem>
        </div>
      </LegalSection>

      <LegalSection id="entrega" title="Entrega y código">
        <div className="mt-4 flex flex-col gap-3">
          <FaqItem question="¿Qué formas de entrega hay?">
            <p>
              Retiro en el domicilio del vendedor ($0), punto medio céntrico ($2.200) o envío por
              Uber/Didi coordinado por chat. REBIA no tiene logística integrada.
            </p>
          </FaqItem>
          <FaqItem question="¿Quién paga el punto medio?">
            <p>
              El comprador. La tarifa es fija y la cobra el vendedor; REBIA no la retiene. Se
              muestra en el detalle antes de pagar.
            </p>
          </FaqItem>
          <FaqItem question="¿REBIA organiza el envío por Uber/Didi?">
            <p>
              No. REBIA solo facilita el chat para que acuerden el viaje. El costo, el horario y la
              responsabilidad del traslado son de las partes. Recomendamos empaquetar bien y
              confirmar el viaje antes de despachar.
            </p>
          </FaqItem>
          <FaqItem question="¿Quién ve el código de entrega?">
            <p>
              Solo el comprador. Es privado y de un solo uso. El vendedor no lo recibe antes de la
              entrega: el comprador se lo muestra en persona cuando tiene el artículo.
            </p>
          </FaqItem>
          <FaqItem question="¿Puedo compartir el código por chat?">
            <p>
              No. No lo mandes por chat, foto ni captura de pantalla. Si se filtra, alguien podría
              validar la entrega sin que hayas recibido el artículo.
            </p>
          </FaqItem>
          <FaqItem question="¿Qué pasa cuando el vendedor valida el código?">
            <p>
              La orden pasa a entregada y empiezan las 48 horas para abrir una disputa. Si no hay
              reclamo, la orden se completa y se habilita el cobro del vendedor.
            </p>
          </FaqItem>
          <FaqItem question="¿Puedo confirmar la recepción antes de las 48 horas?">
            <p>
              Sí. Si ya tenés el artículo y está todo bien, podés confirmar la recepción desde la
              compra. La orden se completa y se libera el cobro sin esperar las 48 horas.
            </p>
          </FaqItem>
          <FaqItem question="¿Qué hago si no recibo el código?">
            <p>
              El código aparece en el detalle de la compra cuando el pago está confirmado. Si no lo
              ves, actualizá la página o escribinos a <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a>.
            </p>
          </FaqItem>
        </div>
      </LegalSection>

      <LegalSection id="problemas" title="Problemas y disputas">
        <div className="mt-4 flex flex-col gap-3">
          <FaqItem question="¿Qué hago si el artículo no llegó o no es lo que esperaba?">
            <p>
              Abrí una disputa desde el detalle de la compra dentro de las 48 horas desde la
              entrega. Contanos qué pasó y subí fotos o pruebas. El dinero sigue retenido hasta que
              se resuelva.
            </p>
          </FaqItem>
          <FaqItem question="¿Qué motivos se pueden reclamar?">
            <p>
              No recibí el artículo, o el artículo no coincide con la publicación (estado, talle,
              modelo, faltantes o daños no descritos). El arrepentimiento por gusto o talle no es un
              motivo válido, salvo que la ley aplicable disponga otra cosa.
            </p>
          </FaqItem>
          <FaqItem question="¿Qué pasa después de abrir la disputa?">
            <p>
              La orden se suspende y ambas partes pueden responder y subir pruebas. Si no hay
              acuerdo o pasan 72 horas, el caso pasa a mediación de REBIA y resolvemos con la
              evidencia.
            </p>
          </FaqItem>
          <FaqItem question="¿Quién paga el envío de devolución?">
            <p>
              Por defecto lo paga el comprador. El vendedor puede ofrecer cubrirlo o proponer un
              reembolso parcial para evitar la devolución. REBIA puede disponer otra cosa al
              resolver el caso.
            </p>
          </FaqItem>
          <FaqItem question="¿Cómo elijo el reembolso?">
            <p>
              Podés pedir dinero por el precio del artículo menos el cupón aplicado (sin la Tasa de
              REBIA ni el punto medio) o un cupón por el valor del artículo (sin Tasa, válido 90
              días, un solo uso y no combinable con ofertas).
            </p>
          </FaqItem>
          <FaqItem question="¿Cuánto tarda el reembolso?">
            <p>
              Se procesa después de resolver la disputa. Los tiempos dependen del medio de pago y de
              los plazos bancarios. Te avisamos por notificaciones cuando se emite.
            </p>
          </FaqItem>
          <FaqItem question="¿Puedo abrir una disputa después de las 48 horas?">
            <p>
              La ventana vence a las 48 horas desde la entrega. Si pasó ese plazo y hay una
              situación excepcional, escribinos a <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a> y lo
              revisamos.
            </p>
          </FaqItem>
          <FaqItem question="¿El vendedor cobra mientras hay una disputa?">
            <p>
              No. La disputa congela el cobro. El dinero queda retenido hasta que se resuelva y, si
              corresponde, se reembolse.
            </p>
          </FaqItem>
        </div>
      </LegalSection>

      <LegalSection id="cobros" title="Cobros del vendedor">
        <div className="mt-4 flex flex-col gap-3">
          <FaqItem question="¿Cuándo cobro?">
            <p>
              Cuando la orden se completa: si el comprador confirma la recepción o si pasan 48 horas
              desde la entrega sin reclamo. Después transferimos dentro de 48 a 72 horas hábiles.
            </p>
          </FaqItem>
          <FaqItem question="¿Dónde cargo mi cuenta de cobro?">
            <p>
              En Configuración → Cuenta de cobro. Podés cargar CBU, CVU o alias y el nombre del
              titular. Los datos se guardan cifrados y se muestran enmascarados.
            </p>
          </FaqItem>
          <FaqItem question="¿Qué pasa si el titular no coincide con mi identidad?">
            <p>
              El cobro queda en revisión manual y no se transfiere hasta validarlo. Es una medida de
              seguridad para evitar fraudes y pagos a terceros.
            </p>
          </FaqItem>
          <FaqItem question="¿Por qué mi cobro está bloqueado?">
            <p>
              Puede ser por una disputa abierta, un reembolso pendiente, datos de cuenta inválidos o
              una revisión de identidad. En Mis cobros ves el motivo y qué hacer.
            </p>
          </FaqItem>
          <FaqItem question="¿Puedo descargar el comprobante?">
            <p>
              Sí, cuando la transferencia se realizó. En Mis cobros encontrás el detalle, la fecha y
              el comprobante disponible.
            </p>
          </FaqItem>
          <FaqItem question="¿La transferencia tiene costo para mí?">
            <p>
              No. El costo de la transferencia lo absorbe REBIA. El vendedor recibe el precio del
              artículo más la tarifa de punto medio, si corresponde.
            </p>
          </FaqItem>
        </div>
      </LegalSection>

      <LegalSection id="resenas" title="Reseñas">
        <div className="mt-4 flex flex-col gap-3">
          <FaqItem question="¿Cuándo puedo reseñar?">
            <p>
              Cuando la orden está completada. Tenés 30 días desde la finalización para dejar tu
              reseña. Se puede reseñar una vez por orden.
            </p>
          </FaqItem>
          <FaqItem question="¿La reseña es pública?">
            <p>
              Sí, se muestra en el perfil de la persona reseñada junto con el promedio. No se
              muestran datos de pago ni información privada de la operación.
            </p>
          </FaqItem>
          <FaqItem question="¿Puedo borrar o editar una reseña?">
            <p>
              Las reseñas se pueden reportar si violan las normas. La moderación puede ocultarlas.
              Si necesitás corregir algo, escribinos a <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a>.
            </p>
          </FaqItem>
          <FaqItem question="¿El vendedor también me califica?">
            <p>
              Sí. Las reseñas son bidireccionales: comprador y vendedor se califican después de una
              orden completada.
            </p>
          </FaqItem>
        </div>
      </LegalSection>

      <LegalSection id="seguridad" title="Seguridad">
        <div className="mt-4 flex flex-col gap-3">
          <FaqItem question="¿Dónde nos encontramos para la entrega?">
            <p>
              Elegí lugares concurridos y de día. Si usás punto medio, avisale a alguien y coordiná
              por el chat de la orden. Revisá el artículo antes de mostrar el código.
            </p>
          </FaqItem>
          <FaqItem question="¿Puedo pasar la operación fuera de REBIA?">
            <p>
              No lo recomendamos y no está protegido. Si pagás por fuera, perdés la custodia, el
              código de entrega y la posibilidad de abrir una disputa. Reportá a quien te lo pida.
            </p>
          </FaqItem>
          <FaqItem question="¿Cómo reporto a un usuario o una publicación?">
            <p>
              Usá “Denunciar” en la publicación, el perfil o el chat. También podés escribir a{' '}
              <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a> con el link y una descripción.
            </p>
          </FaqItem>
          <FaqItem question="¿Puedo bloquear a alguien?">
            <p>
              Sí. Desde el chat podés bloquear a la otra persona. El bloqueo corta el contacto y
              evita nuevas conversaciones; no borra órdenes ni disputas en curso.
            </p>
          </FaqItem>
          <FaqItem question="¿Cómo evito una estafa?">
            <p>
              No compartas códigos, claves ni datos bancarios. No pagues por fuera. Desconfiá de
              links externos, premios o pedidos de urgencia. Si algo no cierra, no avances y
              escribinos.
            </p>
          </FaqItem>
        </div>
      </LegalSection>

      <LegalSection id="legal" title="Legal y datos">
        <div className="mt-4 flex flex-col gap-3">
          <FaqItem question="¿Dónde están los términos y la privacidad?">
            <p>
              En <Link href="/terminos">Términos y condiciones</Link> y{' '}
              <Link href="/privacidad">Política de privacidad</Link>. También podés leer la{' '}
              <Link href="/cookies">Política de cookies</Link> y la guía de{' '}
              <Link href="/como-funciona">Cómo funciona</Link>.
            </p>
          </FaqItem>
          <FaqItem question="¿Cómo ejerzo mis derechos sobre mis datos?">
            <p>
              Podés pedir acceso, rectificación, actualización, supresión, confidencialidad u
              oposición escribiendo a <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a>. Te pedimos
              acreditar tu identidad y respondemos en los plazos legales.
            </p>
          </FaqItem>
          <FaqItem question="¿Puedo arrepentirme de una compra?">
            <p>
              El MVP no prevé devoluciones por arrepentimiento. Si la operación califica como venta
              a distancia alcanzada por la Ley 24.240, podés solicitar la revocación desde{' '}
              <Link href="/arrepentimiento">Botón de arrepentimiento</Link> o por email.
            </p>
          </FaqItem>
          <FaqItem question="¿Quién opera REBIA?">
            <p>
              REBIA es operada por Alan Rojas Polanco, CUIL 20-39149163-2, responsable inscripto,
              con contacto en Bahía Blanca, Argentina. El email de soporte es{' '}
              <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a>.
            </p>
          </FaqItem>
          <FaqItem question="¿Cómo hago un reclamo formal?">
            <p>
              Escribí a <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a> con tu nombre, número de orden,
              descripción y pruebas. Si no queda resuelto, podés acudir al organismo de defensa del
              consumidor que corresponda.
            </p>
          </FaqItem>
        </div>
      </LegalSection>
    </LegalLayout>
  );
}
