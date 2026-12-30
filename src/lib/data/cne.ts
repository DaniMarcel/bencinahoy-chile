import { cache } from "react";
import cneSnapshotRaw from "./snapshots/cne-estaciones.json";
import { fetchWithFallback } from "./fetcher";
import {
  ALL_FUELS,
  type BrandSummary,
  type CneDataset,
  type CneSnapshotFile,
  type ComunaSummary,
  type DataEnvelope,
  type FuelKey,
  type FuelPrice,
  type FuelSummaryStats,
  type RegionSummary,
  type Station,
} from "./types";
import { slugify } from "@/lib/utils/format";

const CNE_STATIONS_URL = "https://api.bencinaenlinea.cl/api/busqueda_estacion_filtro";
const CNE_BRANDS_URL = "https://api.bencinaenlinea.cl/api/marca";
const CNE_REVALIDATE_SECONDS = 1800; // 30 minutes

const cneSnapshot = cneSnapshotRaw as unknown as CneSnapshotFile;

interface RawCneFuel {
  nombre_corto?: string;
  precio?: string | number;
  precio_fecha?: string;
  updated_at?: string;
  tipo_atencion_nombre?: string;
}

interface RawCneStation {
  id?: number | string;
  marca?: number | string;
  direccion?: string;
  latitud?: string | number;
  longitud?: string | number;
  region?: string;
  comuna?: string;
  en_mantenimiento_bandera?: number | string;
  electrolinera_bandera?: number | string;
  combustibles?: RawCneFuel[];
}

interface RawCneBrand {
  id?: number | string;
  nombre?: string;
}

function mapFuelKey(nombreCorto?: string): { key: FuelKey; autoservicio: boolean } | null {
  const code = String(nombreCorto || "").trim().toUpperCase();
  if (code === "93" || code === "A93") return { key: "93", autoservicio: code.startsWith("A") };
  if (code === "95" || code === "A95") return { key: "95", autoservicio: code.startsWith("A") };
  if (code === "97" || code === "A97") return { key: "97", autoservicio: code.startsWith("A") };
  if (code === "DI" || code === "ADI") return { key: "diesel", autoservicio: code.startsWith("A") };
  if (code === "KE" || code === "AKE") return { key: "parafina", autoservicio: code.startsWith("A") };
  if (code === "GLP") return { key: "glp", autoservicio: false };
  if (code === "GNC") return { key: "gnc", autoservicio: false };
  return null;
}

function computeFuelStats(stations: Station[], fuel: FuelKey): FuelSummaryStats {
  let sum = 0;
  let count = 0;
  let min = Infinity;
  let max = -Infinity;
  let cheapestStation: Station | null = null;

  for (const s of stations) {
    const fp = s.p[fuel];
    if (!fp) continue;
    count++;
    sum += fp.v;
    if (fp.v < min) {
      min = fp.v;
      cheapestStation = s;
    }
    if (fp.v > max) {
      max = fp.v;
    }
  }

  if (count === 0) {
    return {
      fuel,
      count: 0,
      avg: 0,
      min: 0,
      max: 0,
      spread: 0,
      cheapestStation: null,
    };
  }

  return {
    fuel,
    count,
    avg: Math.round(sum / count),
    min,
    max,
    spread: max - min,
    cheapestStation,
  };
}

