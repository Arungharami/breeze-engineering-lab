import { test } from "node:test";
import assert from "node:assert/strict";
import { createSeedWorkspace } from "../lib/seed.ts";
import { readiness, isSourced } from "../lib/readiness.ts";
import { ANATOMY, ASSEMBLIES, PLACEMENTS, inGarment, torsoPoint, necklineY, hemY } from "../lib/product.ts";
import type { DiaryEntry } from "../lib/types.ts";

const entry = (over: Partial<DiaryEntry> = {}): DiaryEntry => ({
  id: Math.random().toString(36).slice(2), date: "2026-12-20", time: "10:00", title: "t", question: "q", inputs: "", alternatives: "", decision: "",
  calculations: "", result: "", evidence: "", problems: "", changes: "", nextAction: "", sample: false, activity: "engineering", ...over,
});

test("seed workspace is not ready for submission", () => {
  const r = readiness(createSeedWorkspace());
  assert.equal(r.ready, false);
  assert.ok(r.passed < r.total);
  assert.equal(r.deliverables.length, 5);
  for (const d of r.deliverables) assert.equal(d.ready, false, d.title);
});

test("an empty diary never counts as complete", () => {
  const ws = createSeedWorkspace();
  ws.diary = [];
  const d = readiness(ws).deliverables.find((x) => x.id === "diary")!;
  assert.equal(d.ready, false);
  assert.equal(d.checks.find((c) => c.label.startsWith("At least three"))!.ok, false);
});

test("sample diary entries block readiness and do not count as real entries", () => {
  const ws = createSeedWorkspace();
  ws.diary = [entry({ sample: true, alternatives: "a", decision: "d", calculations: "c" }), entry({ sample: true }), entry({ sample: true }), entry({ sample: true })];
  const d = readiness(ws).deliverables.find((x) => x.id === "diary")!;
  assert.equal(d.ready, false);
  assert.equal(d.checks.find((c) => c.label.startsWith("At least three"))!.ok, false);
  assert.equal(d.checks.find((c) => c.label === "No sample entries left")!.ok, false);
});

test("a diary of real entries with decisions and evidence passes the diary checks", () => {
  const ws = createSeedWorkspace();
  ws.diary = [entry({ alternatives: "PCM vs liquid", decision: "Liquid", calculations: "Q = m·c·ΔT" }), entry(), entry()];
  assert.equal(readiness(ws).deliverables.find((x) => x.id === "diary")!.ready, true);
});

test("placeholder BOM lines and the worked power example never count", () => {
  const ws = createSeedWorkspace();
  const r = readiness(ws);
  const bom = r.deliverables.find((x) => x.id === "components")!;
  assert.equal(bom.checks.find((c) => c.label.startsWith("Every line has a listed"))!.ok, false);
  const calc = r.deliverables.find((x) => x.id === "calculations")!;
  assert.equal(calc.checks.find((c) => c.label.startsWith("Power budget"))!.ok, false);
  // estimated prices are not verified prices
  ws.components = ws.components.map((c) => ({ ...c, unitPrice: 10, priceStatus: "estimated" }));
  assert.equal(readiness(ws).deliverables.find((x) => x.id === "components")!.checks[1].ok, false);
});

test("the seeded software test does not count as independent recalculation", () => {
  const calc = readiness(createSeedWorkspace()).deliverables.find((x) => x.id === "calculations")!;
  assert.equal(calc.checks.find((c) => c.label.startsWith("Independent recalculation"))!.ok, false);
});

test("isSourced rejects placeholders", () => {
  assert.equal(isSourced(""), false);
  assert.equal(isSourced("Pending official brief"), false);
  assert.equal(isSourced("ILLUSTRATIVE EXAMPLE. Not a design value."), false);
  assert.equal(isSourced("Manufacturer datasheet rev 3, table 2"), true);
});

test("product model definition is consistent", () => {
  assert.equal(ANATOMY.length, 9);
  for (const a of ASSEMBLIES) assert.ok(ANATOMY.some((s) => s.id === a.subsystem), a.id);
  for (const s of ANATOMY) for (const a of s.assemblies) assert.ok(ASSEMBLIES.some((x) => x.id === a), `${s.id}:${a}`);
  // every module sits on the garment, not in an armhole or above the neckline
  for (const p of PLACEMENTS) assert.ok(inGarment(p.theta, p.y), p.id);
  // left modules are on the wearer's left (+X)
  const l = PLACEMENTS.find((p) => p.id === "cart-l")!;
  assert.ok(torsoPoint(l.theta, l.y)[0] > 0);
  // neckline is lower at the front than at the back; hem is lower at the back
  assert.ok(necklineY(0) < necklineY(Math.PI));
  assert.ok(hemY(Math.PI) < hemY(0));
});

test("seed workspace is blocked by the permission gate, with every gate check listed as a blocker", () => {
  const r = readiness(createSeedWorkspace());
  assert.equal(r.status, "blocked");
  assert.equal(r.permission.length, 6);
  assert.equal(r.blockers.length, 6);
  assert.ok(r.permission.some((c) => /AI assistance/.test(c.label)));
});

test("a restricted AI scope still blocks; only 'permitted' clears that check", () => {
  const ws = createSeedWorkspace();
  ws.competition = { ...ws.competition, applicationStatus: "selected", agreementStatus: "signed", ndaStatus: "signed", briefStatus: "received", ipTermsStatus: "reviewed", submissionMethodStatus: "confirmed", aiScopeStatus: "restricted" };
  let r = readiness(ws);
  assert.equal(r.status, "blocked");
  assert.deepEqual(r.blockers.map((c) => c.label), ["Permitted scope of AI assistance confirmed"]);
  ws.competition.aiScopeStatus = "permitted";
  r = readiness(ws);
  assert.equal(r.status, "in-progress"); // permission clear, engineering evidence still missing
  assert.equal(r.ready, false);
});

test("software-platform diary entries never count as engineering diary entries", () => {
  const ws = createSeedWorkspace();
  ws.diary = [entry({ activity: "software", alternatives: "a", decision: "d", calculations: "c" }), entry({ activity: "software" }), entry({ activity: "software" })];
  const d = readiness(ws).deliverables.find((x) => x.id === "diary")!;
  assert.equal(d.checks.find((c) => c.label.startsWith("At least three"))!.ok, false);
  assert.equal(d.checks.find((c) => c.label === "Entries record alternatives and decisions")!.ok, false);
  // The seed's two dated entries are platform work, so the seed passes no diary evidence check.
  const seed = readiness(createSeedWorkspace()).deliverables.find((x) => x.id === "diary")!;
  assert.equal(seed.passed, 0);
});
