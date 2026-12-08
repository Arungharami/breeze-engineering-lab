import { test } from "node:test";
import assert from "node:assert/strict";
import {
  runtime, RUNTIME_EXAMPLE, sumLoads, toLoadSide, storageDuration, liquidTransport, heatRejection, componentTotals, progress,
  powerBudget, isIllustrativeExample, batteryDetails, convection, conductionSeries, magnus, evaporation, thermoelectric,
  coolingDemand, rpn, sweep, linspace,
} from "../lib/calc.ts";
import { createSeedWorkspace } from "../lib/seed.ts";
import type { ComponentItem, PowerComponent } from "../lib/types.ts";

const close = (a: number, b: number, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);
const pc = (p: Partial<PowerComponent>): PowerComponent => ({ id: "x", name: "x", category: "other", activeW: 0, idleW: 0, dutyFraction: null, measuredAt: "load", source: "", notes: "", ...p });

test("illustrative runtime example ≈ 3.83 h", () => {
  const r = runtime(RUNTIME_EXAMPLE);
  assert.ok(r.ok);
  close(r.value.deliveredWh, 72);
  close(r.value.averageLoadW, 18.8);
  assert.equal(r.value.runtimeH.toFixed(2), "3.83");
});

test("runtime rejects invalid inputs", () => {
  for (const p of [
    { batteryWh: 0 }, { batteryWh: -5 }, { batteryWh: null }, { batteryWh: Infinity }, { batteryWh: NaN }, { usableFraction: 1.2 },
    { usableFraction: 0 }, { efficiency: 0 }, { efficiency: 1.01 }, { dutyFraction: -0.1 }, { dutyFraction: 1.5 }, { activeLoadW: -1 },
    { activeLoadW: 0, idleLoadW: 0 },
  ]) assert.equal(runtime({ ...RUNTIME_EXAMPLE, ...p }).ok, false, JSON.stringify(p));
});

test("duty 0 and 1 edges", () => {
  const a = runtime({ ...RUNTIME_EXAMPLE, dutyFraction: 1 });
  assert.ok(a.ok); close(a.value.averageLoadW, 30);
  const b = runtime({ ...RUNTIME_EXAMPLE, dutyFraction: 0 });
  assert.ok(b.ok); close(b.value.runtimeH, 36);
});

test("battery-side loads apply conversion loss exactly once", () => {
  close(toLoadSide(10, "battery", 0.9), 9);
  close(toLoadSide(10, "load", 0.9), 10);
  // 80 Wh usable at the battery; a 20 W battery-side draw lasts 4 h regardless of η.
  const l = sumLoads([pc({ activeW: 20, idleW: 20, measuredAt: "battery" })], 0.9);
  const r = runtime({ batteryWh: 100, usableFraction: 0.8, efficiency: 0.9, activeLoadW: l.activeW, idleLoadW: l.idleW, dutyFraction: 0.5 });
  assert.ok(r.ok); close(r.value.runtimeH, 4);
});

test("per-component duty overrides the global duty", () => {
  // a: 10 W/1 W at duty 0.5 → 5.5 W; b: 4 W/4 W at global 0.6 → 4 W; average 9.5 W; 72 Wh / 9.5 W = 7.5789 h
  const comps = [pc({ id: "a", activeW: 10, idleW: 1, dutyFraction: 0.5 }), pc({ id: "b", activeW: 4, idleW: 4 })];
  const ws = createSeedWorkspace();
  const b = powerBudget({ ...ws.power, inputMode: "table" }, comps);
  assert.ok(b.perComponentDuty);
  assert.ok(b.result.ok); close(b.result.value.averageLoadW, 9.5); close(b.result.value.runtimeH, 72 / 9.5);
  assert.deepEqual(sumLoads([pc({ name: "bad", activeW: 1, idleW: 1, dutyFraction: 2 })], 0.9, 0.5).invalid, ["bad"]);
});

