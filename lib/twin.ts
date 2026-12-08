// CONCEPTUAL digital twin: a lumped, uncalibrated time-step model linking
// environment, heat load, cooling capacity, electrical draw and battery state.
// Not validated against physical data. Results are illustrative estimates.

import type { TwinScenario } from "./types.ts";

export interface TwinPoint {
  tMin: number;
  demandW: number; // thermal
  coolingW: number; // thermal
  unmetW: number; // thermal
  electricalW: number; // electrical, load side
  socPct: number;
  storagePct: number | null;
}

export interface TwinResult {
  points: TwinPoint[];
  batteryEmptyMin: number | null;
  storageEmptyMin: number | null;
  unmetHeatWh: number;
  deliveredCoolingWh: number;
  energyUsedWh: number;
  warnings: string[];
}

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const EPS = 1e-9; // treat floating-point residue as empty

export function validateScenario(s: TwinScenario): string[] {
  const e: string[] = [];
  const need: [keyof TwinScenario, string, number, number][] = [
    ["ambientC", "Ambient temperature", -20, 60], ["rhPct", "Relative humidity", 0, 100], ["durationMin", "Duration", 1, 1440],
    ["internalHeatW", "Internal heat to remove", 0, 2000], ["uaWK", "Environmental conductance UA", 0, 200], ["skinTargetC", "Skin target", 20, 40],
    ["coolingCapacityW", "Cooling capacity", 0, 2000], ["baseElectricalW", "Base electrical load", 0, 500], ["batteryWh", "Battery capacity", 1, 5000],
    ["usableFraction", "Usable fraction", 0.01, 1], ["efficiency", "Conversion efficiency", 0.01, 1],
  ];
  for (const [k, label, lo, hi] of need) {
    const v = s[k];
    if (!isNum(v)) e.push(`${label} must be a number.`);
    else if (v < lo || v > hi) e.push(`${label} must be between ${lo} and ${hi}.`);
  }
  if (s.cop != null && !(isNum(s.cop) && s.cop > 0 && s.cop <= 10)) e.push("COP must be blank (passive) or between 0 and 10.");
  if (s.storageWh != null && !(isNum(s.storageWh) && s.storageWh > 0)) e.push("Storage must be blank or greater than 0 Wh.");
  if (s.mode === "MANUAL" && !(isNum(s.manualLevelPct) && s.manualLevelPct >= 0 && s.manualLevelPct <= 100)) e.push("Manual level must be 0–100 %.");
  if (s.mode === "ECO" && !(isNum(s.ecoCapPct) && s.ecoCapPct >= 0 && s.ecoCapPct <= 100)) e.push("ECO cap must be 0–100 %.");
  return e;
}

/**
 * Per minute:
 *  demand   = max(0, internal heat + UA·(T_ambient − T_skin_target))           [W thermal]
 *  cooling  = MANUAL: level·capacity · AUTO: min(demand, capacity) · ECO: min(demand, cap%·capacity)
 *             limited by remaining storage (if any) and zero once the battery is empty
 *  electric = base + cooling / COP (active systems; COP blank = passive)       [W electrical, load side]
 *  battery  energy −= electric / efficiency · Δt ; storage −= cooling · Δt
 */
export function simulate(s: TwinScenario): { ok: true; result: TwinResult } | { ok: false; errors: string[] } {
  const errors = validateScenario(s);
  if (errors.length) return { ok: false, errors };
  const dt = 1 / 60; // h per step
  const steps = Math.round(s.durationMin!);
  const capacityBattery = s.batteryWh! * s.usableFraction!;
  let battery = capacityBattery;
  let storage = s.storageWh ?? null;
  const points: TwinPoint[] = [];
  let batteryEmptyMin: number | null = null;
  let storageEmptyMin: number | null = null;
  let unmet = 0, delivered = 0, used = 0;
  for (let m = 0; m <= steps; m++) {
    const demand = Math.max(0, s.internalHeatW! + s.uaWK! * (s.ambientC! - s.skinTargetC!));
    let cooling = 0;
    let electrical = 0;
    if (battery > 0) {
      const cap = s.coolingCapacityW!;
      cooling = s.mode === "MANUAL" ? (s.manualLevelPct! / 100) * cap : s.mode === "ECO" ? Math.min(demand, (s.ecoCapPct! / 100) * cap) : Math.min(demand, cap);
      if (storage !== null) cooling = Math.min(cooling, storage / dt);
      electrical = s.baseElectricalW! + (s.cop ? cooling / s.cop : 0);
    }
    points.push({ tMin: m, demandW: demand, coolingW: cooling, unmetW: Math.max(0, demand - cooling), electricalW: electrical, socPct: (battery / capacityBattery) * 100, storagePct: storage === null ? null : (storage / s.storageWh!) * 100 });
    if (m === steps) break;
    const drawWh = (electrical / s.efficiency!) * dt;
    if (battery > 0 && drawWh >= battery - EPS) {
      battery = 0;
      batteryEmptyMin ??= m + 1;
    } else battery -= drawWh;
    if (storage !== null) {
      storage = storage - cooling * dt;
      if (storage <= EPS) storage = 0;
      if (storage === 0) storageEmptyMin ??= m + 1;
    }
    unmet += Math.max(0, demand - cooling) * dt;
    delivered += cooling * dt;
    used += drawWh;
  }
  const warnings: string[] = ["Conceptual model, not calibrated against measurements."];
  if (s.mode === "MANUAL" && points.some((p) => p.coolingW > p.demandW + 1e-9)) warnings.push("Cooling exceeds the modelled demand in MANUAL mode (possible over-cooling).");
  if (s.cop == null && s.storageWh == null) warnings.push("Passive system without storage: cooling capacity is not tied to any energy source in this model.");
  return { ok: true, result: { points, batteryEmptyMin, storageEmptyMin, unmetHeatWh: unmet, deliveredCoolingWh: delivered, energyUsedWh: used, warnings } };
}
