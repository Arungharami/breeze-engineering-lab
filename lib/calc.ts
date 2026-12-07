// Engineering calculations. Pure functions with explicit validation.
// Mirrored in calculations/breeze_calcs.py — keep both in step.

import type { Num, MeasuredAt, PowerComponent, PowerSettings, ComponentItem, Task } from "./types.ts";

export type CalcResult<T> = { ok: true; value: T; warnings: string[] } | { ok: false; errors: string[] };

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

function requireFinite(name: string, v: Num | undefined, errors: string[]): number {
  if (!isNum(v)) {
    errors.push(`${name} must be a finite number.`);
    return NaN;
  }
  return v;
}
function requireFraction(name: string, v: Num | undefined, errors: string[], allowZero = true): number {
  const n = requireFinite(name, v, errors);
  if (isNum(n) && (n > 1 || n < 0 || (!allowZero && n === 0))) {
    errors.push(`${name} must be ${allowZero ? "between 0 and 1" : "greater than 0 and at most 1"}.`);
  }
  return n;
}
function requirePositive(name: string, v: Num | undefined, errors: string[]): number {
  const n = requireFinite(name, v, errors);
  if (isNum(n) && n <= 0) errors.push(`${name} must be greater than 0.`);
  return n;
}
function requireNonNegative(name: string, v: Num | undefined, errors: string[]): number {
  const n = requireFinite(name, v, errors);
  if (isNum(n) && n < 0) errors.push(`${name} must not be negative.`);
  return n;
}

/* ---------------------------------------------------------------- Power */

export interface RuntimeInput {
  batteryWh: Num;
  usableFraction: Num;
  efficiency: Num; // battery -> load conversion efficiency
  activeLoadW: Num; // load-side (after conversion)
  idleLoadW: Num; // load-side
  dutyFraction: Num; // fraction of time in active state
}

export interface RuntimeOutput {
  deliveredWh: number;
  averageLoadW: number;
  runtimeH: number;
}

/**
 * Delivered energy  [Wh] = capacity [Wh] × usable fraction × conversion efficiency
 * Average load      [W]  = active [W] × duty + idle [W] × (1 − duty)
 * Runtime           [h]  = delivered energy / average load
 * Loads must be LOAD-side values so conversion losses are applied exactly once.
 */
export function runtime(input: RuntimeInput): CalcResult<RuntimeOutput> {
  const errors: string[] = [];
  const cap = requirePositive("Battery capacity", input.batteryWh, errors);
  const usable = requireFraction("Usable fraction", input.usableFraction, errors, false);
  const eff = requireFraction("Conversion efficiency", input.efficiency, errors, false);
  const active = requireNonNegative("Active load", input.activeLoadW, errors);
  const idle = requireNonNegative("Idle load", input.idleLoadW, errors);
  const duty = requireFraction("Active duty fraction", input.dutyFraction, errors);
  if (errors.length) return { ok: false, errors };

  const deliveredWh = cap * usable * eff;
  const averageLoadW = active * duty + idle * (1 - duty);
  if (!(averageLoadW > 0)) return { ok: false, errors: ["Average electrical load must be greater than 0 W."] };
  const runtimeH = deliveredWh / averageLoadW;
  const warnings: string[] = [];
  if (active < idle) warnings.push("Idle load is higher than active load. Check the inputs.");
  return { ok: true, value: { deliveredWh, averageLoadW, runtimeH }, warnings };
}

/**
 * Convert a load value to the load side of the converter.
 * A value measured at the battery already includes conversion losses, so its
 * load-side equivalent is battery-side × efficiency. Combined with the
 * delivered-energy formula, this applies conversion losses exactly once.
 */
export function toLoadSide(watts: number, measuredAt: MeasuredAt, efficiency: number): number {
  return measuredAt === "battery" ? watts * efficiency : watts;
}

export interface LoadTotals {
  activeW: number;
  idleW: number;
  incomplete: string[]; // components with missing values (excluded)
  invalid: string[]; // components with negative values (excluded)
}

