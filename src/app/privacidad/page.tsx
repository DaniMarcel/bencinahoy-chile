import { Breadcrumbs } from "@/components/Breadcrumbs";
import { SITE_CONFIG } from "@/lib/config/site";
import { buildMetadata } from "@/lib/seo/metadata";
import styles from "@/styles/pages.module.css";

export const metadata = buildMetadata({
  title: "Política de Privacidad — Ley 19.628 y Ley 21.719 (Chile)",
  description:
    "Política de privacidad, cookies, Google AdSense, Google Consent Mode v2 y protección de datos personales en BencinaHoy Chile conforme a la Ley 19.628 y Ley 21.719.",
  path: "/privacidad",
});

export default function PrivacidadPage() {
  return (
    <>
      <section className={styles.pageHeader}>
        <div className="container container-narrow">
          <Breadcrumbs
            items={[
              { name: "Inicio", path: "/" },
              { name: "Privacidad", path: "/privacidad" },
            ]}
          />
          <span className={styles.kicker}>PROTECCIÓN DE DATOS PERSONALES · CHILE</span>
          <h1>Política de Privacidad</h1>
        </div>
      </section>

      <div className="container container-narrow section">
        <article className="prose">
          <p>
            <strong>Última actualización:</strong> 30 de diciembre de 2026.
          </p>
          <p>
            En <strong>{SITE_CONFIG.name}</strong> respetamos tu privacidad. Este portal informativo
            no requiere registro de cuentas, no solicita RUT, patentes ni datos bancarios, y opera
            conforme a la legislación chilena vigente sobre protección de la vida privada (
            <strong>Ley N° 19.628</strong>) y a las disposiciones de modernización introducidas
            por la <strong>Ley N° 21.719</strong> (y su adecuación bajo la Ley N° 21.855), que
            crea la Agencia de Protección de Datos Personales en Chile.
          </p>

          <h2>1. Datos que recopilamos</h2>
          <ul>
            <li>
              <strong>Consultas en calculadoras y buscadores:</strong> Los filtros de comunas,
              marcas de vehículos, tasaciones y rutas ingresados en las calculadoras se procesan
              localmente en tu navegador y no se almacenan en bases de datos asociadas a tu
              identidad.
            </li>
            <li>
              <strong>Registros técnicos del servidor:</strong> Como cualquier sitio web, la
              infraestructura de alojamiento (Vercel) puede registrar temporalmente metadatos
              técnicos agregados (dirección IP anonimizada, agente de usuario, ruta solicitada y
              código de respuesta) con fines estrictos de seguridad, prevención de abuso y
              continuidad operativa.
            </li>
          </ul>

          <h2>2. Cookies, analítica y publicidad (Google AdSense)</h2>
          <p>
            Cuando la publicidad o analítica está habilitada en el portal, utilizamos servicios de
            terceros como <strong>Google AdSense</strong> y/o <strong>Google Analytics 4</strong>:
          </p>
          <ul>
            <li>
              Los proveedores externos, incluido Google, utilizan cookies para mostrar anuncios
              relevantes basados en visitas anteriores a este u otros sitios web.
            </li>
            <li>
              El uso de cookies publicitarias por parte de Google le permite a Google y a sus socios
              publicar anuncios según tus intereses. Puedes inhabilitar la publicidad personalizada
              en cualquier momento desde{" "}
              <a
                href="https://www.google.com/settings/ads"
                target="_blank"
                rel="noopener noreferrer"
              >
                Configuración de anuncios de Google
              </a>{" "}
              o en{" "}
              <a
                href="https://www.aboutads.info/choices/"
                target="_blank"
                rel="noopener noreferrer"
              >
                aboutads.info
              </a>
              .
            </li>
            <li>
              Implementamos <strong>Google Consent Mode v2</strong> por defecto en el encabezado del
              sitio, denegando almacenamiento publicitario y analítico de forma preventiva para
              visitantes del Espacio Económico Europeo, Reino Unido y Suiza hasta contar con
              consentimiento explícito, y preparando la transición al consentimiento afirmativo en
              Chile previo a la plena entrada en vigencia de la Ley N° 21.719.
            </li>
          </ul>

          <h2>3. Enlaces externos</h2>
          <p>
            Nuestras páginas incluyen enlaces directos hacia sitios externos como Google Maps, Waze,
            CNE (bencinaenlinea.cl) y SII (sii.cl). No controlamos las políticas de privacidad de
            dichos terceros y te recomendamos revisarlas al salir de este portal.
          </p>

          <h2>4. Derechos de los titulares (ARCO / ARCO+)</h2>
          <p>
            Conforme a la Ley N° 19.628 y la Ley N° 21.719, puedes ejercer tus derechos de acceso,
            rectificación, supresión, oposición y portabilidad respecto de cualquier dato personal
            que eventualmente nos hayas enviado por correo electrónico escribiendo a{" "}
            <a href={`mailto:${SITE_CONFIG.contactEmail}`}>{SITE_CONFIG.contactEmail}</a>.
          </p>
        </article>
      </div>
    </>
  );
}
