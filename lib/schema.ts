// Dependency-free schema validation for workspace data (storage and imports).
// Returns a clean copy containing only known fields, or a list of errors.

import {
  SCHEMA_VERSION, REQ_KIND, REQ_STATUS, EVIDENCE_LEVEL, TASK_STAGE, PRIORITY, MEASURED_AT, DELIVERABLES,
  POWER_CATEGORY, CONTROL_STATES, PRICE_STATUS, PROCUREMENT, TEST_KIND, type Workspace,
} from "./types.ts";

type FieldType = "string" | "num" | "number" | "boolean" | "strings" | readonly string[];
type Spec = Record<string, FieldType>;

const DELIV = [...DELIVERABLES.map((d) => d.id), "general"] as const;

export const SPECS = {
  meta: { projectName: "string", owner: "string", stage: "string", stageNote: "string", lifecycleStage: "string", objectives: "string", createdAt: "string", updatedAt: "string" },
  competition: {
    applicationStatus: ["not-submitted", "submitted", "selected", "not-selected"], agreementStatus: ["not-received", "received", "signed"],
    ndaStatus: ["not-received", "received", "signed"], briefStatus: ["not-received", "received"],
    aiScopeStatus: ["not-confirmed", "permitted", "restricted"], ipTermsStatus: ["not-reviewed", "reviewed"], submissionMethodStatus: ["not-confirmed", "confirmed"], eligibilityNotes: "string", notes: "string",
  },
  milestone: { id: "string", title: "string", date: "string", status: ["upcoming", "done", "changed"], source: "string", note: "string" },
  task: { id: "string", title: "string", deliverable: DELIV, stage: TASK_STAGE, priority: PRIORITY, owner: "string", dependsOn: "strings", milestoneId: "string", due: "string", note: "string" },
  gate: { id: "string", name: "string", lifecycleStage: "string", criteria: "string", status: ["pending", "passed", "failed", "iterate"], evidence: "string", date: "string" },
  question: { id: "string", question: "string", area: "string", status: ["open", "resolved"], resolution: "string" },
  requirement: {
    id: "string", reqId: "string", requirement: "string", kind: REQ_KIND, target: "string", units: "string", conditions: "string",
    source: "string", verificationMethod: "string", plannedCheck: "string", calculationRef: "string", decisionRef: "string",
    testIds: "strings", evidenceLevel: EVIDENCE_LEVEL, evidenceRef: "string", status: REQ_STATUS, notes: "string",
  },
  research: {
    id: "string", topic: "string", title: "string", authors: "string", published: "string", doiOrUrl: "string", keyFindings: "string",
    limitations: "string", relevance: "string", methodology: "string", parameters: "string", conditions: "string", status: ["to-review", "reviewed", "cited"], metadataVerified: "boolean", verifiedNote: "string",
  },
  concept: {
    id: "string", name: "string", principle: "string", heatPath: "string", ambientLimits: "string", electricalDemand: "string",
    estimatedMass: "string", duration: "string", maintenance: "string", evidence: "string", uncertainties: "string",
  },
  criterion: { id: "string", name: "string", weight: "number", note: "string" },
  powerComponent: { id: "string", name: "string", category: POWER_CATEGORY, activeW: "num", idleW: "num", dutyFraction: "num", measuredAt: MEASURED_AT, source: "string", notes: "string" },
  power: {
    inputMode: ["table", "manual"], batteryWh: "num", batteryVoltageV: "num", specificEnergyWhKg: "num", usableFraction: "num", efficiency: "num",
    dutyFraction: "num", manualActiveW: "num", manualIdleW: "num", manualMeasuredAt: MEASURED_AT, batterySource: "string", protectionNotes: "string",
  },
  storage: { material: "string", massKg: "num", latentHeatKJkg: "num", specificHeatKJkgK: "num", sensibleDeltaK: "num", usableFraction: "num", heatLoadW: "num", source: "string" },
  liquid: { fluid: "string", flowLmin: "num", densityKgM3: "num", specificHeatJkgK: "num", deltaTK: "num", source: "string" },
  rejection: { extractedW: "num", electricalW: "num", source: "string" },
  convection: { hWm2K: "num", areaM2: "num", surfaceC: "num", fluidC: "num", source: "string" },
  conduction: { areaM2: "num", hotC: "num", coldC: "num" },
  layer: { id: "string", name: "string", thicknessMm: "num", kWmK: "num", source: "string" },
  evaporation: { rateGh: "num", latentKJkg: "num", surfaceC: "num", ambientC: "num", rhPct: "num", magnusA: "num", magnusB: "num", magnusC: "num", source: "string" },
  tec: { seebeckVK: "num", resistanceOhm: "num", conductanceWK: "num", currentA: "num", coldC: "num", hotC: "num", modules: "num", source: "string" },
  balance: { metabolicW: "num", externalWorkW: "num", hWm2K: "num", areaM2: "num", skinC: "num", ambientC: "num", radiantW: "num", evaporativeLossW: "num", source: "string" },
  subsystem: {
    id: "string", name: "string", role: "string", inputs: "string", outputs: "string", candidateParts: "string", openQuestions: "string",
    status: ["proposed", "under-review", "validated"],
  },
  state: { id: "string", state: CONTROL_STATES, behaviour: "string", entry: "string", exit: "string", faultDetection: "string", response: "string", notes: "string" },
  control: {
    skinLowC: "num", skinHighC: "num", batteryHighC: "num", batteryShutdownC: "num", batteryLowPct: "num", ecoEnterPct: "num",
    autoSetpointC: "num", autoGainPctPerK: "num", ecoMaxLevelPct: "num", source: "string",
  },
  libraryPart: {
    id: "string", category: "string", name: "string", manufacturer: "string", mpn: "string", specs: "string", datasheetUrl: "string",
    supplierUrl: "string", unitPrice: "num", currency: "string", massG: "num", powerW: "num", availability: "string", verifiedDate: "string", notes: "string",
  },
  component: {
    id: "string", libraryId: "string", subsystem: "string", part: "string", manufacturer: "string", mpn: "string", quantity: "num",
    unitPrice: "num", currency: "string", priceStatus: PRICE_STATUS, shippingCost: "num", unitMassG: "num", unitPowerW: "num",
    supplierUrl: "string", datasheetUrl: "string", sourceDate: "string", procurement: PROCUREMENT, alternatives: "string", assumptions: "string",
  },
  risk: {
    id: "string", riskId: "string", hazard: "string", failureMode: "string", effect: "string", cause: "string", severity: "num", occurrence: "num",
    detection: "num", mitigation: "string", owner: "string", verification: "string", residualSeverity: "num", residualOccurrence: "num",
    residualDetection: "num", status: ["open", "mitigated", "accepted", "closed"],
  },
  test: {
    id: "string", testId: "string", title: "string", kind: TEST_KIND, procedure: "string", acceptance: "string", requirementIds: "strings",
    status: ["planned", "ready", "passed", "failed", "blocked"], evidenceLevel: EVIDENCE_LEVEL, evidenceRef: "string", executedOn: "string",
  },
  scenario: {
    id: "string", name: "string", demo: "boolean", ambientC: "num", rhPct: "num", durationMin: "num", internalHeatW: "num", uaWK: "num",
    skinTargetC: "num", coolingCapacityW: "num", cop: "num", baseElectricalW: "num", batteryWh: "num", usableFraction: "num", efficiency: "num",
    storageWh: "num", mode: ["MANUAL", "AUTO", "ECO"], manualLevelPct: "num", ecoCapPct: "num", notes: "string",
  },
  diary: {
    id: "string", date: "string", time: "string", title: "string", question: "string", inputs: "string", alternatives: "string", decision: "string",
    calculations: "string", result: "string", evidence: "string", problems: "string", changes: "string", nextAction: "string", sample: "boolean",
    activity: ["engineering", "software"],
  },
  construction: { id: "string", step: "string", description: "string", toolsAndParts: "string", hazards: "string", check: "string" },
  submission: { executiveSummary: "string", designSummary: "string", limitations: "string" },
} as const satisfies Record<string, Spec>;

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

