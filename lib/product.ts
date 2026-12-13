// Product identity, conceptual model definition and subsystem anatomy.
// Single source of truth for the 3D studio, the render pipeline, the 2D
// drawings, the anatomy page and the specification sheet.
//
// Everything here is CONCEPTUAL. Dimensions are illustrative placeholders in
// metres, chosen only so the geometry looks like a garment. They are not
// measured, not derived from anthropometric data and not a design decision.

export const PRODUCT = {
  name: "BREEZE Adaptive Cooling System",
  tagline: "Intelligent Cooling. Engineered for Extreme Environments.",
  platform: "BREEZE Engineering Lab",
  subtitle: "Wearable Thermal Management and Engineering Research Platform",
  lead: "Arun Kumar Gharami",
  repo: "https://github.com/Arungharami/breeze-engineering-lab",
  release: "1.3.0",
  disclaimer: "Independent project. Not affiliated with, sponsored by or endorsed by ThermaLabs.",
} as const;

export const MODEL = {
  id: "breeze-concept-c1",
  revision: "C1",
  status: "Conceptual. Illustrative dimensions, not validated",
  units: "metres",
  axes: "+X toward the wearer's left, +Y up, +Z toward the wearer's front; origin on the torso centreline at mid-height",
  configuration: "Sleeveless vest. Sleeves are an open option pending the official requirements",
} as const;

// ---------- Torso profile (illustrative)
// y: height (m). a: half-width (x). b: half-depth (z). Linear interpolation between rows.
export const TORSO_PROFILE: { y: number; a: number; b: number }[] = [
  { y: -0.32, a: 0.172, b: 0.12 },
  { y: -0.2, a: 0.162, b: 0.114 },
  { y: -0.06, a: 0.165, b: 0.12 },
  { y: 0.08, a: 0.178, b: 0.128 },
  { y: 0.2, a: 0.19, b: 0.122 },
  { y: 0.26, a: 0.2, b: 0.1 },
  { y: 0.3, a: 0.168, b: 0.082 },
  { y: 0.335, a: 0.112, b: 0.07 },
  { y: 0.355, a: 0.085, b: 0.065 },
];
export const HEM_Y = TORSO_PROFILE[0].y;
export const NECK_Y = TORSO_PROFILE[TORSO_PROFILE.length - 1].y;
export const SHELL_OFFSET = 0.008; // outer shell stands off the liner (m)
export const BACK_DEPTH_FACTOR = 0.9; // back is flatter than the chest

/** Armhole in (theta, y) parameter space: ellipse centred on each side. */
export const ARMHOLE = { yc: 0.15, hy: 0.115, wTheta: 0.45 };
/** Side mesh ventilation panels below each armhole. */
export const MESH_PANEL = { y0: -0.27, y1: 0.02, halfTheta: 0.3 };

export function lerpProfile(y: number): { a: number; b: number } {
  const p = TORSO_PROFILE;
  if (y <= p[0].y) return { a: p[0].a, b: p[0].b };
  for (let i = 1; i < p.length; i++) {
    if (y <= p[i].y) {
      const t = (y - p[i - 1].y) / (p[i].y - p[i - 1].y);
      const s = t * t * (3 - 2 * t); // smooth step between rows
      return { a: p[i - 1].a + (p[i].a - p[i - 1].a) * s, b: p[i - 1].b + (p[i].b - p[i - 1].b) * s };
    }
  }
  const l = p[p.length - 1];
  return { a: l.a, b: l.b };
}

/**
 * Point on the torso surface. theta = 0 at the front centreline, +pi/2 at the
 * wearer's left side, pi at the back. Superellipse section (exponent 2.6).
 */
export function torsoPoint(theta: number, y: number, offset = 0): [number, number, number] {
  const { a, b } = lerpProfile(y);
  const s = Math.sin(theta), c = Math.cos(theta);
  const e = 2 / 2.6;
  const sx = Math.sign(s) * Math.pow(Math.abs(s), e);
  const cz = Math.sign(c) * Math.pow(Math.abs(c), e);
  const depth = c < 0 ? b * BACK_DEPTH_FACTOR : b;
  return [(a + offset) * sx, y, (depth + offset) * cz];
}

