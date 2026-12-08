// Engineering calculations. Pure functions with explicit validation.
// Mirrored in calculations/breeze_calcs.py — keep both in step.
// All results are first-order estimates, not validated CFD or physiological models.

import type { Num, MeasuredAt, PowerComponent, PowerSettings, ComponentItem, TaskStage, ThermalLayer } from "./types.ts";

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
  if (isNum(n) && (n > 1 || n < 0 || (!allowZero && n === 0))) errors.push(`${name} must be ${allowZero ? "between 0 and 1" : "greater than 0 and at most 1"}.`);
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
function requireRange(name: string, v: Num | undefined, lo: number, hi: number, unit: string, errors: string[]): number {
  const n = requireFinite(name, v, errors);
  if (isNum(n) && (n < lo || n > hi)) errors.push(`${name} must be between ${lo} and ${hi} ${unit}.`);
  return n;
}
const ok = <T,>(value: T, warnings: string[] = []): CalcResult<T> => ({ ok: true, value, warnings });

/* ---------------------------------------------------------------- Power */

export interface RuntimeInput {
  batteryWh: Num;
  usableFraction: Num;
  efficiency: Num; // battery -> load conversion efficiency
  activeLoadW: Num; // load-side (after conversion)
  idleLoadW: Num; // load-side
  dutyFraction: Num; // fraction of time in active state
}
export interface RuntimeOutput { deliveredWh: number; averageLoadW: number; runtimeH: number }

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
  const warnings: string[] = [];
  if (active < idle) warnings.push("Idle load is higher than active load. Check the inputs.");
  return ok({ deliveredWh, averageLoadW, runtimeH: deliveredWh / averageLoadW }, warnings);
}

/** Battery-side readings already include converter loss: load-side = battery-side × efficiency. */
export function toLoadSide(watts: number, measuredAt: MeasuredAt, efficiency: number): number {
  return measuredAt === "battery" ? watts * efficiency : watts;
}

export interface LoadTotals {
  activeW: number;
  idleW: number;
  averageW: number; // each component weighted by its own duty (or the global duty)
  incomplete: string[];
  invalid: string[];
}

export function sumLoads(components: PowerComponent[], efficiency: Num, globalDuty: Num = null): LoadTotals {
  const eff = isNum(efficiency) && efficiency > 0 && efficiency <= 1 ? efficiency : 1;
  const gDuty = isNum(globalDuty) && globalDuty >= 0 && globalDuty <= 1 ? globalDuty : null;
  let activeW = 0;
  let idleW = 0;
  let averageW = 0;
  const incomplete: string[] = [];
  const invalid: string[] = [];
  for (const c of components) {
    const name = c.name || "(unnamed)";
    if (!isNum(c.activeW) || !isNum(c.idleW)) {
      incomplete.push(name);
      continue;
    }
    const duty = isNum(c.dutyFraction) ? c.dutyFraction : gDuty;
    if (c.activeW < 0 || c.idleW < 0 || (duty !== null && (duty < 0 || duty > 1))) {
      invalid.push(name);
      continue;
    }
    const a = toLoadSide(c.activeW, c.measuredAt, eff);
    const i = toLoadSide(c.idleW, c.measuredAt, eff);
    activeW += a;
    idleW += i;
    if (duty !== null) averageW += a * duty + i * (1 - duty);
  }
  return { activeW, idleW, averageW, incomplete, invalid };
}

export const RUNTIME_EXAMPLE: RuntimeInput = { batteryWh: 100, usableFraction: 0.8, efficiency: 0.9, activeLoadW: 30, idleLoadW: 2, dutyFraction: 0.6 };

