// Workspace data model (schema v2). Every record is plain JSON so it can be
// stored in the browser, exported, validated and imported again.
// v1 workspaces are migrated by lib/migrate.ts.

export const SCHEMA_VERSION = 4;

export type Num = number | null; // null = not yet known / left blank on purpose

export const DELIVERABLES = [
  { id: "design", label: "Complete engineering design" },
  { id: "calculations", label: "Supporting calculations" },
  { id: "components", label: "Priced component list" },
  { id: "construction", label: "Construction and assembly plan" },
  { id: "diary", label: "Engineering design diary" },
] as const;
export type DeliverableId = (typeof DELIVERABLES)[number]["id"];

export const LIFECYCLE = [
  "Official brief", "Requirements analysis", "Literature review", "Concept generation", "Trade-off analysis",
  "Architecture selection", "Mathematical modelling", "Component selection", "Virtual testing", "Safety review",
  "Prototype planning", "Verification", "Final documentation", "Submission",
] as const;

export const TASK_STAGE = ["backlog", "research", "design", "implementation", "testing", "review", "completed"] as const;
export type TaskStage = (typeof TASK_STAGE)[number];
export const PRIORITY = ["low", "medium", "high", "critical"] as const;

export interface Meta {
  projectName: string;
  owner: string;
  stage: string;
  stageNote: string;
  lifecycleStage: string; // one of LIFECYCLE
  objectives: string;
  createdAt: string;
  updatedAt: string;
}

export interface Competition {
  applicationStatus: "not-submitted" | "submitted" | "selected" | "not-selected";
  agreementStatus: "not-received" | "received" | "signed";
  ndaStatus: "not-received" | "received" | "signed";
  briefStatus: "not-received" | "received";
  aiScopeStatus: "not-confirmed" | "permitted" | "restricted"; // permitted scope of AI assistance, per the organizer
  ipTermsStatus: "not-reviewed" | "reviewed"; // IP ownership and publication restrictions
  submissionMethodStatus: "not-confirmed" | "confirmed"; // final submission method and formats
  eligibilityNotes: string;
  notes: string;
}

export interface Milestone {
  id: string;
  title: string;
  date: string;
  status: "upcoming" | "done" | "changed";
  source: string;
  note: string;
}

export interface Task {
  id: string;
  title: string;
  deliverable: DeliverableId | "general";
  stage: TaskStage;
  priority: (typeof PRIORITY)[number];
  owner: string;
  dependsOn: string[]; // task ids
  milestoneId: string;
  due: string;
  note: string;
}

export interface Gate {
  id: string;
  name: string;
  lifecycleStage: string;
  criteria: string;
  status: "pending" | "passed" | "failed" | "iterate";
  evidence: string;
  date: string;
}

export interface Question {
  id: string;
  question: string;
  area: string;
  status: "open" | "resolved";
  resolution: string;
}

export const REQ_KIND = ["official", "assumption", "proposed-target", "deliverable"] as const;
export const REQ_STATUS = ["pending-brief", "draft", "agreed", "verified", "at-risk"] as const;
export const EVIDENCE_LEVEL = ["none", "proposed", "calculated", "simulated", "bench-tested", "validated"] as const;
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
  calculationRef: string;
  decisionRef: string;
  testIds: string[];
  evidenceLevel: EvidenceLevel;
  evidenceRef: string;
  status: (typeof REQ_STATUS)[number];
  notes: string;
}

export const RESEARCH_TOPICS = [
  "Wearable thermal management", "Human thermal comfort", "Thermoelectric cooling", "Evaporative cooling",
  "Liquid circulation cooling", "Phase-change materials", "Ventilation and airflow", "Battery technology",
  "Smart textiles", "Embedded control systems", "Standards and regulations", "Competition sources",
  "Human thermal regulation", "Occupational heat exposure", "Compact heat exchangers", "Ergonomics and weight distribution", "Electrical and thermal safety",
] as const;