export function sumLoads(components: PowerComponent[], efficiency: Num): LoadTotals {
  const eff = isNum(efficiency) && efficiency > 0 && efficiency <= 1 ? efficiency : 1;
  let activeW = 0;
  let idleW = 0;
  const incomplete: string[] = [];
  const invalid: string[] = [];
  for (const c of components) {
    if (!isNum(c.activeW) || !isNum(c.idleW)) {
      incomplete.push(c.name || "(unnamed)");
      continue;
    }
    if (c.activeW < 0 || c.idleW < 0) {
      invalid.push(c.name || "(unnamed)");
      continue;
    }
    activeW += toLoadSide(c.activeW, c.measuredAt, eff);
    idleW += toLoadSide(c.idleW, c.measuredAt, eff);
  }
  return { activeW, idleW, incomplete, invalid };
}

export const RUNTIME_EXAMPLE: RuntimeInput = {
  batteryWh: 100,
  usableFraction: 0.8,
  efficiency: 0.9,
  activeLoadW: 30,
  idleLoadW: 2,
  dutyFraction: 0.6,
};

/* -------------------------------------------------------------- Thermal */

export interface StorageInput {
  massKg: Num;
  latentHeatKJkg: Num;
  specificHeatKJkgK: Num; // optional sensible contribution; blank = 0
  sensibleDeltaK: Num; // optional; blank = 0
  usableFraction: Num;
  heatLoadW: Num;
}
export interface StorageOutput {
  latentKJ: number;
  sensibleKJ: number;
  usableKJ: number;
  usableWh: number;
  durationH: number;
}

/** Stored cooling energy = m·L + m·cp·ΔT ; duration = usable energy / heat absorbed. */
export function storageDuration(i: StorageInput): CalcResult<StorageOutput> {
  const errors: string[] = [];
  const m = requirePositive("Mass", i.massKg, errors);
  const L = requireNonNegative("Latent heat", i.latentHeatKJkg, errors);
  const cp = i.specificHeatKJkgK == null ? 0 : requireNonNegative("Specific heat", i.specificHeatKJkgK, errors);
  const dT = i.sensibleDeltaK == null ? 0 : requireNonNegative("Sensible temperature range", i.sensibleDeltaK, errors);
  const u = requireFraction("Usable fraction", i.usableFraction, errors, false);
  const q = requirePositive("Heat absorbed (load)", i.heatLoadW, errors);
  if (errors.length) return { ok: false, errors };
  const latentKJ = m * L;
  const sensibleKJ = m * cp * dT;
  const usableKJ = (latentKJ + sensibleKJ) * u;
  if (!(usableKJ > 0)) return { ok: false, errors: ["Stored energy must be greater than 0. Enter latent heat or a sensible range."] };
  const usableWh = usableKJ / 3.6;
  const durationH = usableWh / q;
  const warnings: string[] = [];
  if (i.specificHeatKJkgK == null || i.sensibleDeltaK == null) warnings.push("Sensible heat is excluded because a value is blank.");
  return { ok: true, value: { latentKJ, sensibleKJ, usableKJ, usableWh, durationH }, warnings };
}

export interface LiquidInput {
  flowLmin: Num;
  densityKgM3: Num;
  specificHeatJkgK: Num;
  deltaTK: Num;
}
export interface LiquidOutput {
  massFlowKgS: number;
  heatW: number;
}

/** Q = ṁ · cp · ΔT, with ṁ = volumetric flow × density. */
export function liquidTransport(i: LiquidInput): CalcResult<LiquidOutput> {
  const errors: string[] = [];
  const flow = requirePositive("Flow rate", i.flowLmin, errors);
  const rho = requirePositive("Density", i.densityKgM3, errors);
  const cp = requirePositive("Specific heat", i.specificHeatJkgK, errors);
  const dT = requirePositive("Temperature change", i.deltaTK, errors);
  if (errors.length) return { ok: false, errors };
  const massFlowKgS = (flow / 1000 / 60) * rho;
  return { ok: true, value: { massFlowKgS, heatW: massFlowKgS * cp * dT }, warnings: [] };
}

export interface RejectionInput {
  extractedW: Num;
  electricalW: Num;
}
export interface RejectionOutput {
  rejectedW: number;
  cop: number;
}

