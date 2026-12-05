import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalLayout } from '@/components/LegalLayout';
import { LegalSection } from '@/components/LegalSection';
import {
  LEGAL_CONDITION,
  LEGAL_CUIL,
  LEGAL_LOCATION,
  LEGAL_NAME,
  SUPPORT_EMAIL,
  SUPPORT_MAILTO,
} from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Términos y condiciones',
  description:
    'Condiciones de uso de REBIA: cuentas, publicaciones, ofertas, compras, Tasa, custodia, entrega, código de 6 dígitos, disputas, reembolsos, cobros, reseñas y responsabilidad.',
};

const sections = [
  { id: 'identidad', title: 'Identidad del prestador' },
  { id: 'objeto', title: 'Objeto y aceptación' },
  { id: 'definiciones', title: 'Definiciones' },
  { id: 'requisitos', title: 'Requisitos para operar' },
  { id: 'rol', title: 'Rol de REBIA' },
  { id: 'cuenta', title: 'Cuenta y seguridad' },
  { id: 'publicaciones', title: 'Publicaciones' },
  { id: 'prohibidos', title: 'Artículos prohibidos' },
  { id: 'ofertas', title: 'Ofertas' },
  { id: 'compra', title: 'Compra y pago' },
  { id: 'tasa', title: 'Tasa y facturación' },
  { id: 'entrega', title: 'Entrega y código' },
  { id: 'disputas', title: 'Disputas' },
  { id: 'reembolsos', title: 'Reembolsos y cupones' },
  { id: 'cobros', title: 'Cobros del vendedor' },
  { id: 'resenas', title: 'Reseñas' },
  { id: 'conductas', title: 'Conductas prohibidas' },
  { id: 'propiedad', title: 'Propiedad intelectual' },
  { id: 'suspension', title: 'Suspensión y baja' },
  { id: 'responsabilidad', title: 'Responsabilidad' },
  { id: 'modificaciones', title: 'Cambios en los términos' },
  { id: 'ley', title: 'Ley aplicable' },
  { id: 'contacto', title: 'Contacto y reclamos' },
  { id: 'arrepentimiento', title: 'Derecho de revocación' },
];

