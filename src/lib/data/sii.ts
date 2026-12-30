import { cache } from "react";
import siiSnapshotRaw from "./snapshots/sii-vehiculos.json";
import type { DataEnvelope, SiiBrandSummary, SiiSnapshotFile, SiiVehicle } from "./types";

export {
  calculatePermisoCirculacion,
  UTM_PROYECTADA_2027,
  UTM_REFERENCIA_2026,
  type PermisoCalculationResult,
  type PermisoTramoBreakdown,
} from "./permiso-calc";

const siiSnapshot = siiSnapshotRaw as unknown as SiiSnapshotFile;

export const getSiiDataset = cache(async (): Promise<DataEnvelope<SiiSnapshotFile>> => {
  return {
    data: siiSnapshot,
    meta: {
      sourceName: siiSnapshot.sourceName,
      sourceUrl: siiSnapshot.sourceUrl,
      fetchedAt: siiSnapshot.fetchedAt,
      isFallback: false,
      ttlSeconds: 86400,
    },
  };
});

export function getSiiSnapshotSync(): SiiSnapshotFile {
  return siiSnapshot;
}

export function getSiiBrandBySlug(slug: string): SiiBrandSummary | undefined {
  return siiSnapshot.brands.find((b) => b.slug === slug);
}

export function getSiiVehiclesByBrand(brandSlug: string): SiiVehicle[] {
  return siiSnapshot.vehicles
    .filter((v) => v.b === brandSlug)
    .sort((a, b) => a.m.localeCompare(b.m, "es-CL") || b.y - a.y);
}