/** Builds the runtime from saved settings (table or manual mode). */
export function powerBudget(p: PowerSettings, components: PowerComponent[]) {
  const loads = sumLoads(components, p.efficiency, p.dutyFraction);
  const eff = isNum(p.efficiency) ? p.efficiency : null;
  const manualToLoad = (w: Num) => (w == null || p.manualMeasuredAt === "load" ? w : eff == null ? null : w * eff);
  const perComponentDuty = p.inputMode === "table" && components.some((c) => isNum(c.dutyFraction));
  const input: RuntimeInput = {
    batteryWh: p.batteryWh, usableFraction: p.usableFraction, efficiency: p.efficiency, dutyFraction: p.dutyFraction,
    activeLoadW: p.inputMode === "table" ? loads.activeW : manualToLoad(p.manualActiveW),
    idleLoadW: p.inputMode === "table" ? loads.idleW : manualToLoad(p.manualIdleW),
  };
  let result = runtime(input);
  if (result.ok && perComponentDuty) {
    // Same delivered energy; average load summed per component with its own duty.
    if (!(loads.averageW > 0)) result = { ok: false, errors: ["Average electrical load must be greater than 0 W."] };
    else result = ok({ ...result.value, averageLoadW: loads.averageW, runtimeH: result.value.deliveredWh / loads.averageW }, result.warnings);
  }
  return { input, loads, result, perComponentDuty };
}

export function isIllustrativeExample(p: PowerSettings): boolean {
  const e = RUNTIME_EXAMPLE;
  return p.inputMode === "manual" && p.batteryWh === e.batteryWh && p.usableFraction === e.usableFraction && p.efficiency === e.efficiency &&
    p.dutyFraction === e.dutyFraction && p.manualActiveW === e.activeLoadW && p.manualIdleW === e.idleLoadW && p.manualMeasuredAt === "load";
}

export interface BatteryInput { batteryWh: Num; voltageV: Num; specificEnergyWhKg: Num; averageLoadW: Num; peakLoadW: Num; efficiency: Num }
export interface BatteryOutput { capacityAh: number; massKg: number | null; averageCurrentA: number | null; peakCurrentA: number | null; cRateAvg: number | null }

/** Ah = Wh / V; mass = Wh / specific energy; battery current = load-side W / η / V. */
export function batteryDetails(i: BatteryInput): CalcResult<BatteryOutput> {
  const errors: string[] = [];
  const wh = requirePositive("Battery capacity", i.batteryWh, errors);
  const v = requireRange("Battery voltage", i.voltageV, 1, 60, "V", errors);
  if (i.specificEnergyWhKg != null) requireRange("Specific energy", i.specificEnergyWhKg, 10, 500, "Wh/kg", errors);
  if (errors.length) return { ok: false, errors };
  const eff = isNum(i.efficiency) && i.efficiency > 0 && i.efficiency <= 1 ? i.efficiency : null;
  const capacityAh = wh / v;
  const cur = (w: Num) => (isNum(w) && eff ? w / eff / v : null);
  const averageCurrentA = cur(i.averageLoadW);
  const warnings: string[] = [];
  if (v > 48) warnings.push("Above 48 V DC, extra electrical-safety measures apply. Check the applicable standard.");
  return ok({
    capacityAh,
    massKg: isNum(i.specificEnergyWhKg) ? wh / i.specificEnergyWhKg : null,
    averageCurrentA,
    peakCurrentA: cur(i.peakLoadW),
    cRateAvg: averageCurrentA != null ? averageCurrentA / capacityAh : null,
  }, warnings);
}

/* -------------------------------------------------------------- Thermal */

export interface StorageInput { massKg: Num; latentHeatKJkg: Num; specificHeatKJkgK: Num; sensibleDeltaK: Num; usableFraction: Num; heatLoadW: Num }
export interface StorageOutput { latentKJ: number; sensibleKJ: number; usableKJ: number; usableWh: number; durationH: number }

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
  const warnings: string[] = [];
  if (i.specificHeatKJkgK == null || i.sensibleDeltaK == null) warnings.push("Sensible heat is excluded because a value is blank.");
  return ok({ latentKJ, sensibleKJ, usableKJ, usableWh, durationH: usableWh / q }, warnings);
}

/** Q = ṁ · cp · ΔT, with ṁ = volumetric flow × density. */
export function liquidTransport(i: { flowLmin: Num; densityKgM3: Num; specificHeatJkgK: Num; deltaTK: Num }): CalcResult<{ massFlowKgS: number; heatW: number }> {
  const errors: string[] = [];
  const flow = requirePositive("Flow rate", i.flowLmin, errors);
  const rho = requirePositive("Density", i.densityKgM3, errors);
  const cp = requirePositive("Specific heat", i.specificHeatJkgK, errors);
  const dT = requirePositive("Temperature change", i.deltaTK, errors);
  if (errors.length) return { ok: false, errors };
  const massFlowKgS = (flow / 1000 / 60) * rho;
  return ok({ massFlowKgS, heatW: massFlowKgS * cp * dT });
}

