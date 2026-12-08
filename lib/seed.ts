// Initial workspace (schema v2). Uses only public organizer information
// (checked 2026-12-06), one bibliographic record whose metadata was verified via
// Crossref (2026-12-07), and clearly labelled preparation assumptions and demo
// values. No confidential brief content, no invented prices, specs or findings.

import { SCHEMA_VERSION, type Workspace, type Risk, type TestPlan, type Task } from "./types.ts";
import { REFERENCES_WITH_ABSTRACTS } from "./references.ts";

export const PENDING = "Pending official brief";
export const SIM_PLACEHOLDER = "SIMULATION PLACEHOLDER. Not a safety limit. Replace with cited limits from the brief or a standard.";
const RULES = "thermalabs.io/challenge/rules/ (public, checked 2026-12-06)";
const HOME = "thermalabs.io/challenge/ (public, checked 2026-12-06)";

export function createSeedWorkspace(now = new Date().toISOString()): Workspace {
  return {
    schemaVersion: SCHEMA_VERSION,
    meta: {
      projectName: "BREEZE Engineering Lab",
      owner: "Arun Kumar Gharami",
      stage: "Preparation",
      stageNote: "Selection and the official technical brief are pending. Exact targets arrive with the brief after the entry agreement and NDA are signed.",
      lifecycleStage: "Official brief",
      objectives:
        "Design a wearable cooling jacket for people working in extreme heat. Prove the maths, select components with sourced prices, and plan a realistic, safe build.",
      createdAt: now,
      updatedAt: now,
    },
    competition: {
      applicationStatus: "not-submitted",
      agreementStatus: "not-received",
      ndaStatus: "not-received",
      briefStatus: "not-received",
      aiScopeStatus: "not-confirmed",
      ipTermsStatus: "not-reviewed",
      submissionMethodStatus: "not-confirmed",
      eligibilityNotes: "Public rules: 18 or over, not from a sanctioned country; solo or team of up to 8. Record your own status here.",
      notes: "Update these statuses as they change. Record status only; never paste agreement or brief text into this public app's exports.",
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
      task("t-ws", "Set up engineering workspace", "general", "completed", "high", "2026-12-06"),
      task("t-rules", "Record public rules and deliverables", "general", "completed", "high", "2026-12-06"),
      task("t-lit", "Review literature for each cooling approach and record it in the research library", "design", "research", "high", "2026-12-20"),
      task("t-brief", "Enter official targets from the brief (keep confidential copy off Git)", "general", "backlog", "critical", "2026-12-21", [], "ms-brief"),
      task("t-concepts", "Score candidate concepts against brief targets", "design", "backlog", "critical", "2026-12-24", ["t-brief", "t-lit"]),
      task("t-arch", "Freeze system architecture and operating states", "design", "backlog", "high", "2026-12-28", ["t-concepts"]),
      task("t-drawings", "Produce jacket layout drawing and subsystem diagram", "design", "backlog", "medium", "2027-01-04", ["t-arch"]),
      task("t-power", "Electrical budget with sourced component loads", "calculations", "backlog", "high", "2026-12-30", ["t-concepts"]),
      task("t-thermal", "Thermal feasibility with cited material properties", "calculations", "backlog", "high", "2026-12-30", ["t-concepts"]),
      task("t-calc-check", "Cross-check web results with Python scripts", "calculations", "backlog", "medium", "2027-01-06", ["t-power", "t-thermal"]),
      task("t-fmea", "Rate every risk in the FMEA and define mitigations", "design", "backlog", "critical", "2027-01-05", ["t-arch"]),
      task("t-bom", "Price every component with supplier link and date", "components", "backlog", "high", "2027-01-05", ["t-arch"]),
      task("t-bom-mass", "Complete mass and power columns", "components", "backlog", "medium", "2027-01-06", ["t-bom"]),
      task("t-build", "Write step-by-step construction plan", "construction", "backlog", "high", "2027-01-07", ["t-bom"]),
      task("t-build-hazards", "Add hazards and checks to each build step", "construction", "backlog", "high", "2027-01-08", ["t-build", "t-fmea"]),
      task("t-diary", "Keep diary entries for each decision", "diary", "implementation", "medium", "2027-01-10"),
      task("t-diary-clean", "Remove or relabel sample entries before submission", "diary", "backlog", "medium", "2027-01-10"),
      task("t-report", "Generate final report and check every section", "general", "backlog", "critical", "2027-01-10", ["t-build-hazards", "t-calc-check"], "ms-handin"),
    ],
    gates: [
      gate("g0", "G0 Preparation", "Official brief", "Workspace running; candidate concepts described qualitatively; calculators verified against reference cases.", "passed", "Automated test report, 2026-12-07 (docs/test-report.md).", "2026-12-07"),
      gate("g1", "G1 Brief intake", "Requirements analysis", "Official targets entered (OFF- records) privately; assumptions confirmed, changed or retired; open questions updated."),
      gate("g2", "G2 Literature and concepts", "Trade-off analysis", "Research library covers each concept; every concept scored with evidence."),
      gate("g3", "G3 Architecture selection", "Architecture selection", "Selection and rationale recorded; subsystem table and state machine complete; sensing plan agreed."),
      gate("g4", "G4 Models and components", "Component selection", "Thermal and electrical budgets use sourced inputs; web and Python agree; BOM lines priced and dated."),
      gate("g5", "G5 Safety and verification", "Verification", "Every risk rated with mitigation; every requirement traced to a calculation, decision and test."),
      gate("g6", "G6 Submission ready", "Submission", "All five deliverables complete; sample and demo data removed or labelled; report reviewed."),
    ],
    questions: [
      { id: "q-ambient", question: "What ambient temperature, humidity, solar load and activity level must the jacket handle?", area: "Requirements", status: "open", resolution: "" },
      { id: "q-heat", question: "How much heat must be removed from the wearer, and for how long?", area: "Thermal", status: "open", resolution: "" },
      { id: "q-humid", question: "Will evaporation still work in the target humidity?", area: "Concept", status: "open", resolution: "" },
      { id: "q-reject", question: "Where does extracted heat go, and how is it rejected or stored?", area: "Thermal", status: "open", resolution: "" },
      { id: "q-mass", question: "What total mass and battery size are acceptable for a working shift?", area: "Power", status: "open", resolution: "" },
      { id: "q-safety", question: "Which skin-contact temperature, electrical and battery safety limits apply?", area: "Safety", status: "open", resolution: "" },
      { id: "q-control", question: "Which sensor signals are reliable enough for AUTO mode?", area: "Control", status: "open", resolution: "" },
      { id: "q-condense", question: "Will cold surfaces below the dew point cause condensation inside the garment?", area: "Thermal", status: "open", resolution: "" },
    ],
    requirements: [
      req("DEL-01", "deliverable", "Submit the design: how the jacket looks and works", "Complete design package", "", "", RULES, "Inspection against checklist", "Report section review", "proposed"),
      req("DEL-02", "deliverable", "Submit the maths that proves the design works", "Calculations for every performance claim", "", "", RULES, "Independent recalculation (web + Python)", "Reference cases pass in both tools", "proposed", "draft", ["TP-01", "TP-02"]),
      req("DEL-03", "deliverable", "Submit a priced list of what it would be built with", "Every line priced and sourced", "", "", RULES, "Inspection", "No missing prices in BOM totals", "proposed"),
      req("DEL-04", "deliverable", "Submit a short plan for how it would be built", "Ordered steps with checks", "", "", RULES, "Inspection", "Construction plan complete", "proposed"),
      req("DEL-05", "deliverable", "Submit a design diary kept during the process", "Dated entries for key decisions", "", "", RULES + "; " + HOME, "Inspection", "Diary exported with sample entries removed", "proposed"),
      req("OFF-01", "official", "Cooling performance target", PENDING, "W", PENDING, "Official brief (confidential, not yet received)", PENDING, "", "none", "pending-brief"),
      req("OFF-02", "official", "Operating duration target", PENDING, "h", PENDING, "Official brief (confidential, not yet received)", PENDING, "", "none", "pending-brief"),
      req("OFF-03", "official", "Mass, power and other constraints", PENDING, "", PENDING, "Official brief (confidential, not yet received)", PENDING, "", "none", "pending-brief"),
      req("OFF-04", "official", "Design must be safe for the wearer (judging criterion: 'Is it safe?')", "Qualitative judging criterion", "", "", RULES, "Hazard review (FMEA) and fault analysis", "Every risk rated and mitigated", "proposed", "draft", ["TP-06"]),
      req("OFF-05", "official", "Any cooling method is allowed. Appearance is not judged.", "Rule statement", "", "", RULES, "Inspection", "", "none", "agreed"),
      req("ASM-01", "assumption", "Wearer can move freely during a work shift (no fixed tether)", "", "", PENDING, "Preparation assumption (Arun)", "Design review", "", "none"),
      req("ASM-02", "assumption", "Low-voltage battery with protection against overcurrent, short circuit and overtemperature", "", "V", "", "Preparation assumption (Arun)", "Schematic review and fault test plan", "", "none", "draft", ["TP-04"]),
      req("ASM-03", "assumption", "Surfaces touching skin stay within a safe temperature range", "", "°C", PENDING, "Preparation assumption (Arun). The limit must come from a cited standard or the brief.", "Calculation and measurement", "", "none", "draft", ["TP-03"]),
      req("ASM-04", "assumption", "Beat the organizer's public reference products on the brief's metrics", "", "", PENDING, RULES + " lists two commercial products as the 'bar to beat' (manufacturer figures)", "Comparison table", "", "none"),
      req("PT-01", "proposed-target", "Battery runtime covers one work shift without recharge", "", "h", PENDING, "Proposed engineering target (Arun). Value set after the brief.", "Runtime calculation, then bench test", "", "none", "draft", ["TP-02", "TP-05"]),
    ],
    research: [
      {
        id: "res-alduchov", topic: "Evaporative cooling", title: "Improved Magnus Form Approximation of Saturation Vapor Pressure",
        authors: "Oleg A. Alduchov; Robert E. Eskridge", published: "1996-04 (Journal of Applied Meteorology 35(4), 601–609)",
        doiOrUrl: "https://doi.org/10.1175/1520-0450(1996)035<0601:IMFAOS>2.0.CO;2", keyFindings: "", limitations: "", methodology: "", parameters: "", conditions: "",
        relevance: "Source for the saturation vapour pressure approximation used in the evaporation calculator. Confirm the coefficients against the paper before relying on them.",
        status: "to-review", metadataVerified: true, verifiedNote: "Bibliographic metadata confirmed via Crossref on 2026-12-07. Content not yet reviewed.",
      },
      {
        id: "res-rules", topic: "Competition sources", title: "BREEZE Engineering Challenge — Rules (public page)", authors: "ThermaLabs", published: "Rev E, 2026-10-22",
        doiOrUrl: "https://thermalabs.io/challenge/rules/", keyFindings: "Deliverables, dates, judging criteria and IP terms as summarised in the requirements and milestones.",
        limitations: "Public plain-language rules. The entry agreement takes precedence.", methodology: "", parameters: "", conditions: "", relevance: "Primary source for official requirements before the brief.",
        status: "reviewed", metadataVerified: true, verifiedNote: "Page read on 2026-12-06.",
      },
      {
        id: "res-home", topic: "Competition sources", title: "BREEZE Engineering Challenge (public page)", authors: "ThermaLabs", published: "Accessed 2026-12-06",
        doiOrUrl: "https://thermalabs.io/challenge/", keyFindings: "Challenge purpose and timeline overview.", limitations: "Homepage wording on application dates conflicts with the rules page.", methodology: "", parameters: "", conditions: "",
        relevance: "Context for the challenge.", status: "reviewed", metadataVerified: true, verifiedNote: "Page read on 2026-12-06.",
      },
      ...REFERENCES_WITH_ABSTRACTS,
    ],
    concepts: [
      concept("c-air", "Airflow-based cooling", "Fans move ambient air across the skin or through a spacer layer to increase convective and evaporative heat loss from the body.", "Body heat leaves by convection to moving air, plus evaporation of sweat. Heat goes straight to the surrounding air.", "Works only while ambient air is cooler than skin. Above skin temperature the airflow adds heat by convection. Evaporation of sweat weakens as humidity rises.", "Fan power only. Value to be sourced from datasheets."),
      concept("c-evap", "Evaporative cooling", "Water evaporating from a wetted layer absorbs latent heat and cools the garment and skin.", "Latent heat carried into the air as water vapour. Needs airflow to carry the vapour away.", "Weakens strongly as humidity rises (small vapour pressure difference). Needs a water supply. Wet layers may be uncomfortable.", "None for passive versions. Optional fan for forced evaporation."),
      concept("c-pcm", "Phase-change material cooling", "Packs of phase-change material absorb heat while melting near a set temperature.", "Heat is stored in the material. It is released later during recharge (refreezing) away from the wearer.", "Fixed capacity: duration falls as heat load rises. Melting point must suit the target. Hot environments shorten recharge and storage life.", "None during use. Recharge needs a freezer or cooler."),
      concept("c-tec", "Thermoelectric cooling", "Peltier modules pump heat from a cold plate at the skin side to a hot side, driven by electric current.", "Heat pumped to the hot side, plus all electrical input, must be rejected to ambient through a heat sink and fan (Q_h = Q_c + P).", "Low COP at large temperature lifts; hot-side rejection becomes hard in hot ambient air. Cold-plate surfaces may condense moisture.", "Module current plus heat-sink fans. Typically the largest electrical demand of the candidates; size with datasheet parameters."),
      concept("c-liquid", "Liquid circulation cooling", "A pump circulates liquid through tubing next to the skin to carry heat to a separate sink.", "Heat moves from skin into liquid (ṁ·cp·ΔT) and then needs a separate sink: ice or phase-change reservoir, radiator with fan, or heat pump.", "Transport alone does not remove heat. Performance depends entirely on the sink. With an ambient-air radiator, it cannot cool below ambient.", "Pump, plus whatever the heat sink needs (fan, compressor or TEC)."),
      concept("c-combined", "Hybrid architecture", "Combines methods, for example a liquid loop with a PCM reservoir plus airflow, or a TEC-chilled liquid loop.", "Depends on the combination. Write down each step in the heat path to final rejection or storage.", "Inherits the limits of each part. More parts add mass and more ways to fail. Justify each addition with evidence.", "Sum of the subsystems used."),
    ],
    criteria: [
      { id: "k-cool", name: "Cooling effectiveness", weight: 3, note: PENDING },
      { id: "k-energy", name: "Energy consumption", weight: 2, note: "" },
      { id: "k-runtime", name: "Battery runtime", weight: 2, note: PENDING },
      { id: "k-mass", name: "Total weight", weight: 2, note: "" },
      { id: "k-mfg", name: "Manufacturing complexity", weight: 1, note: "Judging: realistic build plan" },
      { id: "k-cost", name: "Cost", weight: 1, note: "Public rules: cost is not judged" },
      { id: "k-rel", name: "Reliability", weight: 2, note: "" },
      { id: "k-env", name: "Environmental limitations", weight: 2, note: "Humidity and ambient temperature" },
      { id: "k-maint", name: "Maintenance", weight: 1, note: "" },
      { id: "k-safe", name: "User safety", weight: 3, note: "Judging: 'Is it safe?'" },
    ],
    decision: { scores: {}, selectedConceptId: "", rationale: "" },
    powerComponents: [
      pc("p-ctrl", "Controller (MCU)", "controller", "Enter datasheet values."),
      pc("p-sens", "Sensors", "sensor", ""),
      pc("p-pump", "Pump", "pump", "Only if the concept needs one."),
      pc("p-fan", "Fan", "fan", "Depends on selected concept."),
      pc("p-mod", "Cooling module (TEC or compressor)", "cooling-module", "Only for active heat-pumping concepts."),
    ],
    power: {
      inputMode: "manual", batteryWh: 100, batteryVoltageV: null, specificEnergyWhKg: null, usableFraction: 0.8, efficiency: 0.9, dutyFraction: 0.6,
      manualActiveW: 30, manualIdleW: 2, manualMeasuredAt: "load",
      batterySource: "ILLUSTRATIVE EXAMPLE. Not a design value. Replace with sourced data.",
      protectionNotes: "Proposed: cell-level BMS (over/under-voltage, overcurrent, short circuit, over-temperature), main fuse sized to wiring, reverse-polarity protection. Ratings pending component selection.",
    },
    thermal: {
      storage: { material: "", massKg: null, latentHeatKJkg: null, specificHeatKJkgK: null, sensibleDeltaK: null, usableFraction: null, heatLoadW: null, source: "" },
      liquid: { fluid: "", flowLmin: null, densityKgM3: null, specificHeatJkgK: null, deltaTK: null, source: "" },
      rejection: { extractedW: null, electricalW: null, source: "" },
      convection: { hWm2K: null, areaM2: null, surfaceC: null, fluidC: null, source: "" },
      conduction: { areaM2: null, hotC: null, coldC: null, layers: [] },
      evaporation: {
        rateGh: null, latentKJkg: null, surfaceC: null, ambientC: null, rhPct: null, magnusA: 6.1094, magnusB: 17.625, magnusC: 243.04,
        source: "Magnus coefficients as commonly attributed to Alduchov & Eskridge (1996). Verify against the paper (research library).",
      },
      tec: { seebeckVK: null, resistanceOhm: null, conductanceWK: null, currentA: null, coldC: null, hotC: null, modules: 1, source: "" },
      balance: { metabolicW: null, externalWorkW: null, hWm2K: null, areaM2: null, skinC: null, ambientC: null, radiantW: null, evaporativeLossW: null, source: "" },
    },
    subsystems: [
      sub("s-batt", "Battery", "Stores electrical energy for a shift.", "Charger input", "DC power to protection", "Li-ion pack (to select)"),
      sub("s-prot", "Protection and power conversion", "Protects against overcurrent, short circuit, over- and under-voltage and overtemperature. Converts battery voltage to rail voltages.", "Battery DC", "Regulated rails; fault signal to controller", "BMS, fuse, DC-DC converter"),
      sub("s-ctrl", "Controller", "Runs operating states, reads sensors, drives actuators, detects faults, logs data.", "Sensor signals, user controls, fault flags", "Actuator commands, status indication, log", "Low-power microcontroller"),
      sub("s-sens", "Sensors", "Measures temperatures, humidity, flow and battery state for control and fault detection.", "Physical quantities", "Signals to controller", "Temperature, humidity, flow sensors; battery monitor"),
      sub("s-ui", "User controls", "Lets the wearer power on, select mode and see status and faults.", "Wearer input", "Commands to controller; status display", "Buttons, LEDs, buzzer or haptic"),
      sub("s-act", "Actuators", "Moves air or liquid, or drives the heat pump.", "Commands and power", "Flow or heat pumping", "Pump, fans, TEC or compressor (concept-dependent)"),
      sub("s-cool", "Cooling mechanism", "Takes heat from the wearer at the skin interface.", "Body heat", "Heat into the transport medium", "Tubing garment, air spacer, PCM packs (concept-dependent)"),
      sub("s-sink", "Heat rejection or storage", "Final destination of extracted heat: rejected to ambient or stored for later removal.", "Heat from the cooling mechanism", "Heat to ambient or into storage", "Radiator, ice or PCM reservoir, heat sink (concept-dependent)"),
    ],
    states: [
      st("st-off", "OFF", "All actuators off. Battery draw is limited to standby.", "Power off; or from EMERGENCY_SHUTDOWN after power cycle", "Power on → MANUAL"),
      st("st-man", "MANUAL", "Wearer sets cooling level directly. Fault monitoring stays active.", "Power on; mode button from AUTO/ECO; fault acknowledged", "Mode → AUTO; fault → FAULT; E-stop → EMERGENCY_SHUTDOWN; power off → OFF"),
      st("st-auto", "AUTO", "Controller adjusts cooling from sensor readings within limits (rule-based proportional baseline).", "Mode button from MANUAL", "Mode → MANUAL/ECO; low battery → ECO; fault → FAULT; E-stop → EMERGENCY_SHUTDOWN"),
      st("st-eco", "ECO", "Like AUTO but with a capped output to extend runtime.", "Mode button; automatic when battery charge falls below the ECO threshold in AUTO", "Mode → MANUAL/AUTO; fault → FAULT; E-stop → EMERGENCY_SHUTDOWN"),
      { ...st("st-fault", "FAULT", "Unsafe condition detected. Move to a safe output and alert the wearer.", "Any detected fault", "Fault cleared and acknowledged → MANUAL; power off → OFF"), faultDetection: "Skin interface outside limits, battery over-temperature or low charge, actuator stall or no flow, sensor out of range", response: "Stop the affected actuators, indicate the fault, log it. To be validated per fault." },
      { ...st("st-esd", "EMERGENCY_SHUTDOWN", "All actuators de-energised. Latched until power cycle.", "E-stop pressed; battery temperature above shutdown threshold", "Power off → OFF (then power on)"), faultDetection: "Emergency stop input; critical battery temperature", response: "De-energise outputs. Independent hardware protection (BMS, fuse) must act regardless of firmware." },
    ],
    control: {
      skinLowC: 22, skinHighC: 38, batteryHighC: 50, batteryShutdownC: 60, batteryLowPct: 5, ecoEnterPct: 25, autoSetpointC: 33, autoGainPctPerK: 20, ecoMaxLevelPct: 50,
      source: SIM_PLACEHOLDER,
    },
    library: [],
    components: [
      comp("bom-1", "Battery", "Battery pack (to select)", "Size from electrical budget"),
      comp("bom-2", "Protection and power conversion", "Battery protection / BMS (to select)", ""),
      comp("bom-3", "Protection and power conversion", "DC-DC converter (to select)", "Efficiency feeds the electrical budget"),
      comp("bom-4", "Controller", "Microcontroller board (to select)", ""),
      comp("bom-5", "Sensors", "Temperature sensor (to select)", "Quantity depends on sensing plan"),
    ],
    risks: [
      risk("R-01", "Battery overheating", "Cell thermal runaway or overheating", "Burns, fire, smoke near the body", "Overcharge, internal short, external heat, damage"),
      risk("R-02", "Short circuit", "Low-resistance path across supply", "Overheating of wiring, fire, loss of function", "Abrasion, moisture ingress, assembly error"),
      risk("R-03", "Excessive skin cooling", "Cold surface held against skin too long", "Cold injury, discomfort", "Control failure, wrong setpoint, sensor fault"),
      risk("R-04", "Hot-side overheating", "Heat sink or hot side exceeds safe temperature", "Burns if touched; reduced cooling; component damage", "Blocked airflow, fan failure, high ambient"),
      risk("R-05", "Condensation", "Surfaces below dew point collect water", "Wet garment, electrical faults, discomfort", "Cold surfaces in humid air"),
      risk("R-06", "Liquid leakage", "Coolant escapes from loop", "Wet clothing, electrical short, loss of cooling", "Fitting failure, tube puncture, kinks"),
      risk("R-07", "Sensor failure", "Sensor reads wrong value or disconnects", "Wrong control action; missed fault", "Damage, drift, connector failure"),
      risk("R-08", "Cooling-system failure", "Cooling stops unexpectedly", "Heat strain for the wearer who relies on cooling", "Pump/fan failure, empty storage, battery depleted"),
      risk("R-09", "Wiring damage", "Conductor breaks or insulation wears", "Intermittent operation, short circuit", "Repeated flexing, snagging"),
      risk("R-10", "Mechanical discomfort", "Pressure points or restricted movement", "Reduced wear time, injury risk at work", "Hard components, poor mass distribution"),
      risk("R-11", "Environmental exposure", "Dust, rain, sweat or heat degrade the system", "Malfunction, corrosion, shortened life", "Insufficient sealing or material rating"),
      risk("R-12", "Unexpected shutdown", "System turns off without warning", "Loss of cooling during work", "Low battery, protection trip, firmware fault"),
    ],
    tests: [
      tp("TP-01", "Calculation library unit tests (web)", "unit", "Run `npm test`. Checks reference cases and invalid inputs for every calculator.", "All tests pass.", ["DEL-02"], "passed", "calculated", "docs/test-report.md", "2026-12-07"),
      tp("TP-02", "Independent Python cross-check", "calculation-validation", "Run `npm run test:py`. Python implementations must reproduce the web reference cases.", "All tests pass; results agree.", ["DEL-02", "PT-01"], "passed", "calculated", "docs/test-report.md", "2026-12-07"),
      tp("TP-03", "Skin-interface temperature bench test", "thermal-bench", "Instrument the cooling interface on a heated test plate (not on a person). Log surface temperature over time at each output level.", PENDING, ["ASM-03"], "planned", "proposed"),
      tp("TP-04", "Protection circuit test", "electrical-bench", "On the bench, apply overcurrent and short-circuit conditions through a current-limited supply; confirm the protection trips.", "Protection trips within the datasheet limit; no damage.", ["ASM-02"], "planned", "proposed"),
      tp("TP-05", "Battery runtime test", "battery-runtime", "Run the electronics with representative loads from full charge to cutoff; log energy delivered.", "Measured runtime ≥ calculated runtime × (1 − agreed margin).", ["PT-01"], "planned", "proposed"),
      tp("TP-06", "Controller fault injection (simulated)", "fault-injection", "In the control simulator, inject each FMEA fault and confirm the state machine reaches FAULT or EMERGENCY_SHUTDOWN.", "Every injected fault leads to the specified state.", ["OFF-04"], "ready", "simulated"),
      tp("TP-07", "Sensor calibration", "sensor-calibration", "Compare each temperature sensor against a reference thermometer at three temperatures.", "Error within the accuracy required by the control design (pending).", [], "planned", "proposed"),
      tp("TP-08", "Acceptance against official targets", "acceptance", "Compare final calculations and any bench data against each OFF- requirement.", PENDING, ["OFF-01", "OFF-02", "OFF-03"], "blocked", "none"),
    ],
    scenarios: [
      scenario("sc-demo-1", "DEMO: hot dry shift, AUTO", 40, 20, 240, 150, 10, 34, 250, 2.0, 3, 300, 0.8, 0.9, null, "AUTO"),
      scenario("sc-demo-2", "DEMO: same shift, ECO", 40, 20, 240, 150, 10, 34, 250, 2.0, 3, 300, 0.8, 0.9, null, "ECO"),
    ],
    diary: [
      { ...diary("d-setup", "2026-12-06", "Workspace set up and public rules recorded", "What is publicly known before selection, and what must wait for the brief?",
        "Organizer public pages: " + HOME + "; " + RULES, "Start sizing with guessed targets, or keep targets blank until the brief arrives.",
        "Keep all performance targets marked 'Pending official brief'. Record only public facts and labelled assumptions.",
        "Five deliverables, the judging criteria and the public dates are recorded as editable items.", "After selection: enter official targets in a private copy, then score the concepts."), activity: "software" },
      { ...diary("d-platform", "2026-12-07", "Workspace extended to a full engineering platform", "Which tools are needed to carry the design from requirements to submission?",
        "Public rules (judging: maths, safety, cleverness, realistic build).", "Keep a minimal tracker, or add traceability, FMEA, control simulation and a conceptual digital twin.",
        "Add research library, FMEA, test traceability, control simulator, conceptual digital twin and 3D concept view. All demo values are labelled.",
        "Tools built and tested; none of their outputs is validated against hardware.", "Populate the research library; rate risks once the architecture is chosen."), activity: "software" },
      { ...diary("d-sample-1", "2026-12-07", "SAMPLE: How to write a decision entry", "SAMPLE. Should the liquid loop reject heat with a radiator or store it in a reservoir?",
        "SAMPLE. Brief ambient target (pending); radiator datasheet (link); PCM latent heat (cited).", "SAMPLE. Radiator and fan; ice reservoir; PCM reservoir.",
        "SAMPLE. Not decided. This entry shows the format only.", "SAMPLE. Record what happened, including failures.", "SAMPLE. Delete this entry before submission."), sample: true },
    ],
    submission: {
      executiveSummary: "",
      designSummary: "",
      limitations:
        "Targets are pending the official brief. Thermal results are first-order estimates from simple energy balances; they do not establish physiological safety or comfort. The digital twin and 3D model are conceptual and uncalibrated. Control behaviour is simulated, not measured. Component prices and masses are incomplete until sourced.",
      construction: [],
    },
  };
}

