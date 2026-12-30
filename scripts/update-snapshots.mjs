#!/usr/bin/env node
/**
 * Updates verified static JSON snapshots from official Chilean public data sources:
 * 1. CNE Bencina en Línea (https://api.bencinaenlinea.cl/api/busqueda_estacion_filtro & /api/marca)
 * 2. SII Tasación Fiscal de Vehículos Livianos 2026 (https://www.sii.cl/servicios_online/tasacion_fiscal_vehiculos/liv2026.xlsx)
 *
 * Uses atomic writes and strict schema guards so existing snapshots are never corrupted on upstream failure.
 */

import dns from "node:dns";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import XLSX from "xlsx";

dns.setDefaultResultOrder("ipv4first");

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SNAPSHOT_DIR = path.join(ROOT, "src/lib/data/snapshots");

const CNE_STATIONS_URL = "https://api.bencinaenlinea.cl/api/busqueda_estacion_filtro";
const CNE_BRANDS_URL = "https://api.bencinaenlinea.cl/api/marca";
const SII_XLSX_URL = "https://www.sii.cl/servicios_online/tasacion_fiscal_vehiculos/liv2026.xlsx";

const PRIORITY_CHILE_BRANDS = [
  "TOYOTA",
  "CHEVROLET",
  "HYUNDAI",
  "SUZUKI",
  "KIA",
  "NISSAN",
  "PEUGEOT",
  "MAZDA",
  "VOLKSWAGEN",
  "FORD",
  "CHERY",
  "MG",
  "MITSUBISHI",
  "SUBARU",
  "CITROEN",
  "HONDA",
  "RENAULT",
  "CHANGAN",
  "GREAT WALL",
  "HAVAL",
  "JEEP",
  "MAXUS",
  "RAM",
  "JAC",
  "FIAT",
  "OPEL",
  "BMW",
  "MERCEDES BENZ",
  "AUDI",
  "VOLVO",
  "SSANGYONG",
  "GEELY",
  "BYD",
  "GWM",
  "SKODA",
  "SEAT",
  "DODGE",
  "JETOUR",
  "OMODA",
  "DONGFENG",
];