/** Energy balance for an active (heat-pumping) system: rejected = extracted + electrical input. */
export function heatRejection(i: { extractedW: Num; electricalW: Num }): CalcResult<{ rejectedW: number; cop: number }> {
  const errors: string[] = [];
  const q = requireNonNegative("Heat extracted", i.extractedW, errors);
  const p = requirePositive("Electrical input", i.electricalW, errors);
  if (errors.length) return { ok: false, errors };
  return ok({ rejectedW: q + p, cop: q / p });
}

/** Newton's law of cooling: Q = h · A · (T_surface − T_fluid). Positive = heat leaves the surface. */
export function convection(i: { hWm2K: Num; areaM2: Num; surfaceC: Num; fluidC: Num }): CalcResult<{ heatW: number; resistanceKW: number }> {
  const errors: string[] = [];
  const h = requirePositive("Heat transfer coefficient", i.hWm2K, errors);
  const a = requirePositive("Area", i.areaM2, errors);
  const ts = requireRange("Surface temperature", i.surfaceC, -50, 150, "°C", errors);
  const tf = requireRange("Fluid temperature", i.fluidC, -50, 150, "°C", errors);
  if (errors.length) return { ok: false, errors };
  const warnings: string[] = [];
  if (h > 1000) warnings.push("h above 1000 W/(m²·K) is unusual outside forced liquid flow or boiling. Check the source.");
  return ok({ heatW: h * a * (ts - tf), resistanceKW: 1 / (h * a) }, warnings);
}

export interface LayerResult { name: string; resistanceKW: number; dropK: number }
/** Plane-wall conduction through series layers: R_i = L_i / (k_i A); Q = ΔT / ΣR. */
export function conductionSeries(i: { areaM2: Num; hotC: Num; coldC: Num; layers: ThermalLayer[] }): CalcResult<{ totalResistanceKW: number; heatW: number; layers: LayerResult[] }> {
  const errors: string[] = [];
  const a = requirePositive("Area", i.areaM2, errors);
  const th = requireRange("Hot-side temperature", i.hotC, -50, 150, "°C", errors);
  const tc = requireRange("Cold-side temperature", i.coldC, -50, 150, "°C", errors);
  if (!i.layers.length) errors.push("Add at least one layer.");
  const rs = i.layers.map((l, idx) => {
    const L = requirePositive(`Layer ${idx + 1} thickness`, l.thicknessMm, errors);
    const k = requirePositive(`Layer ${idx + 1} conductivity`, l.kWmK, errors);
    return { name: l.name || `Layer ${idx + 1}`, r: L / 1000 / (k * a) };
  });
  if (errors.length) return { ok: false, errors };
  const total = rs.reduce((s, r) => s + r.r, 0);
  const q = (th - tc) / total;
  const warnings = i.layers.some((l) => !l.source.trim()) ? ["One or more layers have no cited conductivity source."] : [];
  return ok({ totalResistanceKW: total, heatW: q, layers: rs.map((r) => ({ name: r.name, resistanceKW: r.r, dropK: q * r.r })) }, warnings);
}

/** Saturation vapour pressure, Magnus form: e_s = A · exp(B·T / (T + C)) [hPa], T in °C (over water). */
export function magnus(tC: number, A: number, B: number, C: number): number {
  return A * Math.exp((B * tC) / (tC + C));
}

