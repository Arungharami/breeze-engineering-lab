// Schema migrations. v1 (first release) → v2 (research platform) → v3 (submission gate).
// User records are preserved; new collections come from the seed.

import { createSeedWorkspace } from "./seed.ts";
import { VERIFIED_REFERENCES, ABSTRACT_REVIEWS, REFERENCES_WITH_ABSTRACTS } from "./references.ts";

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const arr = (v: unknown): Obj[] => (Array.isArray(v) ? v.filter(isObj) : []);

const STAGE_FROM_STATUS: Record<string, string> = { todo: "backlog", "in-progress": "design", done: "completed" };
const EVIDENCE_FROM_V1: Record<string, string> = { none: "none", planned: "proposed", calculated: "calculated", simulated: "simulated", measured: "bench-tested" };

/** Returns a latest-version object for validation. Throws nothing; validation reports problems. */
export function migrateToLatest(raw: unknown): unknown {
  let w = raw;
  if (isObj(w) && w.schemaVersion === 1) w = v1ToV2(w);
  if (isObj(w) && w.schemaVersion === 2) w = v2ToV3(w);
  if (isObj(w) && w.schemaVersion === 3) w = v3ToV4(w);
  return w;
}

/** Diary ids of the seeded software-platform entries (2026-12-06 and 2026-12-07). */
const SOFTWARE_DIARY_IDS = new Set(["d-setup", "d-platform"]);

/**
 * v3 → v4: diary entries gain `activity`. The two seeded platform entries become "software";
 * every other entry (the user's own) stays "engineering". Abstract notes are added to the
 * verified references only where the user's fields are still blank.
 */
function v3ToV4(raw: Obj): Obj {
  const fill = new Map(REFERENCES_WITH_ABSTRACTS.map((r) => [r.id, r]));
  const research = arr(raw.research).map((r) => {
    const id = String(r.id);
    const src = ABSTRACT_REVIEWS[id] ? fill.get(id) : undefined;
    if (!src) return r;
    const blank = (k: string) => typeof r[k] !== "string" || !(r[k] as string).trim();
    const out: Obj = { ...r };
    for (const k of ["keyFindings", "methodology", "conditions", "parameters", "limitations"] as const) if (blank(k)) out[k] = src[k];
    if (blank("keyFindings") || r.verifiedNote === VERIFIED_REFERENCES.find((x) => x.id === id)?.verifiedNote) out.verifiedNote = src.verifiedNote;
    return out;
  });
  return {
    ...raw,
    schemaVersion: 4,
    research,
    diary: arr(raw.diary).map((d) => ({ activity: SOFTWARE_DIARY_IDS.has(String(d.id)) ? "software" : "engineering", ...d })),
  };
}

/**
 * v2 → v3: adds the AI-scope, IP-terms and submission-method statuses (all unconfirmed),
 * blank methodology / parameters / conditions on research records, and the verified
 * reference list (records whose id already exists are left as the user has them).
 */
function v2ToV3(raw: Obj): Obj {
  const comp = isObj(raw.competition) ? raw.competition : {};
  const research: Obj[] = arr(raw.research).map((r) => ({ methodology: "", parameters: "", conditions: "", ...r }));
  const have = new Set(research.map((r) => r.id));
  return {
    ...raw,
    schemaVersion: 3,
    competition: { aiScopeStatus: "not-confirmed", ipTermsStatus: "not-reviewed", submissionMethodStatus: "not-confirmed", ...comp },
    research: [...research, ...VERIFIED_REFERENCES.filter((r) => !have.has(r.id))], // abstract notes follow in v3 → v4
  };
}

function v1ToV2(raw: Obj): Obj {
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
