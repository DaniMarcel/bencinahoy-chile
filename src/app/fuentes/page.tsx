import Link from "next/link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { SourceBadge } from "@/components/SourceBadge";
import { getCneDataset } from "@/lib/data/cne";
import { getSiiDataset } from "@/lib/data/sii";
import { buildMetadata } from "@/lib/seo/metadata";
import { formatNumber } from "@/lib/utils/format";
import styles from "@/styles/pages.module.css";

export const revalidate = 3600;

export const metadata = buildMetadata({
  title: "Fuentes oficiales, API pública y metodología de datos",
  description:
    "Documentación completa de las fuentes oficiales chilenas usadas en BencinaHoy Chile (CNE Bencina en Línea y SII Tasación Fiscal), reglas de limpieza y API pública JSON.",
  path: "/fuentes",
});

export default async function FuentesPage() {
  const [{ data: cne, meta: cneMeta }, { data: sii, meta: siiMeta }] = await Promise.all([
    getCneDataset(),
    getSiiDataset(),
  ]);

  return (
    <>
      <section className={styles.pageHeader}>
        <div className="container container-narrow">
          <Breadcrumbs
            items={[
              { name: "Inicio", path: "/" },
              { name: "Fuentes y Metodología", path: "/fuentes" },
            ]}
          />
          <span className={styles.kicker}>DATOS ABIERTOS VERIFICADOS · TRAZABILIDAD</span>
          <h1>Fuentes oficiales y metodología</h1>
          <p className={styles.lead}>
            Cada cifra publicada en BencinaHoy Chile tiene origen trazable en organismos públicos de
            Chile. Aquí documentamos los endpoints, la frecuencia de actualización y las reglas de
            validación.
          </p>
        </div>
      </section>

      <div className="container container-narrow section">
        <article className="prose">
          <h2>1. Precios de Combustibles — Comisión Nacional de Energía (CNE)</h2>
          <SourceBadge
            sourceName={cneMeta.sourceName}
            sourceUrl={cneMeta.sourceUrl}
            fetchedAt={cneMeta.fetchedAt}
            isFallback={cneMeta.isFallback}
            extraNote={`${formatNumber(cne.stations.length)} estaciones activas en ${cne.comunas.length} comunas`}
          />
          <ul style={{ marginTop: "1rem" }}>
            <li>
              <strong>Endpoints oficiales:</strong>{" "}
              <code>https://api.bencinaenlinea.cl/api/busqueda_estacion_filtro</code> y{" "}
              <code>https://api.bencinaenlinea.cl/api/marca</code>.
            </li>
            <li>
              <strong>Frecuencia de actualización:</strong> Regeneración incremental cada{" "}
              <strong>30 minutos</strong> (<code>revalidate = 1800</code>) con respaldo verificado
              integrado en caso de indisponibilidad temporal del servidor estatal.
            </li>
            <li>
              <strong>Reglas de limpieza y calidad:</strong>
              <ol>
                <li>Se excluyen estaciones con bandera de mantención activa (<code>en_mantenimiento_bandera = 1</code>).</li>
                <li>Se descartan reportes de precios con más de 30 días de antigüedad.</li>
                <li>Se filtran valores atípicos fuera del rango $400 a $4.000 CLP por unidad.</li>
                <li>Cuando una estación ofrece modalidades Atendido y Autoservicio para un mismo combustible, mostramos el menor precio vigente indicando la etiqueta «Autoservicio».</li>
              </ol>
            </li>
          </ul>

          <h2>2. Tasación Fiscal y Permiso de Circulación — SII Chile</h2>
          <SourceBadge
            sourceName={siiMeta.sourceName}
            sourceUrl={siiMeta.sourceUrl}
            fetchedAt={siiMeta.fetchedAt}
            extraNote={sii.resolucion}
          />
          <ul style={{ marginTop: "1rem" }}>
            <li>
              <strong>Archivo oficial:</strong>{" "}
              <a href={sii.sourceUrl} target="_blank" rel="noopener noreferrer">
                <code>liv2026.xlsx</code> — Servicio de Impuestos Internos
              </a>
              .
            </li>
            <li>
              <strong>Cobertura procesada:</strong>{" "}
              <strong>{formatNumber(sii.stats.totalRegistrosSii)} registros oficiales</strong>{" "}
              correspondientes a {sii.stats.totalMarcasSii} marcas. Las estadísticas por marca
              (mínimo, mediana y máximo de tasación y permiso) se calculan sobre el 100% de los
              registros SII de cada marca, mientras que el buscador instantáneo indexa{" "}
              {formatNumber(sii.stats.indexedVehicles)} combinaciones representativas de las{" "}
              {sii.stats.topBrandsIncluded} marcas más populares en Chile ({sii.stats.yearRange}).
            </li>
            <li>
              <strong>Fórmula de tramos (D.L. 3.063):</strong> 1% hasta 60 UTM, 2% de 60 a 120 UTM,
              3% de 120 a 250 UTM, 4% de 250 a 400 UTM y 4,5% sobre 400 UTM, con piso mínimo de 0,5
              UTM. Verificada con diferencia de $0 contra los valores de <code>liv2026.xlsx</code>.
            </li>
          </ul>

          <h2>3. API Pública JSON y Descubrimiento IA (GEO)</h2>
          <p>
            Ponemos a disposición endpoints públicos con CORS abierto y atribución estructurada para
            desarrolladores, periodistas de datos y agentes de IA:
          </p>
          <ul>
            <li>
              <Link href="/api/v1/combustibles">
                <code>GET /api/v1/combustibles</code>
              </Link>{" "}
              — Promedios nacionales, resumen por región y consulta opcional por comuna (
              <code>?comuna=santiago</code>) o combustible (<code>?combustible=93</code>).
            </li>
            <li>
              <Link href="/api/v1/permiso">
                <code>GET /api/v1/permiso</code>
              </Link>{" "}
              — Resumen de las 40 marcas SII, búsqueda por marca/modelo (
              <code>?marca=toyota&amp;q=yaris</code>) y cálculo de permiso por tasación (
              <code>?tasacion=12500000</code>).
            </li>
            <li>
              <Link href="/llms.txt">
                <code>/llms.txt</code>
              </Link>{" "}
              y{" "}
              <Link href="/llms-full.txt">
                <code>/llms-full.txt</code>
              </Link>{" "}
              — Índices en texto estructurado para modelos de lenguaje y motores de respuesta.
            </li>
          </ul>
        </article>
      </div>
    </>
  );
}
