import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { AdSlot } from "@/components/AdSlot";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { SourceBadge } from "@/components/SourceBadge";
import { StationTable } from "@/components/StationTable";
import {
  getCneDataset,
  getSnapshotCneDataset,
  getStationsForComuna,
  resolveComunaSlug,
} from "@/lib/data/cne";
import { ALL_FUELS, FUEL_META, PRIMARY_FUELS, type FuelKey } from "@/lib/data/types";
import { buildFaqJsonLd, buildStationItemListJsonLd } from "@/lib/seo/jsonld";
import { buildMetadata } from "@/lib/seo/metadata";
import { formatCLP, formatDateES, formatDeltaCLP, formatNumber } from "@/lib/utils/format";
import styles from "@/styles/pages.module.css";

export const revalidate = 1800;
export const dynamicParams = true;

export function generateStaticParams() {
  const snap = getSnapshotCneDataset();
  return snap.comunas.slice(0, 60).map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { data: cne } = await getCneDataset();
  const canonicalSlug = resolveComunaSlug(cne, slug);
  const comuna = canonicalSlug ? cne.comunasBySlug.get(canonicalSlug) : undefined;
  if (!comuna) {
    return buildMetadata({
      title: "Comuna no encontrada",
      description: "No se encontraron estaciones activas para esta comuna.",
      path: `/comuna/${slug}`,
      noIndex: true,
    });
  }

  const s93 = comuna.fuels["93"];
  const sDiesel = comuna.fuels.diesel;
  const desc = s93
    ? `La bencina 93 más barata hoy en ${comuna.name} está a ${formatCLP(s93.min)}/L (promedio ${formatCLP(s93.avg)}/L). Compara ${comuna.stationCount} estaciones de servicio con precios CNE en vivo${sDiesel ? ` y diésel desde ${formatCLP(sDiesel.min)}/L` : ""}.`
    : `Consulta el precio actualizado de combustibles hoy en ${comuna.name} (${comuna.regionName}) en ${comuna.stationCount} estaciones de servicio reportadas a la CNE.`;

  return buildMetadata({
    title: `Bencina más barata hoy en ${comuna.name} — Precios 93, 95, 97, Diésel y Parafina`,
    description: desc,
    path: `/comuna/${comuna.slug}`,
    keywords: [
      `bencina mas barata ${comuna.name}`,
      `precio bencina 93 ${comuna.name}`,
      `precio diesel ${comuna.name}`,
      `bencineras ${comuna.name}`,
    ],
  });
}