function task(id: string, title: string, deliverable: Task["deliverable"], stage: Task["stage"], priority: Task["priority"], due: string, dependsOn: string[] = [], milestoneId = ""): Task {
  return { id, title, deliverable, stage, priority, owner: "Arun", dependsOn, milestoneId, due, note: "" };
}

function gate(id: string, name: string, lifecycleStage: string, criteria: string, status: "pending" | "passed" = "pending", evidence = "", date = "") {
  return { id, name, lifecycleStage, criteria, status, evidence, date };
}

function req(
  reqId: string, kind: "official" | "assumption" | "deliverable" | "proposed-target", requirement: string, target: string, units: string,
  conditions: string, source: string, verificationMethod: string, plannedCheck: string, evidenceLevel: "none" | "proposed",
  status: "pending-brief" | "draft" | "agreed" = "draft", testIds: string[] = [],
) {
  return {
    id: "r-" + reqId.toLowerCase(), reqId, requirement, kind, target, units, conditions, source, verificationMethod, plannedCheck,
    calculationRef: "", decisionRef: "", testIds, evidenceLevel, evidenceRef: "", status, notes: "",
  };
}

function concept(id: string, name: string, principle: string, heatPath: string, ambientLimits: string, electricalDemand: string) {
  return { id, name, principle, heatPath, ambientLimits, electricalDemand, estimatedMass: "", duration: "", maintenance: "", evidence: "", uncertainties: "Performance values left blank until sized against the brief." };
}

