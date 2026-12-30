"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { SiiBrandSummary, SiiVehicle } from "@/lib/data/types";
import {
  calculatePermisoCirculacion,
  UTM_PROYECTADA_2027,
  UTM_REFERENCIA_2026,
} from "@/lib/data/permiso-calc";
import { formatCLP } from "@/lib/utils/format";
import styles from "./PermisoExplorer.module.css";

interface PermisoExplorerProps {
  brands: SiiBrandSummary[];
  vehicles: SiiVehicle[];
  lockedBrandSlug?: string;
}

export function PermisoExplorer({
  brands,
  vehicles,
  lockedBrandSlug,
}: PermisoExplorerProps) {
  const [selectedBrand, setSelectedBrand] = useState<string>(lockedBrandSlug || "ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedYear, setSelectedYear] = useState<string>("ALL");

  // Direct Tasación Fiscal calculator state
  const [customTasacion, setCustomTasacion] = useState<string>("12500000");
  const [utmMode, setUtmMode] = useState<"2026" | "2027">("2026");

  const years = useMemo(() => {
    const set = new Set<number>();
    for (const v of vehicles) {
      if (selectedBrand !== "ALL" && v.b !== selectedBrand) continue;
      set.add(v.y);
    }
    return [...set].sort((a, b) => b - a);
  }, [vehicles, selectedBrand]);

  const filteredVehicles = useMemo(() => {
    const q = searchQuery
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();

    return vehicles
      .filter((v) => {
        if (selectedBrand !== "ALL" && v.b !== selectedBrand) return false;
        if (selectedYear !== "ALL" && String(v.y) !== selectedYear) return false;
        if (q) {
          const hay = `${v.bn} ${v.m} ${v.v} ${v.c} ${v.y}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .slice(0, 80);
  }, [vehicles, selectedBrand, selectedYear, searchQuery]);

  const parsedTasacion = Number(customTasacion.replace(/[^\d]/g, "")) || 0;
  const activeUtm = utmMode === "2027" ? UTM_PROYECTADA_2027 : UTM_REFERENCIA_2026;
  const calc = useMemo(
    () => calculatePermisoCirculacion(parsedTasacion, activeUtm),
    [parsedTasacion, activeUtm]
  );

  return (
    <div className={styles.grid}>
      {/* Interactive SII Vehicle Lookup */}
      <section className={styles.card} aria-labelledby="sii-lookup-title">
        <div className={styles.cardHeader}>
          <h2 id="sii-lookup-title">Buscador de Tasación y Permiso SII</h2>
          <p className={styles.cardSub}>
            Filtra por marca, modelo, versión o código SII (muestra hasta 80 resultados inmediatos).
          </p>
        </div>

        <div className={styles.filters}>
          {!lockedBrandSlug ? (
            <label className={styles.field}>
              <span>Marca</span>
              <select
                value={selectedBrand}
                onChange={(e) => {
                  setSelectedBrand(e.target.value);
                  setSelectedYear("ALL");
                }}
                className={styles.control}
              >
                <option value="ALL">Todas las marcas ({brands.length})</option>
                {brands.map((b) => (
                  <option key={b.slug} value={b.slug}>
                    {b.marca}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          <label className={styles.field}>
            <span>Modelo, versión o código SII</span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Ej: Yaris, Hilux, Swift, Sail, Tucson..."
              className={styles.control}
            />
          </label>

          <label className={styles.field}>
            <span>Año</span>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className={styles.control}
            >
              <option value="ALL">Todos (2015–2026)</option>
              {years.map((y) => (
                <option key={y} value={String(y)}>
                  {y}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Vehículo y Versión</th>
                <th>Año</th>
                <th>Código SII</th>
                <th>Combustible</th>
                <th className="num">Tasación SII</th>
                <th className="num">Permiso 2026</th>
                <th className="num">2 Cuotas (50%)</th>
              </tr>
            </thead>
            <tbody>
              {filteredVehicles.map((v) => (
                <tr key={`${v.c}-${v.y}`}>
                  <td>
                    <div className={styles.vehTitle}>
                      {!lockedBrandSlug ? (
                        <Link href={`/permiso-circulacion/${v.b}`} className={styles.vehBrand}>
                          {v.bn}
                        </Link>
                      ) : (
                        <span className={styles.vehBrand}>{v.bn}</span>
                      )}{" "}
                      <strong>{v.m}</strong>
                    </div>
                    <div className={styles.vehSub}>
                      {v.v} · {v.tp} · {v.tr}
                    </div>
                  </td>
                  <td className="mono">{v.y}</td>
                  <td className="mono">{v.c}</td>
                  <td>{v.f}</td>
                  <td className="num">{formatCLP(v.t)}</td>
                  <td className="num">
                    <button
                      type="button"
                      className={styles.pickBtn}
                      title="Cargar esta tasación en la calculadora de tramos"
                      onClick={() => setCustomTasacion(String(v.t))}
                    >
                      {formatCLP(v.p)}
                    </button>
                  </td>
                  <td className="num">{formatCLP(Math.round(v.p / 2))}</td>
                </tr>
              ))}
              {filteredVehicles.length === 0 ? (
                <tr>
                  <td colSpan={7} className={styles.empty}>
                    No encontramos modelos con ese filtro en el índice rápido. Prueba con otra
                    palabra clave o ingresa directamente la tasación fiscal en la calculadora.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>

      {/* Exact D.L. 3.063 Progressive Brackets Calculator */}
      <section className={styles.calcCard} aria-labelledby="sii-calc-title">
        <div className={styles.cardHeader}>
          <h2 id="sii-calc-title">Calculadora de Tramos del Permiso (D.L. 3.063)</h2>
          <p className={styles.cardSub}>
            Ingresa cualquier tasación fiscal SII (o haz clic en un permiso de la tabla) para ver
            el desglose exacto por tramo en UTM.
          </p>
        </div>

        <div className={styles.calcControls}>
          <label className={styles.field}>
            <span>Tasación Fiscal SII (CLP)</span>
            <input
              type="number"
              min={0}
              step={100000}
              value={customTasacion}
              onChange={(e) => setCustomTasacion(e.target.value)}
              className={`${styles.control} mono`}
            />
          </label>

          <label className={styles.field}>
            <span>Base UTM de cálculo</span>
            <select
              value={utmMode}
              onChange={(e) => setUtmMode(e.target.value as "2026" | "2027")}
              className={styles.control}
            >
              <option value="2026">
                UTM Oficial 2026 ({formatCLP(UTM_REFERENCIA_2026)})
              </option>
              <option value="2027">
                Proyección UTM 2027 ({formatCLP(UTM_PROYECTADA_2027)})
              </option>
            </select>
          </label>
        </div>

        <div className={styles.calcSummary}>
          <div className={styles.kpiBox}>
            <span className={styles.kpiLabel}>Permiso de Circulación Total</span>
            <span className={styles.kpiValue}>{formatCLP(calc.permisoTotal)}</span>
            <span className={styles.kpiMeta}>
              Tasa efectiva: {calc.effectiveRatePct}%
              {calc.appliedFloor ? " (aplica mínimo legal 0,5 UTM)" : ""}
            </span>
          </div>
          <div className={styles.kpiBox}>
            <span className={styles.kpiLabel}>Pago en 2 cuotas (marzo / agosto)</span>
            <span className={styles.kpiValueAlt}>{formatCLP(calc.cuotaPrimera)}</span>
            <span className={styles.kpiMeta}>
              1ª cuota hasta 31 mar · 2ª cuota hasta 31 ago (reajustable IPC)
            </span>
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Tramo Legal (D.L. 3.063)</th>
                <th className="num">Tasa</th>
                <th className="num">Base Afecta</th>
                <th className="num">Impuesto Tramo</th>
              </tr>
            </thead>
            <tbody>
              {calc.tramos.map((tr) => (
                <tr key={tr.label}>
                  <td>{tr.label}</td>
                  <td className="num">{tr.ratePct.toFixed(1)}%</td>
                  <td className="num">{formatCLP(tr.baseClp)}</td>
                  <td className="num">{formatCLP(tr.taxClp)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
