// Assembles the BREEZE_Final_Submission folder from workspace records.
//
//   npm run export:submission -- [--workspace backup.json] [--out dir] [--team "Team name"]
//                                [--revision D1] [--page-size A4|Letter] [--no-pdf]
//
// --workspace  a backup exported from the app's Data page. Without it the SEED workspace is
//              used and every file is stamped "SEED DATA, NOT A SUBMISSION".
// --out        output folder inside the project (default BREEZE_Final_Submission, git-ignored).
// --team       team name for the cover pages (never stored in the repository).
// --revision   document revision label (default "D1 draft").
// --page-size  A4 (default) or Letter. Use the organizer's required size once confirmed.
// --no-pdf     skip PDF rendering (Markdown sources, XLSX and reports are still written).
//
// Nothing is uploaded or submitted. Documents are built only from records; a deliverable
// whose readiness checks fail is stamped DRAFT with the failing checks listed. The output may
// contain confidential brief data from your workspace: keep it out of the public repository.

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { createSeedWorkspace } from "../lib/seed.ts";
import { parseWorkspaceText } from "../lib/storage.ts";
import { readiness, type Check } from "../lib/readiness.ts";
import { componentsCsv, diaryMarkdown, reportMarkdown, requirementsCsv, risksCsv, traceabilityCsv, libraryCsv } from "../lib/exports.ts";
import { componentTotals } from "../lib/calc.ts";
import { PRODUCT, MODEL } from "../lib/product.ts";
import type { Workspace } from "../lib/types.ts";
import { workbook, ref as cellRef, type Cell } from "./lib/xlsx.ts";
import { docHtml, renderPdfs } from "./lib/pdf-doc.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name: string) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined; };

const wsPath = arg("--workspace");
const out = join(ROOT, arg("--out") ?? "BREEZE_Final_Submission");
if (!out.startsWith(ROOT) || out === ROOT) throw new Error("--out must be a folder inside the project (it is git-ignored).");
const team = arg("--team") ?? "";
const revision = arg("--revision") ?? "D1 draft";
const pageSize = (arg("--page-size") ?? "A4") as "A4" | "Letter";
if (!["A4", "Letter"].includes(pageSize)) throw new Error("--page-size must be A4 or Letter.");
const makePdf = !process.argv.includes("--no-pdf");

let ws: Workspace;
let source: string;
if (wsPath) {
  const r = parseWorkspaceText(readFileSync(wsPath, "utf8"));
  if (!r.ok) throw new Error(`Workspace file is not valid:\n${r.errors.join("\n")}`);
  ws = r.data;
  source = `workspace backup ${wsPath.split(/[\\/]/).pop()}`;
} else {
  ws = createSeedWorkspace();
  source = "SEED workspace (no --workspace given)";
}
const seed = !wsPath;
const r = readiness(ws);
const generated = new Date().toISOString();
const today = generated.slice(0, 10);

if (existsSync(out)) rmSync(out, { recursive: true, force: true });
const files: { path: string; bytes: number; sha256: string }[] = [];
const write = (rel: string, body: string | Buffer) => {
  const p = join(out, rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, body);
  const buf = typeof body === "string" ? Buffer.from(body) : body;
  files.push({ path: rel.replace(/\\/g, "/"), bytes: buf.length, sha256: createHash("sha256").update(buf).digest("hex") });
};
const copy = (from: string, rel: string) => write(rel, readFileSync(from));

const checks = (cs: Check[]) => cs.map((c) => `- [${c.ok ? "x" : " "}] ${c.label}${c.detail ? ` (${c.detail})` : ""}`).join("\n");
const deliverableReady = (id: string) => { const d = r.deliverables.find((x) => x.id === id)!; return d.ready && r.status !== "blocked"; };
function header(title: string, deliverableId?: string): string {
  const d = deliverableId ? r.deliverables.find((x) => x.id === deliverableId) : undefined;
  const ready = d ? deliverableReady(d.id) : r.ready;
  return [
    `# ${title}`,
    "",
    seed ? "> **SEED DATA, NOT A SUBMISSION.** Generated from the demonstration workspace." : "",
    ready ? "" : `> **DRAFT: not ready.** Overall status: ${r.status}. ${d ? `${d.passed} of ${d.checks.length} checks for this deliverable pass.` : ""}`,
    "> Conceptual design. Calculations are first-order estimates; no prototype has been built or tested. No safety certification or standards compliance is claimed.",
    "",
    d ? `## Readiness checks\n\n${checks(d.checks)}\n` : "",
  ].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n");
}

