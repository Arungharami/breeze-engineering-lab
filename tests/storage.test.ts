import { test } from "node:test";
import assert from "node:assert/strict";
import { loadWorkspace, saveWorkspace, parseWorkspaceText, serializeWorkspace, STORAGE_KEY, CORRUPT_KEY, LEGACY_KEYS, type KV } from "../lib/storage.ts";
import { createSeedWorkspace } from "../lib/seed.ts";
import { validateWorkspace } from "../lib/schema.ts";
import { requirementsCsv, componentsCsv, reportMarkdown, diaryMarkdown } from "../lib/exports.ts";
import { csvCell } from "../lib/csv.ts";

function memory(): KV & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, String(v)) };
}

test("seed workspace passes its own schema", () => {
  const r = validateWorkspace(createSeedWorkspace());
  assert.ok(r.ok, !r.ok ? r.errors.join("\n") : "");
});

test("save → load round trip", () => {
  const s = memory();
  const ws = createSeedWorkspace();
  ws.requirements[0].notes = "edited";
  ws.decision.scores = { "c-air": { "k-cool": 3, "k-dur": null } };
  assert.ok(saveWorkspace(s, ws).ok);
  const back = loadWorkspace(s);
  assert.equal(back.status.kind, "loaded");
  assert.deepEqual(back.workspace, ws);
});

test("export → import round trip is lossless", () => {
  const ws = createSeedWorkspace();
  const r = parseWorkspaceText(serializeWorkspace(ws));
  assert.ok(r.ok); assert.deepEqual(r.data, ws);
});

test("new, unavailable and corrupt storage recover to seed", () => {
  assert.equal(loadWorkspace(memory()).status.kind, "new");
  assert.equal(loadWorkspace(null).status.kind, "unavailable");
  const throwing: KV = { getItem: () => { throw new Error("SecurityError"); }, setItem: () => { throw new Error("x"); } };
  const u = loadWorkspace(throwing);
  assert.equal(u.status.kind, "unavailable");
  assert.ok(u.workspace.requirements.length > 0);
  assert.equal(saveWorkspace(throwing, u.workspace).ok, false);

  const s = memory();
  s.setItem(STORAGE_KEY, "{not json");
  const c = loadWorkspace(s);
  assert.equal(c.status.kind, "corrupt");
  assert.equal(s.data.get(CORRUPT_KEY), "{not json"); // preserved for recovery

  const s2 = memory();
  s2.setItem(STORAGE_KEY, JSON.stringify({ ...createSeedWorkspace(), tasks: [{ id: "x" }] }));
  assert.equal(loadWorkspace(s2).status.kind, "corrupt");
});

test("import validation rejects bad files with useful errors", () => {
  const ws = createSeedWorkspace() as unknown as Record<string, unknown>;
  const cases: [unknown, RegExp][] = [
    ["[]", /workspace object/],
    [{ ...ws, schemaVersion: 99 }, /schemaVersion/],
    [{ ...ws, requirements: [{ ...createSeedWorkspace().requirements[0], kind: "bogus" }] }, /requirements\[0\]\.kind/],
    [{ ...ws, risks: [{ ...createSeedWorkspace().risks[0], severity: 11 }] }, /severity must be a whole number/],
    [{ ...ws, tests: [{ ...createSeedWorkspace().tests[0], requirementIds: "DEL-01" }] }, /requirementIds must be a list/],
    [{ ...ws, components: [{ ...createSeedWorkspace().components[0], unitPrice: "12" }] }, /unitPrice/],
    [{ ...ws, diary: [createSeedWorkspace().diary[0], createSeedWorkspace().diary[0]] }, /duplicated/],
    [{ ...ws, decision: { scores: { a: { b: 9 } }, selectedConceptId: "", rationale: "" } }, /0 to 5/],
  ];
  for (const [input, re] of cases) {
    const r = typeof input === "string" ? parseWorkspaceText(input) : validateWorkspace(input);
    assert.equal(r.ok, false);
    assert.match(!r.ok ? r.errors.join(" ") : "", re);
  }
  assert.equal(parseWorkspaceText("nope").ok, false);
});

test("unknown fields are stripped on import", () => {
  const ws = createSeedWorkspace();
  const r = validateWorkspace({ ...ws, extra: 1, meta: { ...ws.meta, injected: "x" } });
  assert.ok(r.ok);
  assert.equal("extra" in r.data, false);
  assert.equal("injected" in r.data.meta, false);
});

test("CSV quoting and formula guard", () => {
  assert.equal(csvCell('a,"b"'), '"a,""b"""');
  assert.equal(csvCell("=HYPERLINK()"), "'=HYPERLINK()");
  assert.equal(csvCell(-5), "-5");
  assert.equal(csvCell(null), "");
  const ws = createSeedWorkspace();
  const req = requirementsCsv(ws).trim().split("\r\n");
  assert.equal(req.length, ws.requirements.length + 1);
  assert.match(req[0], /^ID,Type,Requirement,Target,Units/);
  const comp = componentsCsv(ws).trim().split("\r\n");
  assert.equal(comp.length, ws.components.length + 1);
});