export interface EvaporationOutput { heatW: number; esSurfaceHPa: number; eAirHPa: number; vpdHPa: number; dewPointC: number }
/** Evaporative cooling Q = ṁ_evap · h_fg; plus vapour pressure difference (surface saturated vs ambient air). */
export function evaporation(i: { rateGh: Num; latentKJkg: Num; surfaceC: Num; ambientC: Num; rhPct: Num; magnusA: Num; magnusB: Num; magnusC: Num }): CalcResult<EvaporationOutput> {
  const errors: string[] = [];
  const rate = requireNonNegative("Evaporation rate", i.rateGh, errors);
  const hfg = requireRange("Latent heat of vaporisation", i.latentKJkg, 1000, 3000, "kJ/kg", errors);
  const ts = requireRange("Wet surface temperature", i.surfaceC, -40, 60, "°C", errors);
  const ta = requireRange("Ambient temperature", i.ambientC, -40, 60, "°C", errors);
  const rh = requireRange("Relative humidity", i.rhPct, 0, 100, "%", errors);
  const A = requirePositive("Magnus A", i.magnusA, errors);
  const B = requirePositive("Magnus B", i.magnusB, errors);
  const C = requirePositive("Magnus C", i.magnusC, errors);
  if (errors.length) return { ok: false, errors };
  if (rh === 0) return { ok: false, errors: ["Relative humidity must be greater than 0 % to compute a dew point."] };
  const esS = magnus(ts, A, B, C);
  const eA = (rh / 100) * magnus(ta, A, B, C);
  const vpd = esS - eA;
  const gamma = Math.log(eA / A);
  const dewPointC = (C * gamma) / (B - gamma);
  const warnings: string[] = [];
  if (vpd <= 0) warnings.push("Vapour pressure at the wet surface is not above the air's. No net evaporation is expected; condensation may occur.");
  if (rate > 0 && vpd > 0 && vpd < 5) warnings.push("Small vapour pressure difference. The entered evaporation rate may not be achievable.");
  return ok({ heatW: (rate * hfg) / 3600, esSurfaceHPa: esS, eAirHPa: eA, vpdHPa: vpd, dewPointC }, warnings);
}

export interface TecOutput { coolingW: number; electricalW: number; hotSideW: number; cop: number; voltageV: number; deltaTK: number }
/**
 * Thermoelectric module (standard lumped model, per module, then × modules):
 *   Q_c = α·I·T_c − ½·I²·R − K·ΔT ;  P = α·I·ΔT + I²·R ;  Q_h = Q_c + P ;  V = α·ΔT + I·R
 * T in kelvin. α, R, K are module parameters derived from the datasheet.
 */
export function thermoelectric(i: { seebeckVK: Num; resistanceOhm: Num; conductanceWK: Num; currentA: Num; coldC: Num; hotC: Num; modules: Num }): CalcResult<TecOutput> {
  const errors: string[] = [];
  const a = requirePositive("Seebeck coefficient", i.seebeckVK, errors);
  const r = requirePositive("Electrical resistance", i.resistanceOhm, errors);
  const k = requirePositive("Thermal conductance", i.conductanceWK, errors);
  const I = requireNonNegative("Current", i.currentA, errors);
  const tc = requireRange("Cold-side temperature", i.coldC, -40, 100, "°C", errors);
  const th = requireRange("Hot-side temperature", i.hotC, -40, 150, "°C", errors);
  const n = requirePositive("Number of modules", i.modules, errors);
  if (errors.length) return { ok: false, errors };
  const Tc = tc + 273.15;
  const dT = th - tc;
  const qc = a * I * Tc - 0.5 * I * I * r - k * dT;
  const p = a * I * dT + I * I * r;
  if (!(p > 0)) return { ok: false, errors: ["Electrical input must be greater than 0. Increase the current."] };
  const warnings: string[] = [];
  if (qc <= 0) warnings.push("No net cooling at this current and temperature difference.");
  if (dT < 0) warnings.push("Hot side is colder than cold side. Check the temperatures.");
  return ok({ coolingW: qc * n, electricalW: p * n, hotSideW: (qc + p) * n, cop: qc / p, voltageV: a * dT + I * r, deltaTK: dT }, warnings);
}

export interface BalanceOutput { convectiveGainW: number; demandW: number }
/**
 * Simplified steady energy balance for cooling demand (NOT a physiological model):
 * demand = (M − W) + h·A·(T_ambient − T_skin) + radiant gain − evaporative loss
 */
