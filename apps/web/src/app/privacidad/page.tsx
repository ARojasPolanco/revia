import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalLayout } from '@/components/LegalLayout';
import { LegalSection } from '@/components/LegalSection';
import { LEGAL_CUIL, LEGAL_LOCATION, LEGAL_NAME, SUPPORT_EMAIL, SUPPORT_MAILTO } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Política de privacidad',
  description:
    'Qué datos recopila REBIA, para qué los usa, con quién los comparte, cuánto los conserva y cómo ejercer tus derechos según la Ley 25.326.',
};

const sections = [
  { id: 'responsable', title: 'Responsable' },
  { id: 'alcance', title: 'Alcance' },
  { id: 'datos', title: 'Datos que tratamos' },
  { id: 'finalidades', title: 'Para qué los usamos' },
  { id: 'base', title: 'Base legal' },
  { id: 'menores', title: 'Menores de edad' },
  { id: 'compartir', title: 'Con quién los compartimos' },
  { id: 'transferencias', title: 'Transferencias internacionales' },
  { id: 'conservacion', title: 'Cuánto los conservamos' },
  { id: 'seguridad', title: 'Seguridad' },
  { id: 'derechos', title: 'Tus derechos' },
  { id: 'cookies', title: 'Cookies y tecnologías similares' },
  { id: 'push', title: 'Notificaciones push' },
  { id: 'baja', title: 'Baja y eliminación' },
  { id: 'cambios', title: 'Cambios en esta política' },
  { id: 'contacto', title: 'Contacto' },
];

