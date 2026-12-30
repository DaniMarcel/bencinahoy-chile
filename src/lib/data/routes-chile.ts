export interface PresetChileRoute {
  id: string;
  origin: string;
  destination: string;
  label: string;
  distanceKm: number;
  highway: string;
  estimatedHours: string;
  approxTollsClp: number;
}

export const PRESET_CHILE_ROUTES: PresetChileRoute[] = [
  {
    id: "santiago-vina-del-mar",
    origin: "Santiago",
    destination: "Viña del Mar",
    label: "Santiago — Viña del Mar",
    distanceKm: 120,
    highway: "Ruta 68",
    estimatedHours: "1 h 35 min",
    approxTollsClp: 5400,
  },
  {
    id: "santiago-concepcion",
    origin: "Santiago",
    destination: "Concepción",
    label: "Santiago — Concepción",
    distanceKm: 500,
    highway: "Ruta 5 Sur + Ruta del Itata",
    estimatedHours: "5 h 30 min",
    approxTollsClp: 19800,
  },
  {
    id: "santiago-la-serena",
    origin: "Santiago",
    destination: "La Serena",
    label: "Santiago — La Serena",
    distanceKm: 472,
    highway: "Ruta 5 Norte",
    estimatedHours: "5 h 15 min",
    approxTollsClp: 18900,
  },
  {
    id: "santiago-temuco",
    origin: "Santiago",
    destination: "Temuco",
    label: "Santiago — Temuco",
    distanceKm: 678,
    highway: "Ruta 5 Sur",
    estimatedHours: "7 h 20 min",
    approxTollsClp: 24500,
  },
  {
    id: "santiago-puerto-montt",
    origin: "Santiago",
    destination: "Puerto Montt",
    label: "Santiago — Puerto Montt",
    distanceKm: 1025,
    highway: "Ruta 5 Sur",
    estimatedHours: "11 h 00 min",
    approxTollsClp: 36200,
  },
  {
    id: "santiago-rancagua",
    origin: "Santiago",
    destination: "Rancagua",
    label: "Santiago — Rancagua",
    distanceKm: 87,
    highway: "Ruta 5 Sur",
    estimatedHours: "1 h 05 min",
    approxTollsClp: 3900,
  },
  {
    id: "santiago-talca",
    origin: "Santiago",
    destination: "Talca",
    label: "Santiago — Talca",
    distanceKm: 255,
    highway: "Ruta 5 Sur",
    estimatedHours: "2 h 50 min",
    approxTollsClp: 9800,
  },
  {
    id: "concepcion-temuco",
    origin: "Concepción",
    destination: "Temuco",
    label: "Concepción — Temuco",
    distanceKm: 290,
    highway: "Ruta 5 Sur",
    estimatedHours: "3 h 15 min",
    approxTollsClp: 8600,
  },
];
