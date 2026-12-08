// Downloads generated from live workspace data.

import { toCsv, type CsvColumn } from "./csv.ts";
import {
  componentTotals, heatRejection, liquidTransport, powerBudget, storageDuration, progress, rpn, convection, conductionSeries, evaporation,
  thermoelectric, coolingDemand, type CalcResult,
} from "./calc.ts";
import { weightedScore } from "./concepts.ts";
import { DELIVERABLES, type ComponentItem, type LibraryPart, type Requirement, type Risk, type Workspace } from "./types.ts";

export const REQUIREMENT_COLUMNS: CsvColumn<Requirement>[] = [
  { header: "ID", value: (r) => r.reqId },
  { header: "Type", value: (r) => r.kind },
  { header: "Requirement", value: (r) => r.requirement },
  { header: "Target", value: (r) => r.target },
  { header: "Units", value: (r) => r.units },
  { header: "Operating conditions", value: (r) => r.conditions },
  { header: "Source", value: (r) => r.source },
  { header: "Verification method", value: (r) => r.verificationMethod },
  { header: "Planned check", value: (r) => r.plannedCheck },
  { header: "Calculation", value: (r) => r.calculationRef },
  { header: "Design decision", value: (r) => r.decisionRef },
  { header: "Tests", value: (r) => r.testIds.join("; ") },
  { header: "Evidence level", value: (r) => r.evidenceLevel },
  { header: "Evidence reference", value: (r) => r.evidenceRef },
  { header: "Status", value: (r) => r.status },
  { header: "Notes", value: (r) => r.notes },
];

export const COMPONENT_COLUMNS: CsvColumn<ComponentItem>[] = [
  { header: "Subsystem", value: (c) => c.subsystem },
  { header: "Part", value: (c) => c.part },
  { header: "Manufacturer", value: (c) => c.manufacturer },
  { header: "Manufacturer part number", value: (c) => c.mpn },
  { header: "Quantity", value: (c) => c.quantity },
  { header: "Unit price", value: (c) => c.unitPrice },
  { header: "Currency", value: (c) => c.currency },
  { header: "Price status", value: (c) => c.priceStatus },
  { header: "Line total", value: (c) => (c.unitPrice != null && c.quantity != null ? round(c.unitPrice * c.quantity, 2) : "") },
  { header: "Shipping", value: (c) => c.shippingCost },
  { header: "Unit mass (g)", value: (c) => c.unitMassG },
  { header: "Unit power (W)", value: (c) => c.unitPowerW },
  { header: "Supplier URL", value: (c) => c.supplierUrl },
  { header: "Datasheet URL", value: (c) => c.datasheetUrl },
  { header: "Source date", value: (c) => c.sourceDate },
  { header: "Procurement", value: (c) => c.procurement },
  { header: "Alternatives", value: (c) => c.alternatives },
  { header: "Assumptions", value: (c) => c.assumptions },
];

export const RISK_COLUMNS: CsvColumn<Risk>[] = [
  { header: "ID", value: (r) => r.riskId },
  { header: "Hazard", value: (r) => r.hazard },
  { header: "Failure mode", value: (r) => r.failureMode },
  { header: "Effect", value: (r) => r.effect },
  { header: "Cause", value: (r) => r.cause },
  { header: "S", value: (r) => r.severity },
  { header: "O", value: (r) => r.occurrence },
  { header: "D", value: (r) => r.detection },
  { header: "RPN", value: (r) => rpn(r.severity, r.occurrence, r.detection) },
  { header: "Mitigation", value: (r) => r.mitigation },
  { header: "Owner", value: (r) => r.owner },
  { header: "Verification", value: (r) => r.verification },
  { header: "Residual S", value: (r) => r.residualSeverity },
  { header: "Residual O", value: (r) => r.residualOccurrence },
  { header: "Residual D", value: (r) => r.residualDetection },
  { header: "Residual RPN", value: (r) => rpn(r.residualSeverity, r.residualOccurrence, r.residualDetection) },
  { header: "Status", value: (r) => r.status },
];

