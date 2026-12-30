import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdSlot } from "@/components/AdSlot";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { SourceBadge } from "@/components/SourceBadge";
import { StationTable } from "@/components/StationTable";
import { getCheapestStationsByFuel, getCneDataset, isFuelKey } from "@/lib/data/cne";
import { ALL_FUELS, FUEL_META, type FuelKey } from "@/lib/data/types";
import { buildDatasetJsonLd, buildFaqJsonLd, buildStationItemListJsonLd } from "@/lib/seo/jsonld";
import { buildMetadata } from "@/lib/seo/metadata";
import { formatCLP, formatDateES, formatDeltaCLP, formatNumber } from "@/lib/utils/format";
import styles from "@/styles/pages.module.css";

export const revalidate = 1800;

export function generateStaticParams() {
  return ALL_FUELS.map((tipo) => ({ tipo }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ tipo: string }>;
}): Promise<Metadata> {
  const { tipo } = await params;
  if (!isFuelKey(tipo)) {
    return buildMetadata({
      title: "Combustible no encontrado",
      description: "Tipo de combustible no válido.",
      path: `/combustible/${tipo}`,
      noIndex: true,
    });
  }

  const fuelMeta = FUEL_META[tipo];
  const { data: cne } = await getCneDataset();
  const stats = cne.national[tipo];

  return buildMetadata({
    title: `Precio ${fuelMeta.name} hoy en Chile — Estaciones más baratas (${formatCLP(stats.min)}${fuelMeta.unit.replace("$", "")})`,
    description: `El promedio nacional de ${fuelMeta.name} hoy en Chile es ${formatCLP(stats.avg)}${fuelMeta.unit.replace("$", "")} en ${formatNumber(stats.count)} estaciones CNE. Revisa el ranking de estaciones más baratas y precios por región.`,
    path: `/combustible/${tipo}`,
  });
}