interface Doc { file: string; title: string; md: string; deliverable?: string }
const docs: Doc[] = [];
const doc = (file: string, title: string, md: string, deliverable?: string) => {
  docs.push({ file, title, md, deliverable });
  write(`00_Submission_Manifest/sources/${file.replace(/\.pdf$/, ".md")}`, md);
};

/* 01 Engineering design: the full report is the design document's source. */
doc("01_BREEZE_Engineering_Design.pdf", "Engineering Design Report", `${header("Document 1: Engineering Design Report", "design")}\n\n${reportMarkdown(ws, { includeSamples: false })}`, "design");

/* 02 Mathematical validation */
const refCases = JSON.parse(readFileSync(join(ROOT, "calculations/reference_cases.json"), "utf8")) as { note: string; cases: { id: string; fn: string; expected: Record<string, number>; derivation: string }[] };
const t = ws.thermal;
const official = ws.requirements.filter((q) => q.kind === "official");
doc("02_BREEZE_Mathematical_Validation.pdf", "Mathematical Validation", [
  header("Document 2: Mathematical Validation", "calculations"),
  "## Input sources recorded in the workspace",
  "",
  "| Model | Source recorded |",
  "|---|---|",
  `| Cooling demand balance | ${t.balance.source || "none"} |`,
  `| Phase-change storage | ${t.storage.source || "none"} |`,
  `| Liquid transport | ${t.liquid.source || "none"} |`,
  `| Thermoelectric | ${t.tec.source || "none"} |`,
  `| Evaporation | ${t.evaporation.source || "none"} |`,
  `| Convection | ${t.convection.source || "none"} |`,
  `| Heat rejection | ${t.rejection.source || "none"} |`,
  `| Battery | ${ws.power.batterySource || "none"} |`,
  "",
  "## Implementation cross-check (software verification, not physical validation)",
  "",
  refCases.note,
  "",
  "| Case | Model | Expected values | Derivation |",
  "|---|---|---|---|",
  ...refCases.cases.map((c) => `| ${c.id} | ${c.fn} | ${Object.entries(c.expected).map(([k, v]) => `${k} = ${Number(v.toPrecision(6))}`).join("; ")} | ${c.derivation} |`),
  "",
  "Both lib/calc.ts (tests/reference-cases.test.ts) and calculations/breeze_calcs.py (calculations/test_breeze_calcs.py) must reproduce every case. Check the latest CI run for the result; this document does not record a pass.",
  "",
  "## Requirements traceability",
  "",
  official.length ? "| Requirement | Target | Calculation | Evidence | Status |\n|---|---|---|---|---|\n" + official.map((q) => `| ${q.reqId} ${q.requirement} | ${q.target} ${q.units} | ${q.calculationRef || "none"} | ${q.evidenceRef || "none"} | ${q.status} |`).join("\n") : "No official requirements recorded.",
  "",
  "## Independent recalculation by a reviewer",
  "",
  ...(ws.tests.filter((x) => x.kind === "calculation-validation").map((x) => `- ${x.testId || x.id} ${x.title}: status ${x.status}${x.evidenceRef ? `, evidence ${x.evidenceRef}` : ", no evidence recorded"}`)),
  "",
].join("\n"), "calculations");
copy(join(ROOT, "calculations/breeze_calcs.py"), "Supporting_Evidence/Mathematical_Models/breeze_calcs.py");
copy(join(ROOT, "calculations/reference_cases.json"), "Supporting_Evidence/Mathematical_Models/reference_cases.json");

/* 03 BOM: spreadsheet with working formulas, plus CSV.
   The formulas follow componentTotals() in lib/calc.ts: a line is priced only when quantity
   is a number >= 0, unit price is a number and a currency is given; currencies are never
   added together; shipping counts only on priced lines. Summary formulas compare against
   label cells (never quoted literals), so names containing quotes or wildcards are safe.
   Verified by recalculating in Microsoft Excel (docs/engineering/bom-spreadsheet-verification.md). */