function pc(id: string, name: string, category: "fan" | "pump" | "controller" | "sensor" | "cooling-module" | "other", notes: string) {
  return { id, name, category, activeW: null, idleW: null, dutyFraction: null, measuredAt: "load" as const, source: "", notes };
}

function sub(id: string, name: string, role: string, inputs: string, outputs: string, candidateParts: string) {
  return { id, name, role, inputs, outputs, candidateParts, openQuestions: "", status: "proposed" as const };
}

function st(id: string, state: "OFF" | "MANUAL" | "AUTO" | "ECO" | "FAULT" | "EMERGENCY_SHUTDOWN", behaviour: string, entry: string, exit: string) {
  return { id, state, behaviour, entry, exit, faultDetection: "", response: "", notes: "Design specification pending engineering validation." };
}

function comp(id: string, subsystem: string, part: string, assumptions: string) {
  return {
    id, libraryId: "", subsystem, part, manufacturer: "", mpn: "", quantity: 1, unitPrice: null, currency: "", priceStatus: "missing" as const,
    shippingCost: null, unitMassG: null, unitPowerW: null, supplierUrl: "", datasheetUrl: "", sourceDate: "", procurement: "not-started" as const,
    alternatives: "", assumptions: ("Placeholder. " + assumptions).trim(),
  };
}