export interface ResearchRecord {
  id: string;
  topic: string;
  title: string;
  authors: string;
  published: string;
  doiOrUrl: string;
  keyFindings: string;
  limitations: string;
  relevance: string;
  methodology: string;
  parameters: string; // relevant engineering parameters, with units, as reported by the source
  conditions: string; // experimental conditions
  status: "to-review" | "reviewed" | "cited";
  metadataVerified: boolean;
  verifiedNote: string;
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
  weight: number;
  note: string;
}

export interface ConceptDecision {
  scores: Record<string, Record<string, Num>>;
  selectedConceptId: string;
  rationale: string;
}

export const MEASURED_AT = ["load", "battery"] as const;
export type MeasuredAt = (typeof MEASURED_AT)[number];
export const POWER_CATEGORY = ["fan", "pump", "controller", "sensor", "cooling-module", "other"] as const;

export interface PowerComponent {
  id: string;
  name: string;
  category: (typeof POWER_CATEGORY)[number];
  activeW: Num;
  idleW: Num;
  dutyFraction: Num; // null = use the global duty fraction
  measuredAt: MeasuredAt;
  source: string;
  notes: string;
}

export interface PowerSettings {
  inputMode: "table" | "manual";
  batteryWh: Num;
  batteryVoltageV: Num;
  specificEnergyWhKg: Num;
  usableFraction: Num;
  efficiency: Num;
  dutyFraction: Num;
  manualActiveW: Num;
  manualIdleW: Num;
  manualMeasuredAt: MeasuredAt;
  batterySource: string;
  protectionNotes: string;
}

export interface StorageCalc { material: string; massKg: Num; latentHeatKJkg: Num; specificHeatKJkgK: Num; sensibleDeltaK: Num; usableFraction: Num; heatLoadW: Num; source: string }
export interface LiquidCalc { fluid: string; flowLmin: Num; densityKgM3: Num; specificHeatJkgK: Num; deltaTK: Num; source: string }
export interface RejectionCalc { extractedW: Num; electricalW: Num; source: string }
export interface ConvectionCalc { hWm2K: Num; areaM2: Num; surfaceC: Num; fluidC: Num; source: string }
export interface ThermalLayer { id: string; name: string; thicknessMm: Num; kWmK: Num; source: string }
export interface ConductionCalc { areaM2: Num; hotC: Num; coldC: Num; layers: ThermalLayer[] }
export interface EvaporationCalc { rateGh: Num; latentKJkg: Num; surfaceC: Num; ambientC: Num; rhPct: Num; magnusA: Num; magnusB: Num; magnusC: Num; source: string }
export interface TecCalc { seebeckVK: Num; resistanceOhm: Num; conductanceWK: Num; currentA: Num; coldC: Num; hotC: Num; modules: Num; source: string }
export interface BalanceCalc { metabolicW: Num; externalWorkW: Num; hWm2K: Num; areaM2: Num; skinC: Num; ambientC: Num; radiantW: Num; evaporativeLossW: Num; source: string }

