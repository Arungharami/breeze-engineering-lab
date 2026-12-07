import { test } from "node:test";
import assert from "node:assert/strict";
import {
  runtime, RUNTIME_EXAMPLE, sumLoads, toLoadSide, storageDuration, liquidTransport, heatRejection,
  componentTotals, progress, powerBudget, isIllustrativeExample,
} from "../lib/calc.ts";
import { createSeedWorkspace } from "../lib/seed.ts";
import type { ComponentItem } from "../lib/types.ts";

const close = (a: number, b: number, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);

test("illustrative runtime example ≈ 3.83 h", () => {
  const r = runtime(RUNTIME_EXAMPLE);
  assert.ok(r.ok);
  close(r.value.deliveredWh, 72);
  close(r.value.averageLoadW, 18.8);
  close(r.value.runtimeH, 72 / 18.8);
  assert.equal(r.value.runtimeH.toFixed(2), "3.83");
});

test("runtime rejects invalid inputs", () => {
  const bad = (patch: object) => runtime({ ...RUNTIME_EXAMPLE, ...patch });
  for (const p of [
    { batteryWh: 0 }, { batteryWh: -5 }, { batteryWh: null }, { batteryWh: Infinity }, { batteryWh: NaN },
    { usableFraction: 1.2 }, { usableFraction: 0 }, { efficiency: 0 }, { efficiency: 1.01 },
    { dutyFraction: -0.1 }, { dutyFraction: 1.5 }, { activeLoadW: -1 },
  ]) {
    const r = bad(p);
    assert.equal(r.ok, false, JSON.stringify(p));
  }
  const zero = bad({ activeLoadW: 0, idleLoadW: 0 });
  assert.equal(zero.ok, false);
  assert.match(!zero.ok ? zero.errors[0] : "", /Average electrical load/);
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
  // 20 W drawn from the battery for 72 Wh usable (before losses) → 72*0.8... use explicit case:
  // capacity 100, usable 0.8 → 80 Wh at the battery. A 20 W battery-side draw lasts 4 h regardless of η.
  const loads = sumLoads([{ id: "a", name: "x", activeW: 20, idleW: 20, measuredAt: "battery", source: "", notes: "" }], 0.9);
  const r = runtime({ batteryWh: 100, usableFraction: 0.8, efficiency: 0.9, activeLoadW: loads.activeW, idleLoadW: loads.idleW, dutyFraction: 0.5 });
  assert.ok(r.ok); close(r.value.runtimeH, 4);
});

test("sumLoads reports incomplete and invalid rows", () => {
  const t = sumLoads([
    { id: "a", name: "A", activeW: 5, idleW: 1, measuredAt: "load", source: "", notes: "" },
    { id: "b", name: "B", activeW: null, idleW: 1, measuredAt: "load", source: "", notes: "" },
    { id: "c", name: "C", activeW: -1, idleW: 1, measuredAt: "load", source: "", notes: "" },
  ], 0.9);
  close(t.activeW, 5); close(t.idleW, 1);
  assert.deepEqual(t.incomplete, ["B"]); assert.deepEqual(t.invalid, ["C"]);
});

test("seed power settings are the labelled illustrative example", () => {
  const ws = createSeedWorkspace();
  assert.ok(isIllustrativeExample(ws.power));
  const r = powerBudget(ws.power, ws.powerComponents).result;
  assert.ok(r.ok); assert.equal(r.value.runtimeH.toFixed(2), "3.83");
  const manualBattery = powerBudget({ ...ws.power, manualMeasuredAt: "battery" }, []).result;
  assert.ok(manualBattery.ok); close(manualBattery.value.averageLoadW, 18.8 * 0.9);
});

test("stored energy and duration", () => {
  // 1 kg, 200 kJ/kg latent, no sensible, 100% usable, 100 W → 200 kJ = 55.56 Wh → 0.5556 h
  const r = storageDuration({ massKg: 1, latentHeatKJkg: 200, specificHeatKJkgK: null, sensibleDeltaK: null, usableFraction: 1, heatLoadW: 100 });
  assert.ok(r.ok); close(r.value.usableWh, 200 / 3.6); close(r.value.durationH, 2 / 3.6);
  const s = storageDuration({ massKg: 2, latentHeatKJkg: 0, specificHeatKJkgK: 4, sensibleDeltaK: 10, usableFraction: 0.5, heatLoadW: 50 });
  assert.ok(s.ok); close(s.value.usableKJ, 40);
  assert.equal(storageDuration({ massKg: 0, latentHeatKJkg: 200, specificHeatKJkgK: null, sensibleDeltaK: null, usableFraction: 1, heatLoadW: 100 }).ok, false);
  assert.equal(storageDuration({ massKg: 1, latentHeatKJkg: 0, specificHeatKJkgK: null, sensibleDeltaK: null, usableFraction: 1, heatLoadW: 100 }).ok, false);
});

test("liquid heat transport Q = m·cp·ΔT", () => {
  // 1 L/min, 1000 kg/m³, 4180 J/kg·K, 5 K → 0.016667 kg/s × 4180 × 5 = 348.33 W
  const r = liquidTransport({ flowLmin: 1, densityKgM3: 1000, specificHeatJkgK: 4180, deltaTK: 5 });
  assert.ok(r.ok); close(r.value.heatW, 1000 / 60 / 1000 * 4180 * 5, 1e-9);
  assert.equal(liquidTransport({ flowLmin: 1, densityKgM3: 1000, specificHeatJkgK: 4180, deltaTK: 0 }).ok, false);
});

test("heat rejection = extracted + electrical", () => {
  const r = heatRejection({ extractedW: 200, electricalW: 80 });
  assert.ok(r.ok); close(r.value.rejectedW, 280); close(r.value.cop, 2.5);
  assert.equal(heatRejection({ extractedW: 200, electricalW: 0 }).ok, false);
});

test("component totals keep currencies separate and count gaps", () => {
  const base: ComponentItem = { id: "", subsystem: "", part: "", manufacturer: "", mpn: "", quantity: 1, unitPrice: null, currency: "", unitMassG: null, unitPowerW: null, supplierUrl: "", sourceDate: "", assumptions: "" };
  const t = componentTotals([
    { ...base, id: "1", quantity: 2, unitPrice: 10, currency: "usd", unitMassG: 50, unitPowerW: 1 },
    { ...base, id: "2", quantity: 1, unitPrice: 5, currency: "EUR", unitMassG: 20 },
    { ...base, id: "3", quantity: 3, unitPrice: 1.5, currency: "USD" },
    { ...base, id: "4", quantity: 1 },
    { ...base, id: "5", quantity: 1, unitPrice: 9 },
  ]);
  assert.deepEqual(t.byCurrency, [{ currency: "EUR", total: 5, lines: 1 }, { currency: "USD", total: 24.5, lines: 2 }]);
  assert.equal(t.missingPrice, 2); close(t.massG, 120); assert.equal(t.massMissing, 3); close(t.powerW, 2);
});

test("progress from task status", () => {
  assert.deepEqual(progress([]), { done: 0, inProgress: 0, total: 0, percent: 0 });
  assert.equal(progress([{ status: "done" }, { status: "todo" }, { status: "in-progress" }, { status: "todo" }]).percent, 38);
});
