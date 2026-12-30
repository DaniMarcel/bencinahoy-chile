import Link from "next/link";
import { AdSlot } from "@/components/AdSlot";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ComunaSearch } from "@/components/ComunaSearch";
import { SourceBadge } from "@/components/SourceBadge";
import { getCneDataset } from "@/lib/data/cne";
import { buildMetadata } from "@/lib/seo/metadata";
import { formatCLP, formatNumber } from "@/lib/utils/format";
import styles from "@/styles/pages.module.css";

export const revalidate = 1800;

export const metadata = buildMetadata({
  title: "Precio de la bencina por comuna en Chile — Directorio de 312 comunas",
  description:
    "Explora el precio de la bencina 93, 95, 97, diésel y parafina hoy en las 312 comunas con estaciones de servicio activas reportadas por la CNE en las 16 regiones de Chile.",
  path: "/comunas",
});

export default async function ComunasIndexPage() {
  const { data: cne, meta } = await getCneDataset();

  const searchItems = cne.comunas.map((c) => ({
    name: c.name,
    slug: c.slug,
    regionName: c.regionName,
    stationCount: c.stationCount,
    min93: c.fuels["93"]?.min ?? null,
  }));

  return (
    <>
      <section className={styles.pageHeader}>
        <div className="container">
          <Breadcrumbs
            items={[
              { name: "Inicio", path: "/" },
              { name: "Comunas", path: "/comunas" },
            ]}
          />
          <span className={styles.kicker}>
            COBERTURA NACIONAL · {cne.comunas.length} COMUNAS · {cne.regions.length} REGIONES
          </span>
          <h1>Precio de la bencina por comuna en Chile</h1>
          <p className={styles.lead}>
            Selecciona tu comuna para ver el ranking de estaciones más baratas hoy en bencina 93,
            95, 97, diésel y parafina, con comparación frente al promedio comunal y enlace directo a
            Google Maps y Waze.
          </p>

          <ComunaSearch comunas={searchItems} />

          <div className={styles.badgeWrap}>
            <SourceBadge
              sourceName={meta.sourceName}
              sourceUrl="https://www.bencinaenlinea.cl"
              fetchedAt={meta.fetchedAt}
              isFallback={meta.isFallback}
              extraNote={`${formatNumber(cne.stations.length)} estaciones activas`}
            />
          </div>
        </div>
      </section>

      <div className="container">
        <AdSlot variant="below-answer" />

        {cne.regions.map((region) => {
          const regionComunas = region.comunaSlugs
            .map((slug) => cne.comunasBySlug.get(slug))
            .filter((c): c is NonNullable<typeof c> => Boolean(c))
            .sort((a, b) => a.name.localeCompare(b.name, "es-CL"));

          return (
            <section key={region.slug} className={styles.regionBlock}>
              <div className={styles.regionHeader}>
                <h2>
                  <Link href={`/region/${region.slug}`}>{region.name}</Link>
                </h2>
                <span className="section-subtitle">
                  {regionComunas.length} comunas · {formatNumber(region.stationCount)} estaciones
                  {region.fuels["93"]
                    ? ` · Prom. 93: ${formatCLP(region.fuels["93"].avg)}/L`
                    : ""}
                </span>
              </div>

              <div className="link-grid">
                {regionComunas.map((c) => (
                  <Link key={c.slug} href={`/comuna/${c.slug}`} className="link-tile">
                    <span>{c.name}</span>
                    <span className="link-tile-meta">
                      {c.fuels["93"] ? formatCLP(c.fuels["93"].min) : `${c.stationCount} est.`}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          );
        })}

        <AdSlot variant="pre-footer" />
      </div>
    </>
  );
}
