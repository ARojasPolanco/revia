import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalLayout } from '@/components/LegalLayout';
import { LegalSection } from '@/components/LegalSection';
import { LEGAL_CUIL, LEGAL_NAME, SUPPORT_EMAIL, SUPPORT_MAILTO } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Política de cookies',
  description:
    'Qué cookies y almacenamiento local usa REBIA, para qué sirven, cuánto duran y cómo podés gestionarlos.',
};

const sections = [
  { id: 'que-son', title: 'Qué son' },
  { id: 'cookies', title: 'Cookies que usamos' },
  { id: 'almacenamiento', title: 'Almacenamiento local' },
  { id: 'terceros', title: 'Terceros' },
  { id: 'gestion', title: 'Cómo gestionarlas' },
  { id: 'cambios', title: 'Cambios y contacto' },
];

export default function CookiesPage() {
  return (
    <LegalLayout
      description="Usamos cookies y almacenamiento local solo para que la sesión, el login y la seguridad funcionen. No usamos cookies publicitarias ni de analítica de terceros."
      eyebrow="Legal"
      sections={sections}
      title="Política de cookies"
    >
      <LegalSection id="que-son" title="1. Qué son">
        <p>
          Las cookies son pequeños archivos que el navegador guarda cuando visitás un sitio. Sirven
          para recordar información entre una página y otra, mantener la sesión iniciada y proteger
          el acceso. El almacenamiento local es una tecnología similar que guarda datos en tu
          dispositivo.
        </p>
        <p>
          Usamos lo mínimo necesario para operar REBIA. No usamos cookies para publicidad ni para
          armar perfiles comerciales.
        </p>
      </LegalSection>

      <LegalSection id="cookies" title="2. Cookies que usamos">
        <div className="overflow-x-auto">
          <table>
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Tipo</th>
                <th>Para qué</th>
                <th>Duración</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <code>revia_at</code>
                </td>
                <td>Esencial / autenticación</td>
                <td>
                  Guarda el token de sesión. Es <code>httpOnly</code>, así que JavaScript no puede
                  leerla.
                </td>
                <td>1 día</td>
              </tr>
              <tr>
                <td>
                  <code>revia_session</code>
                </td>
                <td>Funcional</td>
                <td>
                  Cookie no sensible que indica que hay una sesión activa. No contiene el token ni
                  datos personales.
                </td>
                <td>1 día</td>
              </tr>
              <tr>
                <td>
                  <code>rebia_intro</code>
                </td>
                <td>Funcional</td>
                <td>
                  Recuerda que ya viste la animación de bienvenida para no repetirla en cada visita.
                  No contiene datos personales.
                </td>
                <td>15 minutos</td>
              </tr>
              <tr>
                <td>
                  <code>revia_oauth_state</code>
                </td>
                <td>Esencial / seguridad</td>
                <td>Protege el flujo de Google OAuth contra ataques de estado.</td>
                <td>10 minutos</td>
              </tr>
              <tr>
                <td>
                  <code>revia_oauth_next</code>
                </td>
                <td>Funcional</td>
                <td>Recuerda a qué página volver después de iniciar sesión con Google.</td>
                <td>10 minutos</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          En producción, las cookies de sesión se envían con <code>Secure</code> y{' '}
          <code>SameSite=None</code> porque la API y la web pueden estar en dominios distintos. En
          desarrollo se usa <code>SameSite=Lax</code>.
        </p>
      </LegalSection>

      <LegalSection id="almacenamiento" title="3. Almacenamiento local">
        <p>
          Usamos la clave <code>revia_auth_next</code> en el almacenamiento local del navegador para
          recordar a qué página volver después de iniciar sesión. Se guarda por un máximo de 30
          minutos y se borra al completar el flujo.
        </p>
        <p>
          Si el navegador bloquea el almacenamiento, el login sigue funcionando, pero puede no
          volver exactamente a la página anterior.
        </p>
      </LegalSection>

      <LegalSection id="terceros" title="4. Terceros">
        <p>
          No incluimos cookies de publicidad, analítica ni redes sociales. Si elegís “Continuar con
          Google”, Google puede establecer sus propias cookies en su dominio durante el proceso de
          autenticación; esas cookies se rigen por la política de Google, no por la de REBIA.
        </p>
        <p>
          Los proveedores de infraestructura, pagos o email no setean cookies en tu navegador para
          las operaciones habituales de REBIA.
        </p>
      </LegalSection>

      <LegalSection id="gestion" title="5. Cómo gestionarlas">
        <p>
          Podés bloquear, borrar o limitar cookies desde la configuración de tu navegador. Tené en
          cuenta que <code>revia_at</code> y las cookies de OAuth son esenciales: si las bloqueás,
          no vas a poder iniciar sesión ni mantener la sesión.
        </p>
        <ul>
          <li>Chrome: Configuración → Privacidad y seguridad → Cookies.</li>
          <li>Firefox: Configuración → Privacidad y seguridad.</li>
          <li>Safari: Preferencias → Privacidad.</li>
          <li>Edge: Configuración → Cookies y permisos del sitio.</li>
        </ul>
        <p>
          También podés borrar el almacenamiento local desde las herramientas de desarrollo del
          navegador. Si tenés problemas para ingresar, probá en una ventana de incógnito o
          escribinos.
        </p>
      </LegalSection>

      <LegalSection id="cambios" title="6. Cambios y contacto">
        <p>
          Si incorporamos cookies de analítica o publicidad, actualizaremos esta política y
          pediremos el consentimiento que corresponda antes de usarlas.
        </p>
        <p>
          Para consultas sobre cookies o datos personales, escribí a{' '}
          <a href={SUPPORT_MAILTO}>{SUPPORT_EMAIL}</a>. También podés leer la{' '}
          <Link href="/privacidad">Política de privacidad</Link>.
        </p>
        <p>
          Responsable: {LEGAL_NAME}, CUIL {LEGAL_CUIL}.
        </p>
      </LegalSection>
    </LegalLayout>
  );
}
