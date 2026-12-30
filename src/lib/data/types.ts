export type FuelKey = "93" | "95" | "97" | "diesel" | "parafina" | "glp" | "gnc";

export const PRIMARY_FUELS: FuelKey[] = ["93", "95", "97", "diesel", "parafina"];
export const ALL_FUELS: FuelKey[] = ["93", "95", "97", "diesel", "parafina", "glp", "gnc"];

export interface FuelMeta {
  key: FuelKey;
  slug: FuelKey;
  name: string;
  shortName: string;
  unit: string;
  category: string;
  description: string;
}

export const FUEL_META: Record<FuelKey, FuelMeta> = {
  "93": {
    key: "93",
    slug: "93",
    name: "Bencina 93 octanos",
    shortName: "Bencina 93",
    unit: "$/L",
    category: "Gasolina",
    description:
      "Gasolina de 93 octanos: el combustible más usado por automóviles livianos en Chile, regulado por el mecanismo MEPCO cada 3 semanas.",
  },
  "95": {
    key: "95",
    slug: "95",
    name: "Bencina 95 octanos",
    shortName: "Bencina 95",
    unit: "$/L",
    category: "Gasolina",
    description:
      "Gasolina intermedia de 95 octanos recomendada para motores de inyección directa y compresión media.",
  },
  "97": {
    key: "97",
    slug: "97",
    name: "Bencina 97 octanos",
    shortName: "Bencina 97",
    unit: "$/L",
    category: "Gasolina",
    description:
      "Gasolina de alto octanaje (97 octanos) para vehículos turboalimentados y motores de alta relación de compresión.",
  },
  diesel: {
    key: "diesel",
    slug: "diesel",
    name: "Petróleo Diésel",
    shortName: "Diésel",
    unit: "$/L",
    category: "Diésel",
    description:
      "Petróleo diésel para camionetas, SUV, transporte comercial y carga en todo Chile.",
  },
  parafina: {
    key: "parafina",
    slug: "parafina",
    name: "Parafina (Kerosene)",
    shortName: "Parafina",
    unit: "$/L",
    category: "Kerosene",
    description:
      "Kerosene doméstico (parafina) utilizado principalmente para calefacción invernal, con ajustes semanales de ENAP y subsidio FEPP.",
  },
  glp: {
    key: "glp",
    slug: "glp",
    name: "GLP Vehicular",
    shortName: "GLP",
    unit: "$/m³",
    category: "Gas",
    description:
      "Gas Licuado de Petróleo para vehículos convertidos, taxis y flotas urbanas autorizadas.",
  },
  gnc: {
    key: "gnc",
    slug: "gnc",
    name: "GNC Vehicular",
    shortName: "GNC",
    unit: "$/m³",
    category: "Gas",
    description:
      "Gas Natural Comprimido para vehículos habilitados en estaciones autorizadas de Chile.",
  },
};

export interface FuelPrice {
  /** Price in CLP (integer) */
  v: number;
  /** YYYY-MM-DD price update date */
  t: string;
  /** True if lowest reported price is Autoservicio */
  as: boolean;
}

export interface Station {
  id: number;
  /** Brand name (e.g. COPEC, SHELL, ARAMCO) */
  m: string;
  /** Street address */
  d: string;
  /** Region name */
  r: string;
  /** Region slug */
  rs: string;
  /** Comuna name */
  c: string;
  /** Comuna slug */
  cs: string;
  lat: number | null;
  lng: number | null;
  /** Has EV charger */
  ev: boolean;
  /** Map of available fuel prices */
  p: Partial<Record<FuelKey, FuelPrice>>;
}

export interface CneSnapshotFile {
  sourceName: string;
  sourceUrl: string;
  fetchedAt: string;
  stats: {
    totalRaw: number;
    totalActive: number;
    excludedMaintenance: number;
    excludedStaleOrOutlier: number;
    comunas: number;
    regions: number;
    brandsCount: number;
  };
  stations: Station[];
}

export interface FuelSummaryStats {
  fuel: FuelKey;
  count: number;
  avg: number;
  min: number;
  max: number;
  spread: number;
  cheapestStation: Station | null;
}

export interface ComunaSummary {
  name: string;
  slug: string;
  regionName: string;
  regionSlug: string;
  stationCount: number;
  brands: string[];
  fuels: Partial<Record<FuelKey, FuelSummaryStats>>;
}

export interface RegionSummary {
  name: string;
  slug: string;
  stationCount: number;
  comunaCount: number;
  comunaSlugs: string[];
  fuels: Partial<Record<FuelKey, FuelSummaryStats>>;
}

export interface BrandSummary {
  name: string;
  stationCount: number;
  avg93: number | null;
  avgDiesel: number | null;
}

export interface CneDataset {
  stations: Station[];
  stationsById: Map<number, Station>;
  comunas: ComunaSummary[];
  comunasBySlug: Map<string, ComunaSummary>;
  regions: RegionSummary[];
  regionsBySlug: Map<string, RegionSummary>;
  brands: BrandSummary[];
  national: Record<FuelKey, FuelSummaryStats>;
  latestPriceDate: string;
}

export interface SiiBrandSummary {
  marca: string;
  slug: string;
  totalRegistros: number;
  totalModelos: number;
  indexedVehicles: number;
  minYear: number;
  maxYear: number;
  minTasacion: number;
  medianTasacion: number;
  maxTasacion: number;
  minPermiso: number;
  medianPermiso: number;
  maxPermiso: number;
}

export interface SiiVehicle {
  /** Brand slug */
  b: string;
  /** Brand name */
  bn: string;
  /** Código SII */
  c: string;
  /** Año */
  y: number;
  /** Tipo vehículo */
  tp: string;
  /** Modelo */
  m: string;
  /** Versión */
  v: string;
  /** Combustible */
  f: string;
  /** Transmisión */
  tr: string;
  /** Tasación fiscal CLP */
  t: number;
  /** Permiso de circulación CLP */
  p: number;
}

export interface SiiSnapshotFile {
  sourceName: string;
  sourceUrl: string;
  resolucion: string;
  fetchedAt: string;
  anioTributario: number;
  stats: {
    totalRegistrosSii: number;
    totalMarcasSii: number;
    topBrandsIncluded: number;
    indexedVehicles: number;
    yearRange: string;
  };
  brands: SiiBrandSummary[];
  vehicles: SiiVehicle[];
}

export interface DataMeta {
  sourceName: string;
  sourceUrl: string;
  fetchedAt: string;
  isFallback: boolean;
  ttlSeconds: number;
}

export interface DataEnvelope<T> {
  data: T;
  meta: DataMeta;
}
