// Cross-implementation check: lib/calc.ts against hand-derived reference cases.
// calculations/test_breeze_calcs.py runs the same file against the Python mirror.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as calc from "../lib/calc.ts";

interface Case { id: string; fn: string; inputs: Record<string, unknown>; expected: Record<string, number>; relTol: number; derivation: string }
const doc = JSON.parse(readFileSync(new URL("../calculations/reference_cases.json", import.meta.url), "utf8")) as { cases: Case[] };

const FNS: Record<string, (i: never) => calc.CalcResult<Record<string, unknown>>> = {
  runtime: calc.runtime, storageDuration: calc.storageDuration, liquidTransport: calc.liquidTransport, heatRejection: calc.heatRejection,
  convection: calc.convection, conductionSeries: calc.conductionSeries, thermoelectric: calc.thermoelectric, coolingDemand: calc.coolingDemand,
  pipeFlow: calc.pipeFlow,
} as never;

test("reference case file covers every mapped function", () => {
  assert.ok(doc.cases.length >= 10);
  for (const c of doc.cases) assert.ok(FNS[c.fn], `no TS function for ${c.fn}`);
});

for (const c of doc.cases) {
  test(`${c.id} ${c.fn} matches hand derivation`, () => {
    const r = FNS[c.fn](c.inputs as never);
    assert.ok(r.ok, `${c.id}: ${!r.ok ? r.errors.join("; ") : ""}`);
    for (const [k, want] of Object.entries(c.expected)) {
      const got = r.value[k] as number;
      assert.ok(Math.abs(got - want) <= c.relTol * Math.max(1, Math.abs(want)), `${c.id}.${k}: ${got} != ${want}`);
    }
  });
}

test("pipe flow regimes, transitional choice and invalid inputs", () => {
  const base = { flowLmin: 0.5, innerDiameterMm: 6, lengthM: 10, densityKgM3: 1000, viscosityPaS: 0.001, minorLossK: 0, pumpEfficiency: 0.5 };
  const lam = calc.pipeFlow(base);
  assert.ok(lam.ok); assert.equal(lam.value.regime, "laminar");
  const tr = calc.pipeFlow({ ...base, flowLmin: 1, innerDiameterMm: 6 }); // Re ≈ 3537
  assert.ok(tr.ok); assert.equal(tr.value.regime, "transitional");
  assert.equal(tr.value.frictionFactor, Math.max(64 / tr.value.reynolds, 0.3164 * tr.value.reynolds ** -0.25));
  assert.ok(tr.warnings.some((w) => /Transitional/.test(w)));
  assert.ok(calc.pipeFlow({ ...base, minorLossK: null }).ok);
  for (const p of [{ flowLmin: 0 }, { innerDiameterMm: -1 }, { viscosityPaS: null }, { pumpEfficiency: 0 }, { pumpEfficiency: 1.2 }, { minorLossK: -1 }, { lengthM: Infinity }]) {
    assert.equal(calc.pipeFlow({ ...base, ...p }).ok, false, JSON.stringify(p));
  }
  // Pressure drop scales linearly with length in laminar flow (Hagen–Poiseuille).
  const twice = calc.pipeFlow({ ...base, lengthM: 20 });
  assert.ok(lam.ok && twice.ok);
  assert.ok(Math.abs(twice.value.pressureDropPa / lam.value.pressureDropPa - 2) < 1e-12);
});

test("one-at-a-time sensitivity ranks runtime drivers", () => {
  const base = { batteryWh: 100, usableFraction: 0.8, efficiency: 0.9, activeLoadW: 30, idleLoadW: 2, dutyFraction: 0.6 };
  const f = (p: typeof base) => { const r = calc.runtime(p); return r.ok ? r.value.runtimeH : null; };
  const s = calc.oatSensitivity(base, ["batteryWh", "activeLoadW", "idleLoadW", "usableFraction"], f, 0.2);
  assert.ok(Math.abs((s.baseValue ?? 0) - 72 / 18.8) < 1e-12);
  assert.equal(s.rows[s.rows.length - 1].key, "idleLoadW"); // smallest influence
  // ±20 % on usable fraction: 1.0 is valid, 0.64 is valid, so the swing is defined
  assert.ok(s.rows.every((r) => r.swing != null));
  // An input pushed out of range gives a null swing and sorts last
  const s2 = calc.oatSensitivity({ ...base, usableFraction: 0.9 }, ["usableFraction", "idleLoadW"], f, 0.2);
  assert.equal(s2.rows[1].key, "usableFraction");
  assert.equal(s2.rows[1].high, null);
});