export function inArmhole(theta: number, y: number): boolean {
  const s = Math.atan2(Math.sin(theta), Math.cos(theta));
  for (const centre of [Math.PI / 2, -Math.PI / 2]) {
    const dt = (s - centre) / ARMHOLE.wTheta;
    const dy = (y - ARMHOLE.yc) / ARMHOLE.hy;
    if (dt * dt + dy * dy < 1) return true;
  }
  return false;
}

/** Neckline height: scooped at the front, higher at the back. */
export function necklineY(theta: number): number {
  return NECK_Y - 0.01 - 0.055 * Math.pow(Math.max(0, Math.cos(theta)), 1.5);
}

/** Hem height: dropped slightly at the back. */
export function hemY(theta: number): number {
  return HEM_Y + 0.02 - 0.02 * Math.max(0, -Math.cos(theta));
}

/** Shoulder yoke boundary (contrast panel above this height). */
export function yokeY(theta: number): number {
  return Math.cos(theta) >= 0 ? 0.245 : 0.255;
}

/** True where the garment shell exists (between hem and neckline, outside the armholes). */
export function inGarment(theta: number, y: number): boolean {
  return y >= hemY(theta) && y <= necklineY(theta) && !inArmhole(theta, y);
}

export function inMeshPanel(theta: number, y: number): boolean {
  const s = Math.atan2(Math.sin(theta), Math.cos(theta));
  if (y < MESH_PANEL.y0 || y > MESH_PANEL.y1) return false;
  return Math.abs(Math.abs(s) - Math.PI / 2) < MESH_PANEL.halfTheta;
}

// ---------- Assembly hierarchy
export type AssemblyId =
  | "GARMENT_OUTER" | "GARMENT_INNER" | "MESH_VENTILATION" | "THERMAL_INTERFACE" | "COOLING_MODULES"
  | "DISTRIBUTION_SYSTEM" | "POWER_MODULE" | "CONTROL_MODULE" | "SENSOR_MODULES" | "CONNECTORS"
  | "PROTECTIVE_HOUSING" | "FASTENERS" | "LABELS";

export type MaterialClass = "ripstop" | "yoke" | "mesh" | "liner" | "interface" | "polymer" | "rubber" | "titanium" | "accent" | "binding";

export const MATERIALS: Record<MaterialClass, { label: string; description: string; vis: string }> = {
  ripstop: { label: "Technical ripstop textile", description: "Graphite woven ripstop outer shell, about 5 mm grid (appearance only)", vis: "#4b5563" },
  yoke: { label: "Shoulder yoke textile", description: "Titanium-grey ripstop contrast panel over the shoulders (appearance only)", vis: "#9ca3af" },
  mesh: { label: "Breathable spacer mesh", description: "Open hexagonal mesh side panels for ventilation (appearance only)", vis: "#64748b" },
  liner: { label: "Inner liner", description: "Soft knitted liner facing the wearer (appearance only)", vis: "#94a3b8" },
  interface: { label: "Thermal interface zone", description: "Placeholder for the contact layer between cooling zones and the body", vis: "#38bdf8" },
  polymer: { label: "Matte polymer enclosure", description: "Injection-moulded style enclosure (appearance only)", vis: "#1e293b" },
  rubber: { label: "Rubberised protective surface", description: "Over-moulded impact and grip surfaces (appearance only)", vis: "#0f172a" },
  titanium: { label: "Brushed titanium finish", description: "Connector shells and fasteners, brushed metal appearance", vis: "#9ca3af" },
  accent: { label: "Ice-blue accent", description: "Branding and status indicator only", vis: "#0ea5e9" },
  binding: { label: "Edge binding and seams", description: "Bound edges, reinforced seams and zipper", vis: "#111827" },
};