const tot = componentTotals(ws.components);
const BOM_HEAD = ["ID", "Subsystem", "Part", "Manufacturer", "Part number", "Quantity", "Unit price", "Currency", "Price status", "Line total", "Shipping", "Unit mass (g)", "Line mass (g)", "Unit power (W)", "Line power (W)", "Supplier URL", "Datasheet URL", "Verified on", "Alternatives", "Notes"];
const C = { sub: 1, qty: 5, price: 6, cur: 7, status: 8, line: 9, ship: 10, mass: 11, lineMass: 12, power: 13, linePower: 14 };
const n = ws.components.length;
const bomRows: Cell[][] = [BOM_HEAD, ...ws.components.map((c, i): Cell[] => {
  const r = i + 1; // 0-based sheet row index
  const q = cellRef(C.qty, r);
  const times = (v: number, extra = "") => ({ f: `=IF(AND(ISNUMBER(${q}),ISNUMBER(${cellRef(v, r)})${extra}),IF(${q}>=0,${q}*${cellRef(v, r)},""),"")` });
  return [c.id, c.subsystem || "(none)", c.part, c.manufacturer, c.mpn, c.quantity, c.unitPrice, c.currency, c.priceStatus,
    times(C.price, `,LEN(TRIM(${cellRef(C.cur, r)}))>0`), c.shippingCost,
    c.unitMassG, times(C.mass), c.unitPowerW, times(C.power),
    c.supplierUrl, c.datasheetUrl, c.sourceDate, c.alternatives, c.assumptions];
})];
const rng = (colIdx: number) => `BOM!$${cellRef(colIdx, 1).replace(/\d+$/, "")}$2:$${cellRef(colIdx, 1).replace(/\d+$/, "")}$${n + 1}`;
const curU = `UPPER(TRIM(${rng(C.cur)}))`;
const subsystems = [...new Set(ws.components.map((c) => c.subsystem || "(none)"))].sort();
const priced = ws.components.filter((c) => typeof c.quantity === "number" && c.quantity >= 0 && typeof c.unitPrice === "number" && c.currency.trim());
const currencies = [...new Set(priced.map((c) => c.currency.trim().toUpperCase()))].sort();
const pairs = [...new Set(priced.map((c) => JSON.stringify([c.subsystem || "(none)", c.currency.trim().toUpperCase()])))].sort().map((k) => JSON.parse(k) as [string, string]);
const summary: Cell[][] = [["Summary (formulas recalculate on open)", null, null, null], ["Subsystem", "Mass (g)", "Power (W)", null]];
const at = () => summary.length; // 0-based index of the row about to be added
if (n === 0) summary.push(["No component lines recorded.", null, null, null]);
else {
  for (const s of subsystems) { const r = at(); summary.push([s, { f: `=SUMPRODUCT((${rng(C.sub)}=$A${r + 1})*1,${rng(C.lineMass)})` }, { f: `=SUMPRODUCT((${rng(C.sub)}=$A${r + 1})*1,${rng(C.linePower)})` }, null]); }
  summary.push(["Total", { f: `=SUM(${rng(C.lineMass)})` }, { f: `=SUM(${rng(C.linePower)})` }, null]);
  summary.push([null, null, null, null], ["Currency (never added together)", "Cost of priced lines", "Shipping", "Priced lines"]);
  if (!currencies.length) summary.push(["No priced lines.", null, null, null]);
  for (const cur of currencies) { const r = at(); summary.push([cur, { f: `=SUMPRODUCT((${curU}=$A${r + 1})*1,${rng(C.line)})` }, { f: `=SUMPRODUCT((${curU}=$A${r + 1})*ISNUMBER(${rng(C.line)}),${rng(C.ship)})` }, { f: `=SUMPRODUCT((${curU}=$A${r + 1})*ISNUMBER(${rng(C.line)}))` }]); }
  summary.push([null, null, null, null], ["Subsystem", "Currency", "Cost of priced lines", null]);
  if (!pairs.length) summary.push(["No priced lines.", null, null, null]);
  for (const [s, cur] of pairs) { const r = at(); summary.push([s, cur, { f: `=SUMPRODUCT((${rng(C.sub)}=$A${r + 1})*(${curU}=$B${r + 1}),${rng(C.line)})` }, null]); }
  summary.push([null, null, null, null],
    ["Lines without a usable price (no price, no currency or invalid quantity)", { f: `=ROWS(${rng(C.line)})-COUNT(${rng(C.line)})` }, null, null],
    ["Priced lines with an estimated (unverified) price", { f: `=SUMPRODUCT((${rng(C.status)}="estimated")*ISNUMBER(${rng(C.line)}))` }, null, null],
    ["Lines with a missing or negative quantity", { f: `=ROWS(${rng(C.qty)})-COUNTIF(${rng(C.qty)},">=0")` }, null, null],
    ["Lines without a mass", { f: `=ROWS(${rng(C.lineMass)})-COUNT(${rng(C.lineMass)})` }, null, null],
    ["Lines without a power value", { f: `=ROWS(${rng(C.linePower)})-COUNT(${rng(C.linePower)})` }, null, null]);
}
summary.push([null, null, null, null],
  [seed ? "SEED DATA, NOT A SUBMISSION." : deliverableReady("components") ? "All BOM readiness checks pass." : "DRAFT: BOM readiness checks fail. Prices, part numbers and datasheets come only from dated supplier pages.", null, null, null],
  [`Generated ${today} from ${source}. Revision ${revision}.`, null, null, null]);
