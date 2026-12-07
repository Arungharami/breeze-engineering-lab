// Dependency-free schema validation for workspace data (storage and imports).
// Returns a clean copy containing only known fields, or a list of errors.

import {
  SCHEMA_VERSION,
  REQ_KIND,
  REQ_STATUS,
  EVIDENCE_LEVEL,
  TASK_STATUS,
  MEASURED_AT,
  DELIVERABLES,
  type Workspace,
} from "./types.ts";

type FieldType = "string" | "num" | "number" | "boolean" | readonly string[];
type Spec = Record<string, FieldType>;

const DELIVERABLE_OR_GENERAL = [...DELIVERABLES.map((d) => d.id), "general"] as const;

export const SPECS = {
  meta: { projectName: "string", owner: "string", stage: "string", stageNote: "string", createdAt: "string", updatedAt: "string" },
  milestone: { id: "string", title: "string", date: "string", status: ["upcoming", "done", "changed"], source: "string", note: "string" },
  task: { id: "string", title: "string", deliverable: DELIVERABLE_OR_GENERAL, status: TASK_STATUS, due: "string", note: "string" },
  question: { id: "string", question: "string", area: "string", status: ["open", "resolved"], resolution: "string" },
  requirement: {
    id: "string", reqId: "string", requirement: "string", kind: REQ_KIND, target: "string", units: "string",
    conditions: "string", source: "string", verificationMethod: "string", plannedCheck: "string",
    evidenceLevel: EVIDENCE_LEVEL, evidenceRef: "string", status: REQ_STATUS, notes: "string",
  },
  concept: {
    id: "string", name: "string", principle: "string", heatPath: "string", ambientLimits: "string",
    electricalDemand: "string", estimatedMass: "string", duration: "string", maintenance: "string",
    evidence: "string", uncertainties: "string",
  },
  criterion: { id: "string", name: "string", weight: "number", note: "string" },
  powerComponent: { id: "string", name: "string", activeW: "num", idleW: "num", measuredAt: MEASURED_AT, source: "string", notes: "string" },
  power: {
    inputMode: ["table", "manual"], batteryWh: "num", usableFraction: "num", efficiency: "num", dutyFraction: "num",
    manualActiveW: "num", manualIdleW: "num", manualMeasuredAt: MEASURED_AT, batterySource: "string",
  },
  storage: {
    material: "string", massKg: "num", latentHeatKJkg: "num", specificHeatKJkgK: "num", sensibleDeltaK: "num",
    usableFraction: "num", heatLoadW: "num", source: "string",
  },
  liquid: { fluid: "string", flowLmin: "num", densityKgM3: "num", specificHeatJkgK: "num", deltaTK: "num", source: "string" },
  rejection: { extractedW: "num", electricalW: "num", source: "string" },
  subsystem: {
    id: "string", name: "string", role: "string", inputs: "string", outputs: "string", candidateParts: "string",
    openQuestions: "string", status: ["proposed", "under-review", "validated"],
  },
  state: {
    id: "string", state: ["OFF", "MANUAL", "AUTO", "FAULT"], behaviour: "string", entry: "string", exit: "string",
    faultDetection: "string", response: "string", notes: "string",
  },
  component: {
    id: "string", subsystem: "string", part: "string", manufacturer: "string", mpn: "string", quantity: "num",
    unitPrice: "num", currency: "string", unitMassG: "num", unitPowerW: "num", supplierUrl: "string",
    sourceDate: "string", assumptions: "string",
  },
  diary: {
    id: "string", date: "string", title: "string", question: "string", inputs: "string", alternatives: "string",
    decision: "string", result: "string", nextAction: "string", sample: "boolean",
  },
  construction: { id: "string", step: "string", description: "string", toolsAndParts: "string", hazards: "string", check: "string" },
} as const satisfies Record<string, Spec>;

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

function checkField(t: FieldType, v: unknown): boolean {
  if (t === "string") return typeof v === "string";
  if (t === "boolean") return typeof v === "boolean";
  if (t === "number") return typeof v === "number" && Number.isFinite(v);
  if (t === "num") return v === null || (typeof v === "number" && Number.isFinite(v));
  return typeof v === "string" && (t as readonly string[]).includes(v);
}

function describe(t: FieldType): string {
  if (Array.isArray(t)) return `one of ${t.join(", ")}`;
  if (t === "num") return "a finite number or null";
  return `a ${t}`;
}

function record(raw: unknown, spec: Spec, path: string, errors: string[]): Record<string, unknown> | null {
  if (!isObj(raw)) {
    errors.push(`${path} must be an object.`);
    return null;
  }
  const out: Record<string, unknown> = {};
  for (const [key, t] of Object.entries(spec)) {
    const v = raw[key];
    if (!checkField(t, v)) {
      errors.push(`${path}.${key} must be ${describe(t)}.`);
      continue;
    }
    out[key] = v;
  }
  return out;
}

