import { AlertTriangle } from 'lucide-react';
import { useI18n } from '../i18n/index.jsx';
import { useSiteData } from '../context/SiteDataContext.jsx';
import { useCookieConsent } from '../components/CookieConsent.jsx';
import { Seo } from '../components/Seo.jsx';
import { PageHero } from '../layouts/PublicLayout.jsx';

// IMPORTANT: these texts are TEMPLATES with clearly marked gaps. They must be completed and
// reviewed by the business and a qualified legal professional before going live.
// Publishing a cookie banner or these pages does not by itself make the site legally compliant.

const P = ({ children }) => <mark>[{children}]</mark>;

function useCompany() {
  const { settings } = useSiteData();
  const c = settings?.company || {};
  return {
    legalName: c.legalName || <P>Razón social</P>,
    taxId: c.taxId || <P>NIF/CIF</P>,
    address: c.address || <P>Domicilio social</P>,
    registry: c.registryInfo || <P>Datos de inscripción registral, si procede</P>,
    license: c.licenseInfo || <P>Número de licencia de taxi / autorización de transporte</P>,
    email: settings?.contact?.email || <P>Correo de contacto</P>,
    phone: settings?.contact?.phoneDisplay || settings?.contact?.phone || <P>Teléfono</P>,
    brand: c.brandName || 'COSTA DRIVE',
    reviewed: Boolean(settings?.legal?.legalReviewed),
    version: settings?.legal?.privacyPolicyVersion || '',
  };
}

function LegalShell({ title, children }) {
  const { t, lang } = useI18n();
  const c = useCompany();
  return (
    <>
      <Seo title={title} />
      <PageHero title={title} />
      <section className="bg-white py-14 md:py-20">
        <div className="container-x max-w-3xl">
          {!c.reviewed && (
            <p role="note" className="mb-8 flex items-start gap-3 rounded-2xl bg-gold-100 p-4 text-[14.5px] font-semibold text-navy">
              <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden="true" /> {t('legal.draft')}
            </p>
          )}
          {lang !== 'es' && <p className="mb-6 text-[14px] text-muted">{t('legal.spanishOnly')}</p>}
          <div className="prose-cd" lang="es">{children}</div>
          {c.version && <p className="mt-10 text-[13px] text-muted">Versión: {c.version}</p>}
        </div>
      </section>
    </>
  );
}

export function LegalNoticePage() {
  const c = useCompany();
  return (
    <LegalShell title="Aviso legal">
      <h2>1. Datos identificativos</h2>
      <p>En cumplimiento del artículo 10 de la Ley 34/2002, de Servicios de la Sociedad de la Información y de Comercio Electrónico (LSSI-CE), se informa de los datos del titular de este sitio web:</p>
      <ul>
        <li>Titular: {c.legalName}</li>
        <li>NIF/CIF: {c.taxId}</li>
        <li>Domicilio: {c.address}</li>
        <li>Correo electrónico: {c.email}</li>
        <li>Teléfono: {c.phone}</li>
        <li>Datos registrales: {c.registry}</li>
        <li>Licencia / autorización: {c.license}</li>
      </ul>
      <h2>2. Objeto</h2>
      <p>Este sitio web informa sobre los servicios de taxi y traslados de {c.brand} y permite enviar solicitudes de reserva. Una solicitud no constituye una reserva confirmada hasta que el titular la confirma expresamente.</p>
      <h2>3. Condiciones de uso</h2>
      <p>El usuario se compromete a hacer un uso adecuado de los contenidos y a facilitar datos veraces en los formularios. <P>Completar con las condiciones de uso que defina la empresa.</P></p>
      <h2>4. Propiedad intelectual</h2>
      <p>Los contenidos, marcas y diseños del sitio pertenecen a su titular o a terceros que han autorizado su uso. <P>Revisar la titularidad de fotografías y textos.</P></p>
      <h2>5. Responsabilidad</h2>
      <p><P>Cláusula de limitación de responsabilidad a redactar/revisar por un profesional.</P></p>
      <h2>6. Legislación aplicable</h2>
      <p>La relación se rige por la legislación española. <P>Indicar jurisdicción y, en su caso, información sobre resolución de litigios en línea para consumidores.</P></p>
    </LegalShell>
  );
}