write("03_BREEZE_Bill_of_Materials.xlsx", workbook([
  { name: "BOM", rows: bomRows, widths: [10, 16, 34, 18, 18, 9, 11, 9, 12, 11, 10, 12, 12, 12, 12, 30, 30, 12, 24, 30] },
  { name: "Summary", rows: summary, widths: [48, 22, 16, 14], headerRows: 2 },
]));
write("Supporting_Evidence/Verification_Records/bom.csv", componentsCsv(ws));
const bomSummaryMd = [
  "## Totals from the records (computed by the exporter, for cross-checking the spreadsheet)",
  "",
  ...tot.byCurrency.map((c) => `- ${c.currency}: ${c.total.toFixed(2)} over ${c.lines} line(s), plus shipping ${c.shipping.toFixed(2)}`),
  `- Lines without a usable price: ${tot.missingPrice}; priced lines with an estimated (unverified) price: ${tot.estimatedPrice}; lines with a missing or negative quantity: ${tot.missingQuantity}`,
  `- Mass: ${(tot.massG / 1000).toFixed(3)} kg; ${tot.massMissing} line(s) without a mass`,
  `- Power: ${tot.powerW.toFixed(2)} W; ${tot.powerMissing} line(s) without a power value`,
  "",
].join("\n");
write("00_Submission_Manifest/sources/03_BREEZE_Bill_of_Materials_summary.md", `${header("Document 3: Priced Bill of Materials", "components")}\n\n${bomSummaryMd}`);

/* 04 Construction plan */
doc("04_BREEZE_Construction_Plan.pdf", "Construction Plan", [
  header("Document 4: Construction Plan", "construction"),
  "This is a proposed plan. No construction step has been carried out unless a diary entry says so.",
  "",
  ...(ws.submission.construction.length ? ws.submission.construction.map((s, i) => [
    `## Step ${i + 1}. ${s.step}`, "", s.description, "", `- Tools and parts: ${s.toolsAndParts || "not recorded"}`, `- Hazards and controls: ${s.hazards || "not recorded"}`, `- Inspection check: ${s.check || "not recorded"}`, "",
  ].join("\n")) : ["## Construction steps", "", "No construction steps recorded yet.", ""]),
  "## Proposed verification procedures",
  "",
  ...ws.tests.filter((x) => ["integration", "acceptance", "electrical-bench", "thermal-bench"].includes(x.kind)).map((x) => `- ${x.testId || x.id} ${x.title} (${x.kind}, ${x.status}): ${x.procedure || "procedure not written"}`),
  "",
].join("\n"), "construction");

/* 05 Diary: real engineering entries only (no samples, no software-platform entries) */
doc("05_BREEZE_Design_Diary.pdf", "Engineering Design Diary", `${header("Document 5: Engineering Design Diary", "diary")}\n\n${diaryMarkdown(ws, false, false)}`, "diary");

