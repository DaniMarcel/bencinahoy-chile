import { NextRequest, NextResponse } from "next/server";
import {
  calculatePermisoCirculacion,
  getSiiDataset,
  UTM_PROYECTADA_2027,
  UTM_REFERENCIA_2026,
} from "@/lib/data/sii";

export const revalidate = 86400;

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
};

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(req: NextRequest) {
  const { data: sii, meta } = await getSiiDataset();
  const { searchParams } = new URL(req.url);

  const tasacionParam = searchParams.get("tasacion");
  const utmParam = searchParams.get("utm") === "2027" ? UTM_PROYECTADA_2027 : UTM_REFERENCIA_2026;

  if (tasacionParam) {
    const tasacion = Number(tasacionParam.replace(/[^\d]/g, ""));
    if (!Number.isFinite(tasacion) || tasacion <= 0) {
      return NextResponse.json(
        { error: "Parámetro tasacion inválido (debe ser número positivo en CLP)" },
        { status: 400, headers: CORS_HEADERS }
      );
    }
    return NextResponse.json(
      {
        data: calculatePermisoCirculacion(tasacion, utmParam),
        source: meta.sourceName,
        sourceUrl: meta.sourceUrl,
        updatedAt: meta.fetchedAt,
      },
      { headers: CORS_HEADERS }
    );
  }

  const marcaSlug = searchParams.get("marca")?.trim().toLowerCase() || "";
  const query = searchParams.get("q")?.trim().toLowerCase() || "";
  const anio = searchParams.get("anio")?.trim() || "";
  const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit")) || 50));

  if (marcaSlug || query || anio) {
    const matches = sii.vehicles
      .filter((v) => {
        if (marcaSlug && v.b !== marcaSlug) return false;
        if (anio && String(v.y) !== anio) return false;
        if (query) {
          const hay = `${v.bn} ${v.m} ${v.v} ${v.c} ${v.y}`.toLowerCase();
          if (!hay.includes(query)) return false;
        }
        return true;
      })
      .slice(0, limit);

    return NextResponse.json(
      {
        data: {
          count: matches.length,
          vehicles: matches,
        },
        source: meta.sourceName,
        sourceUrl: meta.sourceUrl,
        updatedAt: meta.fetchedAt,
      },
      { headers: CORS_HEADERS }
    );
  }

  return NextResponse.json(
    {
      data: {
        resolucion: sii.resolucion,
        stats: sii.stats,
        utmReferencia2026: UTM_REFERENCIA_2026,
        utmProyectada2027: UTM_PROYECTADA_2027,
        brands: sii.brands,
      },
      source: meta.sourceName,
      sourceUrl: meta.sourceUrl,
      updatedAt: meta.fetchedAt,
    },
    { headers: CORS_HEADERS }
  );
}
