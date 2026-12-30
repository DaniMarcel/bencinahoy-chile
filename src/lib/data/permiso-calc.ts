/** Official UTM values for Permiso de Circulación progressive brackets (D.L. 3.063) */
export const UTM_REFERENCIA_2026 = 69751; // UTM Enero 2026 (exact match to SII liv2026.xlsx)
export const UTM_PROYECTADA_2027 = 72802; // UTM Diciembre 2026 / referencia inicio 2027

export interface PermisoTramoBreakdown {
  label: string;
  ratePct: number;
  baseClp: number;
  taxClp: number;
}

export interface PermisoCalculationResult {
  tasacion: number;
  utmValue: number;
  permisoTotal: number;
  cuotaPrimera: number;
  cuotaSegunda: number;
  appliedFloor: boolean;
  effectiveRatePct: number;
  tramos: PermisoTramoBreakdown[];
}

/**
 * Exact progressive Permiso de Circulación formula under D.L. 3.063 (Ley de Rentas Municipales):
 * - Up to 60 UTM: 1.0%
 * - 60 to 120 UTM: 2.0%
 * - 120 to 250 UTM: 3.0%
 * - 250 to 400 UTM: 4.0%
 * - Over 400 UTM: 4.5%
 * Minimum statutory floor for conventional light vehicles: 0.5 UTM.
 */
export function calculatePermisoCirculacion(
  tasacionClp: number,
  utmValue: number = UTM_REFERENCIA_2026
): PermisoCalculationResult {
  const safeTasacion = Math.max(0, Math.round(tasacionClp));
  const minFloor = Math.round(utmValue * 0.5);

  const bracketDefs = [
    { label: "Hasta 60 UTM", minUtm: 0, maxUtm: 60, rate: 0.01 },
    { label: "Sobre 60 y hasta 120 UTM", minUtm: 60, maxUtm: 120, rate: 0.02 },
    { label: "Sobre 120 y hasta 250 UTM", minUtm: 120, maxUtm: 250, rate: 0.03 },
    { label: "Sobre 250 y hasta 400 UTM", minUtm: 250, maxUtm: 400, rate: 0.04 },
    { label: "Sobre 400 UTM", minUtm: 400, maxUtm: Infinity, rate: 0.045 },
  ];

  let totalTax = 0;
  const tramos: PermisoTramoBreakdown[] = [];

  for (const b of bracketDefs) {
    const low = b.minUtm * utmValue;
    const high = Number.isFinite(b.maxUtm) ? b.maxUtm * utmValue : Infinity;
    if (safeTasacion > low) {
      const baseClp = Math.round(Math.min(safeTasacion, high) - low);
      const taxClp = baseClp * b.rate;
      totalTax += taxClp;
      tramos.push({
        label: b.label,
        ratePct: b.rate * 100,
        baseClp,
        taxClp: Math.round(taxClp),
      });
    } else {
      tramos.push({
        label: b.label,
        ratePct: b.rate * 100,
        baseClp: 0,
        taxClp: 0,
      });
    }
  }

  const rawRounded = Math.round(totalTax);
  const appliedFloor = rawRounded < minFloor;
  const permisoTotal = Math.max(minFloor, rawRounded);
  const cuotaPrimera = Math.round(permisoTotal / 2);
  const cuotaSegunda = permisoTotal - cuotaPrimera;
  const effectiveRatePct =
    safeTasacion > 0 ? Number(((permisoTotal / safeTasacion) * 100).toFixed(2)) : 0;

  return {
    tasacion: safeTasacion,
    utmValue,
    permisoTotal,
    cuotaPrimera,
    cuotaSegunda,
    appliedFloor,
    effectiveRatePct,
    tramos,
  };
}