function buildDataset(stations: Station[]): CneDataset {
  const stationsById = new Map<number, Station>();
  const comunaGroups = new Map<string, Station[]>();
  const regionGroups = new Map<string, Station[]>();
  const brandGroups = new Map<string, Station[]>();
  let latestPriceDate = "";

  for (const s of stations) {
    stationsById.set(s.id, s);

    const cList = comunaGroups.get(s.cs);
    if (cList) cList.push(s);
    else comunaGroups.set(s.cs, [s]);

    const rList = regionGroups.get(s.rs);
    if (rList) rList.push(s);
    else regionGroups.set(s.rs, [s]);

    const bList = brandGroups.get(s.m);
    if (bList) bList.push(s);
    else brandGroups.set(s.m, [s]);

    for (const fp of Object.values(s.p)) {
      if (fp && fp.t > latestPriceDate) {
        latestPriceDate = fp.t;
      }
    }
  }

  const national = {} as Record<FuelKey, FuelSummaryStats>;
  for (const fuel of ALL_FUELS) {
    national[fuel] = computeFuelStats(stations, fuel);
  }

  const comunas: ComunaSummary[] = [];
  const comunasBySlug = new Map<string, ComunaSummary>();

  for (const [cs, list] of comunaGroups.entries()) {
    const sample = list[0];
    const fuels: Partial<Record<FuelKey, FuelSummaryStats>> = {};
    for (const fuel of ALL_FUELS) {
      const stats = computeFuelStats(list, fuel);
      if (stats.count > 0) fuels[fuel] = stats;
    }
    const brandSet = new Set(list.map((x) => x.m));
    const summary: ComunaSummary = {
      name: sample.c,
      slug: cs,
      regionName: sample.r,
      regionSlug: sample.rs,
      stationCount: list.length,
      brands: [...brandSet].sort(),
      fuels,
    };
    comunas.push(summary);
    comunasBySlug.set(cs, summary);
  }

  comunas.sort((a, b) => b.stationCount - a.stationCount || a.name.localeCompare(b.name, "es-CL"));

  const regions: RegionSummary[] = [];
  const regionsBySlug = new Map<string, RegionSummary>();

  for (const [rs, list] of regionGroups.entries()) {
    const sample = list[0];
    const fuels: Partial<Record<FuelKey, FuelSummaryStats>> = {};
    for (const fuel of ALL_FUELS) {
      const stats = computeFuelStats(list, fuel);
      if (stats.count > 0) fuels[fuel] = stats;
    }
    const comunaSlugSet = new Set(list.map((x) => x.cs));
    const comunaSlugs = [...comunaSlugSet].sort((a, b) => {
      const ca = comunasBySlug.get(a);
      const cb = comunasBySlug.get(b);
      return (cb?.stationCount ?? 0) - (ca?.stationCount ?? 0);
    });
    const summary: RegionSummary = {
      name: sample.r,
      slug: rs,
      stationCount: list.length,
      comunaCount: comunaSlugSet.size,
      comunaSlugs,
      fuels,
    };
    regions.push(summary);
    regionsBySlug.set(rs, summary);
  }

  regions.sort((a, b) => b.stationCount - a.stationCount || a.name.localeCompare(b.name, "es-CL"));

  const brands: BrandSummary[] = [];
  for (const [name, list] of brandGroups.entries()) {
    const s93 = computeFuelStats(list, "93");
    const sDi = computeFuelStats(list, "diesel");
    brands.push({
      name,
      stationCount: list.length,
      avg93: s93.count > 0 ? s93.avg : null,
      avgDiesel: sDi.count > 0 ? sDi.avg : null,
    });
  }
  brands.sort((a, b) => b.stationCount - a.stationCount);

  return {
    stations,
    stationsById,
    comunas,
    comunasBySlug,
    regions,
    regionsBySlug,
    brands,
    national,
    latestPriceDate: latestPriceDate || cneSnapshot.fetchedAt.slice(0, 10),
  };
}

function normalizeLiveStations(
  rawStations: RawCneStation[],
  brandMap: Map<number, string>
): Station[] | null {
  if (!Array.isArray(rawStations) || rawStations.length < 1000) return null;

  const nowMs = Date.now();
  const maxAgeMs = 30 * 24 * 60 * 60 * 1000;
  const clean: Station[] = [];

  for (const s of rawStations) {
    if (!s || s.id == null) continue;
    if (Number(s.en_mantenimiento_bandera) === 1) continue;

    const regionName = String(s.region || "").trim();
    const comunaName = String(s.comuna || "").trim();
    if (!regionName || !comunaName) continue;

    const prices: Partial<Record<FuelKey, FuelPrice>> = {};
    const fuels = Array.isArray(s.combustibles) ? s.combustibles : [];

    for (const c of fuels) {
      const mapped = mapFuelKey(c.nombre_corto);
      if (!mapped) continue;
      const priceNum = Math.round(Number(c.precio));
      if (!Number.isFinite(priceNum) || priceNum < 400 || priceNum > 4000) continue;

      const rawDate = String(c.precio_fecha || c.updated_at || "").trim();
      const parsedDate = rawDate ? new Date(rawDate.replace(" ", "T") + "-03:00") : null;
      if (parsedDate && !Number.isNaN(parsedDate.getTime())) {
        if (nowMs - parsedDate.getTime() > maxAgeMs) continue;
      }

      const dateStr = rawDate ? rawDate.slice(0, 10) : new Date(nowMs).toISOString().slice(0, 10);
      const isAuto =
        mapped.autoservicio ||
        String(c.tipo_atencion_nombre || "").toLowerCase().includes("auto");

      const existing = prices[mapped.key];
      if (!existing || priceNum < existing.v) {
        prices[mapped.key] = { v: priceNum, t: dateStr, as: isAuto };
      }
    }

    if (Object.keys(prices).length === 0) continue;

    const brandName =
      brandMap.get(Number(s.marca)) ||
      (typeof s.marca === "string" && isNaN(Number(s.marca)) ? s.marca.trim() : "Sin Bandera");

    const lat = Number(s.latitud);
    const lng = Number(s.longitud);

    clean.push({
      id: Number(s.id),
      m: brandName,
      d: String(s.direccion || "").trim(),
      r: regionName,
      rs: slugify(regionName),
      c: comunaName,
      cs: slugify(comunaName),
      lat: Number.isFinite(lat) ? Number(lat.toFixed(5)) : null,
      lng: Number.isFinite(lng) ? Number(lng.toFixed(5)) : null,
      ev: Number(s.electrolinera_bandera) === 1,
      p: prices,
    });
  }

  return clean.length >= 1000 ? clean : null;
}

