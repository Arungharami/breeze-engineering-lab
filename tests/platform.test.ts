import { test } from "node:test";
import assert from "node:assert/strict";
import { INITIAL_CONTROLLER, step, detectFaults, command, type SimSensors } from "../lib/control.ts";
import { simulate } from "../lib/twin.ts";
import { metrics, blockedBy } from "../lib/metrics.ts";
import { buildIndex, searchItems } from "../lib/search.ts";
import { safeHref } from "../lib/safe-url.ts";
import { redactForPublic, REDACTED } from "../lib/privacy.ts";
import { weightedScore } from "../lib/concepts.ts";
import { reportMarkdown } from "../lib/exports.ts";
import { createSeedWorkspace } from "../lib/seed.ts";
import type { TwinScenario } from "../lib/types.ts";

const cfg = createSeedWorkspace().control;
const nominal: SimSensors = { skinC: 35, ambientC: 40, rhPct: 30, batterySocPct: 80, batteryTempC: 30, flowOk: true, sensorOk: true };
const run = (events: Parameters<typeof step>[1][]) => events.reduce((s, e) => step(s, e, cfg), INITIAL_CONTROLLER);

test("control: power on, modes and AUTO output", () => {
  let s = run([{ type: "POWER_ON" }]);
  assert.equal(s.mode, "MANUAL");
  s = step(s, { type: "SET_LEVEL", pct: 70 }, cfg);
  s = step(s, { type: "TICK", sensors: nominal }, cfg);
  assert.equal(s.outputPct, 70);
  s = step(s, { type: "SET_MODE", mode: "AUTO" }, cfg);
  s = step(s, { type: "TICK", sensors: nominal }, cfg);
  // gain 20 %/K × (35 − 33) K = 40 %
  assert.equal(s.mode, "AUTO"); assert.equal(s.outputPct, 40);
  assert.equal(command("ECO", 0, { ...nominal, skinC: 40 }, cfg), 50); // capped at ECO max
  assert.equal(command("OFF", 100, nominal, cfg), 0);
});

test("control: low battery moves AUTO to ECO", () => {
  const s = run([{ type: "POWER_ON" }, { type: "SET_MODE", mode: "AUTO" }, { type: "TICK", sensors: { ...nominal, batterySocPct: 20 } }]);
  assert.equal(s.mode, "ECO");
});

test("control: each injected fault reaches FAULT, ack only when cleared", () => {
  const injections: Partial<SimSensors>[] = [{ skinC: 15 }, { skinC: 45 }, { batteryTempC: 55 }, { batterySocPct: 2 }, { sensorOk: false }];
  for (const inj of injections) {
    const s = run([{ type: "POWER_ON" }, { type: "TICK", sensors: { ...nominal, ...inj } }]);
    assert.equal(s.mode, "FAULT", JSON.stringify(inj)); assert.equal(s.outputPct, 0);
    const stillFaulty = step(step(s, { type: "TICK", sensors: { ...nominal, ...inj } }, cfg), { type: "ACK_FAULT" }, cfg);
    assert.equal(stillFaulty.mode, "FAULT");
    const cleared = step(step(s, { type: "TICK", sensors: nominal }, cfg), { type: "ACK_FAULT" }, cfg);
    assert.equal(cleared.mode, "MANUAL");
  }
  // No flow only counts while the actuator is commanded on
  const s = run([{ type: "POWER_ON" }, { type: "SET_LEVEL", pct: 60 }, { type: "TICK", sensors: nominal }, { type: "TICK", sensors: { ...nominal, flowOk: false } }]);
  assert.equal(s.mode, "FAULT");
  assert.deepEqual(detectFaults({ ...nominal, flowOk: false }, cfg, 0), []);
});

test("control: emergency shutdown is latched until power cycle", () => {
  let s = run([{ type: "POWER_ON" }, { type: "ESTOP" }]);
  assert.equal(s.mode, "EMERGENCY_SHUTDOWN");
  s = step(s, { type: "SET_MODE", mode: "AUTO" }, cfg);
  s = step(s, { type: "ACK_FAULT" }, cfg);
  s = step(s, { type: "TICK", sensors: nominal }, cfg);
  assert.equal(s.mode, "EMERGENCY_SHUTDOWN"); assert.equal(s.outputPct, 0);
  s = step(step(s, { type: "POWER_OFF" }, cfg), { type: "POWER_ON" }, cfg);
  assert.equal(s.mode, "MANUAL");
  const hot = run([{ type: "POWER_ON" }, { type: "TICK", sensors: { ...nominal, batteryTempC: 65 } }]);
  assert.equal(hot.mode, "EMERGENCY_SHUTDOWN");
});

const sc = (p: Partial<TwinScenario>): TwinScenario => ({
  id: "s", name: "t", demo: true, ambientC: 34, rhPct: 30, durationMin: 60, internalHeatW: 100, uaWK: 10, skinTargetC: 34, coolingCapacityW: 200,
  cop: 2, baseElectricalW: 2, batteryWh: 100, usableFraction: 1, efficiency: 1, storageWh: null, mode: "AUTO", manualLevelPct: 50, ecoCapPct: 50, notes: "", ...p,
});