export interface AssemblyDef {
  id: AssemblyId;
  label: string;
  subsystem: SubsystemId; // anatomy subsystem it belongs to
  explode: [number, number, number]; // exploded-view offset (m)
  material: MaterialClass;
  note: string;
}

export const ASSEMBLIES: AssemblyDef[] = [
  { id: "GARMENT_OUTER", label: "Outer textile shell", subsystem: "garment", explode: [0, 0, 0], material: "ripstop", note: "Graphite ripstop shell with reinforced seams, bound edges and a front zipper." },
  { id: "GARMENT_INNER", label: "Inner liner", subsystem: "garment", explode: [0, 0, 0], material: "liner", note: "Liner facing the wearer; carries the thermal interface zones." },
  { id: "MESH_VENTILATION", label: "Mesh ventilation panels", subsystem: "garment", explode: [0, 0, 0], material: "mesh", note: "Side panels that let air through. Their effect on heat and moisture loss is not yet analysed." },
  { id: "THERMAL_INTERFACE", label: "Thermal interface zones", subsystem: "interface", explode: [0, 0, 0.06], material: "interface", note: "Four candidate contact zones: left and right chest, upper and lower back. Size and placement depend on the cooling analysis." },
  { id: "COOLING_MODULES", label: "Replaceable cooling cartridges", subsystem: "cooling", explode: [0, 0.02, -0.16], material: "polymer", note: "Two removable cartridges in upper-back pockets. The working principle is not chosen; they are placeholders for the selected mechanism." },
  { id: "DISTRIBUTION_SYSTEM", label: "Distribution paths", subsystem: "cooling", explode: [0, 0, 0.03], material: "interface", note: "Routing from the cartridges to the zones. Could carry liquid, air or nothing, depending on the selected concept." },
  { id: "POWER_MODULE", label: "Battery module", subsystem: "power", explode: [0, -0.05, -0.2], material: "polymer", note: "Removable battery in a lower-back pocket, kept apart from the heat-rejection area. Chemistry and capacity are not selected." },
  { id: "CONTROL_MODULE", label: "Controller and user interface", subsystem: "control", explode: [0.06, 0, -0.18], material: "polymer", note: "Controller enclosure on the lower back and a three-button panel with a status ring on the left chest." },
  { id: "SENSOR_MODULES", label: "Temperature and humidity sensors", subsystem: "sensing", explode: [0, 0, 0.1], material: "polymer", note: "Candidate sensor positions: chest and back skin-side, battery, and ambient on the shoulder." },
  { id: "CONNECTORS", label: "Serviceable connectors", subsystem: "power", explode: [0, 0, -0.12], material: "titanium", note: "Quick-disconnect points so modules can be removed for charging, cleaning and replacement." },
  { id: "PROTECTIVE_HOUSING", label: "Protective housing", subsystem: "safety", explode: [0, -0.05, -0.27], material: "rubber", note: "Rubberised cover over the battery module with space for independent protection hardware." },
  { id: "FASTENERS", label: "Fasteners", subsystem: "garment", explode: [0, 0, 0.04], material: "titanium", note: "Pocket snaps and zipper puller." },
  { id: "LABELS", label: "Branding", subsystem: "garment", explode: [0, 0, 0.04], material: "accent", note: "Restrained ice-blue wordmark. No functional role." },
];

