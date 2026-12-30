"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ALL_FUELS, FUEL_META, type FuelKey, type Station } from "@/lib/data/types";
import { formatCLP, formatDeltaCLP } from "@/lib/utils/format";
import styles from "./StationTable.module.css";

interface StationTableProps {
  stations: Station[];
  defaultFuel?: FuelKey;
  availableFuels?: FuelKey[];
  referenceAvgByFuel: Partial<Record<FuelKey, number>>;
  referenceLabel?: string;
  showComunaColumn?: boolean;
  showFuelTabs?: boolean;
  maxRows?: number;
}

function getMapsLink(s: Station): string {
  if (s.lat != null && s.lng != null) {
    return `https://www.google.com/maps/search/?api=1&query=${s.lat},${s.lng}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${s.m} ${s.d}, ${s.c}, Chile`
  )}`;
}

function getWazeLink(s: Station): string {
  if (s.lat != null && s.lng != null) {
    return `https://waze.com/ul?ll=${s.lat},${s.lng}&navigate=yes`;
  }
  return `https://waze.com/ul?q=${encodeURIComponent(`${s.d}, ${s.c}, Chile`)}&navigate=yes`;
}

export function StationTable({
  stations,
  defaultFuel = "93",
  availableFuels,
  referenceAvgByFuel,
  referenceLabel = "prom.",
  showComunaColumn = false,
  showFuelTabs = true,
  maxRows,
}: StationTableProps) {
  const tabs = useMemo(() => {
    if (availableFuels && availableFuels.length > 0) return availableFuels;
    return ALL_FUELS.filter((fk) => stations.some((s) => Boolean(s.p[fk])));
  }, [availableFuels, stations]);

  const initialFuel = tabs.includes(defaultFuel) ? defaultFuel : tabs[0] || "93";
  const [activeFuel, setActiveFuel] = useState<FuelKey>(initialFuel);
  const [brandFilter, setBrandFilter] = useState<string>("ALL");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

  const brands = useMemo(() => {
    const set = new Set<string>();
    for (const s of stations) {
      if (s.p[activeFuel]) set.add(s.m);
    }
    return [...set].sort((a, b) => a.localeCompare(b, "es-CL"));
  }, [stations, activeFuel]);

  const filtered = useMemo(() => {
    const list = stations.filter((s) => {
      if (!s.p[activeFuel]) return false;
      if (brandFilter !== "ALL" && s.m !== brandFilter) return false;
      return true;
    });

    list.sort((a, b) => {
      const pa = a.p[activeFuel]?.v ?? Infinity;
      const pb = b.p[activeFuel]?.v ?? Infinity;
      return sortDir === "asc" ? pa - pb : pb - pa;
    });

    return maxRows ? list.slice(0, maxRows) : list;
  }, [stations, activeFuel, brandFilter, sortDir, maxRows]);

  const refAvg = referenceAvgByFuel[activeFuel] ?? 0;
  const fuelMeta = FUEL_META[activeFuel];

  return (
    <div className={styles.wrap}>
      {showFuelTabs && tabs.length > 1 ? (
        <div className={styles.tabs} role="tablist" aria-label="Tipo de combustible">
          {tabs.map((fk) => (
            <button
              key={fk}
              type="button"
              role="tab"
              aria-selected={activeFuel === fk}
              className={`${styles.tab} ${activeFuel === fk ? styles.tabActive : ""}`}
              onClick={() => {
                setActiveFuel(fk);
                setBrandFilter("ALL");
              }}
            >
              {FUEL_META[fk].shortName}
            </button>
          ))}
        </div>
      ) : null}

      <div className={styles.toolbar}>
        <div className={styles.countInfo}>
          <strong>{filtered.length}</strong> estaciones con{" "}
          <span>{fuelMeta.name}</span>
          {refAvg > 0 ? (
            <>
              {" "}
              · Referencia ({referenceLabel}):{" "}
              <strong className="mono">{formatCLP(refAvg)}{fuelMeta.unit.replace("$", "")}</strong>
            </>
          ) : null}
        </div>

        <div className={styles.controls}>
          {brands.length > 1 ? (
            <label className={styles.selectLabel}>
              <span>Marca:</span>
              <select
                value={brandFilter}
                onChange={(e) => setBrandFilter(e.target.value)}
                className={styles.select}
              >
                <option value="ALL">Todas ({brands.length})</option>
                {brands.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          <button
            type="button"
            className={styles.sortBtn}
            onClick={() => setSortDir((d) => (d === "asc" ? "desc" : "asc"))}
          >
            Orden: {sortDir === "asc" ? "Más barata ↑" : "Más cara ↓"}
          </button>
        </div>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Estación y Dirección</th>
              {showComunaColumn ? <th>Comuna</th> : null}
              <th className="num">Precio ({fuelMeta.unit})</th>
              <th className="num">vs. {referenceLabel}</th>
              <th>Fecha CNE</th>
              <th>Ruta</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((st, idx) => {
              const fp = st.p[activeFuel];
              if (!fp) return null;
              const delta = refAvg > 0 ? fp.v - refAvg : 0;
              const isCheapest = sortDir === "asc" && idx === 0;
              return (
                <tr key={st.id} className={isCheapest ? styles.cheapestRow : undefined}>
                  <td className="mono">{idx + 1}</td>
                  <td>
                    <div className={styles.stationCell}>
                      <Link href={`/estacion/${st.id}`} className={styles.stationBrand}>
                        {st.m}
                      </Link>
                      {isCheapest ? (
                        <span className="badge badge-emerald">Más barata</span>
                      ) : null}
                      {fp.as ? (
                        <span className="badge badge-cobalt">Autoservicio</span>
                      ) : null}
                    </div>
                    <div className={styles.address}>{st.d}</div>
                  </td>
                  {showComunaColumn ? (
                    <td>
                      <Link href={`/comuna/${st.cs}`} className={styles.comunaLink}>
                        {st.c}
                      </Link>
                      <div className={styles.regionSub}>{st.r}</div>
                    </td>
                  ) : null}
                  <td className="num">
                    <span className={isCheapest ? styles.priceBest : styles.priceNormal}>
                      {formatCLP(fp.v)}
                    </span>
                  </td>
                  <td className="num">
                    {refAvg > 0 ? (
                      <span
                        className={
                          delta < 0
                            ? styles.deltaGood
                            : delta > 15
                              ? styles.deltaHigh
                              : styles.deltaFlat
                        }
                      >
                        {formatDeltaCLP(delta)}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="mono">{fp.t}</td>
                  <td>
                    <div className={styles.routeLinks}>
                      <a
                        href={getMapsLink(st)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.mapBtn}
                      >
                        Maps
                      </a>
                      <a
                        href={getWazeLink(st)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.mapBtn}
                      >
                        Waze
                      </a>
                    </div>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={showComunaColumn ? 7 : 6} className={styles.emptyCell}>
                  No se encontraron estaciones con {fuelMeta.name} para el filtro seleccionado.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