test("sumLoads reports incomplete and invalid rows", () => {
  const t = sumLoads([pc({ name: "A", activeW: 5, idleW: 1 }), pc({ name: "B", activeW: null, idleW: 1 }), pc({ name: "C", activeW: -1, idleW: 1 })], 0.9);
  close(t.activeW, 5); close(t.idleW, 1);
  assert.deepEqual(t.incomplete, ["B"]); assert.deepEqual(t.invalid, ["C"]);
});

test("seed power settings are the labelled illustrative example", () => {
  const ws = createSeedWorkspace();
  assert.ok(isIllustrativeExample(ws.power));
  const r = powerBudget(ws.power, ws.powerComponents).result;
  assert.ok(r.ok); assert.equal(r.value.runtimeH.toFixed(2), "3.83");
  const mb = powerBudget({ ...ws.power, manualMeasuredAt: "battery" }, []).result;
  assert.ok(mb.ok); close(mb.value.averageLoadW, 18.8 * 0.9);
});

test("battery details: Ah, mass, current", () => {
  // 100 Wh / 14.8 V = 6.7568 Ah; 100 / 200 Wh/kg = 0.5 kg; 18.8 W / 0.9 / 14.8 V = 1.41141 A
  const r = batteryDetails({ batteryWh: 100, voltageV: 14.8, specificEnergyWhKg: 200, averageLoadW: 18.8, peakLoadW: 30, efficiency: 0.9 });
  assert.ok(r.ok);
  close(r.value.capacityAh, 100 / 14.8); close(r.value.massKg!, 0.5); close(r.value.averageCurrentA!, 18.8 / 0.9 / 14.8);
  close(r.value.peakCurrentA!, 30 / 0.9 / 14.8);
  assert.equal(batteryDetails({ batteryWh: 100, voltageV: 0, specificEnergyWhKg: null, averageLoadW: null, peakLoadW: null, efficiency: 0.9 }).ok, false);
  assert.equal(batteryDetails({ batteryWh: 100, voltageV: 12, specificEnergyWhKg: 5000, averageLoadW: null, peakLoadW: null, efficiency: 0.9 }).ok, false);
});

test("stored energy and duration", () => {
  const r = storageDuration({ massKg: 1, latentHeatKJkg: 200, specificHeatKJkgK: null, sensibleDeltaK: null, usableFraction: 1, heatLoadW: 100 });
  assert.ok(r.ok); close(r.value.usableWh, 200 / 3.6); close(r.value.durationH, 2 / 3.6);
  const s = storageDuration({ massKg: 2, latentHeatKJkg: 0, specificHeatKJkgK: 4, sensibleDeltaK: 10, usableFraction: 0.5, heatLoadW: 50 });
  assert.ok(s.ok); close(s.value.usableKJ, 40);
  assert.equal(storageDuration({ massKg: 1, latentHeatKJkg: 0, specificHeatKJkgK: null, sensibleDeltaK: null, usableFraction: 1, heatLoadW: 100 }).ok, false);
});

test("liquid heat transport Q = m·cp·ΔT", () => {
  const r = liquidTransport({ flowLmin: 1, densityKgM3: 1000, specificHeatJkgK: 4180, deltaTK: 5 });
  assert.ok(r.ok); close(r.value.heatW, (1000 / 60 / 1000) * 4180 * 5);
  assert.equal(liquidTransport({ flowLmin: 1, densityKgM3: 1000, specificHeatJkgK: 4180, deltaTK: 0 }).ok, false);
});

test("heat rejection = extracted + electrical", () => {
  const r = heatRejection({ extractedW: 200, electricalW: 80 });
  assert.ok(r.ok); close(r.value.rejectedW, 280); close(r.value.cop, 2.5);
  assert.equal(heatRejection({ extractedW: 200, electricalW: 0 }).ok, false);
});