export const LIBRARY_COLUMNS: CsvColumn<LibraryPart>[] = [
  { header: "Category", value: (p) => p.category },
  { header: "Name", value: (p) => p.name },
  { header: "Manufacturer", value: (p) => p.manufacturer },
  { header: "Part number", value: (p) => p.mpn },
  { header: "Specifications", value: (p) => p.specs },
  { header: "Datasheet URL", value: (p) => p.datasheetUrl },
  { header: "Supplier URL", value: (p) => p.supplierUrl },
  { header: "Unit price", value: (p) => p.unitPrice },
  { header: "Currency", value: (p) => p.currency },
  { header: "Mass (g)", value: (p) => p.massG },
  { header: "Power (W)", value: (p) => p.powerW },
  { header: "Availability", value: (p) => p.availability },
  { header: "Verified", value: (p) => p.verifiedDate },
  { header: "Notes", value: (p) => p.notes },
];

export const requirementsCsv = (ws: Workspace) => toCsv(ws.requirements, REQUIREMENT_COLUMNS);
export const componentsCsv = (ws: Workspace) => toCsv(ws.components, COMPONENT_COLUMNS);
export const risksCsv = (ws: Workspace) => toCsv(ws.risks, RISK_COLUMNS);
export const libraryCsv = (ws: Workspace) => toCsv(ws.library, LIBRARY_COLUMNS);
export function traceabilityCsv(ws: Workspace): string {
  const rows = ws.requirements.map((r) => ({
    r,
    tests: r.testIds.map((id) => ws.tests.find((t) => t.testId === id)).filter(Boolean),
  }));
  return toCsv(rows, [
    { header: "Requirement", value: (x) => x.r.reqId },
    { header: "Text", value: (x) => x.r.requirement },
    { header: "Calculation", value: (x) => x.r.calculationRef },
    { header: "Decision", value: (x) => x.r.decisionRef },
    { header: "Tests", value: (x) => x.r.testIds.join("; ") },
    { header: "Test status", value: (x) => x.tests.map((t) => `${t!.testId}:${t!.status}`).join("; ") },
    { header: "Evidence level", value: (x) => x.r.evidenceLevel },
    { header: "Evidence", value: (x) => x.r.evidenceRef },
  ]);
}

export function round(n: number, dp: number): number {
  const f = 10 ** dp;
  return Math.round(n * f) / f;
}

export function fmt(n: number | null | undefined, dp = 2): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  return n.toLocaleString("en-US", { maximumFractionDigits: dp, minimumFractionDigits: 0 });
}

const blank = (s: string) => (s.trim() ? s.trim() : "_Not yet recorded._");

export function diaryMarkdown(ws: Workspace, includeSamples = true, includeSoftware = true): string {
  const entries = [...ws.diary].filter((d) => (includeSamples || !d.sample) && (includeSoftware || d.activity === "engineering")).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const out = [`# Design diary — ${ws.meta.projectName}`, "", `Owner: ${ws.meta.owner}. Exported ${new Date().toISOString().slice(0, 10)}.`, ""];
  if (!entries.length) out.push("_No entries._");
  for (const d of entries) {
    out.push(`## ${d.date}${d.time ? " " + d.time : ""} — ${d.title}${d.sample ? " (SAMPLE ENTRY)" : ""}${d.activity === "software" ? " (SOFTWARE PLATFORM, not design work)" : ""}`, "");
    const f: [string, string][] = [
      ["Engineering objective", d.question], ["Research performed / inputs and sources", d.inputs], ["Alternatives", d.alternatives],
      ["Design decisions", d.decision], ["Calculations", d.calculations], ["Observations / result", d.result], ["Evidence", d.evidence],
      ["Problems encountered", d.problems], ["Changes made", d.changes], ["Next actions", d.nextAction],
    ];
    for (const [k, v] of f) if (v.trim() || ["Engineering objective", "Design decisions", "Next actions"].includes(k)) out.push(`**${k}.** ${blank(v)}`, "");
  }
  return out.join("\n");
}

function mdTable(headers: string[], rows: (string | number)[][]): string {
  const esc = (v: string | number) => String(v).replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
  return ["| " + headers.map(esc).join(" | ") + " |", "| " + headers.map(() => "---").join(" | ") + " |", ...rows.map((r) => "| " + r.map(esc).join(" | ") + " |")].join("\n");
}

const calcLine = <T,>(r: CalcResult<T>, f: (v: T) => string) => (r.ok ? f(r.value) : "Not calculated: " + r.errors.join(" "));