// ---------- Module placements (illustrative)
export interface Placement { id: string; label: string; assembly: AssemblyId; theta: number; y: number; size: [number, number, number]; standOff: number }
// theta: angular position on the torso; size: width (tangential), height, thickness (m); standOff: distance outside the shell.
export const PLACEMENTS: Placement[] = [
  { id: "cart-l", label: "Cooling cartridge A (left)", assembly: "COOLING_MODULES", theta: Math.PI - 0.36, y: 0.12, size: [0.085, 0.12, 0.026], standOff: 0.004 },
  { id: "cart-r", label: "Cooling cartridge B (right)", assembly: "COOLING_MODULES", theta: Math.PI + 0.36, y: 0.12, size: [0.085, 0.12, 0.026], standOff: 0.004 },
  { id: "battery", label: "Battery module", assembly: "POWER_MODULE", theta: Math.PI, y: -0.2, size: [0.13, 0.075, 0.026], standOff: 0.006 },
  { id: "housing", label: "Battery protective housing", assembly: "PROTECTIVE_HOUSING", theta: Math.PI, y: -0.2, size: [0.15, 0.092, 0.012], standOff: 0.03 },
  { id: "controller", label: "Controller enclosure", assembly: "CONTROL_MODULE", theta: Math.PI - 0.62, y: -0.17, size: [0.06, 0.05, 0.018], standOff: 0.004 },
  { id: "ui", label: "User control panel", assembly: "CONTROL_MODULE", theta: 0.5, y: 0.17, size: [0.05, 0.06, 0.012], standOff: 0.003 },
];

export const SENSORS: { id: string; label: string; theta: number; y: number; inside: boolean }[] = [
  { id: "s-chest", label: "Skin-side temperature (chest)", theta: -0.45, y: 0.06, inside: true },
  { id: "s-back", label: "Skin-side temperature (back)", theta: Math.PI + 0.1, y: 0.0, inside: true },
  { id: "s-batt", label: "Battery temperature", theta: Math.PI + 0.3, y: -0.2, inside: false },
  { id: "s-amb", label: "Ambient temperature and humidity", theta: -0.95, y: 0.29, inside: false },
];

/** Thermal interface zones in (theta, y) space: [theta0, theta1, y0, y1]. */
export const INTERFACE_ZONES: { id: string; label: string; t0: number; t1: number; y0: number; y1: number }[] = [
  { id: "z-chest-l", label: "Chest zone (left)", t0: 0.12, t1: 0.92, y0: -0.06, y1: 0.2 },
  { id: "z-chest-r", label: "Chest zone (right)", t0: -0.92, t1: -0.12, y0: -0.06, y1: 0.2 },
  { id: "z-back-up", label: "Upper back zone", t0: Math.PI - 0.95, t1: Math.PI + 0.95, y0: 0.02, y1: 0.24 },
  { id: "z-back-lo", label: "Lower back zone", t0: Math.PI - 0.95, t1: Math.PI + 0.95, y0: -0.3, y1: -0.04 },
];

// ---------- Subsystem anatomy
export type SubsystemId = "garment" | "interface" | "cooling" | "rejection" | "power" | "control" | "sensing" | "ui" | "safety";

export interface AnatomyDef {
  id: SubsystemId;
  n: number;
  name: string;
  purpose: string;
  assumptions: string[];
  candidates: string[];
  inputs: string;
  outputs: string;
  interfaces: string[];
  energy: string;
  riskIds: string[]; // risk register ids (R-xx) in the workspace
  workspaceSubsystems: string[]; // ids in ws.subsystems
  calculations: { label: string; href: string }[];
  assemblies: AssemblyId[];
}