export default function TermsPage() {
  return (
    <LegalLayout
      description="Estas condiciones regulan el uso de REBIA, el marketplace local de segunda mano entre particulares en Bahía Blanca. Al crear una cuenta o usar la plataforma, las aceptás."
      eyebrow="Legal"
      sections={sections}
      title="Términos y condiciones"
    >
      <div className="legal-note">
        <p>
          <strong>En simple:</strong> REBIA conecta compradores y vendedores, modera publicaciones,
          retiene el pago hasta la entrega y media si algo sale mal. El artículo es del vendedor y
          la compra se celebra entre las partes. La Tasa la paga el comprador; el vendedor no paga
          comisión.
        </p>
      </div>

      <LegalSection id="identidad" title="1. Identidad del prestador">
        <p>
          REBIA es una plataforma digital operada por <strong>{LEGAL_NAME}</strong>, CUIL{' '}
          <strong>{LEGAL_CUIL}</strong>, {LEGAL_CONDITION.toLowerCase()}, con contacto en{' '}
          {LEGAL_LOCATION}. El correo oficial de soporte y notificaciones es{' '}
          <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a>.
        </p>
        <p>
          En estos términos, “REBIA”, “la plataforma”, “nosotros” o “la empresa” refieren al
          prestador del servicio. “Usuario”, “comprador” y “vendedor” refieren a las personas que
          usan la plataforma.
        </p>
      </LegalSection>

      <LegalSection id="objeto" title="2. Objeto y aceptación">
        <p>
          REBIA ofrece un servicio de intermediación y herramientas de confianza para comprar y
          vender artículos usados entre particulares dentro de Bahía Blanca, en pesos argentinos. La
          plataforma permite publicar, buscar, ofertar, pagar por transferencia, coordinar la
          entrega, reclamar y reseñar.
        </p>
        <p>
          Al registrarte, acceder o usar la plataforma aceptás estos términos, la{' '}
          <Link href="/privacidad">Política de privacidad</Link> y la{' '}
          <Link href="/cookies">Política de cookies</Link>. Si no estás de acuerdo, no uses el
          servicio.
        </p>
        <p>
          La aceptación se registra al completar el registro o el onboarding, junto con la fecha de
          nacimiento y la versión vigente de estos términos.
        </p>
      </LegalSection>

      <LegalSection id="definiciones" title="3. Definiciones">
        <ul>
          <li>
            <strong>Publicación:</strong> anuncio de un artículo con fotos, descripción, precio,
            condición y formas de entrega.
          </li>
          <li>
            <strong>Oferta:</strong> propuesta de precio que el comprador envía al vendedor, sujeta
            a límites y vigencia.
          </li>
          <li>
            <strong>Orden:</strong> compra concreta de un artículo, con su precio, Tasa y estado.
          </li>
          <li>
            <strong>Tasa de REBIA:</strong> contraprestación que paga el comprador por el servicio
            de la plataforma, la custodia y la cobertura.
          </li>
          <li>
            <strong>Custodia:</strong> retención de los fondos por REBIA hasta que se cumplan las
            condiciones de liberación.
          </li>
          <li>
            <strong>Payout o cobro:</strong> transferencia del dinero al vendedor después de que la
            orden se completa.
          </li>
          <li>
            <strong>Disputa:</strong> reclamo formal del comprador cuando no recibe el artículo o no
            coincide con la publicación.
          </li>
          <li>
            <strong>Cupón:</strong> crédito por el valor de un artículo, sin Tasa, para una compra
            futura.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="requisitos" title="4. Requisitos para operar">
        <ul>
          <li>
            Ser persona humana, mayor de 18 años cumplidos y con capacidad legal para contratar.
          </li>
          <li>Usar una cuenta por persona, con datos verdaderos, completos y actualizados.</li>
          <li>Tener el email verificado para comprar, ofertar, vender, chatear y reseñar.</li>
          <li>Completar el onboarding (fecha de nacimiento y aceptación de términos).</li>
          <li>
            Cuando REBIA lo requiera, completar la verificación de identidad. Hoy el marketplace
            opera con email verificado y puede exigir verificación más adelante.
          </li>
        </ul>
        <p>
          REBIA puede rechazar o suspender cuentas que no cumplan estos requisitos, que aporten
          datos falsos o que se usen para actividades prohibidas.
        </p>
      </LegalSection>

      <LegalSection id="rol" title="5. Rol de REBIA">
        <p>
          REBIA es un <strong>intermediario tecnológico</strong>. No es el vendedor, no es el
          comprador, no fabrica ni almacena los artículos y no transmite la propiedad. La
          compraventa se celebra exclusivamente entre el comprador y el vendedor.
        </p>
        <p>
          REBIA modera publicaciones, facilita el chat, recibe y retiene los pagos, genera el código
          de entrega, media en disputas y procesa los cobros. No garantiza la existencia, calidad,
          legalidad, autenticidad ni aptitud del artículo: esa responsabilidad es del vendedor.
        </p>
        <p>
          La moderación previa reduce riesgos, pero no es una pericia técnica ni una garantía. El
          comprador debe revisar el artículo y usar el código de entrega solo cuando lo tenga en sus
          manos.
        </p>
      </LegalSection>

      <LegalSection id="cuenta" title="6. Cuenta y seguridad">
        <ul>
          <li>
            Sos responsable de mantener la confidencialidad de tu contraseña y de la actividad de tu
            cuenta.
          </li>
          <li>
            No compartas tu cuenta, tu contraseña, tu código de entrega ni tus claves bancarias.
          </li>
          <li>
            Si detectás un acceso no autorizado, cambiá la contraseña y escribinos de inmediato a{' '}
            <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a>.
          </li>
          <li>
            Podemos pedir verificación adicional, limitar operaciones o suspender la cuenta ante
            señales de fraude, abuso o incumplimiento.
          </li>
        </ul>
        <p>
          Usamos hash de contraseñas, cookies httpOnly, cifrado de datos sensibles y controles de
          acceso. Ningún sistema es 100% infalible; por eso también necesitamos tu colaboración.
        </p>
      </LegalSection>

      <LegalSection id="publicaciones" title="7. Publicaciones">
        <p>
          Solo pueden publicar personas particulares. No se permiten tiendas, cuentas de negocio,
          catálogos profesionales ni publicaciones duplicadas o spam.
        </p>
        <ul>
          <li>Título de 5 a 80 caracteres y descripción de 20 a 2.000 caracteres.</li>
          <li>Categoría y subcategoría correctas, con los atributos obligatorios completos.</li>
          <li>Condición declarada dentro de los niveles disponibles.</li>
          <li>Entre 3 y 10 fotos reales, nítidas y del artículo que se va a entregar.</li>
          <li>Precio entero en pesos argentinos, mayor a cero.</li>
          <li>Zona o barrio dentro de Bahía Blanca y al menos una forma de entrega.</li>
          <li>Sin teléfonos, emails, redes sociales, datos de pago ni links externos.</li>
        </ul>
        <p>
          Toda publicación pasa por moderación antes de estar activa. La revisión se hace el mismo
          día; en horario de atención suele ser casi inmediata. Si se rechaza, se informa el motivo
          y el vendedor puede corregir y reenviar. Una publicación activa se pausa antes de
          editarla. Una publicación vendida no se elimina: se conserva por la orden, el chat, la
          disputa y las reseñas.
        </p>
        <p>
          Moderación puede retirar una publicación activa si detecta contenido falso, prohibido,
          fotos que no corresponden al artículo o cualquier incumplimiento de estos términos. La
          retirada se notifica al vendedor con el motivo y queda auditada.
        </p>
      </LegalSection>

      <LegalSection id="prohibidos" title="8. Artículos prohibidos">
        <p>No se permite publicar, ofrecer ni vender:</p>
        <ul>
          <li>Armas, municiones, explosivos o artículos regulados.</li>
          <li>Drogas, medicamentos, suplementos médicos o material de laboratorio.</li>
          <li>Alimentos, bebidas o productos perecederos.</li>
          <li>Animales vivos, partes de animales protegidos o productos derivados.</li>
          <li>Restos humanos, fluidos o material biológico.</li>
          <li>Réplicas, falsificaciones o productos que violen propiedad intelectual.</li>
          <li>Artículos robados o de procedencia ilegal.</li>
          <li>Materiales peligrosos, inflamables, tóxicos o radiactivos.</li>
          <li>Contenido para adultos, juguetes sexuales o servicios.</li>
          <li>Documentos de identidad, datos personales, cuentas o credenciales.</li>
          <li>Entradas, invitaciones o servicios.</li>
          <li>Criptomonedas, dinero, tarjetas o valores.</li>
          <li>
            Vehículos completos (autos, motos, camionetas, utilitarios) o carrocerías completas.
            Solo se permiten repuestos y accesorios.
          </li>
          <li>Tabaco, vapeadores o alcohol.</li>
          <li>Dispositivos médicos que requieran receta.</li>
          <li>Especies protegidas o productos de marfil.</li>
          <li>Cualquier artículo cuya venta esté prohibida por la ley argentina.</li>
        </ul>
        <p>
          Podemos remover publicaciones, suspender cuentas y reportar a las autoridades cuando
          corresponda. Si ves un artículo prohibido, usá “Denunciar” o escribinos.
        </p>
      </LegalSection>

      <LegalSection id="ofertas" title="9. Ofertas">
        <ul>
          <li>El descuento máximo es del 30% sobre el precio publicado.</li>
          <li>La oferta vence a las 24 horas.</li>
          <li>Si el vendedor la acepta, el comprador tiene 24 horas para pagar.</li>
          <li>La oferta no es vinculante y no reserva el artículo.</li>
          <li>El vendedor puede aceptar, rechazar o contraofertar dentro del mismo límite.</li>
          <li>Hay un límite diario de ofertas por comprador para evitar spam.</li>
          <li>La oferta aplica solo al precio del artículo, no a la Tasa ni al punto medio.</li>
        </ul>
      </LegalSection>

      <LegalSection id="compra" title="10. Compra y pago">
        <p>
          Se compra un artículo por orden. No hay carrito, combos ni bundles. El comprador paga el
          total por transferencia bancaria: artículo, punto medio si corresponde y Tasa de REBIA. No
          se aceptan tarjetas, cuotas ni pagos en efectivo dentro de la plataforma.
        </p>
        <p>
          Al confirmar la compra se genera una orden con un snapshot de precios y de la Tasa. El
          pago se acredita en la cuenta de REBIA y queda en custodia. Si el monto no coincide o la
          publicación ya no está disponible, la orden puede quedar en revisión manual.
        </p>
        <p>
          Si el pago no se acredita, la orden se cancela y el artículo vuelve a estar disponible.
          REBIA no es responsable por demoras bancarias, límites de transferencia ni por datos de
          pago incorrectos ingresados por el usuario.
        </p>
      </LegalSection>

      <LegalSection id="tasa" title="11. Tasa y facturación">
        <p>
          La Tasa de REBIA la paga únicamente el comprador. Se calcula sobre el precio del artículo
          con la fórmula <strong>precio × 7% + $500</strong>, con los valores vigentes al momento de
          la compra. No se calcula sobre la tarifa de punto medio. El vendedor paga 0%.
        </p>
        <p>
          La Tasa financia el procesamiento del pago, la custodia, el soporte y el mantenimiento de
          la plataforma. El total y el desglose se muestran antes de pagar y se guardan en la orden.
          El total que ves es el precio final a pagar; el comprobante discrimina los impuestos
          cuando corresponda. La Tasa no forma parte del monto reembolsable.
        </p>
        <p>
          REBIA es operada por un responsable inscripto. Emite el comprobante que corresponda según
          la condición fiscal del comprador (Factura A o B). Para solicitar un comprobante, escribí
          a <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a> con tus datos fiscales y el número de
          orden. Los impuestos se aplican según la normativa vigente.
        </p>
      </LegalSection>

      <LegalSection id="entrega" title="12. Entrega y código">
        <p>Las modalidades disponibles son:</p>
        <ul>
          <li>
            <strong>Retiro en el domicilio del vendedor ($0).</strong> La dirección exacta se
            coordina por el chat.
          </li>
          <li>
            <strong>Punto medio céntrico ($2.200).</strong> Tarifa fija que cobra el vendedor; REBIA
            no la retiene.
          </li>
          <li>
            <strong>Envío por Uber/Didi.</strong> REBIA solo facilita el chat. No cotiza, no cobra
            ni garantiza el viaje; el costo y el riesgo del traslado son de las partes.
          </li>
        </ul>
        <p>
          Al confirmarse el pago se genera un <strong>código de 6 dígitos</strong> para el
          comprador. Es privado y de un solo uso. El comprador lo muestra al vendedor en persona
          cuando recibe el artículo; el vendedor lo valida para marcar la entrega. El comprador
          también puede confirmar la recepción desde la app.
        </p>
        <p>
          Desde que la orden queda entregada corren <strong>48 horas</strong> para abrir una
          disputa. Si no hay reclamo, la orden se completa y se habilita el cobro.
        </p>
      </LegalSection>

      <LegalSection id="disputas" title="13. Disputas">
        <p>
          El comprador puede abrir una disputa dentro de las 48 horas desde la entrega por dos
          motivos: <strong>no recibió el artículo</strong> o{' '}
          <strong>el artículo no coincide con la publicación</strong>. El arrepentimiento por gusto
          o talle no es un motivo válido, sin perjuicio de los derechos irrenunciables que
          correspondan.
        </p>
        <ol>
          <li>La orden se suspende y el dinero sigue retenido.</li>
          <li>Ambas partes ven el motivo y pueden responder y subir pruebas.</li>
          <li>El vendedor puede ofrecer un reembolso parcial o cubrir el envío de devolución.</li>
          <li>
            Si no hay acuerdo o pasan <strong>72 horas</strong>, el caso pasa a mediación de REBIA.
          </li>
          <li>
            Si se exige devolución, el comprador debe despachar el artículo en el mismo estado, con
            accesorios y embalaje, dentro de 5 días hábiles.
          </li>
          <li>REBIA resuelve con la evidencia disponible y emite el reembolso que corresponda.</li>
        </ol>
        <p>
          El envío de devolución lo paga el comprador por defecto. El vendedor puede ofrecer
          cubrirlo. REBIA puede disponer otra cosa al resolver el caso.
        </p>
      </LegalSection>

      <LegalSection id="reembolsos" title="14. Reembolsos y cupones">
        <p>Si la disputa se resuelve a favor del comprador, puede elegir:</p>
        <ul>
          <li>
            <strong>Dinero:</strong> se devuelve el precio del artículo menos el cupón aplicado. No
            incluye la Tasa de REBIA ni la tarifa de punto medio.
          </li>
          <li>
            <strong>Cupón:</strong> se acredita el valor del artículo sin la Tasa. El cupón vence a
            los 90 días, es de un solo uso, no se transfiere, no se canjea por dinero y no se
            combina con ofertas aceptadas. Al usarlo, se paga una Tasa nueva.
          </li>
        </ul>
        <p>
          No se puede crear un reembolso nuevo mientras haya otro pendiente sobre el mismo pago. Si
          el cobro al vendedor ya se transfirió, REBIA inicia la recuperación manual y escala el
          caso a finanzas.
        </p>
        <p>
          Los tiempos de acreditación dependen del medio de pago y de los plazos bancarios. REBIA no
          controla esos tiempos una vez emitido el reembolso.
        </p>
      </LegalSection>

      <LegalSection id="cobros" title="15. Cobros del vendedor">
        <ul>
          <li>El vendedor carga CBU, CVU o alias y el nombre del titular.</li>
          <li>
            El titular debe coincidir con la identidad del vendedor. Si no coincide, el cobro queda
            en revisión.
          </li>
          <li>REBIA transfiere dentro de 48 a 72 horas hábiles desde que la orden se completa.</li>
          <li>El costo de la transferencia lo absorbe REBIA.</li>
          <li>El cobro se bloquea con disputa abierta, reembolso pendiente o datos inválidos.</li>
          <li>Los datos de la cuenta se guardan cifrados y se muestran enmascarados.</li>
        </ul>
        <p>
          El vendedor ve el estado en <Link href="/cobros">Mis cobros</Link> y puede descargar el
          comprobante cuando la transferencia se realiza. Las acciones de finanzas quedan auditadas.
        </p>
      </LegalSection>

      <LegalSection id="resenas" title="16. Reseñas">
        <ul>
          <li>Solo se puede reseñar una orden completada.</li>
          <li>La reseña es bidireccional: comprador y vendedor se califican.</li>
          <li>Escala de 1 a 5 estrellas con comentario, dentro de los 30 días.</li>
          <li>Una reseña por orden por autor. Es pública en el perfil.</li>
          <li>Las reseñas pueden reportarse y moderarse si violan las normas.</li>
          <li>No se permiten reseñas falsas, amenazas, datos personales ni discriminación.</li>
        </ul>
      </LegalSection>

      <LegalSection id="conductas" title="17. Conductas prohibidas">
        <ul>
          <li>Publicar artículos prohibidos, falsificados o de procedencia ilegal.</li>
          <li>Ofrecer o concretar operaciones fuera de REBIA para evitar la Tasa o la custodia.</li>
          <li>
            Compartir datos de contacto, claves, códigos o comprobantes en la publicación o el chat.
          </li>
          <li>Suplantar identidad, crear cuentas duplicadas o manipular reseñas.</li>
          <li>Acosar, amenazar, discriminar o publicar contenido violento o sexual.</li>
          <li>Usar bots, scraping, ingeniería social o intentar acceder a cuentas ajenas.</li>
          <li>Manipular precios, ofertas, pagos, reembolsos o disputas.</li>
          <li>Incumplir una entrega acordada o abandonar una orden pagada.</li>
        </ul>
        <p>
          El incumplimiento puede derivar en advertencia, remoción de contenido, suspensión,
          cancelación de la cuenta y reporte a las autoridades.
        </p>
      </LegalSection>

      <LegalSection id="propiedad" title="18. Propiedad intelectual">
        <p>
          La marca REBIA, el logo, el diseño, los textos y el software de la plataforma son de sus
          titulares. No podés copiarlos, modificarlos ni usarlos para confundir o competir
          deslealmente sin autorización.
        </p>
        <p>
          Al publicar, otorgás a REBIA una licencia no exclusiva, gratuita y limitada para mostrar,
          procesar y almacenar las fotos y textos de tu publicación mientras sea necesaria para el
          servicio. Conservás la titularidad de tu contenido y respondés por no violar derechos de
          terceros.
        </p>
        <p>
          Si creés que una publicación viola tu propiedad intelectual, escribinos a{' '}
          <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a> con la identificación del contenido y la
          prueba de titularidad.
        </p>
      </LegalSection>

      <LegalSection id="suspension" title="19. Suspensión y baja">
        <p>
          Podemos suspender o cancelar una cuenta, limitar funciones o remover contenido cuando
          existan incumplimientos, fraude, riesgo para otros usuarios, órdenes de autoridad o
          inactividad prolongada. Cuando sea posible, informamos el motivo y damos un canal de
          revisión.
        </p>
        <p>
          La suspensión no borra las órdenes, disputas, pagos ni reseñas existentes. Los fondos
          retenidos se resuelven según el estado de las operaciones y la ley aplicable.
        </p>
        <p>
          Podés pedir la baja de tu cuenta escribiendo a{' '}
          <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a>. Conservamos los datos necesarios para
          obligaciones legales, fiscales, contables y defensa de reclamos.
        </p>
      </LegalSection>

      <LegalSection id="responsabilidad" title="20. Responsabilidad">
        <p>
          REBIA presta un servicio de intermediación y custodia con la diligencia razonable. No
          responde por la calidad, autenticidad, legalidad, entrega o vicios del artículo, que son
          responsabilidad del vendedor, ni por el comportamiento de los usuarios fuera de la
          plataforma.
        </p>
        <p>
          Tampoco responde por demoras o fallas de bancos, proveedores de pago, servicios de
          mensajería, internet, fuerza mayor o caso fortuito. En la medida permitida por la ley, la
          responsabilidad de REBIA se limita al monto de la Tasa efectivamente percibida en la
          operación.
        </p>
        <p>
          Nada en estos términos limita los derechos irrenunciables de las personas consumidoras ni
          la responsabilidad que la ley no permita limitar.
        </p>
      </LegalSection>

      <LegalSection id="modificaciones" title="21. Cambios en los términos">
        <p>
          Podemos actualizar estos términos para reflejar cambios en el producto, la ley o la
          operación. Publicamos la versión vigente con su fecha y, si el cambio es sustancial, lo
          comunicamos por email o en la plataforma antes de que entre en vigencia.
        </p>
        <p>
          Si no estás de acuerdo con una modificación sustancial, podés dejar de usar el servicio y
          pedir la baja de tu cuenta. El uso continuado después de la entrada en vigencia implica
          aceptación.
        </p>
      </LegalSection>

      <LegalSection id="ley" title="22. Ley aplicable y jurisdicción">
        <p>
          Estos términos se rigen por la ley argentina. Las partes se someten a los tribunales
          ordinarios de Bahía Blanca, Provincia de Buenos Aires, sin perjuicio del fuero que
          corresponda a las personas consumidoras.
        </p>
        <p>
          Antes de iniciar una acción judicial, te pedimos que nos escribas a{' '}
          <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a> para intentar resolver el conflicto de forma
          directa. También podés acudir al organismo de defensa del consumidor competente.
        </p>
      </LegalSection>

      <LegalSection id="contacto" title="23. Contacto y reclamos">
        <p>
          Para consultas, reclamos, solicitudes de datos o notificaciones legales, escribí a{' '}
          <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a>. Incluí tu nombre, el número de orden si
          corresponde, una descripción clara y las pruebas que tengas.
        </p>
        <p>
          REBIA es operada por {LEGAL_NAME}, CUIL {LEGAL_CUIL}, {LEGAL_CONDITION.toLowerCase()}, con
          contacto en {LEGAL_LOCATION}.
        </p>
      </LegalSection>

      <LegalSection id="arrepentimiento" title="24. Derecho de revocación">
        <p>
          El MVP no prevé el arrepentimiento como motivo general de disputa. Sin perjuicio de ello,
          si una operación califica como venta a distancia alcanzada por la Ley 24.240, la persona
          consumidora puede ejercer el derecho de revocación dentro de los{' '}
          <strong>10 días corridos</strong> desde la celebración del contrato o la entrega, lo que
          ocurra último.
        </p>
        <p>
          Para ejercerlo, ingresá a <Link href="/arrepentimiento">Botón de arrepentimiento</Link> o
          escribí a <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a> con tus datos, el número de orden y
          el motivo. REBIA evaluará la procedencia, coordinará la devolución cuando corresponda y
          reintegrará el importe por el mismo medio de pago o por el que las partes acuerden.
        </p>
        <p>
          El derecho no aplica a bienes personalizados, perecederos, sellados por razones de higiene
          o a operaciones excluidas por la ley. Si corresponde una devolución, el artículo debe
          volver en el estado recibido, con accesorios y embalaje.
        </p>
      </LegalSection>
    </LegalLayout>
  );
}