function checkField(t: FieldType, v: unknown): boolean {
  if (t === "string") return typeof v === "string";
  if (t === "boolean") return typeof v === "boolean";
  if (t === "number") return typeof v === "number" && Number.isFinite(v);
  if (t === "num") return v === null || (typeof v === "number" && Number.isFinite(v));
  if (t === "strings") return Array.isArray(v) && v.every((s) => typeof s === "string");
  return typeof v === "string" && (t as readonly string[]).includes(v);
}

function describe(t: FieldType): string {
  if (Array.isArray(t)) return `one of ${t.join(", ")}`;
  if (t === "num") return "a finite number or null";
  if (t === "strings") return "a list of strings";
  return `a ${t}`;
}

export function record(raw: unknown, spec: Spec, path: string, errors: string[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (!isObj(raw)) {
    errors.push(`${path} must be an object.`);
    return out;
  }
  for (const [key, t] of Object.entries(spec)) {
    const v = raw[key];
    if (!checkField(t, v)) errors.push(`${path}.${key} must be ${describe(t)}.`);
    else out[key] = t === "strings" ? [...(v as string[])] : v;
  }
  return out;
}

export function list(raw: unknown, spec: Spec, path: string, errors: string[]): Record<string, unknown>[] {
  if (!Array.isArray(raw)) {
    errors.push(`${path} must be a list.`);
    return [];
  }
  const ids = new Set<string>();
  return raw.map((item, i) => {
    const r = record(item, spec, `${path}[${i}]`, errors);
    if ("id" in spec && typeof r.id === "string") {
      if (!r.id) errors.push(`${path}[${i}].id must not be empty.`);
      else if (ids.has(r.id)) errors.push(`${path}[${i}].id "${r.id}" is duplicated.`);
      ids.add(r.id);
    }
    return r;
  });
}

const RANGES: [string, string[], number, number][] = [
  ["risks", ["severity", "occurrence", "detection", "residualSeverity", "residualOccurrence", "residualDetection"], 1, 10],
];

export type ValidationResult = { ok: true; data: Workspace } | { ok: false; errors: string[] };

export function validateWorkspace(raw: unknown): ValidationResult {
  const errors: string[] = [];
  if (!isObj(raw)) return { ok: false, errors: ["The file does not contain a workspace object."] };
  if (raw.schemaVersion !== SCHEMA_VERSION) {
    return { ok: false, errors: [`Unsupported schemaVersion ${JSON.stringify(raw.schemaVersion)}. Expected ${SCHEMA_VERSION}.`] };
  }
  const obj = (v: unknown, name: string) => {
    if (!isObj(v)) errors.push(`${name} must be an object.`);
    return isObj(v) ? v : {};
  };
  const thermal = obj(raw.thermal, "thermal");
  const decision = obj(raw.decision, "decision");
  const submission = obj(raw.submission, "submission");
  const conduction = obj(thermal.conduction, "thermal.conduction");

  const scores: Record<string, Record<string, number | null>> = {};
  const rawScores = obj(decision.scores, "decision.scores");
  for (const [cid, row] of Object.entries(rawScores)) {
    if (!isObj(row)) {
      errors.push(`decision.scores.${cid} must be an object.`);
      continue;
    }
    scores[cid] = {};
    for (const [crit, v] of Object.entries(row)) {
      if (!checkField("num", v) || (typeof v === "number" && (v < 0 || v > 5))) errors.push(`decision.scores.${cid}.${crit} must be blank or a number from 0 to 5.`);
      else scores[cid][crit] = v as number | null;
    }
  }
  for (const k of ["selectedConceptId", "rationale"]) if (typeof decision[k] !== "string") errors.push(`decision.${k} must be a string.`);

  const data = {
    schemaVersion: SCHEMA_VERSION,
    meta: record(raw.meta, SPECS.meta, "meta", errors),
    competition: record(raw.competition, SPECS.competition, "competition", errors),
    milestones: list(raw.milestones, SPECS.milestone, "milestones", errors),
    tasks: list(raw.tasks, SPECS.task, "tasks", errors),
    gates: list(raw.gates, SPECS.gate, "gates", errors),
    questions: list(raw.questions, SPECS.question, "questions", errors),
    requirements: list(raw.requirements, SPECS.requirement, "requirements", errors),
    research: list(raw.research, SPECS.research, "research", errors),
    concepts: list(raw.concepts, SPECS.concept, "concepts", errors),
    criteria: list(raw.criteria, SPECS.criterion, "criteria", errors),
    decision: { scores, selectedConceptId: decision.selectedConceptId, rationale: decision.rationale },
    powerComponents: list(raw.powerComponents, SPECS.powerComponent, "powerComponents", errors),
    power: record(raw.power, SPECS.power, "power", errors),
    thermal: {
      storage: record(thermal.storage, SPECS.storage, "thermal.storage", errors),
      liquid: record(thermal.liquid, SPECS.liquid, "thermal.liquid", errors),
      rejection: record(thermal.rejection, SPECS.rejection, "thermal.rejection", errors),
      convection: record(thermal.convection, SPECS.convection, "thermal.convection", errors),
      conduction: { ...record(conduction, SPECS.conduction, "thermal.conduction", errors), layers: list(conduction.layers, SPECS.layer, "thermal.conduction.layers", errors) },
      evaporation: record(thermal.evaporation, SPECS.evaporation, "thermal.evaporation", errors),
      tec: record(thermal.tec, SPECS.tec, "thermal.tec", errors),
      balance: record(thermal.balance, SPECS.balance, "thermal.balance", errors),
    },
    subsystems: list(raw.subsystems, SPECS.subsystem, "subsystems", errors),
    states: list(raw.states, SPECS.state, "states", errors),
    control: record(raw.control, SPECS.control, "control", errors),
    library: list(raw.library, SPECS.libraryPart, "library", errors),
    components: list(raw.components, SPECS.component, "components", errors),
    risks: list(raw.risks, SPECS.risk, "risks", errors),
    tests: list(raw.tests, SPECS.test, "tests", errors),
    scenarios: list(raw.scenarios, SPECS.scenario, "scenarios", errors),
    diary: list(raw.diary, SPECS.diary, "diary", errors),
    submission: { ...record(submission, SPECS.submission, "submission", errors), construction: list(submission.construction, SPECS.construction, "submission.construction", errors) },
  };

  for (const [coll, keys, min, max] of RANGES) {
    (data[coll as "risks"] as Record<string, unknown>[]).forEach((r, i) => {
      for (const k of keys) {
        const v = r[k];
        if (typeof v === "number" && (v < min || v > max || !Number.isInteger(v))) errors.push(`${coll}[${i}].${k} must be a whole number from ${min} to ${max}.`);
      }
    });
  }

  if (errors.length) return { ok: false, errors };
  return { ok: true, data: data as unknown as Workspace };
}
