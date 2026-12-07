// Downloads generated from live workspace data.

import { toCsv, type CsvColumn } from "./csv.ts";
import { componentTotals, heatRejection, liquidTransport, powerBudget, storageDuration, progress } from "./calc.ts";
import { DELIVERABLES, type ComponentItem, type Requirement, type Workspace } from "./types.ts";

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
  { header: "Line total", value: (c) => (c.unitPrice != null && c.quantity != null ? round(c.unitPrice * c.quantity, 2) : "") },
  { header: "Unit mass (g)", value: (c) => c.unitMassG },
  { header: "Unit power (W)", value: (c) => c.unitPowerW },
  { header: "Supplier URL", value: (c) => c.supplierUrl },
  { header: "Source date", value: (c) => c.sourceDate },
  { header: "Assumptions", value: (c) => c.assumptions },
];

export const requirementsCsv = (ws: Workspace) => toCsv(ws.requirements, REQUIREMENT_COLUMNS);
export const componentsCsv = (ws: Workspace) => toCsv(ws.components, COMPONENT_COLUMNS);

export function round(n: number, dp: number): number {
  const f = 10 ** dp;
  return Math.round(n * f) / f;
}

export function fmt(n: number | null | undefined, dp = 2): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  return n.toLocaleString("en-US", { maximumFractionDigits: dp, minimumFractionDigits: 0 });
}

const blank = (s: string) => (s.trim() ? s.trim() : "_Not yet recorded._");

export function diaryMarkdown(ws: Workspace, includeSamples = true): string {
  const entries = [...ws.diary].filter((d) => includeSamples || !d.sample).sort((a, b) => a.date.localeCompare(b.date));
  const out = [`# Design diary — ${ws.meta.projectName}`, "", `Owner: ${ws.meta.owner}. Exported ${new Date().toISOString().slice(0, 10)}.`, ""];
  if (!entries.length) out.push("_No entries._");
  for (const d of entries) {
    out.push(`## ${d.date} — ${d.title}${d.sample ? " (SAMPLE ENTRY)" : ""}`, "");
    out.push(`**Question.** ${blank(d.question)}`, "");
    out.push(`**Inputs and sources.** ${blank(d.inputs)}`, "");
    out.push(`**Alternatives.** ${blank(d.alternatives)}`, "");
    out.push(`**Decision.** ${blank(d.decision)}`, "");
    out.push(`**Result or failure.** ${blank(d.result)}`, "");
    out.push(`**Next action.** ${blank(d.nextAction)}`, "");
  }
  return out.join("\n");
}

function mdTable(headers: string[], rows: (string | number)[][]): string {
  const esc = (v: string | number) => String(v).replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
  return [
    "| " + headers.map(esc).join(" | ") + " |",
    "| " + headers.map(() => "---").join(" | ") + " |",
    ...rows.map((r) => "| " + r.map(esc).join(" | ") + " |"),
  ].join("\n");
}