function risk(riskId: string, hazard: string, failureMode: string, effect: string, cause: string): Risk {
  return {
    id: "risk-" + riskId.toLowerCase(), riskId, hazard, failureMode, effect, cause, severity: null, occurrence: null, detection: null,
    mitigation: "", owner: "Arun", verification: "", residualSeverity: null, residualOccurrence: null, residualDetection: null, status: "open",
  };
}

function tp(testId: string, title: string, kind: TestPlan["kind"], procedure: string, acceptance: string, requirementIds: string[], status: TestPlan["status"], evidenceLevel: TestPlan["evidenceLevel"], evidenceRef = "", executedOn = ""): TestPlan {
  return { id: "tp-" + testId.toLowerCase(), testId, title, kind, procedure, acceptance, requirementIds, status, evidenceLevel, evidenceRef, executedOn };
}

function scenario(
  id: string, name: string, ambientC: number, rhPct: number, durationMin: number, internalHeatW: number, uaWK: number, skinTargetC: number,
  coolingCapacityW: number, cop: number | null, baseElectricalW: number, batteryWh: number, usableFraction: number, efficiency: number,
  storageWh: number | null, mode: "MANUAL" | "AUTO" | "ECO",
) {
  return {
    id, name, demo: true, ambientC, rhPct, durationMin, internalHeatW, uaWK, skinTargetC, coolingCapacityW, cop, baseElectricalW, batteryWh,
    usableFraction, efficiency, storageWh, mode, manualLevelPct: 50, ecoCapPct: 50,
    notes: "DEMO SCENARIO. Illustrative inputs to show the model, not design data or a measured case.",
  };
}

function diary(id: string, date: string, title: string, question: string, inputs: string, alternatives: string, decision: string, result: string, nextAction: string) {
  return { id, date, time: "", title, question, inputs, alternatives, decision, calculations: "", result, evidence: "", problems: "", changes: "", nextAction, sample: false, activity: "engineering" as const };
}
