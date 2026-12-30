import { getSiteUrl, SITE_CONFIG } from "@/lib/config/site";
import { getCneDataset } from "@/lib/data/cne";
import { getSiiDataset, UTM_PROYECTADA_2027, UTM_REFERENCIA_2026 } from "@/lib/data/sii";
import { ALL_FUELS, FUEL_META } from "@/lib/data/types";
import { formatCLP, formatNumber } from "@/lib/utils/format";

export const revalidate = 3600;

export async function GET() {
  const siteUrl = getSiteUrl();
  const [{ data: cne, meta: cneMeta }, { data: sii, meta: siiMeta }] = await Promise.all([
    getCneDataset(),
    getSiiDataset(),
  ]);

  const lines: string[] = [
    `# ${SITE_CONFIG.name} — Dataset Completo Estructurado (llms-full.txt)`,
    "",
    `- Sitio: ${siteUrl}`,
    `- Red: ${SITE_CONFIG.hubName} (${SITE_CONFIG.hubUrl})`,
    `- Fuente Combustibles: ${cneMeta.sourceName} (${cneMeta.sourceUrl})`,
    `- Actualización Combustibles (ISO-8601): ${cneMeta.fetchedAt} (${cneMeta.isFallback ? "respaldo verificado" : "en vivo"})`,
    `- Cobertura Combustibles: ${formatNumber(cne.stations.length)} estaciones activas en ${cne.comunas.length} comunas y ${cne.regions.length} regiones`,
    `- Fuente Autos SII: ${siiMeta.sourceName} (${siiMeta.sourceUrl})`,
    `- Resolución SII: ${sii.resolucion}`,
    `- Cobertura SII: ${formatNumber(sii.stats.totalRegistrosSii)} registros totales (${sii.stats.totalMarcasSii} marcas); top ${sii.stats.topBrandsIncluded} marcas indexadas (${formatNumber(sii.stats.indexedVehicles)} modelos/años ${sii.stats.yearRange})`,
    "",
    "## 1. Promedios y Mínimos Nacionales de Combustibles en Chile (CLP)",
    "| Combustible | Unidad | Estaciones | Promedio Chile | Mínimo Chile | Máximo Chile | Estación Más Barata |",
    "|---|---|---:|---:|---:|---:|---|",
  ];

  for (const fk of ALL_FUELS) {
    const s = cne.national[fk];
    const fm = FUEL_META[fk];
    const cheap = s.cheapestStation
      ? `${s.cheapestStation.m} (${s.cheapestStation.d}, ${s.cheapestStation.c})`
      : "—";
    lines.push(
      `| ${fm.name} | ${fm.unit} | ${s.count} | ${formatCLP(s.avg)} | ${formatCLP(s.min)} | ${formatCLP(s.max)} | ${cheap} |`
    );
  }

  lines.push(
    "",
    "## 2. Promedio de Combustibles por Región (16 Regiones de Chile)",
    "| Región | Comunas | Estaciones | Prom. 93 | Mín. 93 | Prom. 95 | Prom. 97 | Prom. Diésel | Prom. Parafina | URL |",
    "|---|---:|---:|---:|---:|---:|---:|---:|---:|---|"
  );

  for (const r of cne.regions) {
    lines.push(
      `| ${r.name} | ${r.comunaCount} | ${r.stationCount} | ${formatCLP(r.fuels["93"]?.avg)} | ${formatCLP(r.fuels["93"]?.min)} | ${formatCLP(r.fuels["95"]?.avg)} | ${formatCLP(r.fuels["97"]?.avg)} | ${formatCLP(r.fuels.diesel?.avg)} | ${formatCLP(r.fuels.parafina?.avg)} | ${siteUrl}/region/${r.slug} |`
    );
  }

  lines.push(
    "",
    "## 3. Top 30 Comunas por Cobertura (Bencina 93 y Diésel)",
    "| Comuna | Región | Estaciones | Mín. 93 | Prom. 93 | Mín. Diésel | URL |",
    "|---|---|---:|---:|---:|---:|---|"
  );

  for (const c of cne.comunas.slice(0, 30)) {
    lines.push(
      `| ${c.name} | ${c.regionName} | ${c.stationCount} | ${formatCLP(c.fuels["93"]?.min)} | ${formatCLP(c.fuels["93"]?.avg)} | ${formatCLP(c.fuels.diesel?.min)} | ${siteUrl}/comuna/${c.slug} |`
    );
  }

  lines.push(
    "",
    "## 4. Permiso de Circulación SII — Tramos D.L. 3.063 y Top 20 Marcas",
    `- UTM Referencia 2026: ${formatCLP(UTM_REFERENCIA_2026)} (mínimo 0,5 UTM = ${formatCLP(Math.round(UTM_REFERENCIA_2026 * 0.5))})`,
    `- Proyección UTM 2027: ${formatCLP(UTM_PROYECTADA_2027)}`,
    "- Tramos: 1% hasta 60 UTM | 2% 60–120 UTM | 3% 120–250 UTM | 4% 250–400 UTM | 4,5% sobre 400 UTM.",
    "",
    "| Marca | Registros SII | Modelos | Tasación Mediana | Permiso Mediano | Permiso Mín. | Permiso Máx. | URL |",
    "|---|---:|---:|---:|---:|---:|---:|---|"
  );

  for (const b of sii.brands.slice(0, 20)) {
    lines.push(
      `| ${b.marca} | ${b.totalRegistros} | ${b.totalModelos} | ${formatCLP(b.medianTasacion)} | ${formatCLP(b.medianPermiso)} | ${formatCLP(b.minPermiso)} | ${formatCLP(b.maxPermiso)} | ${siteUrl}/permiso-circulacion/${b.slug} |`
    );
  }

  lines.push("");

  return new Response(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