export function reportMarkdown(ws: Workspace): string {
  const o: string[] = [];
  const selected = ws.concepts.find((c) => c.id === ws.decision.selectedConceptId);
  o.push(`# ${ws.meta.projectName} — engineering report`, "");
  o.push(`${ws.meta.owner}'s independent challenge project. Not affiliated with or endorsed by ThermaLabs.`, "");
  o.push(`Stage: ${ws.meta.stage}. Generated ${new Date().toISOString().slice(0, 10)} from workspace data.`, "");

  o.push("## 1. Design summary", "", blank(ws.submission.designSummary), "");

  o.push("## 2. Requirements", "");
  o.push(mdTable(["ID", "Type", "Requirement", "Target", "Units", "Status", "Evidence"],
    ws.requirements.map((r) => [r.reqId, r.kind, r.requirement, r.target || "—", r.units || "—", r.status, r.evidenceLevel])), "");

  o.push("## 3. Concept decision", "");
  o.push(`Selected concept: ${selected ? selected.name : "_Not selected._"}`, "", `Rationale: ${blank(ws.decision.rationale)}`, "");

  o.push("## 4. Calculations (estimates)", "");
  const p = ws.power;
  const rt = powerBudget(p, ws.powerComponents).result;
  o.push("### Electrical runtime", "");
  o.push(rt.ok
    ? `Delivered energy ${fmt(rt.value.deliveredWh)} Wh; average load ${fmt(rt.value.averageLoadW)} W; estimated runtime ${fmt(rt.value.runtimeH)} h. Inputs: ${fmt(p.batteryWh)} Wh capacity, usable fraction ${fmt(p.usableFraction)}, efficiency ${fmt(p.efficiency)}, duty ${fmt(p.dutyFraction)}. Source: ${p.batterySource || "not cited"}.`
    : "Not calculated: " + rt.errors.join(" "), "");
  const s = storageDuration(ws.thermal.storage);
  o.push("### Stored cooling energy", "", s.ok ? `${ws.thermal.storage.material || "Material"}: usable ${fmt(s.value.usableWh)} Wh, estimated duration ${fmt(s.value.durationH)} h at ${fmt(ws.thermal.storage.heatLoadW)} W heat load. Source: ${ws.thermal.storage.source || "not cited"}.` : "Not calculated: " + s.errors.join(" "), "");
  const l = liquidTransport(ws.thermal.liquid);
  o.push("### Liquid heat transport", "", l.ok ? `${ws.thermal.liquid.fluid || "Fluid"}: ${fmt(l.value.heatW)} W thermal transport at ${fmt(ws.thermal.liquid.flowLmin)} L/min and ${fmt(ws.thermal.liquid.deltaTK)} K. Needs a separate heat sink or storage. Source: ${ws.thermal.liquid.source || "not cited"}.` : "Not calculated: " + l.errors.join(" "), "");
  const r = heatRejection(ws.thermal.rejection);
  o.push("### Heat rejection (active system)", "", r.ok ? `Rejected heat ${fmt(r.value.rejectedW)} W (thermal) = ${fmt(ws.thermal.rejection.extractedW)} W extracted + ${fmt(ws.thermal.rejection.electricalW)} W electrical. COP ${fmt(r.value.cop)}. Source: ${ws.thermal.rejection.source || "not cited"}.` : "Not calculated: " + r.errors.join(" "), "");

  o.push("## 5. Component list", "");
  const t = componentTotals(ws.components);
  o.push(mdTable(["Subsystem", "Part", "MPN", "Qty", "Unit price", "Currency", "Unit mass (g)", "Unit power (W)", "Source date"],
    ws.components.map((c) => [c.subsystem, c.part, c.mpn || "—", fmt(c.quantity), fmt(c.unitPrice), c.currency || "—", fmt(c.unitMassG), fmt(c.unitPowerW), c.sourceDate || "—"])), "");
  o.push(`Totals: ${t.byCurrency.map((c) => `${fmt(c.total)} ${c.currency}`).join(" + ") || "no priced lines"}${t.byCurrency.length > 1 ? " (mixed currencies, not converted)" : ""}. ${t.missingPrice} line(s) without price. Mass ${fmt(t.massG)} g (${t.massMissing} line(s) missing). Nameplate power sum ${fmt(t.powerW)} W (${t.powerMissing} missing).`, "");

  o.push("## 6. Construction plan", "");
  if (!ws.submission.construction.length) o.push("_Not yet written._", "");
  ws.submission.construction.forEach((c, i) => {
    o.push(`${i + 1}. **${c.step}** — ${c.description}${c.toolsAndParts ? ` Tools/parts: ${c.toolsAndParts}.` : ""}${c.hazards ? ` Hazards: ${c.hazards}.` : ""}${c.check ? ` Check: ${c.check}.` : ""}`);
  });
  o.push("");

  o.push("## 7. Open limitations", "", blank(ws.submission.limitations), "");
  const open = ws.questions.filter((q) => q.status === "open");
  if (open.length) o.push("Open engineering questions:", "", ...open.map((q) => `- ${q.question}`), "");

  o.push("## 8. Deliverable progress", "");
  for (const d of DELIVERABLES) {
    const pr = progress(ws.tasks.filter((x) => x.deliverable === d.id));
    o.push(`- ${d.label}: ${pr.percent}% (${pr.done}/${pr.total} tasks done)`);
  }
  o.push("", "## 9. Design diary", "", diaryMarkdown(ws).split("\n").slice(3).join("\n"));
  return o.join("\n");
}
