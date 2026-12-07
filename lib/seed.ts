// Initial workspace. Uses only public organizer information (checked 2026-12-06)
// and clearly labelled preparation assumptions. No confidential brief content.

import { SCHEMA_VERSION, type Workspace } from "./types.ts";

export const PENDING = "Pending official brief";
const RULES = "thermalabs.io/challenge/rules/ (public, checked 2026-12-06)";
const HOME = "thermalabs.io/challenge/ (public, checked 2026-12-06)";

export function createSeedWorkspace(now = new Date().toISOString()): Workspace {
  return {
    schemaVersion: SCHEMA_VERSION,
    meta: {
      projectName: "BREEZE Engineering Lab",
      owner: "Arun Kumar Gharami",
      stage: "Preparation",
      stageNote:
        "Selection and the official technical brief are pending. Exact targets arrive with the brief after the entry agreement and NDA are signed.",
      createdAt: now,
      updatedAt: now,
    },
    milestones: [
      { id: "ms-apply", title: "Applications close (end of day, anywhere on Earth)", date: "2026-12-12", status: "upcoming", source: RULES, note: "The homepage and rules page wording differ. Confirm with the organizer." },
      { id: "ms-select", title: "Team selection announced", date: "2026-12-18", status: "upcoming", source: RULES, note: "Up to 50 teams." },
      { id: "ms-brief", title: "Entry agreement, NDA and technical brief", date: "2026-12-18", status: "upcoming", source: RULES, note: "The brief is confidential. Do not commit it to this public repository." },
      { id: "ms-design", title: "Design round starts", date: "2026-12-21", status: "upcoming", source: RULES, note: "Runs until 11 Jan 2027." },
      { id: "ms-handin", title: "Final hand-in", date: "2027-01-11", status: "upcoming", source: RULES, note: "Missing the final hand-in means elimination." },
      { id: "ms-judging", title: "Judging", date: "2027-01-12", status: "upcoming", source: RULES, note: "12–25 Jan 2027." },
      { id: "ms-results", title: "Results announced", date: "2027-01-31", status: "upcoming", source: RULES, note: "By 31 Jan 2027." },
    ],
    tasks: [
      { id: "t-ws", title: "Set up engineering workspace", deliverable: "general", status: "done", due: "2026-12-06", note: "" },
      { id: "t-rules", title: "Record public rules and deliverables", deliverable: "general", status: "done", due: "2026-12-06", note: "" },
      { id: "t-brief", title: "Enter official targets from the brief (keep confidential copy off Git)", deliverable: "general", status: "todo", due: "2026-12-21", note: "" },
      { id: "t-concepts", title: "Score candidate concepts against brief targets", deliverable: "design", status: "todo", due: "2026-12-24", note: "" },
      { id: "t-arch", title: "Freeze system architecture and operating states", deliverable: "design", status: "todo", due: "2026-12-28", note: "" },
      { id: "t-drawings", title: "Produce jacket layout drawing and subsystem diagram", deliverable: "design", status: "todo", due: "2027-01-04", note: "" },
      { id: "t-power", title: "Electrical budget with sourced component loads", deliverable: "calculations", status: "todo", due: "2026-12-30", note: "" },
      { id: "t-thermal", title: "Thermal feasibility with cited material properties", deliverable: "calculations", status: "todo", due: "2026-12-30", note: "" },
      { id: "t-calc-check", title: "Cross-check web results with Python scripts", deliverable: "calculations", status: "todo", due: "2027-01-06", note: "" },
      { id: "t-bom", title: "Price every component with supplier link and date", deliverable: "components", status: "todo", due: "2027-01-05", note: "" },
      { id: "t-bom-mass", title: "Complete mass and power columns", deliverable: "components", status: "todo", due: "2027-01-06", note: "" },
      { id: "t-build", title: "Write step-by-step construction plan", deliverable: "construction", status: "todo", due: "2027-01-07", note: "" },
      { id: "t-build-hazards", title: "Add hazards and checks to each build step", deliverable: "construction", status: "todo", due: "2027-01-08", note: "" },
      { id: "t-diary", title: "Keep diary entries for each decision", deliverable: "diary", status: "in-progress", due: "2027-01-10", note: "" },
      { id: "t-diary-clean", title: "Remove or relabel sample entries before submission", deliverable: "diary", status: "todo", due: "2027-01-10", note: "" },
      { id: "t-report", title: "Print final report and check every section", deliverable: "general", status: "todo", due: "2027-01-10", note: "" },
    ],
    questions: [
      { id: "q-ambient", question: "What ambient temperature, humidity, solar load and activity level must the jacket handle?", area: "Requirements", status: "open", resolution: "" },
      { id: "q-heat", question: "How much heat must be removed from the wearer, and for how long?", area: "Thermal", status: "open", resolution: "" },
      { id: "q-humid", question: "Will evaporation still work in the target humidity?", area: "Concept", status: "open", resolution: "" },
      { id: "q-reject", question: "Where does extracted heat go, and how is it rejected or stored?", area: "Thermal", status: "open", resolution: "" },
      { id: "q-mass", question: "What total mass and battery size are acceptable for a working shift?", area: "Power", status: "open", resolution: "" },
      { id: "q-safety", question: "Which skin-contact temperature, electrical and battery safety limits apply?", area: "Safety", status: "open", resolution: "" },
      { id: "q-control", question: "Which sensor signals are reliable enough for AUTO mode?", area: "Control", status: "open", resolution: "" },
    ],
    requirements: [
      req("DEL-01", "deliverable", "Submit the design: how the jacket looks and works", "Complete design package", "", "", RULES, "Inspection against checklist", "Report section review", "planned"),
      req("DEL-02", "deliverable", "Submit the maths that proves the design works", "Calculations for every performance claim", "", "", RULES, "Independent recalculation (web + Python)", "Reference cases pass in both tools", "planned"),
      req("DEL-03", "deliverable", "Submit a priced list of what it would be built with", "Every line priced and sourced", "", "", RULES, "Inspection", "No missing prices in component totals", "planned"),
      req("DEL-04", "deliverable", "Submit a short plan for how it would be built", "Ordered steps with checks", "", "", RULES, "Inspection", "Construction plan complete", "planned"),
      req("DEL-05", "deliverable", "Submit a design diary kept during the process", "Dated entries for key decisions", "", "", RULES + "; " + HOME, "Inspection", "Diary exported with sample entries removed", "planned"),
      req("OFF-01", "official", "Cooling performance target", PENDING, "W", PENDING, "Official brief (confidential, not yet received)", PENDING, "", "none", "pending-brief"),
      req("OFF-02", "official", "Operating duration target", PENDING, "h", PENDING, "Official brief (confidential, not yet received)", PENDING, "", "none", "pending-brief"),
      req("OFF-03", "official", "Mass, power and other constraints", PENDING, "", PENDING, "Official brief (confidential, not yet received)", PENDING, "", "none", "pending-brief"),
      req("OFF-04", "official", "Design must be safe for the wearer (judging criterion: 'Is it safe?')", "Qualitative judging criterion", "", "", RULES, "Hazard review and fault analysis", "FAULT state responses defined", "planned", "draft"),
      req("OFF-05", "official", "Any cooling method is allowed. Appearance is not judged.", "Rule statement", "", "", RULES, "Inspection", "", "none", "agreed"),
      req("ASM-01", "assumption", "Wearer can move freely during a work shift (no fixed tether)", "", "", PENDING, "Preparation assumption (Arun)", "Design review", "", "none", "draft"),
      req("ASM-02", "assumption", "Low-voltage battery with protection against overcurrent, short circuit and overtemperature", "", "V", "", "Preparation assumption (Arun)", "Schematic review and fault test plan", "", "none", "draft"),
      req("ASM-03", "assumption", "Surfaces touching skin stay within a safe temperature range", "", "°C", PENDING, "Preparation assumption (Arun). The limit must come from a cited standard or the brief.", "Calculation and measurement", "", "none", "draft"),
      req("ASM-04", "assumption", "Beat the organizer's public reference products on the brief's metrics", "", "", PENDING, RULES + " lists two commercial products as the 'bar to beat' (manufacturer figures)", "Comparison table", "", "none", "draft"),
    ],
    concepts: [
      concept("c-air", "Air circulation", "Fans move ambient air across the skin or through a spacer layer to increase convective and evaporative heat loss from the body.", "Body heat leaves by convection to moving air, plus evaporation of sweat. Heat goes straight to the surrounding air.", "Works only while ambient air is cooler than skin. Above skin temperature the airflow adds heat by convection. Evaporation of sweat weakens as humidity rises.", "Fan power only (small fans). Value to be sourced from datasheets."),
      concept("c-evap", "Evaporation", "Water evaporating from a wetted layer absorbs latent heat and cools the garment and skin.", "Latent heat carried into the air as water vapour. Needs airflow to carry the vapour away.", "Weakens strongly as humidity rises. Needs a water supply. Wet layers may be uncomfortable.", "None for passive versions. Optional fan for forced evaporation."),
      concept("c-pcm", "Phase-change storage", "Packs of phase-change material absorb heat while melting near a set temperature.", "Heat is stored in the material. It is released later during recharge (refreezing) away from the wearer.", "Fixed capacity: duration falls as heat load rises. Melting point must suit the target. Hot environments shorten recharge and storage life.", "None during use. Recharge needs a freezer or cooler."),
      concept("c-liquid", "Circulating liquid", "A pump circulates liquid through tubing next to the skin to carry heat to a separate sink.", "Heat moves from skin into liquid (ṁ·cp·ΔT) and then needs a separate sink: ice or phase-change reservoir, radiator with fan, or heat pump.", "Transport alone does not remove heat. Performance depends entirely on the sink. With an ambient-air radiator, it cannot cool below ambient.", "Pump, plus whatever the heat sink needs (fan or compressor)."),
      concept("c-combined", "Combined approach", "Combines methods, for example a liquid loop with a storage reservoir plus air circulation, or a vapour-compression heat pump with a liquid loop.", "Depends on the combination. Write down each step in the heat path to final rejection or storage.", "Inherits the limits of each part. More parts add mass and more ways to fail.", "Sum of the subsystems used."),
    ],
    criteria: [
      { id: "k-cool", name: "Cooling at target conditions", weight: 3, note: PENDING },
      { id: "k-dur", name: "Duration", weight: 2, note: PENDING },
      { id: "k-mass", name: "Mass and wearability", weight: 2, note: "" },
      { id: "k-safe", name: "Safety", weight: 3, note: "Judging criterion" },
      { id: "k-humid", name: "Works in humid heat", weight: 2, note: "" },
      { id: "k-build", name: "Build realism", weight: 2, note: "Judging criterion" },
      { id: "k-maint", name: "Maintenance and recharge", weight: 1, note: "" },
    ],
    decision: { scores: {}, selectedConceptId: "", rationale: "" },
    powerComponents: [
      { id: "p-ctrl", name: "Controller (MCU)", activeW: null, idleW: null, measuredAt: "load", source: "", notes: "Enter datasheet values." },
      { id: "p-sens", name: "Sensors", activeW: null, idleW: null, measuredAt: "load", source: "", notes: "" },
      { id: "p-pump", name: "Pump or fan", activeW: null, idleW: null, measuredAt: "load", source: "", notes: "Depends on selected concept." },
      { id: "p-sink", name: "Heat-sink actuator (fan or compressor)", activeW: null, idleW: null, measuredAt: "load", source: "", notes: "Only if the concept needs one." },
    ],
    power: {
      inputMode: "manual",
      batteryWh: 100,
      usableFraction: 0.8,
      efficiency: 0.9,
      dutyFraction: 0.6,
      manualActiveW: 30,
      manualIdleW: 2,
      manualMeasuredAt: "load",
      batterySource: "ILLUSTRATIVE EXAMPLE. Not a design value. Replace with sourced data.",
    },
    thermal: {
      storage: { material: "", massKg: null, latentHeatKJkg: null, specificHeatKJkgK: null, sensibleDeltaK: null, usableFraction: null, heatLoadW: null, source: "" },
      liquid: { fluid: "", flowLmin: null, densityKgM3: null, specificHeatJkgK: null, deltaTK: null, source: "" },
      rejection: { extractedW: null, electricalW: null, source: "" },
    },
    subsystems: [
      sub("s-batt", "Battery", "Stores electrical energy for a shift.", "Charger input", "DC power to protection", "Li-ion pack (to select)"),
      sub("s-prot", "Protection and power conversion", "Protects against overcurrent, short circuit, over- and under-voltage and overtemperature. Converts battery voltage to rail voltages.", "Battery DC", "Regulated rails; fault signal to controller", "BMS, fuse, DC-DC converter"),
      sub("s-ctrl", "Controller", "Runs operating states, reads sensors, drives actuators, detects faults.", "Sensor signals, user controls, fault flags", "Actuator commands, status indication", "Low-power microcontroller"),
      sub("s-sens", "Sensors", "Measures temperatures, flow and battery state for control and fault detection.", "Physical quantities", "Signals to controller", "Temperature sensors, flow sensor, battery monitor"),
      sub("s-ui", "User controls", "Lets the wearer power on, select mode and see status and faults.", "Wearer input", "Commands to controller; status display", "Buttons, LEDs, buzzer or haptic"),
      sub("s-act", "Actuators", "Moves air or liquid, or drives the heat pump.", "Commands and power", "Flow or heat pumping", "Pump, fans, compressor (concept-dependent)"),
      sub("s-cool", "Cooling mechanism", "Takes heat from the wearer at the skin interface.", "Body heat", "Heat into the transport medium", "Tubing garment, air spacer, PCM packs (concept-dependent)"),
      sub("s-sink", "Heat rejection or storage", "Final destination of extracted heat: rejected to ambient or stored for later removal.", "Heat from the cooling mechanism", "Heat to ambient or into storage", "Radiator, ice or PCM reservoir, evaporator (concept-dependent)"),
    ],
    states: [
      st("st-off", "OFF", "All actuators off. Battery draw is limited to standby.", "Power switch off, or long press", "Power switch on → MANUAL"),
      st("st-man", "MANUAL", "Wearer sets cooling level directly. Fault monitoring stays active.", "Power on, or mode button from AUTO", "Mode button → AUTO; fault → FAULT; power off → OFF"),
      st("st-auto", "AUTO", "Controller adjusts cooling from sensor readings within safe limits.", "Mode button from MANUAL", "Mode button → MANUAL; fault → FAULT; power off → OFF"),
      st("st-fault", "FAULT", "Unsafe condition detected. Move to a safe output and alert the wearer.", "Any detected fault", "Fault cleared and acknowledged by the wearer → MANUAL; power off → OFF"),
    ].map((s) =>
      s.state === "FAULT"
        ? { ...s, faultDetection: "Over- or under-temperature at skin interface, battery overtemperature or undervoltage, actuator stall or no flow, sensor out of range", response: "Stop or limit the affected actuator, indicate the fault to the wearer, log it. To be validated per fault." }
        : s,
    ),
    components: [
      comp("bom-1", "Battery", "Battery pack (to select)", "Size from electrical budget"),
      comp("bom-2", "Protection and power conversion", "Battery protection / BMS (to select)", ""),
      comp("bom-3", "Protection and power conversion", "DC-DC converter (to select)", "Efficiency feeds the electrical budget"),
      comp("bom-4", "Controller", "Microcontroller board (to select)", ""),
      comp("bom-5", "Sensors", "Temperature sensor (to select)", "Quantity depends on sensing plan"),
    ],
    diary: [
      {
        id: "d-setup",
        date: "2026-12-06",
        title: "Workspace set up and public rules recorded",
        question: "What is publicly known before selection, and what must wait for the brief?",
        inputs: "Organizer public pages: " + HOME + "; " + RULES,
        alternatives: "Start sizing with guessed targets, or keep targets blank until the brief arrives.",
        decision: "Keep all performance targets marked 'Pending official brief'. Record only public facts and labelled assumptions.",
        result: "Five deliverables, the judging criteria and the public dates are recorded as editable items.",
        nextAction: "After selection: enter official targets in a private copy, then score the concepts.",
        sample: false,
      },
      {
        id: "d-sample-1",
        date: "2026-12-07",
        title: "SAMPLE: How to write a decision entry",
        question: "SAMPLE. Should the liquid loop reject heat with a radiator or store it in a reservoir?",
        inputs: "SAMPLE. Brief ambient target (pending); radiator datasheet (link); PCM latent heat (cited).",
        alternatives: "SAMPLE. Radiator and fan; ice reservoir; PCM reservoir.",
        decision: "SAMPLE. Not decided. This entry shows the format only.",
        result: "SAMPLE. Record what happened, including failures.",
        nextAction: "SAMPLE. Delete this entry before submission.",
        sample: true,
      },
    ],
    submission: {
      designSummary: "",
      limitations:
        "Targets are pending the official brief. Thermal results are first-order estimates from simple energy balances. They do not establish physiological safety or comfort. Component prices and masses are incomplete until sourced.",
      construction: [],
    },
  };
}