export default function PrivacyPage() {
  return (
    <LegalLayout
      description="Esta política explica qué datos personales trata REBIA, con qué finalidad, por cuánto tiempo y cómo podés ejercer tus derechos. Aplica a compradores, vendedores y visitantes."
      eyebrow="Legal"
      sections={sections}
      title="Política de privacidad"
    >
      <div className="legal-note">
        <p>
          <strong>En simple:</strong> usamos tus datos para que puedas comprar, vender, pagar y
          coordinar entregas con seguridad. No vendemos tus datos ni hacemos publicidad con ellos.
          Podés pedir acceso, corrección o baja escribiendo a soporte.
        </p>
      </div>

      <LegalSection id="responsable" title="1. Responsable">
        <p>
          El responsable de la base de datos es <strong>{LEGAL_NAME}</strong>, CUIL{' '}
          <strong>{LEGAL_CUIL}</strong>, con contacto en {LEGAL_LOCATION}. Para cualquier consulta o
          solicitud sobre datos personales, escribí a <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a>.
        </p>
        <p>
          REBIA trata los datos conforme a la Ley 25.326 de Protección de los Datos Personales, sus
          normas reglamentarias y las resoluciones de la Agencia de Acceso a la Información Pública
          (AAIP).
        </p>
      </LegalSection>

      <LegalSection id="alcance" title="2. Alcance">
        <p>
          Esta política aplica a la plataforma REBIA, sus formularios, el chat, las notificaciones,
          los correos transaccionales y los canales de soporte. No aplica a sitios de terceros a los
          que puedas acceder por links externos.
        </p>
        <p>
          Al crear una cuenta o usar el servicio, aceptás el tratamiento descripto en esta política.
          Si no estás de acuerdo, no uses la plataforma.
        </p>
      </LegalSection>

      <LegalSection id="datos" title="3. Datos que tratamos">
        <p>Podemos tratar las siguientes categorías de datos:</p>
        <div className="overflow-x-auto">
          <table>
            <thead>
              <tr>
                <th>Categoría</th>
                <th>Ejemplos</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Identificación y cuenta</td>
                <td>
                  Nombre, email, contraseña cifrada, fecha de nacimiento, rol, avatar, bio, zona.
                </td>
              </tr>
              <tr>
                <td>Autenticación</td>
                <td>
                  Credenciales de Google si elegís ese acceso, tokens de sesión, verificaciones.
                </td>
              </tr>
              <tr>
                <td>Operaciones</td>
                <td>
                  Publicaciones, fotos, ofertas, órdenes, pagos, entregas, disputas, reseñas y chat.
                </td>
              </tr>
              <tr>
                <td>Pagos y cobros</td>
                <td>
                  Importes, estado del pago, identificadores del proveedor, CBU/CVU/alias y titular.
                </td>
              </tr>
              <tr>
                <td>Verificación de identidad</td>
                <td>Estado, referencia de sesión y motivo. No almacenamos biometrías crudas.</td>
              </tr>
              <tr>
                <td>Técnicos y de uso</td>
                <td>IP, navegador, dispositivo, logs de acceso, errores, fecha y hora.</td>
              </tr>
              <tr>
                <td>Comunicaciones y soporte</td>
                <td>Emails, mensajes de soporte, reclamos y evidencia adjunta.</td>
              </tr>
              <tr>
                <td>Push</td>
                <td>Endpoint y claves de suscripción del navegador, si activás notificaciones.</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          No pedimos datos sensibles como salud, religión, orientación sexual o biometría cruda. Si
          una imagen o un mensaje los contiene, pedimos que no los compartas.
        </p>
      </LegalSection>

      <LegalSection id="finalidades" title="4. Para qué los usamos">
        <ul>
          <li>Crear y administrar tu cuenta, verificar tu email y autenticarte.</li>
          <li>Publicar, moderar y mostrar artículos; gestionar ofertas, órdenes y entregas.</li>
          <li>Procesar pagos, custodiar fondos, emitir reembolsos y transferir cobros.</li>
          <li>Prevenir fraude, abuso, suplantación y operaciones prohibidas.</li>
          <li>Gestionar disputas, soporte, reseñas y notificaciones.</li>
          <li>Cumplir obligaciones legales, fiscales, contables y requerimientos de autoridad.</li>
          <li>Mejorar la seguridad y el funcionamiento de la plataforma.</li>
          <li>Enviarte comunicaciones transaccionales y, si lo autorizás, push.</li>
          <li>Defender derechos en reclamos o procedimientos.</li>
        </ul>
        <p>
          No usamos tus datos para publicidad de terceros ni los vendemos. Tampoco elaboramos
          perfiles comerciales con fines publicitarios.
        </p>
      </LegalSection>

      <LegalSection id="base" title="5. Base legal">
        <p>
          Tratamos los datos porque son necesarios para ejecutar el contrato contigo (crear la
          cuenta, gestionar una compra o un cobro), porque nos diste tu consentimiento (por ejemplo,
          push), porque debemos cumplir obligaciones legales (fiscales, contables, antifraude) o
          porque tenemos un interés legítimo en mantener la seguridad y mejorar el servicio.
        </p>
        <p>
          Cuando la base sea el consentimiento, podés retirarlo en cualquier momento sin afectar la
          licitud del tratamiento previo.
        </p>
      </LegalSection>

      <LegalSection id="menores" title="6. Menores de edad">
        <p>
          REBIA es solo para personas mayores de 18 años. No recolectamos datos de menores de forma
          consciente. Si detectamos una cuenta de una persona menor, la suspendemos y eliminamos los
          datos que correspondan, sin perjuicio de las obligaciones de conservación aplicables.
        </p>
      </LegalSection>

      <LegalSection id="compartir" title="7. Con quién los compartimos">
        <p>
          Para operar la plataforma trabajamos con proveedores que tratan datos por nuestra cuenta y
          según nuestras instrucciones. Compartimos solo lo necesario:
        </p>
        <ul>
          <li>Infraestructura de base de datos, hosting y despliegue.</li>
          <li>Almacenamiento y entrega de imágenes.</li>
          <li>Envío de emails transaccionales.</li>
          <li>Procesamiento de pagos y transferencias.</li>
          <li>Verificación de identidad, cuando está activa.</li>
          <li>Autenticación con Google, si elegís esa opción.</li>
          <li>Soporte, herramientas internas y auditoría.</li>
          <li>Autoridades públicas, juzgados o fuerzas de seguridad cuando la ley lo exige.</li>
          <li>Asesores legales o contables, con deber de confidencialidad.</li>
        </ul>
        <p>
          Los proveedores de pago y de verificación de identidad son internos para el usuario: no
          los nombramos en la interfaz. Podés solicitar el detalle de las categorías de proveedores
          escribiendo a <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a>.
        </p>
        <p>
          No vendemos, alquilamos ni cedemos tus datos a terceros para publicidad. En una operación,
          el comprador y el vendedor ven la información necesaria para coordinarla (nombre, foto de
          perfil, zona y chat).
        </p>
      </LegalSection>

      <LegalSection id="transferencias" title="8. Transferencias internacionales">
        <p>
          Algunos proveedores de infraestructura, pagos, email o verificación pueden estar ubicados
          fuera de Argentina. En esos casos adoptamos medidas contractuales y organizativas para que
          los datos reciban un nivel de protección adecuado, conforme a la normativa aplicable.
        </p>
        <p>
          Si necesitás más información sobre el país de destino o las garantías aplicadas,
          escribinos a <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a>.
        </p>
      </LegalSection>

      <LegalSection id="conservacion" title="9. Cuánto los conservamos">
        <p>
          Conservamos los datos mientras tu cuenta esté activa y durante el tiempo necesario para
          cumplir las finalidades descriptas. Después los eliminamos o anonimizamos, salvo que
          exista una obligación legal de conservarlos.
        </p>
        <ul>
          <li>
            <strong>Cuenta y perfil:</strong> mientras la cuenta esté activa y hasta la baja, con
            los plazos de conservación aplicables.
          </li>
          <li>
            <strong>Órdenes, pagos, reembolsos y cobros:</strong> durante los plazos fiscales,
            contables y de defensa de reclamos.
          </li>
          <li>
            <strong>Chat, disputas y evidencia:</strong> mientras la operación y los plazos de
            reclamo sigan vigentes, y luego por el tiempo necesario para defensa.
          </li>
          <li>
            <strong>Logs y seguridad:</strong> por plazos acotados, salvo investigación de
            incidentes.
          </li>
          <li>
            <strong>Verificación de identidad:</strong> estado y referencia; las biometrías quedan
            en el proveedor especializado según sus plazos.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="seguridad" title="10. Seguridad">
        <p>
          Aplicamos medidas técnicas y organizativas razonables: conexiones cifradas (HTTPS), hash
          de contraseñas con bcrypt, cookies httpOnly, cifrado de datos de cobro, control de acceso,
          registros de auditoría y separación de funciones.
        </p>
        <p>
          Ningún sistema es completamente seguro. Si detectamos un incidente que afecte tus datos,
          actuamos para contenerlo y te informamos cuando corresponda según la normativa.
        </p>
        <p>
          Protegé tu contraseña, no compartas códigos de entrega y cerrá sesión en dispositivos
          compartidos.
        </p>
      </LegalSection>

      <LegalSection id="derechos" title="11. Tus derechos">
        <p>Como titular de los datos, podés solicitar:</p>
        <ul>
          <li>Acceso a los datos que tenemos sobre vos.</li>
          <li>Rectificación o actualización de datos inexactos.</li>
          <li>Supresión cuando corresponda.</li>
          <li>Confidencialidad de datos que no deban ser públicos.</li>
          <li>Oposición a determinados tratamientos, cuando la ley lo permita.</li>
          <li>Retiro del consentimiento para push o comunicaciones no esenciales.</li>
        </ul>
        <p>
          Escribí a <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a> con tu nombre, email y el detalle
          de tu solicitud. Podemos pedirte que acredites tu identidad. Respondemos en los plazos
          legales y el acceso es gratuito.
        </p>
        <p>
          Si no quedás conforme, podés presentar un reclamo ante la Agencia de Acceso a la
          Información Pública (AAIP).
        </p>
      </LegalSection>

      <LegalSection id="cookies" title="12. Cookies y tecnologías similares">
        <p>
          Usamos cookies esenciales para mantener la sesión, proteger el login y recordar el destino
          después de autenticarte. No usamos cookies publicitarias ni de analítica de terceros.
        </p>
        <p>
          También usamos almacenamiento local del navegador para recordar a dónde volver después de
          iniciar sesión. Podés borrar cookies y almacenamiento desde tu navegador, pero algunas
          funciones dejarán de funcionar.
        </p>
        <p>
          El detalle está en la <Link href="/cookies">Política de cookies</Link>.
        </p>
      </LegalSection>

      <LegalSection id="push" title="13. Notificaciones push">
        <p>
          Si activás las notificaciones push, guardamos el endpoint y las claves de suscripción de
          tu navegador para enviarte avisos de compras, ventas, entregas, disputas y mensajes. Podés
          desactivarlas desde la configuración del navegador o desde la plataforma.
        </p>
        <p>
          Las notificaciones se persisten antes de enviarse. No incluimos tokens, contraseñas, datos
          de pago ni información sensible en el contenido del push.
        </p>
      </LegalSection>

      <LegalSection id="baja" title="14. Baja y eliminación">
        <p>
          Podés pedir la baja de tu cuenta escribiendo a{' '}
          <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a>. Antes de eliminarla revisamos que no queden
          órdenes, disputas, saldos o cobros pendientes.
        </p>
        <p>
          Al eliminar la cuenta, borramos o anonimizamos los datos que no debamos conservar. Los
          datos de operaciones, pagos y comprobantes se conservan por obligaciones legales,
          fiscales, contables y para defensa de reclamos.
        </p>
      </LegalSection>

      <LegalSection id="cambios" title="15. Cambios en esta política">
        <p>
          Podemos actualizar esta política para reflejar cambios en el producto, en los proveedores
          o en la ley. Publicamos la versión vigente con su fecha y, si el cambio es sustancial, lo
          comunicamos por email o en la plataforma.
        </p>
      </LegalSection>

      <LegalSection id="contacto" title="16. Contacto">
        <p>
          Para consultas, solicitudes de derechos o reclamos sobre datos personales, escribí a{' '}
          <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a>.
        </p>
        <p>
          Responsable: {LEGAL_NAME}, CUIL {LEGAL_CUIL}, {LEGAL_LOCATION}.
        </p>
      </LegalSection>
    </LegalLayout>
  );
}