export default async function ComunaDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { data: cne, meta } = await getCneDataset();
  const canonicalSlug = resolveComunaSlug(cne, slug);
  if (!canonicalSlug) notFound();
  if (canonicalSlug !== slug) {
    permanentRedirect(`/comuna/${canonicalSlug}`);
  }
  const comuna = cne.comunasBySlug.get(canonicalSlug)!;

  const stations = getStationsForComuna(cne, comuna.slug);
  const region = cne.regionsBySlug.get(comuna.regionSlug);

  const s93 = comuna.fuels["93"];
  const s95 = comuna.fuels["95"];
  const s97 = comuna.fuels["97"];
  const sDiesel = comuna.fuels.diesel;
  const sParafina = comuna.fuels.parafina;

  const nat93 = cne.national["93"].avg;
  const savings93VsComuna = s93 ? s93.avg - s93.min : 0;
  const delta93VsChile = s93 ? s93.avg - nat93 : 0;

  // Brand breakdown inside this comuna
  const brandStatsMap = new Map<
    string,
    { count: number; sum93: number; c93: number; sumDi: number; cDi: number; min93: number }
  >();
  for (const st of stations) {
    const cur = brandStatsMap.get(st.m) || {
      count: 0,
      sum93: 0,
      c93: 0,
      sumDi: 0,
      cDi: 0,
      min93: Infinity,
    };
    cur.count++;
    if (st.p["93"]) {
      cur.sum93 += st.p["93"].v;
      cur.c93++;
      if (st.p["93"].v < cur.min93) cur.min93 = st.p["93"].v;
    }
    if (st.p.diesel) {
      cur.sumDi += st.p.diesel.v;
      cur.cDi++;
    }
    brandStatsMap.set(st.m, cur);
  }
  const brandBreakdown = [...brandStatsMap.entries()]
    .map(([name, v]) => ({
      name,
      count: v.count,
      avg93: v.c93 > 0 ? Math.round(v.sum93 / v.c93) : null,
      min93: Number.isFinite(v.min93) ? v.min93 : null,
      avgDiesel: v.cDi > 0 ? Math.round(v.sumDi / v.cDi) : null,
    }))
    .sort((a, b) => (a.avg93 ?? Infinity) - (b.avg93 ?? Infinity));

  const refAvgByFuel: Partial<Record<FuelKey, number>> = {};
  for (const fk of ALL_FUELS) {
    if (comuna.fuels[fk]) refAvgByFuel[fk] = comuna.fuels[fk]!.avg;
  }

  const availableFuels = ALL_FUELS.filter((fk) => Boolean(comuna.fuels[fk]));
  const defaultFuel: FuelKey = comuna.fuels["93"]
    ? "93"
    : availableFuels[0] || "diesel";

  const nearbyComunas = (region?.comunaSlugs || [])
    .filter((cs) => cs !== comuna.slug)
    .map((cs) => cne.comunasBySlug.get(cs))
    .filter((c): c is NonNullable<typeof c> => Boolean(c))
    .slice(0, 12);

  const faqs = [
    {
      question: `¿Dónde está la bencina 93 más barata hoy en ${comuna.name}?`,
      answer: s93?.cheapestStation
        ? `Al ${formatDateES(meta.fetchedAt)}, la bencina 93 más barata en ${comuna.name} está a ${formatCLP(s93.min)}/L en ${s93.cheapestStation.m} ubicada en ${s93.cheapestStation.d}, lo que representa ${formatCLP(savings93VsComuna)}/L menos que el promedio comunal de ${formatCLP(s93.avg)}/L.`
        : `Actualmente las estaciones activas de ${comuna.name} no registran ventas vigentes de bencina 93 en la CNE; revisa el resto de combustibles disponibles en la tabla.`,
    },
    {
      question: `¿Cuántas bencineras hay activas en ${comuna.name} y qué marcas operan?`,
      answer: `${comuna.name} registra ${comuna.stationCount} estaciones de servicio activas en el sistema oficial CNE Bencina en Línea, operadas por ${comuna.brands.join(", ")}.`,
    },
    {
      question: `¿Cuánto se ahorra llenando el estanque en la estación más económica de ${comuna.name}?`,
      answer: s93
        ? `Entre la bencinera más barata (${formatCLP(s93.min)}/L) y la más cara (${formatCLP(s93.max)}/L) de ${comuna.name} existe una diferencia de ${formatCLP(s93.spread)} por litro. En un estanque estándar de 45 litros, elegir la opción más barata ahorra hasta ${formatCLP(s93.spread * 45)} por carga.`
        : `Comparar estaciones dentro de ${comuna.name} y elegir surtidores de Autoservicio permite ahorrar significativamente en cada carga de combustible.`,
    },
    {
      question: `¿Cuál es el precio del diésel y la parafina hoy en ${comuna.name}?`,
      answer: `${sDiesel ? `El petróleo diésel en ${comuna.name} promedia ${formatCLP(sDiesel.avg)}/L (desde ${formatCLP(sDiesel.min)}/L). ` : ""}${sParafina ? `La parafina (kerosene) promedia ${formatCLP(sParafina.avg)}/L (desde ${formatCLP(sParafina.min)}/L en ${sParafina.count} estaciones).` : `Por ahora no hay estaciones con reporte vigente de parafina en ${comuna.name}; revisa comunas vecinas de ${comuna.regionName}.`}`,
    },
  ];

  const sortedDefaultStations = [...stations]
    .filter((s) => Boolean(s.p[defaultFuel]))
    .sort((a, b) => (a.p[defaultFuel]?.v ?? Infinity) - (b.p[defaultFuel]?.v ?? Infinity));

  return (
    <>
      <JsonLd
        data={[
          buildStationItemListJsonLd({
            name: `Estaciones de servicio en ${comuna.name}, ${comuna.regionName}`,
            path: `/comuna/${comuna.slug}`,
            stations: sortedDefaultStations,
            fuel: defaultFuel,
          }),
          buildFaqJsonLd(faqs),
        ]}
      />

      <section className={styles.pageHeader}>
        <div className="container">
          <Breadcrumbs
            items={[
              { name: "Inicio", path: "/" },
              { name: "Comunas", path: "/comunas" },
              { name: comuna.regionName, path: `/region/${comuna.regionSlug}` },
              { name: comuna.name, path: `/comuna/${comuna.slug}` },
            ]}
          />
          <span className={styles.kicker}>
            {comuna.regionName} · {comuna.stationCount} ESTACIONES ACTIVAS CNE
          </span>
          <h1>Precio de la bencina hoy en {comuna.name}</h1>

          <div className="answer-capsule">
            {s93?.cheapestStation ? (
              <>
                La <strong>bencina 93 más barata hoy en {comuna.name}</strong> está a{" "}
                <strong className="mono">{formatCLP(s93.min)}/L</strong> en{" "}
                <strong>
                  {s93.cheapestStation.m} ({s93.cheapestStation.d})
                </strong>
                ,{" "}
                <strong className="mono">{formatCLP(savings93VsComuna)}/L menos</strong> que el
                promedio comunal (<span className="mono">{formatCLP(s93.avg)}/L</span>). Frente al
                promedio nacional de Chile (<span className="mono">{formatCLP(nat93)}/L</span>),{" "}
                {comuna.name} se ubica{" "}
                <strong className="mono">{formatDeltaCLP(delta93VsChile)}/L</strong>.
              </>
            ) : (
              <>
                En <strong>{comuna.name}</strong> ({comuna.regionName}) registramos{" "}
                <strong>{comuna.stationCount} estaciones activas</strong> con precios informados
                oficialmente a la CNE al <strong>{formatDateES(meta.fetchedAt)}</strong>.
              </>
            )}
          </div>

          <div className={styles.statStrip}>
            {PRIMARY_FUELS.filter((fk) => Boolean(comuna.fuels[fk])).map((fk) => {
              const st = comuna.fuels[fk]!;
              return (
                <div
                  key={fk}
                  className={`${styles.statCard} ${fk === "93" ? styles.statCardAccent : ""}`}
                >
                  <span className={styles.statLabel}>{FUEL_META[fk].shortName}</span>
                  <span className={`${styles.statValue} ${styles.statValueEmerald}`}>
                    {formatCLP(st.min)}
                  </span>
                  <span className={styles.statSub}>
                    Mínimo · Prom. {formatCLP(st.avg)} ({st.count} est.)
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
              extraNote={`Comuna de ${comuna.name}, ${comuna.regionName}`}
            />
          </div>
        </div>
      </section>

      <div className="container">
        <AdSlot variant="below-answer" />

        <div className="layout-with-rail section">
          <div>
            <div className="section-header">
              <div>
                <h2>Todas las estaciones de servicio en {comuna.name}</h2>
                <p className="section-subtitle">
                  Selecciona el combustible, filtra por bandera y abre la ruta en Maps o Waze.
                </p>
              </div>
            </div>

            <StationTable
              stations={stations}
              defaultFuel={defaultFuel}
              availableFuels={availableFuels}
              referenceAvgByFuel={refAvgByFuel}
              referenceLabel={`prom. ${comuna.name}`}
            />

            <AdSlot variant="in-content" />

            {/* Brand Breakdown */}
            <section className="section" aria-labelledby="marcas-comuna-title">
              <div className="section-header">
                <h2 id="marcas-comuna-title">Comparativa por marca en {comuna.name}</h2>
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Marca</th>
                      <th className="num">Estaciones</th>
                      <th className="num">Mínimo 93</th>
                      <th className="num">Promedio 93</th>
                      <th className="num">Promedio Diésel</th>
                    </tr>
                  </thead>
                  <tbody>
                    {brandBreakdown.map((b) => (
                      <tr key={b.name}>
                        <td>
                          <strong>{b.name}</strong>
                        </td>
                        <td className="num">{formatNumber(b.count)}</td>
                        <td className="num">{formatCLP(b.min93)}</td>
                        <td className="num">{formatCLP(b.avg93)}</td>
                        <td className="num">{formatCLP(b.avgDiesel)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Dynamic Comuna FAQs */}
            <section className="section" aria-labelledby="faq-comuna-title">
              <div className="section-header">
                <h2 id="faq-comuna-title">Preguntas frecuentes sobre bencina en {comuna.name}</h2>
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
          </div>

          <aside className="rail-sticky">
            <AdSlot variant="sidebar" />

            {s95 || s97 ? (
              <div className={styles.sideCard}>
                <h3>Resumen ahorro (45 litros)</h3>
                <p>
                  Llenar un estanque de 45 L en la estación más económica de {comuna.name} cuesta{" "}
                  {s93 ? <strong className="mono">{formatCLP(s93.min * 45)}</strong> : "menos"} en
                  bencina 93{s95 ? `, ${formatCLP(s95.min * 45)} en 95` : ""}
                  {s97 ? ` y ${formatCLP(s97.min * 45)} en 97` : ""}.
                </p>
                <Link href="/calculadora-viaje" className="btn btn-primary" style={{ width: "100%" }}>
                  Calcular gasto de viaje
                </Link>
              </div>
            ) : null}

            <div className={styles.sideCard}>
              <h3>Otras comunas en {comuna.regionName}</h3>
              <ul className={styles.sideList}>
                {nearbyComunas.map((nc) => (
                  <li key={nc.slug}>
                    <Link href={`/comuna/${nc.slug}`}>
                      <span>{nc.name}</span>
                      <span className="mono">
                        {nc.fuels["93"] ? formatCLP(nc.fuels["93"].min) : `${nc.stationCount} est.`}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <div style={{ marginTop: "0.75rem" }}>
                <Link href={`/region/${comuna.regionSlug}`} className="btn btn-outline" style={{ width: "100%" }}>
                  Ver toda la región →
                </Link>
              </div>
            </div>

            <div className={styles.sideCard}>
              <h3>Permiso de Circulación SII</h3>
              <p>
                ¿Vives en {comuna.name} y necesitas revisar cuánto paga tu auto? Consulta la
                tasación fiscal oficial SII y los tramos en UTM.
              </p>
              <Link href="/permiso-circulacion" className="btn btn-dark" style={{ width: "100%" }}>
                Consultar Permiso SII
              </Link>
            </div>
          </aside>
        </div>

        <AdSlot variant="pre-footer" />
      </div>
    </>
  );
}