/** Energy balance for an active (heat-pumping) system: rejected = extracted + electrical input. */
export function heatRejection(i: RejectionInput): CalcResult<RejectionOutput> {
  const errors: string[] = [];
  const q = requireNonNegative("Heat extracted", i.extractedW, errors);
  const p = requirePositive("Electrical input", i.electricalW, errors);
  if (errors.length) return { ok: false, errors };
  return { ok: true, value: { rejectedW: q + p, cop: q / p }, warnings: [] };
}

/* ------------------------------------------------------- Component list */

export interface ComponentTotals {
  byCurrency: { currency: string; total: number; lines: number }[];
  missingPrice: number;
  missingQuantity: number;
  massG: number;
  massMissing: number;
  powerW: number;
  powerMissing: number;
}

export function componentTotals(items: ComponentItem[]): ComponentTotals {
  const cur = new Map<string, { total: number; lines: number }>();
  let missingPrice = 0;
  let missingQuantity = 0;
  let massG = 0;
  let massMissing = 0;
  let powerW = 0;
  let powerMissing = 0;
  for (const it of items) {
    const qty = isNum(it.quantity) && it.quantity >= 0 ? it.quantity : null;
    if (qty === null) missingQuantity++;
    if (!isNum(it.unitPrice) || qty === null || !it.currency.trim()) {
      missingPrice++;
    } else {
      const code = it.currency.trim().toUpperCase();
      const e = cur.get(code) ?? { total: 0, lines: 0 };
      e.total += it.unitPrice * qty;
      e.lines++;
      cur.set(code, e);
    }
    if (isNum(it.unitMassG) && qty !== null) massG += it.unitMassG * qty;
    else massMissing++;
    if (isNum(it.unitPowerW) && qty !== null) powerW += it.unitPowerW * qty;
    else powerMissing++;
  }
  return {
    byCurrency: [...cur.entries()].map(([currency, v]) => ({ currency, ...v })).sort((a, b) => a.currency.localeCompare(b.currency)),
    missingPrice,
    missingQuantity,
    massG,
    massMissing,
    powerW,
    powerMissing,
  };
}

/* -------------------------------------------------------------- Progress */

export function progress(tasks: Pick<Task, "status">[]): { done: number; inProgress: number; total: number; percent: number } {
  const total = tasks.length;
  const done = tasks.filter((t) => t.status === "done").length;
  const inProgress = tasks.filter((t) => t.status === "in-progress").length;
  // In-progress tasks count as half complete; done counts as complete.
  const percent = total === 0 ? 0 : Math.round(((done + inProgress * 0.5) / total) * 100);
  return { done, inProgress, total, percent };
}

/* ------------------------------------------------- Workspace power budget */


/** Builds the runtime input from saved settings (table or manual mode) and runs it. */
export function powerBudget(p: PowerSettings, components: PowerComponent[]) {
  const loads = sumLoads(components, p.efficiency);
  const eff = isNum(p.efficiency) ? p.efficiency : null;
  const manualToLoad = (w: Num) => (w == null || p.manualMeasuredAt === "load" ? w : eff == null ? null : w * eff);
  const input: RuntimeInput = {
    batteryWh: p.batteryWh,
    usableFraction: p.usableFraction,
    efficiency: p.efficiency,
    dutyFraction: p.dutyFraction,
    activeLoadW: p.inputMode === "table" ? loads.activeW : manualToLoad(p.manualActiveW),
    idleLoadW: p.inputMode === "table" ? loads.idleW : manualToLoad(p.manualIdleW),
  };
  return { input, loads, result: runtime(input) };
}

export function isIllustrativeExample(p: PowerSettings): boolean {
  const e = RUNTIME_EXAMPLE;
  return (
    p.inputMode === "manual" && p.batteryWh === e.batteryWh && p.usableFraction === e.usableFraction &&
    p.efficiency === e.efficiency && p.dutyFraction === e.dutyFraction && p.manualActiveW === e.activeLoadW &&
    p.manualIdleW === e.idleLoadW && p.manualMeasuredAt === "load"
  );
}