/* Supporting evidence */
write("Supporting_Evidence/Safety_Analysis/risk-register.csv", risksCsv(ws));
write("Supporting_Evidence/Verification_Records/requirements.csv", requirementsCsv(ws));
write("Supporting_Evidence/Verification_Records/traceability.csv", traceabilityCsv(ws));
write("Supporting_Evidence/Component_Datasheets/component-library.csv", libraryCsv(ws));
write("Supporting_Evidence/Component_Datasheets/README.md", "Save each selected component's datasheet here as <MPN>.pdf, from the manufacturer's site. Do not redistribute datasheets whose licence forbids it.\n");
write("Supporting_Evidence/Research_References/references.md", [
  "# Research references", "",
  ...ws.research.map((x) => `- ${x.authors || "Unknown"} (${x.published || "n.d."}). ${x.title}. ${x.doiOrUrl}. ${x.metadataVerified ? "Metadata verified" : "METADATA UNVERIFIED"}; status ${x.status}.${x.keyFindings ? ` Findings: ${x.keyFindings}` : ""} ${x.verifiedNote}`),
  "",
].join("\n"));
write("Supporting_Evidence/Technical_Drawings/README.md", `Download the front, rear and side SVG drawings from the 3D design studio (/studio, Drawings). They show concept ${MODEL.revision} geometry: illustrative, not dimensioned for manufacture.\n`);
const renderDir = join(ROOT, "public/renders");
const renders = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? renders(join(d, f)) : [join(d, f)]));
for (const f of renders(renderDir).filter((f) => /-1920\.webp$|manifest\.json$/.test(f))) copy(f, join("Supporting_Evidence/Product_Renders", relative(renderDir, f)));

/* Reports */
const reqs = ws.requirements.filter((q) => q.kind === "official");
const reqRows = reqs.map((q) => {
  const tests = ws.tests.filter((x) => x.requirementIds.includes(q.id) || x.requirementIds.includes(q.reqId));
  return { q, calc: !!q.calculationRef.trim(), decision: !!q.decisionRef.trim(), tests: tests.length, passed: tests.filter((x) => x.status === "passed").length, evidence: !!q.evidenceRef.trim() };
});
write("00_Submission_Manifest/requirements-coverage.md", [
  "# Requirements coverage report", "",
  `Generated ${today} from ${source}.`, "",
  reqs.length ? `${reqs.length} official requirement(s); ${reqs.filter((q) => q.status === "pending-brief").length} still pending the brief; ${reqRows.filter((x) => x.calc).length} linked to a calculation; ${reqRows.filter((x) => x.passed > 0).length} with a passed verification test; ${reqRows.filter((x) => x.evidence).length} with evidence recorded.` : "No official requirements recorded.",
  "",
  "| Requirement | Target | Status | Calculation | Design decision | Tests (passed / linked) | Evidence |",
  "|---|---|---|---|---|---|---|",
  ...reqRows.map(({ q, calc, decision, tests, passed, evidence }) => `| ${q.reqId} ${q.requirement} | ${q.target} ${q.units} | ${q.status} | ${calc ? q.calculationRef : "missing"} | ${decision ? q.decisionRef : "missing"} | ${passed} / ${tests} | ${evidence ? q.evidenceRef : "missing"} |`),
  "",
].join("\n"));

const confidential = reqs.some((q) => q.status !== "pending-brief" && q.target.trim() && !/pending/i.test(q.target));
write("00_Submission_Manifest/confidentiality-review.md", [
  "# Confidentiality review", "",
  "Automated part (exporter):", "",
  `- [${confidential ? " " : "x"}] Official targets from the brief ${confidential ? "ARE present in this package: treat the whole folder as confidential" : "are not present (all pending)"}.`,
  "- [x] Package written to a git-ignored folder; nothing uploaded or submitted.",
  "- [x] Sample and software-platform diary entries excluded from Document 5.",
  "",
  "Manual part (project lead, before submitting):", "",
  "- [ ] No agreement, NDA or brief text pasted into free-text fields that end up in public material.",
  "- [ ] Package shared only through the organizer's submission channel.",
  "- [ ] No competition-specific design copied into the public repository or website without checking the entry agreement (the public rules say competition work is handed to ThermaLabs and may be shared with other teams).",
  "- [ ] Third-party datasheets included only where their licence allows.",
  "",
].join("\n"));

