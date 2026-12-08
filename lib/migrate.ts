// Schema migrations. v1 (first release) → v2 (research platform).
// User records are preserved; new collections come from the seed.

import { createSeedWorkspace } from "./seed.ts";

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const arr = (v: unknown): Obj[] => (Array.isArray(v) ? v.filter(isObj) : []);

const STAGE_FROM_STATUS: Record<string, string> = { todo: "backlog", "in-progress": "design", done: "completed" };
const EVIDENCE_FROM_V1: Record<string, string> = { none: "none", planned: "proposed", calculated: "calculated", simulated: "simulated", measured: "bench-tested" };

/** Returns a v2-shaped object for validation. Throws nothing; validation reports problems. */
export function migrateToLatest(raw: unknown): unknown {
  if (!isObj(raw) || raw.schemaVersion !== 1) return raw;
  const seed = createSeedWorkspace(typeof (raw.meta as Obj)?.createdAt === "string" ? ((raw.meta as Obj).createdAt as string) : undefined) as unknown as Obj;
  const v1Meta = isObj(raw.meta) ? raw.meta : {};
  const thermal = isObj(raw.thermal) ? raw.thermal : {};
  const seedThermal = seed.thermal as Obj;
  const submission = isObj(raw.submission) ? raw.submission : {};
  const concepts = arr(raw.concepts);
  if (!concepts.some((c) => c.id === "c-tec")) {
    const tec = (seed.concepts as Obj[]).find((c) => c.id === "c-tec");
    if (tec) concepts.push(tec);
  }

  return {
    ...raw,
    schemaVersion: 2,
    meta: { ...(seed.meta as Obj), ...v1Meta, lifecycleStage: (seed.meta as Obj).lifecycleStage, objectives: (seed.meta as Obj).objectives },
    competition: seed.competition,
    tasks: arr(raw.tasks).map((t) => ({
      id: t.id, title: t.title, deliverable: t.deliverable, stage: STAGE_FROM_STATUS[String(t.status)] ?? "backlog",
      priority: "medium", owner: "Arun", dependsOn: [], milestoneId: "", due: t.due, note: t.note,
    })),
    gates: seed.gates,
    requirements: arr(raw.requirements).map((r) => ({
      ...r, calculationRef: "", decisionRef: "", testIds: [], evidenceLevel: EVIDENCE_FROM_V1[String(r.evidenceLevel)] ?? "none",
    })),
    research: seed.research,
    concepts,
    powerComponents: arr(raw.powerComponents).map((p) => ({ ...p, category: "other", dutyFraction: null })),
    power: { ...(isObj(raw.power) ? raw.power : {}), batteryVoltageV: null, specificEnergyWhKg: null, protectionNotes: "" },
    thermal: {
      ...seedThermal,
      storage: thermal.storage ?? seedThermal.storage,
      liquid: thermal.liquid ?? seedThermal.liquid,
      rejection: thermal.rejection ?? seedThermal.rejection,
    },
    control: seed.control,
    library: [],
    components: arr(raw.components).map((c) => ({
      ...c, libraryId: "", priceStatus: typeof c.unitPrice === "number" ? "listed" : "missing", shippingCost: null, datasheetUrl: "",
      procurement: "not-started", alternatives: "",
    })),
    risks: seed.risks,
    tests: seed.tests,
    scenarios: seed.scenarios,
    diary: arr(raw.diary).map((d) => ({ ...d, time: "", calculations: "", evidence: "", problems: "", changes: "" })),
    submission: { executiveSummary: "", ...submission },
  };
}
