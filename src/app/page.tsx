import Link from "next/link";
import { AdSlot } from "@/components/AdSlot";
import { ComunaSearch } from "@/components/ComunaSearch";
import { JsonLd } from "@/components/JsonLd";
import { SourceBadge } from "@/components/SourceBadge";
import { StationTable } from "@/components/StationTable";
import { getCneDataset } from "@/lib/data/cne";
import { getSiiDataset } from "@/lib/data/sii";
import { ALL_FUELS, FUEL_META, PRIMARY_FUELS, type FuelKey, type Station } from "@/lib/data/types";
import { buildDatasetJsonLd, buildFaqJsonLd } from "@/lib/seo/jsonld";
import { buildMetadata } from "@/lib/seo/metadata";
import { formatCLP, formatDateES, formatDeltaCLP, formatNumber } from "@/lib/utils/format";
import styles from "./page.module.css";

export const revalidate = 1800;

export const metadata = buildMetadata({
  title: "Precio de la bencina hoy en Chile — Bencina 93, 95, 97, Diésel y Parafina por comuna",
  description:
    "Consulta el precio de la bencina hoy en Chile por comuna con datos oficiales de la CNE: bencina 93, 95, 97, diésel y parafina más baratos, más Permiso de Circulación SII.",
  path: "/",
  keywords: [
    "precio bencina hoy chile",
    "bencina mas barata por comuna",
    "precio diesel hoy chile",
    "precio parafina hoy chile",
    "bencina en linea cne",
    "permiso de circulacion sii",
  ],
});

