import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdSlot } from "@/components/AdSlot";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { SourceBadge } from "@/components/SourceBadge";
import {
  getCneDataset,
  getGoogleMapsUrl,
  getSnapshotCneDataset,
  getStationsForComuna,
  getWazeUrl,
} from "@/lib/data/cne";
import { ALL_FUELS, FUEL_META, type FuelKey } from "@/lib/data/types";
import { buildGasStationJsonLd } from "@/lib/seo/jsonld";
import { buildMetadata } from "@/lib/seo/metadata";
import { formatCLP, formatDateES, formatDeltaCLP } from "@/lib/utils/format";
import styles from "@/styles/pages.module.css";

export const revalidate = 1800;
export const dynamicParams = true;

export function generateStaticParams() {
  const snap = getSnapshotCneDataset();
  const topIds = new Set<number>();

  // Top 25 cheapest 93 + top 25 from largest comunas
  for (const s of [...snap.stations]
    .filter((x) => Boolean(x.p["93"]))
    .sort((a, b) => (a.p["93"]?.v ?? Infinity) - (b.p["93"]?.v ?? Infinity))
    .slice(0, 25)) {
    topIds.add(s.id);
  }
  for (const c of snap.comunas.slice(0, 15)) {
    for (const s of snap.stations.filter((x) => x.cs === c.slug).slice(0, 3)) {
      if (topIds.size >= 50) break;
      topIds.add(s.id);
    }
  }

  return [...topIds].slice(0, 50).map((id) => ({ id: String(id) }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const numId = Number(id);
  const { data: cne } = await getCneDataset();
  const station = Number.isFinite(numId) ? cne.stationsById.get(numId) : undefined;

  if (!station) {
    return buildMetadata({
      title: "Estación no encontrada",
      description: "Estación de servicio no encontrada en el registro CNE.",
      path: `/estacion/${id}`,
      noIndex: true,
    });
  }

  const p93 = station.p["93"]?.v;
  const pDi = station.p.diesel?.v;
  return buildMetadata({
    title: `${station.m} ${station.d}, ${station.c} — Precios bencina hoy`,
    description: `Precios vigentes CNE en estación ${station.m} (${station.d}, ${station.c}, ${station.r})${p93 ? `: Bencina 93 a ${formatCLP(p93)}/L` : ""}${pDi ? `, Diésel a ${formatCLP(pDi)}/L` : ""}. Ver comparativa comunal y ruta en Maps/Waze.`,
    path: `/estacion/${station.id}`,
  });
}

export default async function EstacionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const numId = Number(id);
  const { data: cne, meta } = await getCneDataset();
  const station = Number.isFinite(numId) ? cne.stationsById.get(numId) : undefined;
  if (!station) notFound();

  const comuna = cne.comunasBySlug.get(station.cs);
  const comunaStations = getStationsForComuna(cne, station.cs).filter((s) => s.id !== station.id);

  // Nearby cheaper or lowest alternatives in same comuna (by 93 or diesel)
  const compareFuel: FuelKey = station.p["93"] ? "93" : station.p.diesel ? "diesel" : "95";
  const myPrice = station.p[compareFuel]?.v ?? Infinity;

  const alternatives = comunaStations
    .filter((s) => Boolean(s.p[compareFuel]))
    .sort((a, b) => (a.p[compareFuel]?.v ?? Infinity) - (b.p[compareFuel]?.v ?? Infinity))
    .slice(0, 8);

  const cheaperCount = comunaStations.filter(
    (s) => s.p[compareFuel] && (s.p[compareFuel]!.v < myPrice)
  ).length;

  const availableFuels = ALL_FUELS.filter((fk) => Boolean(station.p[fk]));

  return (
    <>
      <JsonLd data={buildGasStationJsonLd(station)} />

      <section className={styles.pageHeader}>
        <div className="container">
          <Breadcrumbs
            items={[
              { name: "Inicio", path: "/" },
              { name: station.r, path: `/region/${station.rs}` },
              { name: station.c, path: `/comuna/${station.cs}` },
              { name: `${station.m} ${station.d}`, path: `/estacion/${station.id}` },
            ]}
          />
          <span className={styles.kicker}>
            ESTACIÓN CNE #{station.id} · {station.c.toUpperCase()} · {station.r.toUpperCase()}
          </span>
          <h1>
            {station.m} — {station.d}, {station.c}
          </h1>

          <div className="answer-capsule">
            Estación de servicio <strong>{station.m}</strong> ubicada en{" "}
            <strong>
              {station.d}, {station.c} ({station.r})
            </strong>
            . Al <strong>{formatDateES(meta.fetchedAt)}</strong> reporta{" "}
            <strong>{availableFuels.length} combustibles vigentes</strong> ante la CNE
            {station.p["93"] ? (
              <>
                , incluyendo <strong>Bencina 93 a {formatCLP(station.p["93"].v)}/L</strong>
                {comuna?.fuels["93"]
                  ? ` (${formatDeltaCLP(station.p["93"].v - comuna.fuels["93"].avg)}/L respecto del promedio de ${station.c})`
                  : ""}
              </>
            ) : null}
            .{station.ev ? " Cuenta además con punto de carga eléctrica (electrolinera)." : ""}
          </div>

          <div className={styles.actionRow}>
            <a
              href={getGoogleMapsUrl(station)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary"
            >
              Abrir en Google Maps ↗
            </a>
            <a
              href={getWazeUrl(station)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-dark"
            >
              Navegar con Waze ↗
            </a>
            <Link href={`/comuna/${station.cs}`} className="btn btn-outline">
              Ver todas en {station.c} ({comuna?.stationCount ?? 0})
            </Link>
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

        <div className="layout-with-rail section">
          <div>
            <div className="section-header">
              <div>
                <h2>Precios vigentes en esta estación</h2>
                <p className="section-subtitle">
                  Comparación directa de cada combustible frente al promedio de {station.c} y de
                  Chile.
                </p>
              </div>
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Combustible</th>
                    <th className="num">Precio surtidor</th>
                    <th>Atención</th>
                    <th className="num">vs. {station.c}</th>
                    <th className="num">vs. Chile</th>
                    <th>Fecha reporte</th>
                  </tr>
                </thead>
                <tbody>
                  {availableFuels.map((fk) => {
                    const fp = station.p[fk]!;
                    const fm = FUEL_META[fk];
                    const comAvg = comuna?.fuels[fk]?.avg ?? 0;
                    const natAvg = cne.national[fk].avg;
                    const dCom = comAvg > 0 ? fp.v - comAvg : null;
                    const dNat = natAvg > 0 ? fp.v - natAvg : null;

                    return (
                      <tr key={fk}>
                        <td>
                          <Link href={`/combustible/${fk}`}>
                            <strong>{fm.name}</strong>
                          </Link>
                        </td>
                        <td className="num">
                          <strong>
                            {formatCLP(fp.v)} {fm.unit.replace("$", "")}
                          </strong>
                        </td>
                        <td>
                          {fp.as ? (
                            <span className="badge badge-cobalt">Autoservicio</span>
                          ) : (
                            <span className="badge badge-neutral">Atendido</span>
                          )}
                        </td>
                        <td className="num">
                          {dCom != null ? (
                            <span
                              className={
                                dCom < 0
                                  ? styles.deltaGood
                                  : dCom > 15
                                    ? styles.deltaHigh
                                    : styles.deltaFlat
                              }
                            >
                              {formatDeltaCLP(dCom)}
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="num">
                          {dNat != null ? (
                            <span
                              className={
                                dNat < 0
                                  ? styles.deltaGood
                                  : dNat > 15
                                    ? styles.deltaHigh
                                    : styles.deltaFlat
                              }
                            >
                              {formatDeltaCLP(dNat)}
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="mono">{fp.t}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <AdSlot variant="in-content" />

            {alternatives.length > 0 ? (
              <section className="section">
                <div className="section-header">
                  <div>
                    <h2>Alternativas más económicas en {station.c}</h2>
                    <p className="section-subtitle">
                      {cheaperCount > 0
                        ? `Hay ${cheaperCount} estaciones más baratas en ${FUEL_META[compareFuel].shortName} dentro de ${station.c}.`
                        : `Esta estación está entre las opciones más convenientes de ${FUEL_META[compareFuel].shortName} en ${station.c}.`}
                    </p>
                  </div>
                </div>

                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Estación</th>
                        <th>Dirección</th>
                        <th className="num">{FUEL_META[compareFuel].shortName}</th>
                        <th className="num">Diferencia</th>
                      </tr>
                    </thead>
                    <tbody>
                      {alternatives.map((alt) => {
                        const altPrice = alt.p[compareFuel]!.v;
                        const diff = Number.isFinite(myPrice) ? altPrice - myPrice : 0;
                        return (
                          <tr key={alt.id}>
                            <td>
                              <Link href={`/estacion/${alt.id}`}>
                                <strong>{alt.m}</strong>
                              </Link>
                            </td>
                            <td>{alt.d}</td>
                            <td className="num">
                              <strong>{formatCLP(altPrice)}</strong>
                            </td>
                            <td className="num">
                              <span
                                className={
                                  diff < 0
                                    ? styles.deltaGood
                                    : diff > 0
                                      ? styles.deltaHigh
                                      : styles.deltaFlat
                                }
                              >
                                {formatDeltaCLP(diff)}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            ) : null}
          </div>

          <aside className="rail-sticky">
            <AdSlot variant="sidebar" />

            <div className={styles.sideCard}>
              <h3>Ficha de ubicación</h3>
              <p>
                <strong>Marca:</strong> {station.m}
                <br />
                <strong>Dirección:</strong> {station.d}
                <br />
                <strong>Comuna:</strong> {station.c}
                <br />
                <strong>Región:</strong> {station.r}
                <br />
                {station.lat != null && station.lng != null ? (
                  <>
                    <strong>Coordenadas:</strong>{" "}
                    <span className="mono">
                      {station.lat}, {station.lng}
                    </span>
                  </>
                ) : null}
              </p>
              <Link href={`/comuna/${station.cs}`} className="btn btn-outline" style={{ width: "100%" }}>
                Comparar comuna {station.c}
              </Link>
            </div>
          </aside>
        </div>

        <AdSlot variant="pre-footer" />
      </div>
    </>
  );
}
