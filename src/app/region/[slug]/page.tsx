import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdSlot } from "@/components/AdSlot";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { SourceBadge } from "@/components/SourceBadge";
import { StationTable } from "@/components/StationTable";
import { getCheapestStationsByFuel, getCneDataset, getSnapshotCneDataset } from "@/lib/data/cne";
import { ALL_FUELS, FUEL_META, PRIMARY_FUELS, type FuelKey } from "@/lib/data/types";
import { buildFaqJsonLd } from "@/lib/seo/jsonld";
import { buildMetadata } from "@/lib/seo/metadata";
import { formatCLP, formatDateES, formatDeltaCLP, formatNumber } from "@/lib/utils/format";
import styles from "@/styles/pages.module.css";

export const revalidate = 1800;

export function generateStaticParams() {
  const snap = getSnapshotCneDataset();
  return snap.regions.map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { data: cne } = await getCneDataset();
  const region = cne.regionsBySlug.get(slug);
  if (!region) {
    return buildMetadata({
      title: "Región no encontrada",
      description: "Región no encontrada en el registro CNE.",
      path: `/region/${slug}`,
      noIndex: true,
    });
  }

  const r93 = region.fuels["93"];
  return buildMetadata({
    title: `Precio de la bencina en ${region.name} hoy — ${region.comunaCount} comunas`,
    description: `Compara precios de bencina 93 (${r93 ? `promedio ${formatCLP(r93.avg)}/L, desde ${formatCLP(r93.min)}/L` : "en vivo"}), 95, 97, diésel y parafina en las ${region.comunaCount} comunas y ${region.stationCount} estaciones de ${region.name}.`,
    path: `/region/${region.slug}`,
  });
}