function req(
  reqId: string,
  kind: "official" | "assumption" | "deliverable",
  requirement: string,
  target: string,
  units: string,
  conditions: string,
  source: string,
  verificationMethod: string,
  plannedCheck: string,
  evidenceLevel: "none" | "planned",
  status: "pending-brief" | "draft" | "agreed" = "draft",
) {
  return {
    id: "r-" + reqId.toLowerCase(),
    reqId, requirement, kind, target, units, conditions, source, verificationMethod, plannedCheck,
    evidenceLevel, evidenceRef: "", status, notes: "",
  };
}

function concept(id: string, name: string, principle: string, heatPath: string, ambientLimits: string, electricalDemand: string) {
  return {
    id, name, principle, heatPath, ambientLimits, electricalDemand,
    estimatedMass: "", duration: "", maintenance: "", evidence: "", uncertainties: "Performance values left blank until sized against the brief.",
  };
}

function sub(id: string, name: string, role: string, inputs: string, outputs: string, candidateParts: string) {
  return { id, name, role, inputs, outputs, candidateParts, openQuestions: "", status: "proposed" as const };
}

function st(id: string, state: "OFF" | "MANUAL" | "AUTO" | "FAULT", behaviour: string, entry: string, exit: string) {
  return { id, state, behaviour, entry, exit, faultDetection: "", response: "", notes: "Design specification pending engineering validation." };
}

function comp(id: string, subsystem: string, part: string, assumptions: string) {
  return {
    id, subsystem, part, manufacturer: "", mpn: "", quantity: 1, unitPrice: null, currency: "", unitMassG: null, unitPowerW: null,
    supplierUrl: "", sourceDate: "", assumptions: ("Placeholder. " + assumptions).trim(),
  };
}