write("00_Submission_Manifest/final-checklist.md", [
  "# Final submission checklist", "",
  `Overall status: **${r.status.toUpperCase()}** (${r.passed} of ${r.total} readiness checks).`, "",
  "## Readiness (from lib/readiness.ts)", "", checks(r.permission), "",
  ...r.deliverables.flatMap((d) => [`### ${d.title}`, "", checks(d.checks), ""]),
  "## Before hand-in (project lead)", "",
  "- [ ] Organizer's required file formats, page size and naming confirmed and applied",
  "- [ ] Every PDF page reviewed by eye (clipping, tables, figures, references)",
  "- [ ] Spreadsheet opened in Excel or LibreOffice and totals checked against the summary",
  "- [ ] All five documents refer to the same design revision",
  "- [ ] Independent recalculation recorded",
  "- [ ] Confidentiality review completed",
  "- [ ] Submitted through the organizer's channel by the deadline (published: 11 January 2027; confirm with the organizer)",
  "",
].join("\n"));

/* PDFs */
const brand = readFileSync(join(ROOT, "public/brand/breeze-wordmark.svg"), "utf8");
const docRevisions: { file: string; title: string; revision: string; status: string; pages?: number }[] = [];
function pageHtml(d: Doc): string {
  const ready = d.deliverable ? deliverableReady(d.deliverable) : r.ready;
  const status = seed ? "SEED DATA, NOT A SUBMISSION" : ready ? "READY FOR REVIEW" : `DRAFT, ${r.status.toUpperCase()}`;
  return docHtml({
    title: d.title, md: d.md, subtitle: [PRODUCT.name, PRODUCT.tagline], stamp: status,
    coverRows: [["Project lead", PRODUCT.lead], ["Team", team || "(not set: pass --team)"], ["Competition", "ThermaLabs BREEZE Engineering Challenge"], ["Design revision", `Concept ${MODEL.revision} (conceptual, not validated)`], ["Document revision", revision], ["Date", today], ["Source", source]],
  }, pageSize, brand);
}
if (makePdf) {
  const rendered = await renderPdfs(docs.map((d) => ({ html: pageHtml(d), footer: `${PRODUCT.name} · ${d.title} · Rev ${revision}` })), pageSize);
  docs.forEach((d, i) => {
    write(d.file, rendered[i].pdf);
    docRevisions.push({ file: d.file, title: d.title, revision, status: d.deliverable && deliverableReady(d.deliverable) ? "ready for review" : `draft (${r.status})`, pages: rendered[i].pages });
  });
} else {
  for (const d of docs) docRevisions.push({ file: d.file, title: d.title, revision, status: "PDF not rendered (--no-pdf)" });
}
docRevisions.push({ file: "03_BREEZE_Bill_of_Materials.xlsx", title: "Priced Bill of Materials", revision, status: deliverableReady("components") ? "ready for review" : `draft (${r.status})` });

/* 00 manifest (lists every file written above) */
const manifest = {
  product: PRODUCT.name, modelRevision: MODEL.revision, documentRevision: revision, pageSize, generatedAt: generated, source, seedData: seed,
  readiness: { status: r.status, passed: r.passed, total: r.total, blockers: r.blockers.map((b) => b.label) },
  documents: docRevisions,
  note: "Engineering readiness only, derived from records. Nothing has been submitted. Check the organizer's required formats before submitting.",
  files,
};
write("00_Submission_Manifest/manifest.json", JSON.stringify(manifest, null, 2) + "\n");
write("00_Submission_Manifest/00_Submission_Manifest.md", [
  header("Submission manifest"),
  `Status: **${r.status}**. ${r.passed} of ${r.total} readiness checks pass. Page size: ${pageSize}. Document revision: ${revision}.`,
  "",
  "## Documents",
  "",
  "| File | Title | Revision | Status | Pages |",
  "|---|---|---|---|---|",
  ...docRevisions.map((d) => `| ${d.file} | ${d.title} | ${d.revision} | ${d.status} | ${d.pages ?? "-"} |`),
  "",
  "## Permission gate",
  "",
  checks(r.permission),
  "",
  ...r.deliverables.flatMap((d) => [`## ${d.title}: ${d.ready ? "ready" : `${d.passed} of ${d.checks.length}`}`, "", checks(d.checks), ""]),
  "## File inventory",
  "",
  ...files.map((f) => `- ${f.path} (${f.bytes} bytes, sha256 ${f.sha256})`),
  "",
].join("\n"));

console.log(`Wrote ${files.length + 2} files to ${relative(ROOT, out)} · status ${r.status} · ${r.passed}/${r.total} checks${seed ? " · SEED DATA" : ""}${makePdf ? ` · ${docs.length} PDFs (${pageSize})` : ""}`);