function list(raw: unknown, spec: Spec, path: string, errors: string[]): Record<string, unknown>[] {
  if (!Array.isArray(raw)) {
    errors.push(`${path} must be a list.`);
    return [];
  }
  const ids = new Set<string>();
  const out: Record<string, unknown>[] = [];
  raw.forEach((item, i) => {
    const r = record(item, spec, `${path}[${i}]`, errors);
    if (!r) return;
    if ("id" in spec) {
      const id = r.id as string;
      if (!id) errors.push(`${path}[${i}].id must not be empty.`);
      else if (ids.has(id)) errors.push(`${path}[${i}].id "${id}" is duplicated.`);
      ids.add(id);
    }
    out.push(r);
  });
  return out;
}

export type ValidationResult = { ok: true; data: Workspace } | { ok: false; errors: string[] };

export function validateWorkspace(raw: unknown): ValidationResult {
  const errors: string[] = [];
  if (!isObj(raw)) return { ok: false, errors: ["The file does not contain a workspace object."] };
  if (raw.schemaVersion !== SCHEMA_VERSION) {
    return { ok: false, errors: [`Unsupported schemaVersion ${JSON.stringify(raw.schemaVersion)}. Expected ${SCHEMA_VERSION}.`] };
  }

  const thermalRaw = isObj(raw.thermal) ? raw.thermal : {};
  if (!isObj(raw.thermal)) errors.push("thermal must be an object.");
  const decisionRaw = isObj(raw.decision) ? raw.decision : {};
  if (!isObj(raw.decision)) errors.push("decision must be an object.");
  const submissionRaw = isObj(raw.submission) ? raw.submission : {};
  if (!isObj(raw.submission)) errors.push("submission must be an object.");

  // Concept scores: conceptId -> criterionId -> number|null
  const scores: Record<string, Record<string, number | null>> = {};
  if (!isObj(decisionRaw.scores)) errors.push("decision.scores must be an object.");
  else {
    for (const [cid, row] of Object.entries(decisionRaw.scores)) {
      if (!isObj(row)) {
        errors.push(`decision.scores.${cid} must be an object.`);
        continue;
      }
      scores[cid] = {};
      for (const [crit, v] of Object.entries(row)) {
        if (!checkField("num", v) || (typeof v === "number" && (v < 0 || v > 5))) {
          errors.push(`decision.scores.${cid}.${crit} must be blank or a number from 0 to 5.`);
          continue;
        }
        scores[cid][crit] = v as number | null;
      }
    }
  }
  for (const k of ["selectedConceptId", "rationale"] as const) {
    if (typeof decisionRaw[k] !== "string") errors.push(`decision.${k} must be a string.`);
  }
  for (const k of ["designSummary", "limitations"] as const) {
    if (typeof submissionRaw[k] !== "string") errors.push(`submission.${k} must be a string.`);
  }

  const data = {
    schemaVersion: SCHEMA_VERSION,
    meta: record(raw.meta, SPECS.meta, "meta", errors),
    milestones: list(raw.milestones, SPECS.milestone, "milestones", errors),
    tasks: list(raw.tasks, SPECS.task, "tasks", errors),
    questions: list(raw.questions, SPECS.question, "questions", errors),
    requirements: list(raw.requirements, SPECS.requirement, "requirements", errors),
    concepts: list(raw.concepts, SPECS.concept, "concepts", errors),
    criteria: list(raw.criteria, SPECS.criterion, "criteria", errors),
    decision: { scores, selectedConceptId: decisionRaw.selectedConceptId, rationale: decisionRaw.rationale },
    powerComponents: list(raw.powerComponents, SPECS.powerComponent, "powerComponents", errors),
    power: record(raw.power, SPECS.power, "power", errors),
    thermal: {
      storage: record(thermalRaw.storage, SPECS.storage, "thermal.storage", errors),
      liquid: record(thermalRaw.liquid, SPECS.liquid, "thermal.liquid", errors),
      rejection: record(thermalRaw.rejection, SPECS.rejection, "thermal.rejection", errors),
    },
    subsystems: list(raw.subsystems, SPECS.subsystem, "subsystems", errors),
    states: list(raw.states, SPECS.state, "states", errors),
    components: list(raw.components, SPECS.component, "components", errors),
    diary: list(raw.diary, SPECS.diary, "diary", errors),
    submission: {
      designSummary: submissionRaw.designSummary,
      limitations: submissionRaw.limitations,
      construction: list(submissionRaw.construction, SPECS.construction, "submission.construction", errors),
    },
  };

  if (errors.length) return { ok: false, errors };
  return { ok: true, data: data as unknown as Workspace };
}
