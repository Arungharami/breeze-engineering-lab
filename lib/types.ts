// Workspace data model. Every record is plain JSON so it can be stored in
// browser storage, exported, validated and imported again.

export const SCHEMA_VERSION = 1;

export type Num = number | null; // null = not yet known / left blank on purpose

export const DELIVERABLES = [
  { id: "design", label: "Design" },
  { id: "calculations", label: "Calculations" },
  { id: "components", label: "Priced component list" },
  { id: "construction", label: "Construction plan" },
  { id: "diary", label: "Design diary" },
] as const;
export type DeliverableId = (typeof DELIVERABLES)[number]["id"];

export const TASK_STATUS = ["todo", "in-progress", "done"] as const;
export type TaskStatus = (typeof TASK_STATUS)[number];

export interface Meta {
  projectName: string;
  owner: string;
  stage: string;
  stageNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface Milestone {
  id: string;
  title: string;
  date: string; // ISO date, editable because organizer dates may change
  status: "upcoming" | "done" | "changed";
  source: string;
  note: string;
}

export interface Task {
  id: string;
  title: string;
  deliverable: DeliverableId | "general";
  status: TaskStatus;
  due: string;
  note: string;
}

export interface Question {
  id: string;
  question: string;
  area: string;
  status: "open" | "resolved";
  resolution: string;
}

export const REQ_KIND = ["official", "assumption", "deliverable"] as const;
export const REQ_STATUS = ["pending-brief", "draft", "agreed", "verified", "at-risk"] as const;
export const EVIDENCE_LEVEL = ["none", "planned", "calculated", "simulated", "measured"] as const;
export type EvidenceLevel = (typeof EVIDENCE_LEVEL)[number];

export interface Requirement {
  id: string;
  reqId: string;
  requirement: string;
  kind: (typeof REQ_KIND)[number];
  target: string;
  units: string;
  conditions: string;
  source: string;
  verificationMethod: string;
  plannedCheck: string;
  evidenceLevel: EvidenceLevel;
  evidenceRef: string;
  status: (typeof REQ_STATUS)[number];
  notes: string;
}

export interface Concept {
  id: string;
  name: string;
  principle: string;
  heatPath: string;
  ambientLimits: string;
  electricalDemand: string;
  estimatedMass: string;
  duration: string;
  maintenance: string;
  evidence: string;
  uncertainties: string;
}

export interface Criterion {
  id: string;
  name: string;
  weight: number; // relative weight, >= 0
  note: string;
}

export interface ConceptDecision {
  scores: Record<string, Record<string, Num>>; // conceptId -> criterionId -> 1..5 or blank
  selectedConceptId: string;
  rationale: string;
}

export const MEASURED_AT = ["load", "battery"] as const;
export type MeasuredAt = (typeof MEASURED_AT)[number];

export interface PowerComponent {
  id: string;
  name: string;
  activeW: Num;
  idleW: Num;
  measuredAt: MeasuredAt;
  source: string;
  notes: string;
}

export interface PowerSettings {
  inputMode: "table" | "manual";
  batteryWh: Num;
  usableFraction: Num;
  efficiency: Num;
  dutyFraction: Num;
  manualActiveW: Num;
  manualIdleW: Num;
  manualMeasuredAt: MeasuredAt;
  batterySource: string;
}

export interface StorageCalc {
  material: string;
  massKg: Num;
  latentHeatKJkg: Num;
  specificHeatKJkgK: Num;
  sensibleDeltaK: Num;
  usableFraction: Num;
  heatLoadW: Num;
  source: string;
}

export interface LiquidCalc {
  fluid: string;
  flowLmin: Num;
  densityKgM3: Num;
  specificHeatJkgK: Num;
  deltaTK: Num;
  source: string;
}

export interface RejectionCalc {
  extractedW: Num;
  electricalW: Num;
  source: string;
}

export interface Thermal {
  storage: StorageCalc;
  liquid: LiquidCalc;
  rejection: RejectionCalc;
}

export interface Subsystem {
  id: string;
  name: string;
  role: string;
  inputs: string;
  outputs: string;
  candidateParts: string;
  openQuestions: string;
  status: "proposed" | "under-review" | "validated";
}

export interface OperatingState {
  id: string;
  state: "OFF" | "MANUAL" | "AUTO" | "FAULT";
  behaviour: string;
  entry: string;
  exit: string;
  faultDetection: string;
  response: string;
  notes: string;
}

export interface ComponentItem {
  id: string;
  subsystem: string;
  part: string;
  manufacturer: string;
  mpn: string;
  quantity: Num;
  unitPrice: Num;
  currency: string;
  unitMassG: Num;
  unitPowerW: Num;
  supplierUrl: string;
  sourceDate: string;
  assumptions: string;
}

export interface DiaryEntry {
  id: string;
  date: string;
  title: string;
  question: string;
  inputs: string;
  alternatives: string;
  decision: string;
  result: string;
  nextAction: string;
  sample: boolean;
}

export interface ConstructionStep {
  id: string;
  step: string;
  description: string;
  toolsAndParts: string;
  hazards: string;
  check: string;
}

export interface Submission {
  designSummary: string;
  limitations: string;
  construction: ConstructionStep[];
}

export interface Workspace {
  schemaVersion: number;
  meta: Meta;
  milestones: Milestone[];
  tasks: Task[];
  questions: Question[];
  requirements: Requirement[];
  concepts: Concept[];
  criteria: Criterion[];
  decision: ConceptDecision;
  powerComponents: PowerComponent[];
  power: PowerSettings;
  thermal: Thermal;
  subsystems: Subsystem[];
  states: OperatingState[];
  components: ComponentItem[];
  diary: DiaryEntry[];
  submission: Submission;
}