export function coolingDemand(i: { metabolicW: Num; externalWorkW: Num; hWm2K: Num; areaM2: Num; skinC: Num; ambientC: Num; radiantW: Num; evaporativeLossW: Num }): CalcResult<BalanceOutput> {
  const errors: string[] = [];
  const m = requireNonNegative("Metabolic heat production", i.metabolicW, errors);
  const w = i.externalWorkW == null ? 0 : requireNonNegative("External work", i.externalWorkW, errors);
  const h = requireNonNegative("Heat transfer coefficient", i.hWm2K, errors);
  const a = requireNonNegative("Area", i.areaM2, errors);
  const ts = requireRange("Skin temperature", i.skinC, 20, 45, "°C", errors);
  const ta = requireRange("Ambient temperature", i.ambientC, -20, 60, "°C", errors);
  const rad = i.radiantW == null ? 0 : requireFinite("Radiant gain", i.radiantW, errors);
  const ev = i.evaporativeLossW == null ? 0 : requireNonNegative("Evaporative loss", i.evaporativeLossW, errors);
  if (errors.length) return { ok: false, errors };
  if (w > m) return { ok: false, errors: ["External work cannot exceed metabolic heat production."] };
  const conv = h * a * (ta - ts);
  const demand = m - w + conv + rad - ev;
  const warnings = demand < 0 ? ["Negative demand: under these inputs the body loses heat without active cooling."] : [];
  return ok({ convectiveGainW: conv, demandW: demand }, warnings);
}

export interface PipeFlowOutput {
  velocityMs: number; reynolds: number; regime: "laminar" | "transitional" | "turbulent"; frictionFactor: number;
  pressureDropPa: number; hydraulicW: number; pumpElectricalW: number;
}
/**
 * Pressure drop and pump power for a liquid loop in a smooth round tube (Darcy–Weisbach):
 *   v = Q / (π D²/4) ;  Re = ρ v D / μ
 *   f = 64 / Re (Re < 2300) ;  f = 0.3164 · Re^−0.25 (Blasius, smooth tube, 4000 ≤ Re ≤ 1e5)
 *   Transitional 2300 ≤ Re < 4000: the larger of the two (conservative), with a warning.
 *   Δp = (f · L / D + ΣK) · ρ v² / 2 ;  hydraulic W = Δp · Q ;  pump electrical W = hydraulic / η_pump
 * Fluid properties must come from a cited source at the operating temperature.
 */
export function pipeFlow(i: { flowLmin: Num; innerDiameterMm: Num; lengthM: Num; densityKgM3: Num; viscosityPaS: Num; minorLossK: Num; pumpEfficiency: Num }): CalcResult<PipeFlowOutput> {
  const errors: string[] = [];
  const flow = requirePositive("Flow rate", i.flowLmin, errors);
  const dmm = requirePositive("Inner diameter", i.innerDiameterMm, errors);
  const len = requirePositive("Tube length", i.lengthM, errors);
  const rho = requirePositive("Density", i.densityKgM3, errors);
  const mu = requirePositive("Dynamic viscosity", i.viscosityPaS, errors);
  const k = i.minorLossK == null ? 0 : requireNonNegative("Minor loss coefficient", i.minorLossK, errors);
  const eta = requireFraction("Pump efficiency", i.pumpEfficiency, errors, false);
  if (errors.length) return { ok: false, errors };
  const q = flow / 1000 / 60; // m³/s
  const d = dmm / 1000;
  const v = q / ((Math.PI * d * d) / 4);
  const re = (rho * v * d) / mu;
  const lam = 64 / re;
  const blasius = 0.3164 * Math.pow(re, -0.25);
  const warnings: string[] = [];
  let f: number;
  let regime: PipeFlowOutput["regime"];
  if (re < 2300) { f = lam; regime = "laminar"; }
  else if (re < 4000) { f = Math.max(lam, blasius); regime = "transitional"; warnings.push("Transitional flow (2300 ≤ Re < 4000). The friction factor is uncertain; the larger estimate is used."); }
  else { f = blasius; regime = "turbulent"; if (re > 1e5) warnings.push("Re above 1e5 is outside the Blasius range."); }
  if (i.minorLossK == null) warnings.push("Fittings, connectors and bends are excluded (ΣK blank).");
  const dp = (f * (len / d) + k) * (rho * v * v) / 2;
  const hyd = dp * q;
  return ok({ velocityMs: v, reynolds: re, regime, frictionFactor: f, pressureDropPa: dp, hydraulicW: hyd, pumpElectricalW: hyd / eta }, warnings);
}

