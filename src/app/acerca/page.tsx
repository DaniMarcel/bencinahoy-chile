import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { SITE_CONFIG } from "@/lib/config/site";
import { buildMetadata } from "@/lib/seo/metadata";
import styles from "@/styles/pages.module.css";

export const metadata = buildMetadata({
  title: "Acerca de BencinaHoy Chile — Misión e independencia editorial",
  description:
    "Conoce cómo funciona BencinaHoy Chile, nuestra metodología de datos abiertos de la CNE y el SII, y nuestra independencia editorial respecto de organismos estatales.",
  path: "/acerca",
});

export default function AcercaPage() {
  return (
    <>
      <section className={styles.pageHeader}>
        <div className="container container-narrow">
          <Breadcrumbs
            items={[
              { name: "Inicio", path: "/" },
              { name: "Acerca", path: "/acerca" },
            ]}
          />
          <span className={styles.kicker}>TRANSPARENCIA EDITORIAL</span>
          <h1>Acerca de {SITE_CONFIG.name}</h1>
        </div>
      </section>

      <div className="container container-narrow section">
        <article className="prose">
          <p>
            <strong>{SITE_CONFIG.name}</strong> es un portal independiente de utilidad pública y
            datos abiertos creado para que automovilistas, familias y transportistas en Chile puedan
            encontrar en segundos la estación de servicio más económica de su comuna y estimar el
            valor oficial de su Permiso de Circulación sin navegar por planillas ni portales lentos.
          </p>

          <h2>Independencia y aviso no gubernamental</h2>
          <p>
            {SITE_CONFIG.name} es una iniciativa privada e independiente integrada a la red{" "}
            <a href={SITE_CONFIG.hubUrl} target="_blank" rel="noopener noreferrer">
              {SITE_CONFIG.hubName}
            </a>
            . <strong>No estamos afiliados, patrocinados ni representamos</strong> al Gobierno de
            Chile, al Ministerio de Energía, a la Comisión Nacional de Energía (CNE), a ENAP ni al
            Servicio de Impuestos Internos (SII).
          </p>

          <h2>¿Cómo mantenemos la calidad de los datos?</h2>
          <ul>
            <li>
              <strong>Sincronización directa:</strong> Consultamos la API pública oficial Bencina en
              Línea de la CNE cada 30 minutos mediante regeneración incremental (ISR), manteniendo un
              respaldo verificado para asegurar disponibilidad continua 24/7.
            </li>
            <li>
              <strong>Limpieza automatizada:</strong> Excluimos estaciones marcadas en mantención,
              precios con más de 30 días sin actualizarse y valores atípicos fuera de rango ($400 a
              $4.000 CLP/L) para evitar rankings distorsionados.
            </li>
            <li>
              <strong>Transparencia SII:</strong> Los valores de tasación fiscal y permiso de
              circulación provienen directamente de la planilla oficial <code>liv2026.xlsx</code>{" "}
              publicada por el SII, y nuestra calculadora implementa los tramos exactos del Decreto
              Ley N° 3.063 en UTM.
            </li>
          </ul>

          <h2>Sostenibilidad</h2>
          <p>
            El acceso a {SITE_CONFIG.name}, sus calculadoras y sus endpoints públicos JSON es
            completamente gratuito. Para financiar la infraestructura de servidores y el
            mantenimiento continuo de las fuentes de datos, el sitio puede exhibir publicidad
            contextual claramente identificada como «Publicidad», sin permitir que anunciantes o
            marcas de combustibles alteren el orden de los rankings de precios.
          </p>

          <p>
            Revisa el detalle técnico de nuestras APIs en{" "}
            <Link href="/fuentes">Fuentes oficiales y metodología</Link> o escríbenos desde la
            página de <Link href="/contacto">Contacto</Link>.
          </p>
        </article>
      </div>
    </>
  );
}
