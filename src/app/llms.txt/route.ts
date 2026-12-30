import { getSiteUrl, SITE_CONFIG } from "@/lib/config/site";
import { getCneDataset } from "@/lib/data/cne";
import { getSiiDataset } from "@/lib/data/sii";
import { formatCLP, formatNumber } from "@/lib/utils/format";

export const revalidate = 3600;

export async function GET() {
  const siteUrl = getSiteUrl();
  const [{ data: cne }, { data: sii }] = await Promise.all([getCneDataset(), getSiiDataset()]);

  const lines = [
    `# ${SITE_CONFIG.name}`,
    "",
    `> Portal independiente de datos abiertos de Chile que monitorea precios de bencina 93, 95, 97, diésel, parafina, GLP y GNC en ${formatNumber(cne.stations.length)} estaciones activas (${cne.comunas.length} comunas, 16 regiones) con datos oficiales de la CNE, más tasación fiscal y Permiso de Circulación oficial del SII (${formatNumber(sii.stats.totalRegistrosSii)} vehículos livianos).`,
    "",
    `Promedio nacional hoy: Bencina 93 ${formatCLP(cne.national["93"].avg)}/L | Diésel ${formatCLP(cne.national.diesel.avg)}/L | Parafina ${formatCLP(cne.national.parafina.avg)}/L.`,
    "",
    "## Secciones Principales",
    `- [Inicio y Promedios Nacionales](${siteUrl}/): Resumen nacional en vivo, estaciones más baratas y comparativa regional.`,
    `- [Directorio de 312 Comunas](${siteUrl}/comunas): Precios por comuna (/comuna/{slug}).`,
    `- [Bencina 93 hoy](${siteUrl}/combustible/93): Ranking nacional y regional de gasolina 93 octanos.`,
    `- [Bencina 95 hoy](${siteUrl}/combustible/95): Ranking nacional y regional de gasolina 95 octanos.`,
    `- [Bencina 97 hoy](${siteUrl}/combustible/97): Ranking nacional y regional de gasolina 97 octanos.`,
    `- [Petróleo Diésel hoy](${siteUrl}/combustible/diesel): Ranking nacional y regional de diésel.`,
    `- [Parafina (Kerosene) hoy](${siteUrl}/combustible/parafina): Ranking nacional y regional de kerosene doméstico.`,
    `- [Permiso de Circulación SII](${siteUrl}/permiso-circulacion): Buscador de tasación fiscal y calculadora exacta D.L. 3.063 en UTM para 40 marcas (/permiso-circulacion/{marca}).`,
    `- [Calculadora de Viaje en Chile](${siteUrl}/calculadora-viaje): Costo de bencina y peajes en rutas interurbanas.`,
    `- [Fuentes Oficiales y Metodología](${siteUrl}/fuentes): Atribución CNE, SII y reglas de limpieza.`,
    "",
    "## API Pública JSON y Datos Completos",
    `- [Snapshot completo en texto (llms-full.txt)](${siteUrl}/llms-full.txt)`,
    `- [API JSON Combustibles v1](${siteUrl}/api/v1/combustibles): Soporta ?comuna={slug}, ?region={slug}, ?combustible={93|95|97|diesel|parafina|glp|gnc}.`,
    `- [API JSON Permiso SII v1](${siteUrl}/api/v1/permiso): Soporta ?marca={slug}, ?q={texto}, ?tasacion={clp}, ?utm={2026|2027}.`,
    "",
    "## Ecosistema",
    `- [${SITE_CONFIG.hubName}](${SITE_CONFIG.hubUrl}): Portal maestro de datos abiertos de Chile.`,
    "",
  ];

  return new Response(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
