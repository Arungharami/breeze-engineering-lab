import { readFileSync } from "node:fs";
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

test("v1 workspace migrates to the latest version without losing records", () => {
  const v1 = JSON.parse(V1_SAMPLE);
  const s = memory();
  s.setItem(LEGACY_KEYS[0], JSON.stringify(v1));
  const r = loadWorkspace(s);
  assert.equal(r.status.kind, "migrated");
  const w = r.workspace;
  assert.equal(w.schemaVersion, 4);
  assert.equal(w.competition.aiScopeStatus, "not-confirmed");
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

const V1_SAMPLE = readFileSync(new URL("./fixtures/v1-workspace.json", import.meta.url), "utf8");

test("v2 workspace migrates to latest: gate statuses unconfirmed, user research kept, verified references added", () => {
  const v2 = JSON.parse(JSON.stringify(createSeedWorkspace())) as Record<string, any>;
  v2.schemaVersion = 2;
  delete v2.competition.aiScopeStatus; delete v2.competition.ipTermsStatus; delete v2.competition.submissionMethodStatus;
  v2.competition.agreementStatus = "signed";
  v2.research = v2.research.slice(0, 3).map((r: Record<string, unknown>) => { const { methodology, parameters, conditions, ...rest } = r; void methodology; void parameters; void conditions; return rest; });
  v2.research.push({ id: "res-gao-2010", topic: "Phase-change materials", title: "Edited by me", authors: "", published: "", doiOrUrl: "", keyFindings: "MY NOTES", limitations: "", relevance: "", status: "reviewed", metadataVerified: true, verifiedNote: "" });
  const r = parseWorkspaceText(JSON.stringify(v2));
  assert.ok(r.ok, !r.ok ? r.errors.join("; ") : "");
  const w = r.data;
  assert.equal(w.schemaVersion, 4);
  assert.equal(w.competition.agreementStatus, "signed");
  assert.equal(w.competition.aiScopeStatus, "not-confirmed");
  assert.equal(w.competition.ipTermsStatus, "not-reviewed");
  assert.equal(w.competition.submissionMethodStatus, "not-confirmed");
  const gao = w.research.filter((x) => x.id === "res-gao-2010");
  assert.equal(gao.length, 1);
  assert.equal(gao[0].keyFindings, "MY NOTES");
  assert.match(gao[0].methodology, /manikin/); // blank field filled from the abstract in v3 → v4
  assert.ok(w.research.some((x) => x.id === "res-niosh-2016"));
  assert.equal(new Set(w.research.map((x) => x.id)).size, w.research.length);
});

test("v3 workspace migrates to v4: platform diary entries become software, user text is never overwritten", () => {
  const v3 = JSON.parse(JSON.stringify(createSeedWorkspace())) as Record<string, any>;
  v3.schemaVersion = 3;
  v3.diary = v3.diary.map((d: Record<string, unknown>) => { const { activity, ...rest } = d; void activity; return rest; });
  v3.diary.push({ ...v3.diary[0], id: "d-mine", title: "My own entry" });
  v3.research = v3.research.map((r: Record<string, unknown>) =>
    r.id === "res-gao-2010" ? { ...r, keyFindings: "MY NOTES", methodology: "" } : r.id === "res-lu-2015" ? { ...r, keyFindings: "", methodology: "", conditions: "", parameters: "", limitations: "" } : r);
  const r = parseWorkspaceText(JSON.stringify(v3));
  assert.ok(r.ok, !r.ok ? r.errors.join("; ") : "");
  const w = r.data;
  assert.equal(w.schemaVersion, 4);
  assert.equal(w.diary.find((d) => d.id === "d-setup")!.activity, "software");
  assert.equal(w.diary.find((d) => d.id === "d-platform")!.activity, "software");
  assert.equal(w.diary.find((d) => d.id === "d-mine")!.activity, "engineering");
  const gao = w.research.find((x) => x.id === "res-gao-2010")!;
  assert.equal(gao.keyFindings, "MY NOTES"); // user text kept
  assert.match(gao.methodology, /manikin/); // blank field filled from the abstract
  const lu = w.research.find((x) => x.id === "res-lu-2015")!;
  assert.match(lu.keyFindings, /111 W/);
  assert.match(lu.verifiedNote, /PMID 26267508/);
});

test("abstract notes are labelled abstract-only and every reference keeps verified metadata", async () => {
  const { REFERENCES_WITH_ABSTRACTS, ABSTRACT_REVIEWS } = await import("../lib/references.ts");
  for (const r of REFERENCES_WITH_ABSTRACTS) {
    assert.equal(r.metadataVerified, true);
    assert.equal(r.status, "to-review"); // abstract reading is not a full review
    const a = ABSTRACT_REVIEWS[r.id];
    if (a && !a.fullText) assert.match(r.verifiedNote, /Full text not reviewed/);
    if (a?.fullText) assert.match(r.verifiedNote, /Full text read .* Not yet checked by the project lead/);
    if (!a) assert.equal(r.keyFindings, ""); // unread sources carry no findings
  }
});