function slugify(input) {
  return String(input || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function mapFuelKey(nombreCorto) {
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

function atomicWriteJson(targetPath, data) {
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  const tmpPath = `${targetPath}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data), "utf8");
  fs.renameSync(tmpPath, targetPath);
}

async function fetchJsonWithRetry(url, timeoutMs = 15000) {
  let lastErr;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { Accept: "application/json", "User-Agent": "BencinaHoyChile/1.0" },
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      return await res.json();
    } catch (err) {
      lastErr = err;
      if (attempt === 0) await new Promise((r) => setTimeout(r, 600));
    }
  }
  throw lastErr;
}

async function updateCneSnapshot() {
  console.log("[CNE] Fetching live stations and brands from api.bencinaenlinea.cl...");
  const [stationsPayload, brandsPayload] = await Promise.all([
    fetchJsonWithRetry(CNE_STATIONS_URL, 20000),
    fetchJsonWithRetry(CNE_BRANDS_URL, 15000),
  ]);

  const rawStations = Array.isArray(stationsPayload) ? stationsPayload : stationsPayload?.data;
  const rawBrands = Array.isArray(brandsPayload) ? brandsPayload : brandsPayload?.data;

  if (!Array.isArray(rawStations) || rawStations.length < 1000) {
    throw new Error(`Invalid CNE stations payload (length=${rawStations?.length ?? 0})`);
  }
  if (!Array.isArray(rawBrands) || rawBrands.length < 20) {
    throw new Error(`Invalid CNE brands payload (length=${rawBrands?.length ?? 0})`);
  }

  const brandMap = new Map();
  for (const b of rawBrands) {
    if (b && b.id != null && b.nombre) {
      brandMap.set(Number(b.id), String(b.nombre).trim());
    }
  }

  const nowMs = Date.now();
  const maxAgeMs = 30 * 24 * 60 * 60 * 1000; // 30 days
  let excludedMaint = 0;
  let excludedStaleOrOutlier = 0;

  const cleanStations = [];
  for (const s of rawStations) {
    if (!s || s.id == null) continue;
    if (Number(s.en_mantenimiento_bandera) === 1) {
      excludedMaint++;
      continue;
    }

    const regionName = String(s.region || "").trim();
    const comunaName = String(s.comuna || "").trim();
    if (!regionName || !comunaName) continue;

    const prices = {};
    const fuels = Array.isArray(s.combustibles) ? s.combustibles : [];

    for (const c of fuels) {
      const mapped = mapFuelKey(c.nombre_corto);
      if (!mapped) continue;

      const priceNum = Math.round(Number(c.precio));
      if (!Number.isFinite(priceNum) || priceNum < 400 || priceNum > 4000) {
        excludedStaleOrOutlier++;
        continue;
      }

      const rawDate = String(c.precio_fecha || c.updated_at || "").trim();
      const parsedDate = rawDate ? new Date(rawDate.replace(" ", "T") + "-03:00") : null;
      if (parsedDate && !Number.isNaN(parsedDate.getTime())) {
        if (nowMs - parsedDate.getTime() > maxAgeMs) {
          excludedStaleOrOutlier++;
          continue;
        }
      }

      const dateStr = rawDate ? rawDate.slice(0, 10) : new Date(nowMs).toISOString().slice(0, 10);
      const isAuto =
        mapped.autoservicio ||
        String(c.tipo_atencion_nombre || "").toLowerCase().includes("auto");

      const existing = prices[mapped.key];
      if (!existing || priceNum < existing.v) {
        prices[mapped.key] = {
          v: priceNum,
          t: dateStr,
          as: isAuto,
        };
      }
    }

    if (Object.keys(prices).length === 0) continue;

    const brandName =
      brandMap.get(Number(s.marca)) ||
      (typeof s.marca === "string" ? s.marca.trim() : "Sin Bandera");

    const lat = Number(s.latitud);
    const lng = Number(s.longitud);

    cleanStations.push({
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

  if (cleanStations.length < 1000) {
    throw new Error(`Too few valid CNE stations after cleaning: ${cleanStations.length}`);
  }

  const uniqueComunas = new Set(cleanStations.map((s) => s.cs)).size;
  const uniqueRegions = new Set(cleanStations.map((s) => s.rs)).size;

  const snapshot = {
    sourceName: "Comisión Nacional de Energía (CNE) — Bencina en Línea",
    sourceUrl: "https://api.bencinaenlinea.cl/api/busqueda_estacion_filtro",
    fetchedAt: new Date(nowMs).toISOString(),
    stats: {
      totalRaw: rawStations.length,
      totalActive: cleanStations.length,
      excludedMaintenance: excludedMaint,
      excludedStaleOrOutlier,
      comunas: uniqueComunas,
      regions: uniqueRegions,
      brandsCount: brandMap.size,
    },
    stations: cleanStations,
  };

  const outPath = path.join(SNAPSHOT_DIR, "cne-estaciones.json");
  atomicWriteJson(outPath, snapshot);
  const sizeKb = (fs.statSync(outPath).size / 1024).toFixed(1);
  console.log(
    `[CNE] Saved ${cleanStations.length} stations across ${uniqueComunas} comunas & ${uniqueRegions} regions (${sizeKb} KB).`
  );
}

function median(sortedNums) {
  if (!sortedNums.length) return 0;
  const mid = Math.floor(sortedNums.length / 2);
  if (sortedNums.length % 2 === 0) {
    return Math.round((sortedNums[mid - 1] + sortedNums[mid]) / 2);
  }
  return Math.round(sortedNums[mid]);
}

function normalizeBrandName(raw) {
  return String(raw || "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, " ");
}

async function updateSiiSnapshot() {
  console.log("[SII] Downloading liv2026.xlsx from sii.cl...");
  const res = await fetch(SII_XLSX_URL, {
    headers: { "User-Agent": "BencinaHoyChile/1.0" },
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} downloading ${SII_XLSX_URL}`);
  const buffer = Buffer.from(await res.arrayBuffer());
  console.log(`[SII] Downloaded ${(buffer.length / (1024 * 1024)).toFixed(2)} MB. Parsing Excel...`);

  const wb = XLSX.read(buffer, { type: "buffer" });
  const sheetName = wb.SheetNames[0];
  const sheet = wb.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 });

  // Locate header row dynamically
  let headerIdx = -1;
  let resolucion = "Resolución Exenta SII Tasación Fiscal de Vehículos Livianos 2026";
  for (let i = 0; i < Math.min(25, rows.length); i++) {
    const r = rows[i];
    if (!Array.isArray(r)) continue;
    const firstCell = String(r[0] || "").trim();
    if (firstCell.toUpperCase().includes("RESOLUCIÓN") || firstCell.toUpperCase().includes("RESOLUCION")) {
      resolucion = firstCell;
    }
    if (firstCell === "Código SII" || firstCell.toLowerCase().includes("código sii")) {
      headerIdx = i;
      break;
    }
  }
  if (headerIdx === -1) {
    throw new Error("Could not locate 'Código SII' header row in liv2026.xlsx");
  }

  const header = rows[headerIdx].map((h) => String(h || "").trim());
  const col = (namePart) =>
    header.findIndex((h) => h.toLowerCase().includes(namePart.toLowerCase()));

  const idxCodigo = col("Código SII");
  const idxAnio = col("Año");
  const idxTipo = col("Tipo");
  const idxMarca = col("Marca");
  const idxModelo = col("Modelo");
  const idxVersion = col("Versión");
  const idxCombustible = col("Combustible");
  const idxTransmision = col("Transmisión");
  const idxTasacion = col("Tasación");
  const idxPermiso = col("Permiso");

  const brandBuckets = new Map();
  let totalRegistros = 0;

  for (let i = headerIdx + 1; i < rows.length; i++) {
    const r = rows[i];
    if (!Array.isArray(r) || r.length < 10) continue;
    const marca = normalizeBrandName(r[idxMarca]);
    const modelo = String(r[idxModelo] || "").trim();
    const anio = Number(r[idxAnio]);
    const tasacion = Math.round(Number(r[idxTasacion]));
    const permiso = Math.round(Number(r[idxPermiso]));

    if (!marca || !modelo || !Number.isFinite(anio) || !Number.isFinite(tasacion) || !Number.isFinite(permiso)) {
      continue;
    }
    if (tasacion <= 0 || permiso <= 0) continue;

    totalRegistros++;

    let bucket = brandBuckets.get(marca);
    if (!bucket) {
      bucket = {
        marca,
        slug: slugify(marca),
        count: 0,
        modelsSet: new Set(),
        minYear: anio,
        maxYear: anio,
        tasaciones: [],
        permisos: [],
        // Map modelName -> year -> list of candidates (for 2015-2026)
        byModelYear: new Map(),
      };
      brandBuckets.set(marca, bucket);
    }

    bucket.count++;
    bucket.modelsSet.add(modelo.toUpperCase());
    if (anio < bucket.minYear) bucket.minYear = anio;
    if (anio > bucket.maxYear) bucket.maxYear = anio;
    bucket.tasaciones.push(tasacion);
    bucket.permisos.push(permiso);

    if (anio >= 2015 && anio <= 2026) {
      const mKey = modelo.toUpperCase();
      let modelMap = bucket.byModelYear.get(mKey);
      if (!modelMap) {
        modelMap = { modelo, totalRows: 0, years: new Map() };
        bucket.byModelYear.set(mKey, modelMap);
      }
      modelMap.totalRows++;
      const existing = modelMap.years.get(anio);
      const entry = {
        c: String(r[idxCodigo] || "").trim(),
        y: anio,
        tp: String(r[idxTipo] || "").trim(),
        m: modelo,
        v: String(r[idxVersion] || "").trim().slice(0, 48),
        f: String(r[idxCombustible] || "").trim(),
        tr: String(r[idxTransmision] || "").trim(),
        t: tasacion,
        p: permiso,
      };
      // Prefer the entry version / lower-median trim per model-year to keep index crisp & representative
      if (!existing) {
        modelMap.years.set(anio, [entry]);
      } else if (existing.length < 3) {
        existing.push(entry);
      }
    }
  }

  // Select Top 40 brands: priority Chilean brands that exist in SII, filled up to 40 by row count
  const selectedNames = [];
  const selectedSet = new Set();

  for (const name of PRIORITY_CHILE_BRANDS) {
    // Match exact or hyphenated (e.g., MERCEDES BENZ vs MERCEDES-BENZ, CITROEN)
    let matchedKey = null;
    if (brandBuckets.has(name)) {
      matchedKey = name;
    } else {
      const targetSlug = slugify(name);
      for (const k of brandBuckets.keys()) {
        if (slugify(k) === targetSlug) {
          matchedKey = k;
          break;
        }
      }
    }
    if (matchedKey && !selectedSet.has(matchedKey)) {
      selectedSet.add(matchedKey);
      selectedNames.push(matchedKey);
    }
  }

  const remainingSorted = [...brandBuckets.values()]
    .filter((b) => !selectedSet.has(b.marca))
    .sort((a, b) => b.count - a.count);

  for (const b of remainingSorted) {
    if (selectedNames.length >= 40) break;
    selectedSet.add(b.marca);
    selectedNames.push(b.marca);
  }

  const brands = [];
  const vehicles = [];

  for (const brandKey of selectedNames) {
    const b = brandBuckets.get(brandKey);
    b.tasaciones.sort((x, y) => x - y);
    b.permisos.sort((x, y) => x - y);

    // Pick top 18 most represented models (by row count across 2015-2026) for this brand
    const topModels = [...b.byModelYear.values()]
      .sort((x, y) => y.totalRows - x.totalRows)
      .slice(0, 18);

    let indexedForBrand = 0;
    for (const modelObj of topModels) {
      const yearsSorted = [...modelObj.years.keys()].sort((a, b) => b - a);
      for (const yr of yearsSorted) {
        const candidates = modelObj.years.get(yr);
        // Sort candidates by tasacion and pick the median/representative trim
        candidates.sort((a, b) => a.t - b.t);
        const pick = candidates[Math.floor(candidates.length / 2)];
        vehicles.push({
          b: b.slug,
          bn: b.marca,
          ...pick,
        });
        indexedForBrand++;
      }
    }

    brands.push({
      marca: b.marca,
      slug: b.slug,
      totalRegistros: b.count,
      totalModelos: b.modelsSet.size,
      indexedVehicles: indexedForBrand,
      minYear: b.minYear,
      maxYear: b.maxYear,
      minTasacion: b.tasaciones[0],
      medianTasacion: median(b.tasaciones),
      maxTasacion: b.tasaciones[b.tasaciones.length - 1],
      minPermiso: b.permisos[0],
      medianPermiso: median(b.permisos),
      maxPermiso: b.permisos[b.permisos.length - 1],
    });
  }

  if (brands.length < 40 || vehicles.length < 1500) {
    throw new Error(`Invalid SII snapshot output: brands=${brands.length}, vehicles=${vehicles.length}`);
  }

  const snapshot = {
    sourceName: "Servicio de Impuestos Internos (SII) — Tasación Fiscal de Vehículos Livianos 2026",
    sourceUrl: SII_XLSX_URL,
    resolucion,
    fetchedAt: new Date().toISOString(),
    anioTributario: 2026,
    stats: {
      totalRegistrosSii: totalRegistros,
      totalMarcasSii: brandBuckets.size,
      topBrandsIncluded: brands.length,
      indexedVehicles: vehicles.length,
      yearRange: "2015-2026",
    },
    brands,
    vehicles,
  };

  const outPath = path.join(SNAPSHOT_DIR, "sii-vehiculos.json");
  atomicWriteJson(outPath, snapshot);
  const sizeKb = (fs.statSync(outPath).size / 1024).toFixed(1);
  console.log(
    `[SII] Parsed ${totalRegistros} SII rows across ${brandBuckets.size} brands -> indexed ${brands.length} top brands & ${vehicles.length} representative vehicles (${sizeKb} KB).`
  );
}

async function main() {
  await updateCneSnapshot();
  await updateSiiSnapshot();
  console.log("[DONE] All snapshots updated cleanly.");
}

main().catch((err) => {
  console.error("[ERROR] Snapshot update failed:", err);
  process.exit(1);
});