test("convection Q = hA(Ts − Tf)", () => {
  // 10 × 1.8 × (34 − 40) = −108 W (heat gained by the surface)
  const r = convection({ hWm2K: 10, areaM2: 1.8, surfaceC: 34, fluidC: 40 });
  assert.ok(r.ok); close(r.value.heatW, -108); close(r.value.resistanceKW, 1 / 18);
  assert.equal(convection({ hWm2K: 0, areaM2: 1, surfaceC: 34, fluidC: 20 }).ok, false);
  assert.equal(convection({ hWm2K: 10, areaM2: 1, surfaceC: 500, fluidC: 20 }).ok, false);
});

test("series conduction R = L/(kA), Q = ΔT/ΣR", () => {
  // 2 mm @ 0.04 → 0.05 K/W; 1 mm @ 0.2 → 0.005 K/W; ΣR = 0.055; Q = 20 / 0.055 = 363.636 W
  const r = conductionSeries({ areaM2: 1, hotC: 34, coldC: 14, layers: [
    { id: "a", name: "Foam", thicknessMm: 2, kWmK: 0.04, source: "x" }, { id: "b", name: "Film", thicknessMm: 1, kWmK: 0.2, source: "" },
  ] });
  assert.ok(r.ok); close(r.value.totalResistanceKW, 0.055); close(r.value.heatW, 20 / 0.055, 1e-9);
  close(r.value.layers[0].dropK, (20 / 0.055) * 0.05, 1e-9);
  assert.equal(r.warnings.length, 1);
  assert.equal(conductionSeries({ areaM2: 1, hotC: 34, coldC: 14, layers: [] }).ok, false);
});

test("Magnus saturation vapour pressure and evaporation", () => {
  close(magnus(0, 6.1094, 17.625, 243.04), 6.1094);
  const e20 = magnus(20, 6.1094, 17.625, 243.04);
  assert.ok(e20 > 23.3 && e20 < 23.45, String(e20)); // ≈ 23.37 hPa at 20 °C
  const base = { rateGh: 100, latentKJkg: 2400, surfaceC: 30, ambientC: 30, rhPct: 50, magnusA: 6.1094, magnusB: 17.625, magnusC: 243.04 };
  const r = evaporation(base);
  assert.ok(r.ok); close(r.value.heatW, (100 * 2400) / 3600); // 66.667 W
  close(r.value.vpdHPa, r.value.esSurfaceHPa * 0.5, 1e-9);
  const sat = evaporation({ ...base, rhPct: 100 });
  assert.ok(sat.ok); close(sat.value.dewPointC, 30, 1e-9); assert.ok(sat.warnings.some((w) => /No net evaporation/.test(w)));
  assert.equal(evaporation({ ...base, rhPct: 120 }).ok, false);
});

test("thermoelectric module model", () => {
  // α=0.05 V/K, R=2 Ω, K=0.5 W/K, I=3 A, Tc=20 °C, Th=40 °C
  // Qc = 0.05·3·293.15 − ½·9·2 − 0.5·20 = 24.9725 W ; P = 0.05·3·20 + 9·2 = 21 W ; V = 7 V
  const r = thermoelectric({ seebeckVK: 0.05, resistanceOhm: 2, conductanceWK: 0.5, currentA: 3, coldC: 20, hotC: 40, modules: 2 });
  assert.ok(r.ok);
  close(r.value.coolingW, 2 * 24.9725, 1e-9); close(r.value.electricalW, 42); close(r.value.hotSideW, 2 * 45.9725, 1e-9);
  close(r.value.cop, 24.9725 / 21, 1e-12); close(r.value.voltageV, 7);
  assert.equal(thermoelectric({ seebeckVK: 0.05, resistanceOhm: 2, conductanceWK: 0.5, currentA: 0, coldC: 20, hotC: 20, modules: 1 }).ok, false);
});