export default async function HomePage() {
  const [cneEnvelope, siiEnvelope] = await Promise.all([getCneDataset(), getSiiDataset()]);
  const { data: cne, meta: cneMeta } = cneEnvelope;
  const { data: sii } = siiEnvelope;

  const stats93 = cne.national["93"];
  const stats95 = cne.national["95"];
  const stats97 = cne.national["97"];
  const statsDiesel = cne.national.diesel;
  const statsParafina = cne.national.parafina;

  const comunaSearchItems = cne.comunas.map((c) => ({
    name: c.name,
    slug: c.slug,
    regionName: c.regionName,
    stationCount: c.stationCount,
    min93: c.fuels["93"]?.min ?? null,
  }));

  // Build compact pool of cheapest stations per fuel (top 25 each, deduplicated) for client tabs
  const cheapestPoolMap = new Map<number, Station>();
  for (const fk of ALL_FUELS) {
    const topForFuel = cne.stations
      .filter((s) => Boolean(s.p[fk]))
      .sort((a, b) => (a.p[fk]?.v ?? Infinity) - (b.p[fk]?.v ?? Infinity))
      .slice(0, 25);
    for (const s of topForFuel) cheapestPoolMap.set(s.id, s);
  }
  const cheapestPool = [...cheapestPoolMap.values()];

  const nationalAvgByFuel: Partial<Record<FuelKey, number>> = {};
  for (const fk of ALL_FUELS) {
    nationalAvgByFuel[fk] = cne.national[fk].avg;
  }

  const faqs = [
    {
      question: "¿Cuál es el precio promedio de la bencina 93 hoy en Chile?",
      answer: `Al ${formatDateES(cneMeta.fetchedAt)}, el promedio nacional de la bencina de 93 octanos en Chile es de ${formatCLP(stats93.avg)} por litro según ${formatNumber(stats93.count)} estaciones activas reportadas a la CNE. La estación más económica registra ${formatCLP(stats93.min)}/L en ${stats93.cheapestStation ? `${stats93.cheapestStation.m} (${stats93.cheapestStation.c})` : "Chile"}.`,
    },
    {
      question: "¿Cuándo cambia el precio de la bencina y la parafina en Chile (MEPCO y ENAP)?",
      answer:
        "Las gasolinas (93 y 97 octanos) y el diésel ajustan su precio cada 3 semanas los días jueves bajo el Mecanismo de Estabilización de Precios de los Combustibles (MEPCO), tras el informe semanal de ENAP publicado los miércoles. En cambio, la parafina (kerosene doméstico) no está sujeta al ciclo tri-semanal del MEPCO y se actualiza cada jueves según el Fondo de Estabilización de Precios del Petróleo (FEPP).",
    },
    {
      question: "¿De dónde provienen los precios de BencinaHoy Chile?",
      answer:
        "Todos los valores se obtienen directamente desde la API pública oficial Bencina en Línea de la Comisión Nacional de Energía (CNE), donde las estaciones de servicio de todo Chile están obligadas por ley a informar cada modificación de precios en surtidor. Filtramos automáticamente estaciones en mantención y registros vencidos de más de 30 días.",
    },
    {
      question: "¿Cómo puedo consultar la tasación fiscal y el Permiso de Circulación SII?",
      answer: `En nuestra sección de Permiso de Circulación indexamos la tabla oficial de Tasación Fiscal de Vehículos Livianos del SII (${formatNumber(sii.stats.totalRegistrosSii)} registros totales, con buscador rápido para las ${sii.stats.topBrandsIncluded} marcas principales) y una calculadora exacta por tramos legales del D.L. 3.063 en UTM.`,
    },
  ];

  return (
    <>
      <JsonLd
        data={[
          buildDatasetJsonLd({
            name: "Precios de Combustibles en Estaciones de Servicio de Chile (CNE)",
            description:
              "Precios actualizados de gasolina 93, 95, 97, diésel, parafina, GLP y GNC en estaciones activas de las 16 regiones de Chile.",
            path: "/",
            dateModified: cneMeta.fetchedAt,
            creatorName: "Comisión Nacional de Energía (CNE)",
            creatorUrl: "https://www.cne.cl",
            variableMeasured: ["Gasolina 93", "Gasolina 95", "Gasolina 97", "Diésel", "Parafina"],
          }),
          buildFaqJsonLd(faqs),
        ]}
      />

      {/* Hero Section */}
      <section className={styles.hero}>
        <div className="container">
          <div className={styles.heroTop}>
            <span className={styles.kicker}>
              MONITOR NACIONAL CNE · {formatNumber(cne.stations.length)} ESTACIONES ACTIVAS ·{" "}
              {cne.comunas.length} COMUNAS
            </span>
            <h1>Precio de la bencina hoy en Chile — Promedio nacional y estaciones más baratas</h1>
          </div>

          <div className="answer-capsule">
            Al <strong>{formatDateES(cneMeta.fetchedAt)}</strong>, el precio promedio nacional de la{" "}
            <strong>bencina 93</strong> es{" "}
            <strong className="mono">{formatCLP(stats93.avg)}/L</strong> (mínimo{" "}
            <strong className="mono">{formatCLP(stats93.min)}/L</strong>
            {stats93.cheapestStation
              ? ` en ${stats93.cheapestStation.m}, ${stats93.cheapestStation.c}`
              : ""}
            ), el <strong>diésel</strong> promedia{" "}
            <strong className="mono">{formatCLP(statsDiesel.avg)}/L</strong> y la{" "}
            <strong>parafina</strong> promedia{" "}
            <strong className="mono">{formatCLP(statsParafina.avg)}/L</strong> en{" "}
            <strong>{formatNumber(cne.stations.length)} estaciones activas</strong> de 16 regiones.
          </div>

          <div className={styles.searchRow}>
            <ComunaSearch comunas={comunaSearchItems} />
            <div className={styles.quickLinks}>
              <span>Accesos rápidos:</span>
              <Link href="/comuna/santiago-centro">Santiago Centro</Link>
              <Link href="/comuna/las-condes">Las Condes</Link>
              <Link href="/comuna/maipu">Maipú</Link>
              <Link href="/comuna/vina-del-mar">Viña del Mar</Link>
              <Link href="/comuna/concepcion">Concepción</Link>
              <Link href="/comuna/temuco">Temuco</Link>
            </div>
          </div>

          {/* Live National KPI Strip */}
          <div className={styles.kpiGrid}>
            {PRIMARY_FUELS.map((fk) => {
              const st = cne.national[fk];
              const meta = FUEL_META[fk];
              return (
                <Link key={fk} href={`/combustible/${fk}`} className={styles.kpiCard}>
                  <div className={styles.kpiHead}>
                    <span className={styles.kpiFuel}>{meta.shortName}</span>
                    <span className={styles.kpiUnit}>{meta.unit}</span>
                  </div>
                  <div className={styles.kpiAvg}>{formatCLP(st.avg)}</div>
                  <div className={styles.kpiFoot}>
                    <span className={styles.kpiMin}>Mín: {formatCLP(st.min)}</span>
                    <span className={styles.kpiStations}>{formatNumber(st.count)} est.</span>
                  </div>
                  {st.cheapestStation ? (
                    <div className={styles.kpiCheapestLoc}>
                      Más barata: {st.cheapestStation.c}
                    </div>
                  ) : null}
                </Link>
              );
            })}
          </div>

          <div className={styles.badgeWrap}>
            <SourceBadge
              sourceName={cneMeta.sourceName}
              sourceUrl="https://www.bencinaenlinea.cl"
              fetchedAt={cneMeta.fetchedAt}
              isFallback={cneMeta.isFallback}
              extraNote={`Último reporte de surtidor: ${cne.latestPriceDate}`}
            />
          </div>
        </div>
      </section>

      <div className="container">
        <AdSlot variant="below-answer" />

        {/* Cheapest Stations by Fuel */}
        <section className="section" aria-labelledby="cheapest-title">
          <div className="section-header">
            <div>
              <h2 id="cheapest-title">Estaciones más baratas hoy en Chile por combustible</h2>
              <p className="section-subtitle">
                Ranking nacional en tiempo real ordenado de menor a mayor precio vs. promedio Chile.
              </p>
            </div>
            <Link href="/combustible/93" className="btn btn-outline">
              Ver ranking completo →
            </Link>
          </div>

          <StationTable
            stations={cheapestPool}
            defaultFuel="93"
            availableFuels={ALL_FUELS}
            referenceAvgByFuel={nationalAvgByFuel}
            referenceLabel="prom. Chile"
            showComunaColumn
            maxRows={15}
          />
        </section>

        {/* Regional Comparison Table */}
        <section className="section" aria-labelledby="regiones-title">
          <div className="section-header">
            <div>
              <h2 id="regiones-title">Precio promedio de combustibles por región</h2>
              <p className="section-subtitle">
                Comparativa oficial en las 16 regiones de Chile y diferencia de bencina 93 frente al
                promedio nacional ({formatCLP(stats93.avg)}/L).
              </p>
            </div>
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Región</th>
                  <th className="num">Estaciones</th>
                  <th className="num">Bencina 93</th>
                  <th className="num">vs. Chile</th>
                  <th className="num">Bencina 95</th>
                  <th className="num">Bencina 97</th>
                  <th className="num">Diésel</th>
                  <th className="num">Parafina</th>
                </tr>
              </thead>
              <tbody>
                {cne.regions.map((reg) => {
                  const r93 = reg.fuels["93"]?.avg ?? null;
                  const delta93 = r93 != null ? r93 - stats93.avg : null;
                  return (
                    <tr key={reg.slug}>
                      <td>
                        <Link href={`/region/${reg.slug}`} className={styles.regionLink}>
                          {reg.name}
                        </Link>
                        <div className={styles.regionMeta}>{reg.comunaCount} comunas</div>
                      </td>
                      <td className="num">{formatNumber(reg.stationCount)}</td>
                      <td className="num">
                        <strong>{formatCLP(r93)}</strong>
                      </td>
                      <td className="num">
                        {delta93 != null ? (
                          <span
                            className={
                              delta93 < 0
                                ? styles.deltaGood
                                : delta93 > 25
                                  ? styles.deltaHigh
                                  : styles.deltaNeutral
                            }
                          >
                            {formatDeltaCLP(delta93)}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="num">{formatCLP(reg.fuels["95"]?.avg)}</td>
                      <td className="num">{formatCLP(reg.fuels["97"]?.avg)}</td>
                      <td className="num">{formatCLP(reg.fuels.diesel?.avg)}</td>
                      <td className="num">{formatCLP(reg.fuels.parafina?.avg)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <AdSlot variant="in-content" />

        {/* Dual Spotlight: SII Permiso de Circulación + Trip Calculator */}
        <section className={`section ${styles.spotlightGrid}`} aria-label="Herramientas automotrices">
          <article className={styles.spotlightCard}>
            <span className="badge badge-cobalt">SII Oficial · {formatNumber(sii.stats.totalRegistrosSii)} vehículos</span>
            <h2>Tasación Fiscal y Permiso de Circulación SII</h2>
            <p>
              Consulta el valor oficial de tasación fiscal y permiso de circulación de tu auto por
              marca, modelo y año ({sii.stats.yearRange}), más calculadora exacta por tramos UTM del
              D.L. 3.063 y guía SOAP 2027.
            </p>
            <div className={styles.spotlightBrands}>
              {sii.brands.slice(0, 8).map((b) => (
                <Link key={b.slug} href={`/permiso-circulacion/${b.slug}`} className={styles.brandChip}>
                  {b.marca}
                </Link>
              ))}
            </div>
            <div className={styles.spotlightActions}>
              <Link href="/permiso-circulacion" className="btn btn-primary">
                Consultar Permiso SII →
              </Link>
            </div>
          </article>

          <article className={styles.spotlightCard}>
            <span className="badge badge-emerald">En vivo · Promedios CNE hoy</span>
            <h2>Calculadora de Gasto de Viaje en Auto</h2>
            <p>
              Estima litros, costo en combustible y peajes aproximados en las principales rutas de
              Chile (Santiago–Viña del Mar, Concepción, La Serena, Temuco, Puerto Montt) usando los
              precios promedio de hoy: 93 a {formatCLP(stats93.avg)}/L, 95 a {formatCLP(stats95.avg)}/L,
              97 a {formatCLP(stats97.avg)}/L y diésel a {formatCLP(statsDiesel.avg)}/L.
            </p>
            <div className={styles.spotlightActions}>
              <Link href="/calculadora-viaje" className="btn btn-dark">
                Calcular costo de viaje →
              </Link>
            </div>
          </article>
        </section>

        {/* Top Comunas Index */}
        <section className="section" aria-labelledby="top-comunas-title">
          <div className="section-header">
            <div>
              <h2 id="top-comunas-title">Comunas con mayor cobertura de estaciones</h2>
              <p className="section-subtitle">
                Precios de bencina 93 desde el surtidor más económico de cada comuna.
              </p>
            </div>
            <Link href="/comunas" className="btn btn-outline">
              Ver las {cne.comunas.length} comunas →
            </Link>
          </div>

          <div className="link-grid">
            {cne.comunas.slice(0, 24).map((c) => (
              <Link key={c.slug} href={`/comuna/${c.slug}`} className="link-tile">
                <span>{c.name}</span>
                <span className="link-tile-meta">
                  {c.fuels["93"] ? `${formatCLP(c.fuels["93"].min)}` : `${c.stationCount} est.`}
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Editorial Guide: MEPCO & ENAP Cadence */}
        <section className="section" aria-labelledby="mepco-title">
          <div className="surface-card-padded">
            <h2 id="mepco-title">¿Cómo funcionan el MEPCO y los informes semanales de ENAP en Chile?</h2>
            <div className={styles.guideGrid}>
              <div>
                <h3>Ciclo tri-semanal de gasolinas y diésel (MEPCO)</h3>
                <p>
                  El Mecanismo de Estabilización de Precios de los Combustibles (MEPCO) acota las
                  variaciones de las gasolinas 93, 95 y 97 octanos y del petróleo diésel a ajustes
                  cada <strong>21 días (3 semanas)</strong>. Cada miércoles ENAP publica su informe
                  de estimación de precios de referencia y los cambios en surtidor comienzan a regir
                  el jueves a las 00:00 horas.
                </p>
              </div>
              <div>
                <h3>Ajuste semanal de la parafina (kerosene)</h3>
                <p>
                  A diferencia de las bencinas, la parafina (kerosene doméstico) no sigue el ciclo
                  tri-semanal del MEPCO: se revisa <strong>todas las semanas</strong> bajo el Fondo
                  de Estabilización de Precios del Petróleo (FEPP), por lo que puede variar cada
                  jueves, especialmente relevante durante la temporada de otoño-invierno.
                </p>
              </div>
              <div>
                <h3>Diferencia entre marcas y autoservicio</h3>
                <p>
                  En Chile existe una brecha promedio de{" "}
                  <strong className="mono">{formatCLP(stats93.spread)}/L</strong> entre la estación
                  de bencina 93 más barata y la más cara del país. Optar por surtidores de{" "}
                  <strong>Autoservicio</strong> y comparar dentro de tu comuna puede ahorrar entre
                  $2.000 y $6.500 por estanque de 45 litros.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* FAQs */}
        <section className="section" aria-labelledby="faq-home-title">
          <div className="section-header">
            <h2 id="faq-home-title">Preguntas frecuentes sobre combustibles en Chile</h2>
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
