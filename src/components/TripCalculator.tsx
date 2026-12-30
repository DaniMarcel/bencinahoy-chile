"use client";

import { useMemo, useState } from "react";
import { PRESET_CHILE_ROUTES, type PresetChileRoute } from "@/lib/data/routes-chile";
import { FUEL_META, type FuelKey } from "@/lib/data/types";
import { formatCLP } from "@/lib/utils/format";
import styles from "./TripCalculator.module.css";

interface TripCalculatorProps {
  nationalAvgPrices: Record<"93" | "95" | "97" | "diesel", number>;
}

const TRIP_FUELS: ("93" | "95" | "97" | "diesel")[] = ["93", "95", "97", "diesel"];

export function TripCalculator({ nationalAvgPrices }: TripCalculatorProps) {
  const [selectedPresetId, setSelectedPresetId] = useState<string>(PRESET_CHILE_ROUTES[0].id);
  const [distanceKm, setDistanceKm] = useState<number>(PRESET_CHILE_ROUTES[0].distanceKm);
  const [roundTrip, setRoundTrip] = useState<boolean>(true);
  const [fuel, setFuel] = useState<"93" | "95" | "97" | "diesel">("93");
  const [pricePerLiter, setPricePerLiter] = useState<number>(nationalAvgPrices["93"] || 1300);
  const [kmPerLiter, setKmPerLiter] = useState<number>(14);
  const [passengers, setPassengers] = useState<number>(2);
  const [tollsOneWay, setTollsOneWay] = useState<number>(PRESET_CHILE_ROUTES[0].approxTollsClp);

  function applyPreset(route: PresetChileRoute) {
    setSelectedPresetId(route.id);
    setDistanceKm(route.distanceKm);
    setTollsOneWay(route.approxTollsClp);
  }

  function handleFuelChange(nextFuel: "93" | "95" | "97" | "diesel") {
    setFuel(nextFuel);
    if (nationalAvgPrices[nextFuel]) {
      setPricePerLiter(nationalAvgPrices[nextFuel]);
    }
  }

  const calc = useMemo(() => {
    const multiplier = roundTrip ? 2 : 1;
    const totalKm = Math.max(1, distanceKm) * multiplier;
    const efficiency = Math.max(2, kmPerLiter);
    const liters = totalKm / efficiency;
    const fuelCost = Math.round(liters * Math.max(1, pricePerLiter));
    const tollsCost = Math.round(Math.max(0, tollsOneWay) * multiplier);
    const totalCost = fuelCost + tollsCost;
    const costPerPerson = Math.round(totalCost / Math.max(1, passengers));
    const costPerKm = Math.round(totalCost / totalKm);

    return {
      totalKm,
      liters: Number(liters.toFixed(1)),
      fuelCost,
      tollsCost,
      totalCost,
      costPerPerson,
      costPerKm,
    };
  }, [distanceKm, roundTrip, kmPerLiter, pricePerLiter, tollsOneWay, passengers]);

  return (
    <div className={styles.wrap}>
      <div className={styles.presets}>
        <span className={styles.presetsLabel}>Rutas populares en Chile:</span>
        <div className={styles.presetButtons}>
          {PRESET_CHILE_ROUTES.map((route) => (
            <button
              key={route.id}
              type="button"
              onClick={() => applyPreset(route)}
              className={`${styles.presetBtn} ${
                selectedPresetId === route.id ? styles.presetActive : ""
              }`}
            >
              <span>{route.label}</span>
              <span className="mono">{route.distanceKm} km</span>
            </button>
          ))}
        </div>
      </div>

      <div className={styles.panel}>
        <div className={styles.inputs}>
          <label className={styles.field}>
            <span>Distancia solo ida (km)</span>
            <input
              type="number"
              min={1}
              max={5000}
              value={distanceKm}
              onChange={(e) => {
                setSelectedPresetId("custom");
                setDistanceKm(Number(e.target.value) || 0);
              }}
              className={`${styles.control} mono`}
            />
          </label>

          <label className={styles.field}>
            <span>Tipo de combustible (precio CNE promedio hoy)</span>
            <select
              value={fuel}
              onChange={(e) => handleFuelChange(e.target.value as "93" | "95" | "97" | "diesel")}
              className={styles.control}
            >
              {TRIP_FUELS.map((fk) => (
                <option key={fk} value={fk}>
                  {FUEL_META[fk].name} — {formatCLP(nationalAvgPrices[fk])}/L
                </option>
              ))}
            </select>
          </label>

          <label className={styles.field}>
            <span>Precio por litro (CLP/L)</span>
            <input
              type="number"
              min={400}
              max={4000}
              value={pricePerLiter}
              onChange={(e) => setPricePerLiter(Number(e.target.value) || 0)}
              className={`${styles.control} mono`}
            />
          </label>

          <label className={styles.field}>
            <span>Rendimiento de tu vehículo (km/L)</span>
            <input
              type="number"
              min={3}
              max={40}
              step={0.5}
              value={kmPerLiter}
              onChange={(e) => setKmPerLiter(Number(e.target.value) || 10)}
              className={`${styles.control} mono`}
            />
          </label>

          <label className={styles.field}>
            <span>Peajes estimados solo ida (CLP)</span>
            <input
              type="number"
              min={0}
              step={500}
              value={tollsOneWay}
              onChange={(e) => setTollsOneWay(Number(e.target.value) || 0)}
              className={`${styles.control} mono`}
            />
          </label>

          <label className={styles.field}>
            <span>Pasajeros para dividir gastos</span>
            <input
              type="number"
              min={1}
              max={12}
              value={passengers}
              onChange={(e) => setPassengers(Number(e.target.value) || 1)}
              className={`${styles.control} mono`}
            />
          </label>

          <label className={styles.checkboxField}>
            <input
              type="checkbox"
              checked={roundTrip}
              onChange={(e) => setRoundTrip(e.target.checked)}
            />
            <span>Calcular viaje ida y vuelta ({calc.totalKm} km totales)</span>
          </label>
        </div>

        <div className={styles.results} aria-live="polite">
          <div className={styles.resultMain}>
            <span className={styles.resultLabel}>
              Costo total estimado ({roundTrip ? "ida y vuelta" : "solo ida"})
            </span>
            <span className={styles.resultHero}>{formatCLP(calc.totalCost)}</span>
            <span className={styles.resultSub}>
              {calc.liters} litros de {FUEL_META[fuel].shortName} · {formatCLP(calc.costPerKm)}/km
            </span>
          </div>

          <div className={styles.resultBreakdown}>
            <div className={styles.metric}>
              <span>Combustible</span>
              <strong className="mono">{formatCLP(calc.fuelCost)}</strong>
            </div>
            <div className={styles.metric}>
              <span>Peajes aprox.</span>
              <strong className="mono">{formatCLP(calc.tollsCost)}</strong>
            </div>
            <div className={styles.metric}>
              <span>Por persona ({passengers})</span>
              <strong className="mono">{formatCLP(calc.costPerPerson)}</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