test("cooling demand energy balance", () => {
  // 400 − 0 + 10·1.8·(40 − 34) + 50 − 200 = 358 W
  const r = coolingDemand({ metabolicW: 400, externalWorkW: 0, hWm2K: 10, areaM2: 1.8, skinC: 34, ambientC: 40, radiantW: 50, evaporativeLossW: 200 });
  assert.ok(r.ok); close(r.value.convectiveGainW, 108); close(r.value.demandW, 358);
  assert.equal(coolingDemand({ metabolicW: 100, externalWorkW: 200, hWm2K: 10, areaM2: 1.8, skinC: 34, ambientC: 40, radiantW: 0, evaporativeLossW: 0 }).ok, false);
});

test("component totals keep currencies separate and count gaps", () => {
  const base: ComponentItem = { id: "", libraryId: "", subsystem: "", part: "", manufacturer: "", mpn: "", quantity: 1, unitPrice: null, currency: "", priceStatus: "missing", shippingCost: null, unitMassG: null, unitPowerW: null, supplierUrl: "", datasheetUrl: "", sourceDate: "", procurement: "not-started", alternatives: "", assumptions: "" };
  const t = componentTotals([
    { ...base, id: "1", quantity: 2, unitPrice: 10, currency: "usd", unitMassG: 50, unitPowerW: 1, shippingCost: 5, priceStatus: "estimated" },
    { ...base, id: "2", quantity: 1, unitPrice: 5, currency: "EUR", unitMassG: 20 },
    { ...base, id: "3", quantity: 3, unitPrice: 1.5, currency: "USD" },
    { ...base, id: "4", quantity: 1 },
    { ...base, id: "5", quantity: 1, unitPrice: 9 },
  ]);
  assert.deepEqual(t.byCurrency, [{ currency: "EUR", total: 5, shipping: 0, lines: 1 }, { currency: "USD", total: 24.5, shipping: 5, lines: 2 }]);
  assert.equal(t.missingPrice, 2); assert.equal(t.estimatedPrice, 1); close(t.massG, 120); assert.equal(t.massMissing, 3); close(t.powerW, 2);
});

test("FMEA RPN, sweep and progress", () => {
  assert.equal(rpn(9, 3, 4), 108); assert.equal(rpn(9, null, 4), null);
  assert.deepEqual(linspace(0, 1, 3), [0, 0.5, 1]);
  assert.deepEqual(sweep([1, 2], (x) => (x === 2 ? Infinity : x * 2)), [{ x: 1, y: 2 }, { x: 2, y: null }]);
  assert.deepEqual(progress([]), { done: 0, inProgress: 0, total: 0, percent: 0 });
  assert.equal(progress([{ stage: "completed" }, { stage: "backlog" }, { stage: "design" }, { stage: "backlog" }]).percent, 38);
});

test("decision weight sensitivity finds weights the leader depends on", async () => {
  const { weightSensitivity, leader } = await import("../lib/concepts.ts");
  const ws = createSeedWorkspace();
  assert.equal(leader(ws), null); // nothing scored in the seed
  ws.criteria = [{ id: "a", name: "A", weight: 1, note: "" }, { id: "b", name: "B", weight: 1, note: "" }];
  ws.concepts = ws.concepts.slice(0, 2);
  const [x, y] = ws.concepts.map((c) => c.id);
  ws.decision.scores = { [x]: { a: 5, b: 1 }, [y]: { a: 1, b: 4 } }; // x leads 3.0 vs 2.5
  assert.equal(leader(ws), x);
  const s = weightSensitivity(ws, 0.5);
  assert.equal(s.baseLeader, x);
  const a = s.rows.find((r) => r.criterionId === "a")!;
  const b = s.rows.find((r) => r.criterionId === "b")!;
  assert.equal(a.zeroLeader, y); // removing A hands the lead to y
  assert.equal(a.changesLeader, true);
  assert.equal(b.highLeader, y); // B × 1.5: x = (5 + 1.5)/2.5 = 2.6, y = (1 + 6)/2.5 = 2.8 → y leads
  assert.equal(b.changesLeader, true);
});
