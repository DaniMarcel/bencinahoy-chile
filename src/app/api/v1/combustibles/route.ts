import { NextRequest, NextResponse } from "next/server";
import {
  getCheapestStationsByFuel,
  getCneDataset,
  getStationsForComuna,
  isFuelKey,
  resolveComunaSlug,
} from "@/lib/data/cne";
import { ALL_FUELS, type FuelKey } from "@/lib/data/types";

export const revalidate = 1800;

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=86400",
};

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(req: NextRequest) {
  const { data: cne, meta } = await getCneDataset();
  const { searchParams } = new URL(req.url);

  const comunaSlug = searchParams.get("comuna")?.trim().toLowerCase() || "";
  const regionSlug = searchParams.get("region")?.trim().toLowerCase() || "";
  const fuelParam = searchParams.get("combustible")?.trim().toLowerCase() || "";
  const limitParam = Math.min(100, Math.max(1, Number(searchParams.get("limit")) || 25));

  const fuel: FuelKey = isFuelKey(fuelParam) ? fuelParam : "93";

  if (comunaSlug) {
    const canonicalSlug = resolveComunaSlug(cne, comunaSlug);
    const comuna = canonicalSlug ? cne.comunasBySlug.get(canonicalSlug) : undefined;
    if (!comuna || !canonicalSlug) {
      return NextResponse.json(
        { error: "Comuna no encontrada", comuna: comunaSlug },
        { status: 404, headers: CORS_HEADERS }
      );
    }
    const stations = getStationsForComuna(cne, canonicalSlug).sort(
      (a, b) => (a.p[fuel]?.v ?? Infinity) - (b.p[fuel]?.v ?? Infinity)
    );
    return NextResponse.json(
      {
        data: { comuna, stations },
        source: meta.sourceName,
        sourceUrl: meta.sourceUrl,
        updatedAt: meta.fetchedAt,
        isFallback: meta.isFallback,
      },
      { headers: CORS_HEADERS }
    );
  }

  if (regionSlug) {
    const region = cne.regionsBySlug.get(regionSlug);
    if (!region) {
      return NextResponse.json(
        { error: "Región no encontrada", region: regionSlug },
        { status: 404, headers: CORS_HEADERS }
      );
    }
    const regionStations = cne.stations.filter((s) => s.rs === regionSlug);
    const cheapest = getCheapestStationsByFuel(regionStations, fuel, limitParam);
    return NextResponse.json(
      {
        data: { region, fuel, cheapestStations: cheapest },
        source: meta.sourceName,
        sourceUrl: meta.sourceUrl,
        updatedAt: meta.fetchedAt,
        isFallback: meta.isFallback,
      },
      { headers: CORS_HEADERS }
    );
  }

  const nationalSummary = Object.fromEntries(
    ALL_FUELS.map((fk) => [
      fk,
      {
        count: cne.national[fk].count,
        avg: cne.national[fk].avg,
        min: cne.national[fk].min,
        max: cne.national[fk].max,
        spread: cne.national[fk].spread,
      },
    ])
  );

  return NextResponse.json(
    {
      data: {
        totalActiveStations: cne.stations.length,
        totalComunas: cne.comunas.length,
        totalRegions: cne.regions.length,
        latestPriceDate: cne.latestPriceDate,
        national: nationalSummary,
        cheapestByFuel: {
          fuel,
          stations: getCheapestStationsByFuel(cne.stations, fuel, limitParam),
        },
      },
      source: meta.sourceName,
      sourceUrl: meta.sourceUrl,
      updatedAt: meta.fetchedAt,
      isFallback: meta.isFallback,
    },
    { headers: CORS_HEADERS }
  );
}