export const ANATOMY: AnatomyDef[] = [
  {
    id: "garment", n: 1, name: "Garment and mechanical structure",
    purpose: "Carries every module close to the body without restricting movement, and spreads their mass over the shoulders and hips.",
    assumptions: ["Worn over a base layer during a work shift", "Sleeveless unless the official requirements call for arm coverage", "Must be washable once modules are removed"],
    candidates: ["Woven ripstop shell", "Spacer-mesh side panels", "Knitted inner liner", "Bar-tacked pocket seams for module loads"],
    inputs: "Module mass and forces; body movement", outputs: "Support and location for modules; fit adjustment",
    interfaces: ["Pockets for cartridges, battery and controller", "Cable or channel routing between layers", "Front zipper and side adjustment"],
    energy: "No energy role. Textile layers add thermal resistance between the body and ambient air, which the conduction model can estimate.",
    riskIds: ["R-10", "R-11"], workspaceSubsystems: [],
    calculations: [{ label: "Conduction through garment layers", href: "/thermal" }],
    assemblies: ["GARMENT_OUTER", "GARMENT_INNER", "MESH_VENTILATION", "FASTENERS", "LABELS"],
  },
  {
    id: "interface", n: 2, name: "Thermal interface",
    purpose: "Moves heat from the skin into the cooling subsystem through a controlled contact area.",
    assumptions: ["Contact area and pressure are unknown", "The interface must keep skin contact temperature within a limit that is not yet sourced"],
    candidates: ["Conformal pads", "Channelled textile panels", "Thin conductive layers"],
    inputs: "Body heat", outputs: "Heat to the cooling subsystem",
    interfaces: ["Skin side: liner", "Cooling side: distribution paths or storage packs"],
    energy: "Thermal watts only. Heat flow is limited by the series resistance of the layers and the contact area.",
    riskIds: ["R-03", "R-05"], workspaceSubsystems: [],
    calculations: [{ label: "Convection at a surface", href: "/thermal" }, { label: "Conduction through layers", href: "/thermal" }],
    assemblies: ["THERMAL_INTERFACE"],
  },
  {
    id: "cooling", n: 3, name: "Cooling generation, transport or storage",
    purpose: "Absorbs the heat taken from the body by stored cooling, active cooling or airflow, depending on the concept chosen.",
    assumptions: ["The mechanism is not chosen until the official requirements and the trade-off analysis are complete", "The cartridges and paths in the model are placeholders"],
    candidates: ["Phase-change or ice packs", "Pumped liquid loop", "Fan-driven airflow", "Thermoelectric modules", "Evaporative layer", "Hybrid of these"],
    inputs: "Heat from the interface; electrical power if active", outputs: "Heat to storage or to the heat-rejection stage",
    interfaces: ["Quick-disconnect connectors", "Pockets on the upper back"],
    energy: "Stored concepts are limited by energy capacity (Wh thermal). Active concepts are limited by electrical power and coefficient of performance.",
    riskIds: ["R-06", "R-08"], workspaceSubsystems: ["s-cool", "s-act"],
    calculations: [{ label: "Stored cooling and duration", href: "/thermal" }, { label: "Liquid heat transport", href: "/thermal" }, { label: "Thermoelectric module", href: "/thermal" }],
    assemblies: ["COOLING_MODULES", "DISTRIBUTION_SYSTEM"],
  },
  {
    id: "rejection", n: 4, name: "Heat rejection",
    purpose: "Releases the heat collected, plus any electrical input, to the surroundings, or stores it for later release.",
    assumptions: ["Hot ambient conditions reduce the temperature difference available for rejection", "Rejected heat must not return to the wearer"],
    candidates: ["Finned heat sink with fan", "Evaporative surface", "Storage with no rejection during the shift"],
    inputs: "Collected heat plus electrical input", outputs: "Heat to ambient air",
    interfaces: ["Exposed rear surface or vent away from skin"],
    energy: "Rejected heat = extracted heat + electrical input for active systems. The heat-rejection balance keeps thermal and electrical watts separate.",
    riskIds: ["R-04"], workspaceSubsystems: ["s-sink"],
    calculations: [{ label: "Heat rejection balance", href: "/thermal" }, { label: "Evaporation and dew point", href: "/thermal" }],
    assemblies: ["COOLING_MODULES"],
  },
  {
    id: "power", n: 5, name: "Electrical power",
    purpose: "Stores and delivers electrical energy for active cooling, control and sensing for a work shift.",
    assumptions: ["Low-voltage pack", "Capacity and chemistry are not chosen", "Runtime depends on the official duration target"],
    candidates: ["Rechargeable lithium-ion pack with protection circuit", "DC-DC conversion to the required rails"],
    inputs: "Charger", outputs: "Regulated DC rails",
    interfaces: ["Removable battery connector", "Protected wiring to the controller"],
    energy: "Electrical watts only. Runtime = usable energy × efficiency ÷ average load, calculated in the electrical lab.",
    riskIds: ["R-01", "R-02", "R-09", "R-12"], workspaceSubsystems: ["s-batt", "s-prot"],
    calculations: [{ label: "Runtime and battery sizing", href: "/power" }],
    assemblies: ["POWER_MODULE", "CONNECTORS"],
  },
  {
    id: "control", n: 6, name: "Embedded control",
    purpose: "Runs the operating states (OFF, MANUAL, AUTO, ECO, FAULT, EMERGENCY SHUTDOWN), reads sensors, drives actuators and logs events.",
    assumptions: ["Rule-based control first. TinyML or adaptive control only if measurable benefit and data justify it", "Firmware is never the only safety barrier"],
    candidates: ["Low-power microcontroller"],
    inputs: "Sensor signals, user commands, fault flags", outputs: "Actuator commands, status indication, event log",
    interfaces: ["Sensor bus", "Actuator drivers", "User panel"],
    energy: "Small continuous electrical load, counted in the power budget.",
    riskIds: ["R-07", "R-12"], workspaceSubsystems: ["s-ctrl"],
    calculations: [{ label: "Control simulator", href: "/control" }, { label: "Digital twin", href: "/twin" }],
    assemblies: ["CONTROL_MODULE"],
  },
  {
    id: "sensing", n: 7, name: "Environmental sensing",
    purpose: "Measures skin-side, battery and ambient temperature and humidity for control and fault detection.",
    assumptions: ["Sensor positions are candidates only", "Accuracy and calibration requirements are not set"],
    candidates: ["Digital temperature sensors", "Temperature and humidity sensor", "Battery thermistor"],
    inputs: "Physical conditions", outputs: "Measurements to the controller",
    interfaces: ["Sensor bus wiring between layers"],
    energy: "Negligible electrical load, still counted in the power budget.",
    riskIds: ["R-07", "R-05"], workspaceSubsystems: ["s-sens"],
    calculations: [{ label: "Evaporation, vapour pressure and dew point", href: "/thermal" }],
    assemblies: ["SENSOR_MODULES"],
  },
  {
    id: "ui", n: 8, name: "User interface",
    purpose: "Lets the wearer switch on and off, choose a cooling level and see status and faults without removing gloves.",
    assumptions: ["Usable with work gloves", "Readable in bright light"],
    candidates: ["Three large buttons", "Status light ring", "Haptic alert"],
    inputs: "Wearer commands", outputs: "Mode selection; status and fault indication",
    interfaces: ["Left chest panel", "Cable to the controller"],
    energy: "Negligible electrical load.",
    riskIds: ["R-03"], workspaceSubsystems: ["s-ui"],
    calculations: [{ label: "Control simulator", href: "/control" }],
    assemblies: ["CONTROL_MODULE"],
  },
  {
    id: "safety", n: 9, name: "Independent safety mechanisms",
    purpose: "Protects the wearer and the battery whatever the firmware does: overcurrent, short circuit, over- and under-voltage, overtemperature and a manual disconnect.",
    assumptions: ["Hardware protection must act without firmware or AI", "No safety certification or standards compliance is claimed"],
    candidates: ["Battery protection circuit", "Fuse", "Thermal cut-out", "Manual disconnect"],
    inputs: "Current, voltage and temperature at the battery", outputs: "Disconnects power",
    interfaces: ["Battery housing", "Power path to every load"],
    energy: "Protection devices add small losses that the power budget should include.",
    riskIds: ["R-01", "R-02", "R-04", "R-12"], workspaceSubsystems: ["s-prot"],
    calculations: [{ label: "Protection notes", href: "/power" }, { label: "Risk & FMEA", href: "/risk" }],
    assemblies: ["PROTECTIVE_HOUSING"],
  },
];

export function anatomyFor(id: SubsystemId): AnatomyDef {
  const a = ANATOMY.find((x) => x.id === id);
  if (!a) throw new Error(`Unknown subsystem ${id}`);
  return a;
}