export function PrivacyPage() {
  const c = useCompany();
  return (
    <LegalShell title="Política de privacidad">
      <h2>1. Responsable del tratamiento</h2>
      <p>{c.legalName} — NIF {c.taxId} — {c.address} — {c.email}. <P>Indicar datos del Delegado de Protección de Datos si se ha designado.</P></p>
      <h2>2. Qué datos tratamos</h2>
      <p>Cuando solicitas una reserva tratamos: nombre, correo electrónico, teléfono, datos del trayecto (origen, destino, fecha, hora, pasajeros), y la información opcional que nos facilites (número de vuelo, sillas infantiles, equipaje y peticiones especiales). No solicitamos datos de pago a través de la web.</p>
      <h2>3. Finalidad y base jurídica</h2>
      <ul>
        <li>Gestionar tu solicitud de reserva y prestar el servicio — aplicación de medidas precontractuales y ejecución de un contrato (art. 6.1.b RGPD).</li>
        <li>Comunicarnos contigo sobre la reserva por teléfono, correo o WhatsApp — misma base jurídica.</li>
        <li>Cumplir obligaciones legales (por ejemplo, fiscales) — art. 6.1.c RGPD.</li>
      </ul>
      <p>No usamos tus datos para enviarte publicidad ni elaboramos perfiles.</p>
      <h2>4. Conservación</h2>
      <p><P>Definir plazo de conservación de las reservas (p. ej., el necesario para prestar el servicio y los plazos legales de prescripción) y el procedimiento de borrado.</P></p>
      <h2>5. Destinatarios y encargados del tratamiento</h2>
      <p>Tus datos se alojan en proveedores tecnológicos que actúan como encargados del tratamiento: <P>p. ej. MongoDB Atlas (base de datos), Render/Railway (servidor), Vercel (web), proveedor de correo. Indicar región de alojamiento y, si hay transferencias internacionales, las garantías aplicadas.</P></p>
      <h2>6. Tus derechos</h2>
      <p>Puedes ejercer los derechos de acceso, rectificación, supresión, oposición, limitación y portabilidad escribiendo a {c.email}. También puedes reclamar ante la Agencia Española de Protección de Datos (www.aepd.es).</p>
      <h2>7. Seguridad</h2>
      <p>Aplicamos medidas técnicas y organizativas: conexión cifrada (HTTPS), acceso al panel de gestión restringido a personal autorizado con contraseña robusta, y registro de los cambios de estado de cada reserva.</p>
    </LegalShell>
  );
}

export function CookiesPage() {
  const { openSettings } = useCookieConsent();
  return (
    <LegalShell title="Política de cookies">
      <h2>1. Qué son las cookies</h2>
      <p>Son pequeños archivos o datos que un sitio web guarda en tu navegador. Este sitio también usa el almacenamiento local del navegador con el mismo fin.</p>
      <h2>2. Cookies y almacenamiento que utilizamos</h2>
      <ul>
        <li><strong>cd_lang</strong> (almacenamiento local, técnica): recuerda el idioma elegido. Sin caducidad automática.</li>
        <li><strong>cd_cookie_consent</strong> (almacenamiento local, técnica): guarda tus preferencias de cookies.</li>
        <li><strong>cd_last_booking</strong> (almacenamiento de sesión, técnica): permite mostrar la confirmación de tu reserva si recargas la página. Se borra al cerrar la pestaña.</li>
        <li><strong>cd_session</strong> (cookie técnica, solo personal autorizado): mantiene la sesión del panel de administración. No se instala a los visitantes.</li>
      </ul>
      <p>Actualmente <strong>no</strong> utilizamos cookies de análisis ni de publicidad. Si en el futuro se incorporan, solo se activarán con tu consentimiento previo.</p>
      <p><P>Si se añaden mapas, vídeos u otros servicios de terceros, actualizar esta lista.</P></p>
      <h2>3. Cómo gestionarlas</h2>
      <p>
        Puedes cambiar tus preferencias en cualquier momento:{' '}
        <button type="button" onClick={openSettings} className="font-bold text-navy underline underline-offset-2">configurar cookies</button>. También puedes borrarlas desde la configuración de tu navegador.
      </p>
    </LegalShell>
  );
}