test("report and diary come from workspace data", () => {
  const ws = createSeedWorkspace();
  ws.submission.designSummary = "UNIQUE-SUMMARY-123";
  const md = reportMarkdown(ws);
  for (const h of ["Design summary", "Requirements", "Concept comparison and decision", "Mathematical models", "Bill of materials", "Assembly strategy", "Limitations", "Design diary"]) assert.match(md, new RegExp(h));
  assert.match(md, /UNIQUE-SUMMARY-123/);
  assert.match(md, /3\.83 h/);
  for (const h of ["Executive summary", "Literature review", "System architecture", "Safety analysis", "Verification evidence", "References"]) assert.match(md, new RegExp(h));
  assert.match(diaryMarkdown(ws), /SAMPLE ENTRY/);
  assert.doesNotMatch(diaryMarkdown(ws, false), /SAMPLE ENTRY/);
});

test("v1 workspace migrates to v2 without losing records", () => {
  const v1 = JSON.parse(V1_SAMPLE);
  const s = memory();
  s.setItem(LEGACY_KEYS[0], JSON.stringify(v1));
  const r = loadWorkspace(s);
  assert.equal(r.status.kind, "migrated");
  const w = r.workspace;
  assert.equal(w.schemaVersion, 2);
  assert.equal(w.requirements.find((x) => x.reqId === "MY-01")?.evidenceLevel, "bench-tested"); // measured → bench-tested
  assert.equal(w.tasks.find((t) => t.id === "t1")?.stage, "completed");
  assert.equal(w.tasks.find((t) => t.id === "t2")?.stage, "design");
  assert.equal(w.components[0].priceStatus, "listed");
  assert.ok(w.concepts.some((c) => c.id === "c-tec"));
  assert.equal(w.diary[0].title, "My entry");
  assert.ok(s.data.get(STORAGE_KEY)); // saved under the new key
  assert.equal(s.data.get(LEGACY_KEYS[0]), JSON.stringify(v1)); // legacy copy untouched
  assert.ok(parseWorkspaceText(V1_SAMPLE).ok); // imports of v1 backups also migrate
});

const V1_SAMPLE = JSON.stringify({
  schemaVersion: 1,
  meta: { projectName: "P", owner: "O", stage: "S", stageNote: "", createdAt: "2026-12-06T00:00:00.000Z", updatedAt: "2026-12-06T00:00:00.000Z" },
  milestones: [{ id: "m1", title: "M", date: "2027-01-11", status: "upcoming", source: "", note: "" }],
  tasks: [{ id: "t1", title: "A", deliverable: "design", status: "done", due: "", note: "" }, { id: "t2", title: "B", deliverable: "general", status: "in-progress", due: "", note: "" }],
  questions: [],
  requirements: [{ id: "r1", reqId: "MY-01", requirement: "R", kind: "assumption", target: "", units: "", conditions: "", source: "", verificationMethod: "", plannedCheck: "", evidenceLevel: "measured", evidenceRef: "", status: "draft", notes: "" }],
  concepts: [{ id: "c-air", name: "Air", principle: "", heatPath: "", ambientLimits: "", electricalDemand: "", estimatedMass: "", duration: "", maintenance: "", evidence: "", uncertainties: "" }],
  criteria: [{ id: "k1", name: "K", weight: 1, note: "" }],
  decision: { scores: { "c-air": { k1: 3 } }, selectedConceptId: "c-air", rationale: "why" },
  powerComponents: [{ id: "p1", name: "Fan", activeW: 2, idleW: 0, measuredAt: "load", source: "", notes: "" }],
  power: { inputMode: "table", batteryWh: 50, usableFraction: 0.8, efficiency: 0.9, dutyFraction: 0.5, manualActiveW: null, manualIdleW: null, manualMeasuredAt: "load", batterySource: "" },
  thermal: {
    storage: { material: "", massKg: null, latentHeatKJkg: null, specificHeatKJkgK: null, sensibleDeltaK: null, usableFraction: null, heatLoadW: null, source: "" },
    liquid: { fluid: "", flowLmin: 1, densityKgM3: null, specificHeatJkgK: null, deltaTK: null, source: "" },
    rejection: { extractedW: null, electricalW: null, source: "" },
  },
  subsystems: [],
  states: [{ id: "s1", state: "OFF", behaviour: "", entry: "", exit: "", faultDetection: "", response: "", notes: "" }],
  components: [{ id: "b1", subsystem: "S", part: "P", manufacturer: "", mpn: "", quantity: 1, unitPrice: 3, currency: "USD", unitMassG: null, unitPowerW: null, supplierUrl: "", sourceDate: "", assumptions: "" }],
  diary: [{ id: "d1", date: "2026-12-06", title: "My entry", question: "", inputs: "", alternatives: "", decision: "", result: "", nextAction: "", sample: false }],
  submission: { designSummary: "D", limitations: "L", construction: [] },
});
