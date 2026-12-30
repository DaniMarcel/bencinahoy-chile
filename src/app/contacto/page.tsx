import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { SITE_CONFIG } from "@/lib/config/site";
import { buildMetadata } from "@/lib/seo/metadata";
import styles from "@/styles/pages.module.css";

export const metadata = buildMetadata({
  title: "Contacto — Reportar errores de precios o consultas",
  description:
    "Canales de contacto de BencinaHoy Chile para reportar incidencias técnicas, consultas sobre datos CNE/SII, privacidad o prensa.",
  path: "/contacto",
});

export default function ContactoPage() {
  return (
    <>
      <section className={styles.pageHeader}>
        <div className="container container-narrow">
          <Breadcrumbs
            items={[
              { name: "Inicio", path: "/" },
              { name: "Contacto", path: "/contacto" },
            ]}
          />
          <span className={styles.kicker}>CANALES OFICIALES DEL PORTAL</span>
          <h1>Contacto y correcciones</h1>
        </div>
      </section>

      <div className="container container-narrow section">
        <article className="prose">
          <p>
            Si detectas un error técnico en el sitio, deseas consultar sobre el uso de nuestra API
            pública o ejercer derechos de protección de datos, puedes escribirnos directamente al
            correo editorial:
          </p>

          <div className="answer-capsule">
            Correo de contacto:{" "}
            <a href={`mailto:${SITE_CONFIG.contactEmail}`}>
              <strong className="mono">{SITE_CONFIG.contactEmail}</strong>
            </a>
            <br />
            Tiempo habitual de respuesta: 2 a 5 días hábiles.
          </div>

          <h2>¿Encontraste una diferencia de precio en un surtidor?</h2>
          <p>
            Los precios publicados en {SITE_CONFIG.name} se reflejan automáticamente desde el
            sistema oficial <strong>Bencina en Línea de la CNE</strong>. Si una estación de servicio
            exhibe un precio distinto en surtidor al informado en el sistema oficial, recuerda que
            las estaciones tienen obligación legal de mantener actualizado su reporte y puedes
            ingresar un reclamo formal directamente en el portal de la{" "}
            <a
              href="https://www.bencinaenlinea.cl"
              target="_blank"
              rel="noopener noreferrer"
            >
              Comisión Nacional de Energía (bencinaenlinea.cl)
            </a>{" "}
            o ante el SERNAC.
          </p>

          <h2>¿Consultas sobre tu Permiso de Circulación o Tasación SII?</h2>
          <p>
            {SITE_CONFIG.name} no procesa pagos ni emite certificados municipales. Para rectificar
            una tasación fiscal o consultar vehículos no listados en la tabla general, dirígete al
            portal oficial del{" "}
            <a
              href="https://www.sii.cl/servicios_online/tasacion_fiscal_vehiculos/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Servicio de Impuestos Internos (sii.cl)
            </a>{" "}
            o a la Dirección de Tránsito de tu municipalidad.
          </p>

          <h2>Transparencia y repositorio</h2>
          <p>
            Este portal forma parte del ecosistema{" "}
            <a href={SITE_CONFIG.hubUrl} target="_blank" rel="noopener noreferrer">
              {SITE_CONFIG.hubName}
            </a>
            . Puedes revisar nuestras fuentes en <Link href="/fuentes">/fuentes</Link> y nuestra{" "}
            <Link href="/privacidad">Política de Privacidad</Link>.
          </p>
        </article>
      </div>
    </>
  );
}