export interface SensitivityRow { key: string; base: number; low: number | null; high: number | null; swing: number | null }
/**
 * One-at-a-time sensitivity: each parameter is moved by ±fraction of its base value while the others stay at base.
 * Rows are sorted by swing |high − low| (largest first), i.e. a tornado chart order. Says nothing about interactions.
 */
export function oatSensitivity<P extends Record<string, number>>(base: P, keys: (keyof P & string)[], f: (p: P) => number | null, fraction = 0.2): { baseValue: number | null; rows: SensitivityRow[] } {
  const baseValue = f(base);
  const rows = keys.map((key) => {
    const low = f({ ...base, [key]: base[key] * (1 - fraction) });
    const high = f({ ...base, [key]: base[key] * (1 + fraction) });
    return { key, base: base[key], low, high, swing: low != null && high != null ? Math.abs(high - low) : null };
  });
  rows.sort((a, b) => (b.swing ?? -1) - (a.swing ?? -1));
  return { baseValue, rows };
}

/** One-at-a-time sensitivity sweep: evaluates f across values of one parameter. */
export function sweep(values: number[], f: (x: number) => number | null): { x: number; y: number | null }[] {
  return values.map((x) => {
    const y = f(x);
    return { x, y: y != null && Number.isFinite(y) ? y : null };
  });
}

export function linspace(a: number, b: number, n: number): number[] {
  if (n < 2) return [a];
  return Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));
}

/* ------------------------------------------------------- Component list */

export interface ComponentTotals {
  byCurrency: { currency: string; total: number; shipping: number; lines: number }[];
  missingPrice: number;
  estimatedPrice: number;
  missingQuantity: number;
  massG: number;
  massMissing: number;
  powerW: number;
  powerMissing: number;
}

export function componentTotals(items: ComponentItem[]): ComponentTotals {
  const cur = new Map<string, { total: number; shipping: number; lines: number }>();
  let missingPrice = 0, estimatedPrice = 0, missingQuantity = 0, massG = 0, massMissing = 0, powerW = 0, powerMissing = 0;
  for (const it of items) {
    const qty = isNum(it.quantity) && it.quantity >= 0 ? it.quantity : null;
    if (qty === null) missingQuantity++;
    if (!isNum(it.unitPrice) || qty === null || !it.currency.trim()) missingPrice++;
    else {
      const code = it.currency.trim().toUpperCase();
      const e = cur.get(code) ?? { total: 0, shipping: 0, lines: 0 };
      e.total += it.unitPrice * qty;
      e.shipping += isNum(it.shippingCost) ? it.shippingCost : 0;
      e.lines++;
      cur.set(code, e);
      if (it.priceStatus === "estimated") estimatedPrice++;
    }
    if (isNum(it.unitMassG) && qty !== null) massG += it.unitMassG * qty;
    else massMissing++;
    if (isNum(it.unitPowerW) && qty !== null) powerW += it.unitPowerW * qty;
    else powerMissing++;
  }
  return {
    byCurrency: [...cur.entries()].map(([currency, v]) => ({ currency, ...v })).sort((a, b) => a.currency.localeCompare(b.currency)),
    missingPrice, estimatedPrice, missingQuantity, massG, massMissing, powerW, powerMissing,
  };
}

/* ------------------------------------------------------------- FMEA */

/** Risk priority number = S × O × D (each 1–10). Null if any rating is missing. */
export function rpn(s: Num, o: Num, d: Num): number | null {
  return isNum(s) && isNum(o) && isNum(d) ? s * o * d : null;
}

/* -------------------------------------------------------------- Progress */

const STAGE_WEIGHT: Record<TaskStage, number> = { backlog: 0, research: 0.5, design: 0.5, implementation: 0.5, testing: 0.5, review: 0.5, completed: 1 };

export function progress(tasks: { stage: TaskStage }[]): { done: number; inProgress: number; total: number; percent: number } {
  const total = tasks.length;
  const done = tasks.filter((t) => t.stage === "completed").length;
  const inProgress = tasks.filter((t) => t.stage !== "completed" && t.stage !== "backlog").length;
  // Completed counts as 1, any active stage as 0.5, backlog as 0.
  const percent = total === 0 ? 0 : Math.round((tasks.reduce((s, t) => s + STAGE_WEIGHT[t.stage], 0) / total) * 100);
  return { done, inProgress, total, percent };
}