export default async function CombustiblePage({
  params,
}: {
  params: Promise<{ tipo: string }>;
}) {
  const { tipo } = await params;
  if (!isFuelKey(tipo)) notFound();

  const fuel: FuelKey = tipo;
  const fuelMeta = FUEL_META[fuel];
  const { data: cne, meta } = await getCneDataset();
  const stats = cne.national[fuel];
  const cheapest = getCheapestStationsByFuel(cne.stations, fuel, 40);

  const regionsWithFuel = cne.regions
    .filter((r) => Boolean(r.fuels[fuel]))
    .sort((a, b) => (a.fuels[fuel]?.avg ?? Infinity) - (b.fuels[fuel]?.avg ?? Infinity));

  const faqs = [
    {
      question: `¿Cuánto cuesta ${fuelMeta.name} hoy en Chile?`,
      answer: `Al ${formatDateES(meta.fetchedAt)}, ${fuelMeta.name} registra un precio promedio nacional de ${formatCLP(stats.avg)}${fuelMeta.unit.replace("$", "")}, un mínimo de ${formatCLP(stats.min)}${fuelMeta.unit.replace("$", "")} y un máximo de ${formatCLP(stats.max)}${fuelMeta.unit.replace("$", "")} en ${formatNumber(stats.count)} estaciones activas reportadas a la CNE.`,
    },
    {
      question: `¿Dónde venden ${fuelMeta.shortName} más barato en Chile hoy?`,
      answer: stats.cheapestStation
        ? `La estación más barata del país para ${fuelMeta.name} es ${stats.cheapestStation.m} (${stats.cheapestStation.d}, comuna de ${stats.cheapestStation.c}, ${stats.cheapestStation.r}) a ${formatCLP(stats.min)}${fuelMeta.unit.replace("$", "")}.`
        : `Consulta el ranking nacional ordenado por precio en esta página.`,
    },
    {
      question: `¿Cuál es la brecha de precio de ${fuelMeta.shortName} entre la estación más barata y la más cara?`,
      answer: `La diferencia nacional alcanza ${formatCLP(stats.spread)}${fuelMeta.unit.replace("$", "")}. En una carga de 45 litros, esta brecha equivale a ${formatCLP(stats.spread * 45)} de ahorro potencial.`,
    },
  ];

  return (
    <>
      <JsonLd
        data={[
          buildDatasetJsonLd({
            name: `Precio de ${fuelMeta.name} en Chile (CNE)`,
            description: fuelMeta.description,
            path: `/combustible/${fuel}`,
            dateModified: meta.fetchedAt,
            creatorName: "Comisión Nacional de Energía (CNE)",
            creatorUrl: "https://www.cne.cl",
          }),
          buildStationItemListJsonLd({
            name: `Estaciones con ${fuelMeta.name} más barata en Chile`,
            path: `/combustible/${fuel}`,
            stations: cheapest,
            fuel,
          }),
          buildFaqJsonLd(faqs),
        ]}
      />

      <section className={styles.pageHeader}>
        <div className="container">
          <Breadcrumbs
            items={[
              { name: "Inicio", path: "/" },
              { name: fuelMeta.name, path: `/combustible/${fuel}` },
            ]}
          />
          <span className={styles.kicker}>
            RANKING NACIONAL CNE · {formatNumber(stats.count)} ESTACIONES CON {fuelMeta.shortName}
          </span>
          <h1>Precio de {fuelMeta.name} hoy en Chile</h1>

          <div className="answer-capsule">
            Al <strong>{formatDateES(meta.fetchedAt)}</strong>, el promedio nacional de{" "}
            <strong>{fuelMeta.name}</strong> es{" "}
            <strong className="mono">
              {formatCLP(stats.avg)}
              {fuelMeta.unit.replace("$", "")}
            </strong>
            . El surtidor más económico del país marca{" "}
            <strong className="mono">
              {formatCLP(stats.min)}
              {fuelMeta.unit.replace("$", "")}
            </strong>
            {stats.cheapestStation
              ? ` en ${stats.cheapestStation.m} (${stats.cheapestStation.c}, ${stats.cheapestStation.r})`
              : ""}
            , con una brecha nacional de{" "}
            <strong className="mono">
              {formatCLP(stats.spread)}
              {fuelMeta.unit.replace("$", "")}
            </strong>
            .
          </div>

          <div className={styles.pillNav} aria-label="Cambiar combustible">
            {ALL_FUELS.map((fk) => (
              <Link
                key={fk}
                href={`/combustible/${fk}`}
                className={`${styles.pillLink} ${fk === fuel ? styles.pillLinkActive : ""}`}
              >
                {FUEL_META[fk].shortName}
              </Link>
            ))}
          </div>

          <div className={styles.statStrip}>
            <div className={styles.statCard}>
              <span className={styles.statLabel}>Promedio Nacional</span>
              <span className={styles.statValue}>{formatCLP(stats.avg)}</span>
              <span className={styles.statSub}>{fuelMeta.unit} en Chile</span>
            </div>
            <div className={`${styles.statCard} ${styles.statCardAccent}`}>
              <span className={styles.statLabel}>Mínimo Nacional</span>
              <span className={`${styles.statValue} ${styles.statValueEmerald}`}>
                {formatCLP(stats.min)}
              </span>
              <span className={styles.statSub}>
                {stats.cheapestStation ? stats.cheapestStation.c : "Chile"}
              </span>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statLabel}>Máximo Nacional</span>
              <span className={styles.statValue}>{formatCLP(stats.max)}</span>
              <span className={styles.statSub}>Brecha: {formatCLP(stats.spread)}</span>
            </div>
            <div className={`${styles.statCard} ${styles.statCardCobalt}`}>
              <span className={styles.statLabel}>Estaciones con stock</span>
              <span className={styles.statValue}>{formatNumber(stats.count)}</span>
              <span className={styles.statSub}>Reportes vigentes ≤ 30 días</span>
            </div>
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
              <h2>Top 40 estaciones más baratas de {fuelMeta.name} en Chile</h2>
              <p className="section-subtitle">{fuelMeta.description}</p>
            </div>
          </div>

          <StationTable
            stations={cheapest}
            defaultFuel={fuel}
            availableFuels={[fuel]}
            referenceAvgByFuel={{ [fuel]: stats.avg }}
            referenceLabel="prom. Chile"
            showComunaColumn
            showFuelTabs={false}
          />
        </section>

        <AdSlot variant="in-content" />

        <section className="section">
          <div className="section-header">
            <h2>Promedio de {fuelMeta.name} por región (de más barata a más cara)</h2>
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Región</th>
                  <th className="num">Estaciones</th>
                  <th className="num">Mínimo ({fuelMeta.unit})</th>
                  <th className="num">Promedio ({fuelMeta.unit})</th>
                  <th className="num">Máximo ({fuelMeta.unit})</th>
                  <th className="num">vs. Prom. Chile</th>
                </tr>
              </thead>
              <tbody>
                {regionsWithFuel.map((reg) => {
                  const rs = reg.fuels[fuel]!;
                  const delta = rs.avg - stats.avg;
                  return (
                    <tr key={reg.slug}>
                      <td>
                        <Link href={`/region/${reg.slug}`}>
                          <strong>{reg.name}</strong>
                        </Link>
                      </td>
                      <td className="num">{formatNumber(rs.count)}</td>
                      <td className="num">{formatCLP(rs.min)}</td>
                      <td className="num">
                        <strong>{formatCLP(rs.avg)}</strong>
                      </td>
                      <td className="num">{formatCLP(rs.max)}</td>
                      <td className="num">
                        <span
                          className={
                            delta < 0
                              ? styles.deltaGood
                              : delta > 20
                                ? styles.deltaHigh
                                : styles.deltaFlat
                          }
                        >
                          {formatDeltaCLP(delta)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="section">
          <div className="section-header">
            <h2>Preguntas frecuentes sobre {fuelMeta.name}</h2>
          </div>
          <div className="faq-list">
            {faqs.map((faq) => (
              <details key={faq.question} className="faq-item">
                <summary>{faq.question}</summary>
                <div className="faq-answer">{faq.answer}</div>
              </details>
            ))}
          </div>
        </section>

        <AdSlot variant="pre-footer" />
      </div>
    </>
  );
}