async function fetchBrandMap(): Promise<Map<number, string>> {
  const map = new Map<number, string>();
  try {
    const res = await fetch(CNE_BRANDS_URL, {
      headers: { Accept: "application/json", "User-Agent": "BencinaHoyChile/1.0" },
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return map;
    const payload = (await res.json()) as { data?: RawCneBrand[] } | RawCneBrand[];
    const list = Array.isArray(payload) ? payload : payload?.data;
    if (Array.isArray(list)) {
      for (const b of list) {
        if (b && b.id != null && b.nombre) {
          map.set(Number(b.id), String(b.nombre).trim());
        }
      }
    }
  } catch {
    // Non-fatal: fallback snapshot or brand IDs will be used
  }
  return map;
}

let cneMemCache: { envelope: DataEnvelope<CneDataset>; expiresAt: number } | null = null;
let cneInflight: Promise<DataEnvelope<CneDataset>> | null = null;

/**
 * Loads live CNE station data with 30-min ISR revalidation, in-memory TTL cache
 * (preventing repeated 5MB downloads during build and avoiding Next.js 2MB fetch cache warnings),
 * and automatic fallback to the verified bundled snapshot.
 */
export const getCneDataset = cache(async (): Promise<DataEnvelope<CneDataset>> => {
  const now = Date.now();
  if (cneMemCache && now < cneMemCache.expiresAt) {
    return cneMemCache.envelope;
  }

  if (cneInflight) {
    return cneInflight;
  }

  cneInflight = (async () => {
    try {
      const brandMap = await fetchBrandMap();

      const envelope = await fetchWithFallback<
        { data?: RawCneStation[] } | RawCneStation[],
        Station[]
      >({
        url: CNE_STATIONS_URL,
        sourceName: "Comisión Nacional de Energía (CNE) — Bencina en Línea",
        sourceUrl: CNE_STATIONS_URL,
        ttlSeconds: CNE_REVALIDATE_SECONDS,
        timeoutMs: 6000,
        retries: 1,
        skipDataCache: true,
        parseAndValidate: (raw) => {
          const list = Array.isArray(raw) ? raw : raw?.data;
          if (!Array.isArray(list)) return null;
          return normalizeLiveStations(list, brandMap);
        },
        fallback: () => ({
          data: cneSnapshot.stations,
          fetchedAt: cneSnapshot.fetchedAt,
        }),
      });

      const result: DataEnvelope<CneDataset> = {
        data: buildDataset(envelope.data),
        meta: envelope.meta,
      };

      cneMemCache = {
        envelope: result,
        expiresAt: Date.now() + CNE_REVALIDATE_SECONDS * 1000,
      };
      return result;
    } finally {
      cneInflight = null;
    }
  })();

  return cneInflight;
});

/** Static snapshot helper for generateStaticParams & sitemap without triggering network calls */
export function getSnapshotCneDataset(): CneDataset {
  return buildDataset(cneSnapshot.stations);
}

const COMUNA_SLUG_ALIASES: Record<string, string> = {
  santiago: "santiago-centro",
  coyhaique: "coihaique",
  "puerto-natales": "natales",
  "la-calera": "calera",
  "til-til": "tiltil",
  "llay-llay": "llaillay",
};

export function resolveComunaSlug(dataset: CneDataset, slug: string): string | null {
  const clean = slug.trim().toLowerCase();
  if (dataset.comunasBySlug.has(clean)) return clean;
  const aliased = COMUNA_SLUG_ALIASES[clean];
  if (aliased && dataset.comunasBySlug.has(aliased)) return aliased;
  return null;
}

export function getStationsForComuna(dataset: CneDataset, comunaSlug: string): Station[] {
  return dataset.stations.filter((s) => s.cs === comunaSlug);
}

export function getCheapestStationsByFuel(
  stations: Station[],
  fuel: FuelKey,
  limit = 25
): Station[] {
  return stations
    .filter((s) => Boolean(s.p[fuel]))
    .sort((a, b) => (a.p[fuel]?.v ?? Infinity) - (b.p[fuel]?.v ?? Infinity))
    .slice(0, limit);
}

export function getGoogleMapsUrl(station: Station): string {
  if (station.lat != null && station.lng != null) {
    return `https://www.google.com/maps/search/?api=1&query=${station.lat},${station.lng}`;
  }
  const q = encodeURIComponent(`${station.m} ${station.d}, ${station.c}, Chile`);
  return `https://www.google.com/maps/search/?api=1&query=${q}`;
}

export function getWazeUrl(station: Station): string {
  if (station.lat != null && station.lng != null) {
    return `https://waze.com/ul?ll=${station.lat},${station.lng}&navigate=yes`;
  }
  const q = encodeURIComponent(`${station.d}, ${station.c}, Chile`);
  return `https://waze.com/ul?q=${q}&navigate=yes`;
}

export function isFuelKey(value: string): value is FuelKey {
  return ALL_FUELS.includes(value as FuelKey);
}