export function reportMarkdown(ws: Workspace, opts: { includeSamples?: boolean } = {}): string {
  const o: string[] = [];
  const selected = ws.concepts.find((c) => c.id === ws.decision.selectedConceptId);
  const t = ws.thermal;
  o.push(`# ${ws.meta.projectName} — engineering report`, "");
  o.push(`${ws.meta.owner}'s independent challenge project. Not affiliated with or endorsed by ThermaLabs.`, "");
  o.push(`Stage: ${ws.meta.stage} (lifecycle: ${ws.meta.lifecycleStage}). Generated ${new Date().toISOString().slice(0, 10)} from workspace records. No result in this report is a physical test unless its evidence level says so.`, "");

  o.push("## 1. Executive summary", "", blank(ws.submission.executiveSummary), "");
  o.push("## 2. Design summary", "", blank(ws.submission.designSummary), "");

  o.push("## 3. Requirements", "");
  o.push(mdTable(["ID", "Type", "Requirement", "Target", "Units", "Status", "Evidence"], ws.requirements.map((r) => [r.reqId, r.kind, r.requirement, r.target || "—", r.units || "—", r.status, r.evidenceLevel])), "");

  o.push("## 4. Literature review", "");
  if (!ws.research.length) o.push("_No research records._", "");
  for (const r of ws.research) o.push(`- **${r.title}** — ${r.authors || "unknown authors"} (${r.published || "n.d."}). ${r.doiOrUrl}. Topic: ${r.topic}. Status: ${r.status}${r.metadataVerified ? "" : " (metadata unverified)"}. ${r.keyFindings ? "Findings: " + r.keyFindings : "Findings not yet recorded."}`);
  o.push("");

  o.push("## 5. Concept comparison and decision", "");
  o.push(mdTable(["Concept", "Principle", "Heat path", "Ambient limits", "Weighted score", "Criteria scored"], ws.concepts.map((c) => {
    const s = weightedScore(ws, c.id);
    return [c.name, c.principle, c.heatPath, c.ambientLimits, fmt(s.score), `${s.scored}/${ws.criteria.filter((k) => k.weight > 0).length}`];
  })), "");
  o.push(`Weighted score = Σ(score × weight) / Σ(weight). Criteria weights: ${ws.criteria.map((k) => `${k.name} ${k.weight}`).join(", ")}.`, "");
  o.push(`Selected concept: ${selected ? selected.name : "_Not selected._"}`, "", `Rationale: ${blank(ws.decision.rationale)}`, "");

  o.push("## 6. System architecture", "");
  o.push(mdTable(["Subsystem", "Role", "Inputs", "Outputs", "Status"], ws.subsystems.map((s) => [s.name, s.role, s.inputs, s.outputs, s.status])), "");
  o.push(mdTable(["State", "Behaviour", "Entered when", "Transitions out"], ws.states.map((s) => [s.state, s.behaviour, s.entry, s.exit])), "");

  o.push("## 7. Mathematical models (estimates)", "");
  const p = ws.power;
  const pb = powerBudget(p, ws.powerComponents);
  o.push("### Electrical runtime", "", calcLine(pb.result, (v) => `Delivered energy ${fmt(v.deliveredWh)} Wh; average load ${fmt(v.averageLoadW)} W; estimated runtime ${fmt(v.runtimeH)} h. Inputs: ${fmt(p.batteryWh)} Wh, usable ${fmt(p.usableFraction)}, efficiency ${fmt(p.efficiency)}, duty ${fmt(p.dutyFraction)}. Source: ${p.batterySource || "not cited"}.`), "");
  o.push("### Cooling demand", "", calcLine(coolingDemand(t.balance), (v) => `Estimated cooling demand ${fmt(v.demandW)} W thermal (convective gain ${fmt(v.convectiveGainW)} W). Source: ${t.balance.source || "not cited"}.`), "");
  o.push("### Stored cooling energy", "", calcLine(storageDuration(t.storage), (v) => `${t.storage.material || "Material"}: usable ${fmt(v.usableWh)} Wh, duration ${fmt(v.durationH)} h at ${fmt(t.storage.heatLoadW)} W. Source: ${t.storage.source || "not cited"}.`), "");
  o.push("### Liquid heat transport", "", calcLine(liquidTransport(t.liquid), (v) => `${t.liquid.fluid || "Fluid"}: ${fmt(v.heatW)} W thermal transport. Needs a separate heat sink or storage. Source: ${t.liquid.source || "not cited"}.`), "");
  o.push("### Heat rejection", "", calcLine(heatRejection(t.rejection), (v) => `Rejected heat ${fmt(v.rejectedW)} W thermal; COP ${fmt(v.cop)}. Source: ${t.rejection.source || "not cited"}.`), "");
  o.push("### Convection", "", calcLine(convection(t.convection), (v) => `Q = ${fmt(v.heatW)} W (positive = heat leaves surface). Source: ${t.convection.source || "not cited"}.`), "");
  o.push("### Conduction through layers", "", calcLine(conductionSeries(t.conduction), (v) => `ΣR = ${fmt(v.totalResistanceKW, 4)} K/W; Q = ${fmt(v.heatW)} W.`), "");
  o.push("### Evaporation", "", calcLine(evaporation(t.evaporation), (v) => `Q = ${fmt(v.heatW)} W; vapour pressure difference ${fmt(v.vpdHPa)} hPa; dew point ${fmt(v.dewPointC)} °C. Source: ${t.evaporation.source || "not cited"}.`), "");
  o.push("### Thermoelectric module", "", calcLine(thermoelectric(t.tec), (v) => `Cooling ${fmt(v.coolingW)} W thermal, input ${fmt(v.electricalW)} W electrical, hot side ${fmt(v.hotSideW)} W, COP ${fmt(v.cop)}. Source: ${t.tec.source || "not cited"}.`), "");

  o.push("## 8. Bill of materials", "");
  const tot = componentTotals(ws.components);
  o.push(mdTable(["Subsystem", "Part", "MPN", "Qty", "Unit price", "Currency", "Price status", "Unit mass (g)", "Source date"],
    ws.components.map((c) => [c.subsystem, c.part, c.mpn || "—", fmt(c.quantity), fmt(c.unitPrice), c.currency || "—", c.priceStatus, fmt(c.unitMassG), c.sourceDate || "—"])), "");
  o.push(`Totals: ${tot.byCurrency.map((c) => `${fmt(c.total)} ${c.currency}${c.shipping ? ` + ${fmt(c.shipping)} shipping` : ""}`).join(" + ") || "no priced lines"}${tot.byCurrency.length > 1 ? " (mixed currencies, not converted)" : ""}. ${tot.missingPrice} line(s) without price; ${tot.estimatedPrice} estimated. Mass ${fmt(tot.massG)} g (${tot.massMissing} missing).`, "");

  o.push("## 9. Assembly strategy", "");
  if (!ws.submission.construction.length) o.push("_Not yet written._", "");
  ws.submission.construction.forEach((c, i) => o.push(`${i + 1}. **${c.step}** — ${c.description}${c.toolsAndParts ? ` Tools/parts: ${c.toolsAndParts}.` : ""}${c.hazards ? ` Hazards: ${c.hazards}.` : ""}${c.check ? ` Check: ${c.check}.` : ""}`));
  o.push("");

  o.push("## 10. Safety analysis", "", "No safety certification or standards compliance is claimed. Human-worn trials require engineering review and appropriate testing first.", "");
  o.push(mdTable(["ID", "Hazard", "S", "O", "D", "RPN", "Mitigation", "Residual RPN", "Status"], ws.risks.map((r) => [r.riskId, r.hazard, fmt(r.severity), fmt(r.occurrence), fmt(r.detection), fmt(rpn(r.severity, r.occurrence, r.detection)), r.mitigation || "—", fmt(rpn(r.residualSeverity, r.residualOccurrence, r.residualDetection)), r.status])), "");

  o.push("## 11. Verification evidence", "");
  o.push(mdTable(["Test", "Title", "Kind", "Requirements", "Status", "Evidence level", "Evidence"], ws.tests.map((x) => [x.testId, x.title, x.kind, x.requirementIds.join(", ") || "—", x.status, x.evidenceLevel, x.evidenceRef || "—"])), "");

  o.push("## 12. Limitations", "", blank(ws.submission.limitations), "");
  const open = ws.questions.filter((q) => q.status === "open");
  if (open.length) o.push("Open engineering questions:", "", ...open.map((q) => `- ${q.question}`), "");
  o.push("Deliverable progress (from task stages):", "");
  for (const d of DELIVERABLES) {
    const pr = progress(ws.tasks.filter((x) => x.deliverable === d.id));
    o.push(`- ${d.label}: ${pr.percent}% (${pr.done}/${pr.total} tasks completed)`);
  }
  o.push("", "## 13. References", "");
  ws.research.forEach((r, i) => o.push(`${i + 1}. ${r.authors || "Unknown"}. ${r.title}. ${r.published}. ${r.doiOrUrl}`));
  o.push("", "## Appendix A. Design diary", "", diaryMarkdown(ws, opts.includeSamples ?? true).split("\n").slice(3).join("\n"));
  return o.join("\n");
}