test("twin: AUTO meets demand and drains battery as expected", () => {
  // demand 100 W; cooling 100 W; electrical 2 + 100/2 = 52 W; 60 min → 52 Wh used; SoC 48 %
  const r = simulate(sc({}));
  assert.ok(r.ok);
  const last = r.result.points.at(-1)!;
  assert.equal(last.coolingW, 100); assert.equal(last.electricalW, 52);
  assert.ok(Math.abs(last.socPct - 48) < 1e-9); assert.ok(Math.abs(r.result.unmetHeatWh) < 1e-9);
  assert.ok(Math.abs(r.result.energyUsedWh - 52) < 1e-9);
});

test("twin: battery and storage depletion, ECO cap and validation", () => {
  const b = simulate(sc({ batteryWh: 26 }));
  assert.ok(b.ok); assert.ok(Math.abs(b.result.batteryEmptyMin! - 30) <= 1, String(b.result.batteryEmptyMin));
  assert.equal(b.result.points.at(-1)!.coolingW, 0);
  const st = simulate(sc({ cop: null, baseElectricalW: 0, storageWh: 50 }));
  assert.ok(st.ok); assert.equal(st.result.storageEmptyMin, 30);
  const eco = simulate(sc({ mode: "ECO", ecoCapPct: 25 }));
  assert.ok(eco.ok); assert.equal(eco.result.points[0].coolingW, 50); assert.equal(eco.result.points[0].unmetW, 50);
  const bad = simulate(sc({ rhPct: 150, durationMin: null }));
  assert.equal(bad.ok, false);
});

test("seed demo scenarios simulate", () => {
  for (const s of createSeedWorkspace().scenarios) assert.ok(simulate(s).ok, s.name);
});

test("metrics derive from records", () => {
  const ws = createSeedWorkspace();
  const m = metrics(ws);
  assert.equal(m.risk.rated, 0); assert.equal(m.risk.total, 12);
  assert.equal(m.readiness.gatesPassed, 1);
  assert.ok(m.pendingDecisions[0].includes("Select a cooling architecture"));
  assert.ok(m.actions.some((a) => a.text.includes("unrated risk")));
  const report = ws.tasks.find((t) => t.id === "t-report")!;
  assert.ok(blockedBy(report, ws.tasks).length > 0);
  ws.decision.selectedConceptId = "c-pcm";
  assert.ok(!metrics(ws).pendingDecisions.some((d) => d.includes("Select a cooling")));
});

test("search finds records across collections", () => {
  const idx = buildIndex(createSeedWorkspace());
  assert.ok(searchItems(idx, "battery overheating").some((i) => i.kind === "Risk"));
  assert.ok(searchItems(idx, "magnus").some((i) => i.kind === "Research"));
  assert.deepEqual(searchItems(idx, "   "), []);
});

test("safeHref blocks non-http schemes", () => {
  assert.equal(safeHref("javascript:alert(1)"), undefined);
  assert.equal(safeHref("data:text/html,x"), undefined);
  assert.equal(safeHref("not a url"), undefined);
  assert.equal(safeHref("https://example.com/a"), "https://example.com/a");
});

test("public-safe export redacts official requirement details and keeps assumptions", () => {
  const ws = createSeedWorkspace("2026-12-07T00:00:00.000Z");
  const off = ws.requirements.find((r) => r.kind === "official")!;
  const asm = ws.requirements.find((r) => r.kind !== "official")!;
  const withSecret = {
    ...ws,
    requirements: ws.requirements.map((r) => (r.id === off.id ? { ...r, target: "42", units: "W", conditions: "secret conditions" } : r)),
    diary: ws.diary.map((d, i) => (i === 0 ? { ...d, evidence: "photo of brief page" } : d)),
  };
  const red = redactForPublic(withSecret);
  const r = red.requirements.find((x) => x.id === off.id)!;
  assert.equal(r.target, REDACTED);
  assert.equal(r.units, REDACTED);
  assert.equal(r.conditions, REDACTED);
  assert.deepEqual(red.requirements.find((x) => x.id === asm.id), withSecret.requirements.find((x) => x.id === asm.id));
  assert.equal(red.diary[0].evidence, REDACTED);
  assert.ok(!JSON.stringify(red).includes("secret conditions"));
  // Pending targets stay readable: they carry no confidential value.
  const pending = redactForPublic(ws).requirements.find((x) => x.id === off.id)!;
  assert.equal(pending.target, off.target);
});

test("weighted concept score ignores unscored and zero-weight criteria", () => {
  const ws = createSeedWorkspace("2026-12-07T00:00:00.000Z");
  const [a, b] = ws.criteria;
  const w = {
    ...ws,
    criteria: ws.criteria.map((c) => (c.id === b.id ? { ...c, weight: 1 } : c.id === a.id ? { ...c, weight: 3 } : { ...c, weight: 0 })),
    decision: { ...ws.decision, scores: { "c-tec": { [a.id]: 4, [b.id]: 2 } } },
  };
  const s = weightedScore(w, "c-tec");
  assert.equal(s.scored, 2);
  assert.ok(Math.abs((s.score ?? 0) - (4 * 3 + 2 * 1) / 4) < 1e-12);
  assert.equal(weightedScore(w, "c-air").score, null);
  assert.match(reportMarkdown(w), /Weighted score/);
});