export interface Thermal {
  storage: StorageCalc;
  liquid: LiquidCalc;
  rejection: RejectionCalc;
  convection: ConvectionCalc;
  conduction: ConductionCalc;
  evaporation: EvaporationCalc;
  tec: TecCalc;
  balance: BalanceCalc;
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

export const CONTROL_STATES = ["OFF", "MANUAL", "AUTO", "ECO", "FAULT", "EMERGENCY_SHUTDOWN"] as const;
export type ControlState = (typeof CONTROL_STATES)[number];

export interface OperatingState {
  id: string;
  state: ControlState;
  behaviour: string;
  entry: string;
  exit: string;
  faultDetection: string;
  response: string;
  notes: string;
}

/** Simulation thresholds. Placeholders for the simulator, NOT safety limits. */
export interface ControlConfig {
  skinLowC: Num;
  skinHighC: Num;
  batteryHighC: Num;
  batteryShutdownC: Num;
  batteryLowPct: Num;
  ecoEnterPct: Num;
  autoSetpointC: Num;
  autoGainPctPerK: Num;
  ecoMaxLevelPct: Num;
  source: string;
}

export const PART_CATEGORY = [
  "Cooling module", "Fan", "Pump", "Battery", "Microcontroller", "Sensor", "Protection circuit", "Textile",
  "Insulation", "Heat exchanger", "Thermal interface material", "Connector", "Wiring", "Other",
] as const;

export interface LibraryPart {
  id: string;
  category: string;
  name: string;
  manufacturer: string;
  mpn: string;
  specs: string;
  datasheetUrl: string;
  supplierUrl: string;
  unitPrice: Num;
  currency: string;
  massG: Num;
  powerW: Num;
  availability: string;
  verifiedDate: string;
  notes: string;
}

export const PRICE_STATUS = ["missing", "estimated", "listed", "quoted"] as const;
export const PROCUREMENT = ["not-started", "shortlisted", "ordered", "received"] as const;

export interface ComponentItem {
  id: string;
  libraryId: string;
  subsystem: string;
  part: string;
  manufacturer: string;
  mpn: string;
  quantity: Num;
  unitPrice: Num;
  currency: string;
  priceStatus: (typeof PRICE_STATUS)[number];
  shippingCost: Num;
  unitMassG: Num;
  unitPowerW: Num;
  supplierUrl: string;
  datasheetUrl: string;
  sourceDate: string;
  procurement: (typeof PROCUREMENT)[number];
  alternatives: string;
  assumptions: string;
}

export interface Risk {
  id: string;
  riskId: string;
  hazard: string;
  failureMode: string;
  effect: string;
  cause: string;
  severity: Num; // 1-10
  occurrence: Num; // 1-10
  detection: Num; // 1-10 (10 = hardest to detect)
  mitigation: string;
  owner: string;
  verification: string;
  residualSeverity: Num;
  residualOccurrence: Num;
  residualDetection: Num;
  status: "open" | "mitigated" | "accepted" | "closed";
}

export const TEST_KIND = [
  "unit", "calculation-validation", "thermal-bench", "electrical-bench", "battery-runtime", "environmental",
  "sensor-calibration", "fault-injection", "integration", "acceptance",
] as const;

export interface TestPlan {
  id: string;
  testId: string;
  title: string;
  kind: (typeof TEST_KIND)[number];
  procedure: string;
  acceptance: string;
  requirementIds: string[];
  status: "planned" | "ready" | "passed" | "failed" | "blocked";
  evidenceLevel: EvidenceLevel;
  evidenceRef: string;
  executedOn: string;
}

export interface TwinScenario {
  id: string;
  name: string;
  demo: boolean;
  ambientC: Num;
  rhPct: Num;
  durationMin: Num;
  internalHeatW: Num;
  uaWK: Num;
  skinTargetC: Num;
  coolingCapacityW: Num;
  cop: Num; // thermal W per electrical W for an active system; null = passive
  baseElectricalW: Num;
  batteryWh: Num;
  usableFraction: Num;
  efficiency: Num;
  storageWh: Num; // null = no stored-cooling reservoir
  mode: "MANUAL" | "AUTO" | "ECO";
  manualLevelPct: Num;
  ecoCapPct: Num;
  notes: string;
}

export interface DiaryEntry {
  id: string;
  date: string;
  time: string;
  title: string;
  question: string; // engineering objective
  inputs: string; // research performed, inputs and sources
  alternatives: string;
  decision: string;
  calculations: string;
  result: string; // observations, result or failure
  evidence: string;
  problems: string;
  changes: string;
  nextAction: string;
  sample: boolean;
  activity: "engineering" | "software"; // software-platform work never counts toward the competition diary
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
  executiveSummary: string;
  designSummary: string;
  limitations: string;
  construction: ConstructionStep[];
}

export interface Workspace {
  schemaVersion: number;
  meta: Meta;
  competition: Competition;
  milestones: Milestone[];
  tasks: Task[];
  gates: Gate[];
  questions: Question[];
  requirements: Requirement[];
  research: ResearchRecord[];
  concepts: Concept[];
  criteria: Criterion[];
  decision: ConceptDecision;
  powerComponents: PowerComponent[];
  power: PowerSettings;
  thermal: Thermal;
  subsystems: Subsystem[];
  states: OperatingState[];
  control: ControlConfig;
  library: LibraryPart[];
  components: ComponentItem[];
  risks: Risk[];
  tests: TestPlan[];
  scenarios: TwinScenario[];
  diary: DiaryEntry[];
  submission: Submission;
}