export default async function RegionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { data: cne, meta } = await getCneDataset();
  const region = cne.regionsBySlug.get(slug);
  if (!region) notFound();

  const regionStations = cne.stations.filter((s) => s.rs === region.slug);
  const regionComunas = region.comunaSlugs
    .map((cs) => cne.comunasBySlug.get(cs))
    .filter((c): c is NonNullable<typeof c> => Boolean(c))
    .sort((a, b) => (a.fuels["93"]?.min ?? Infinity) - (b.fuels["93"]?.min ?? Infinity));

  const r93 = region.fuels["93"];
  const nat93 = cne.national["93"].avg;
  const delta93 = r93 ? r93.avg - nat93 : 0;

  const cheapestPoolMap = new Map<number, (typeof regionStations)[number]>();
  for (const fk of PRIMARY_FUELS) {
    for (const s of getCheapestStationsByFuel(regionStations, fk, 20)) {
      cheapestPoolMap.set(s.id, s);
    }
  }
  const cheapestPool = [...cheapestPoolMap.values()];

  const refAvgByFuel: Partial<Record<FuelKey, number>> = {};
  for (const fk of ALL_FUELS) {
    if (region.fuels[fk]) refAvgByFuel[fk] = region.fuels[fk]!.avg;
  }

  const faqs = [
    {
      question: `¿Cuál es la comuna con la bencina 93 más barata en ${region.name}?`,
      answer: r93?.cheapestStation
        ? `Hoy la bencina 93 más económica en ${region.name} se encuentra en la comuna de ${r93.cheapestStation.c} (${r93.cheapestStation.m}, ${r93.cheapestStation.d}) a ${formatCLP(r93.min)}/L.`
        : `Revisa la tabla comparativa de todas las comunas de ${region.name} en esta página.`,
    },
    {
      question: `¿Es más cara o más barata la bencina en ${region.name} que en el resto de Chile?`,
      answer: r93
        ? `El promedio regional de bencina 93 en ${region.name} es ${formatCLP(r93.avg)}/L, ubicándose ${formatDeltaCLP(delta93)}/L respecto del promedio nacional (${formatCLP(nat93)}/L).`
        : `Compara los promedios vigentes por comuna de ${region.name} frente a los valores nacionales CNE.`,
    },
  ];

  return (
    <>
      <JsonLd data={buildFaqJsonLd(faqs)} />

      <section className={styles.pageHeader}>
        <div className="container">
          <Breadcrumbs
            items={[
              { name: "Inicio", path: "/" },
              { name: "Comunas", path: "/comunas" },
              { name: region.name, path: `/region/${region.slug}` },
            ]}
          />
          <span className={styles.kicker}>
            REGIÓN · {region.comunaCount} COMUNAS · {formatNumber(region.stationCount)} ESTACIONES
          </span>
          <h1>Precio de la bencina en {region.name} hoy</h1>

          <div className="answer-capsule">
            Al <strong>{formatDateES(meta.fetchedAt)}</strong>, la región de{" "}
            <strong>{region.name}</strong> promedia{" "}
            <strong className="mono">{formatCLP(r93?.avg)}/L</strong> en bencina 93 (
            <strong className="mono">{formatDeltaCLP(delta93)}/L</strong> vs. promedio nacional de{" "}
            {formatCLP(nat93)}/L) a través de{" "}
            <strong>{formatNumber(region.stationCount)} estaciones</strong> en {region.comunaCount}{" "}
            comunas.
            {r93?.cheapestStation
              ? ` El precio más bajo es ${formatCLP(r93.min)}/L en ${r93.cheapestStation.m} (${r93.cheapestStation.c}).`
              : ""}
          </div>

          <div className={styles.statStrip}>
            {PRIMARY_FUELS.filter((fk) => Boolean(region.fuels[fk])).map((fk) => {
              const st = region.fuels[fk]!;
              return (
                <div key={fk} className={styles.statCard}>
                  <span className={styles.statLabel}>{FUEL_META[fk].shortName}</span>
                  <span className={styles.statValue}>{formatCLP(st.avg)}</span>
                  <span className={styles.statSub}>
                    Mín: {formatCLP(st.min)} · {formatNumber(st.count)} est.
                  </span>
                </div>
              );
            })}
          </div>

          <div className={styles.badgeWrap}>
            <SourceBadge
              sourceName={meta.sourceName}
              sourceUrl="https://www.bencinaenlinea.cl"
              fetchedAt={meta.fetchedAt}
              isFallback={meta.isFallback}
            />
          </div>
        </div>
      </section>

      <div className="container">
        <AdSlot variant="below-answer" />

        <section className="section">
          <div className="section-header">
            <div>
              <h2>Estaciones más baratas en {region.name}</h2>
              <p className="section-subtitle">
                Ranking regional ordenado por menor precio frente al promedio regional.
              </p>
            </div>
          </div>

          <StationTable
            stations={cheapestPool}
            defaultFuel="93"
            availableFuels={PRIMARY_FUELS.filter((fk) => Boolean(region.fuels[fk]))}
            referenceAvgByFuel={refAvgByFuel}
            referenceLabel="prom. región"
            showComunaColumn
            maxRows={20}
          />
        </section>

        <AdSlot variant="in-content" />

        <section className="section">
          <div className="section-header">
            <h2>Todas las comunas de {region.name} ({regionComunas.length})</h2>
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Comuna</th>
                  <th className="num">Estaciones</th>
                  <th className="num">Mín. 93</th>
                  <th className="num">Prom. 93</th>
                  <th className="num">Prom. 95</th>
                  <th className="num">Prom. 97</th>
                  <th className="num">Prom. Diésel</th>
                  <th className="num">Prom. Parafina</th>
                </tr>
              </thead>
              <tbody>
                {regionComunas.map((c) => (
                  <tr key={c.slug}>
                    <td>
                      <Link href={`/comuna/${c.slug}`}>
                        <strong>{c.name}</strong>
                      </Link>
                    </td>
                    <td className="num">{formatNumber(c.stationCount)}</td>
                    <td className="num">
                      <span className={styles.deltaGood}>{formatCLP(c.fuels["93"]?.min)}</span>
                    </td>
                    <td className="num">{formatCLP(c.fuels["93"]?.avg)}</td>
                    <td className="num">{formatCLP(c.fuels["95"]?.avg)}</td>
                    <td className="num">{formatCLP(c.fuels["97"]?.avg)}</td>
                    <td className="num">{formatCLP(c.fuels.diesel?.avg)}</td>
                    <td className="num">{formatCLP(c.fuels.parafina?.avg)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="section">
          <div className="section-header">
            <h2>Otras regiones de Chile</h2>
          </div>
          <div className="link-grid">
            {cne.regions
              .filter((r) => r.slug !== region.slug)
              .map((r) => (
                <Link key={r.slug} href={`/region/${r.slug}`} className="link-tile">
                  <span>{r.name}</span>
                  <span className="link-tile-meta">
                    {r.fuels["93"] ? formatCLP(r.fuels["93"].avg) : `${r.stationCount} est.`}
                  </span>
                </Link>
              ))}
          </div>
        </section>

        <AdSlot variant="pre-footer" />
      </div>
    </>
  );
}
