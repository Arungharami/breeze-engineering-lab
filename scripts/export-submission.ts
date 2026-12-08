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
import { mdToHtml } from "./lib/md-html.ts";
import { workbook, ref as cellRef, type Cell } from "./lib/xlsx.ts";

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

/* 03 BOM: spreadsheet with working formulas, plus CSV. */
const tot = componentTotals(ws.components);
const BOM_HEAD = ["ID", "Subsystem", "Part", "Manufacturer", "Part number", "Quantity", "Unit price", "Currency", "Price status", "Line total", "Unit mass (g)", "Line mass (g)", "Unit power (W)", "Line power (W)", "Supplier URL", "Datasheet URL", "Verified on", "Alternatives", "Notes"];
const n = ws.components.length;
const bomRows: Cell[][] = [BOM_HEAD, ...ws.components.map((c, i): Cell[] => {
  const row = i + 1; // 0-based sheet row index
  return [c.id, c.subsystem || "(none)", c.part, c.manufacturer, c.mpn, c.quantity, c.unitPrice, c.currency, c.priceStatus,
    { f: `=IF(AND(ISNUMBER(${cellRef(5, row)}),ISNUMBER(${cellRef(6, row)})),${cellRef(5, row)}*${cellRef(6, row)},"")` },
    c.unitMassG, { f: `=IF(AND(ISNUMBER(${cellRef(5, row)}),ISNUMBER(${cellRef(10, row)})),${cellRef(5, row)}*${cellRef(10, row)},"")` },
    c.unitPowerW, { f: `=IF(AND(ISNUMBER(${cellRef(5, row)}),ISNUMBER(${cellRef(12, row)})),${cellRef(5, row)}*${cellRef(12, row)},"")` },
    c.supplierUrl, c.datasheetUrl, c.sourceDate, c.alternatives, c.assumptions];
})];
const last = n; // last data row index
const range = (colIdx: number) => `BOM!${cellRef(colIdx, 1)}:${cellRef(colIdx, Math.max(1, last))}`;
const subsystems = [...new Set(ws.components.map((c) => c.subsystem || "(none)"))].sort();
const currencies = [...new Set(ws.components.map((c) => c.currency.trim().toUpperCase()).filter(Boolean))].sort();
const summary: Cell[][] = [
  ["Summary (formulas recalculate on open)", null, null, null],
  ["Subsystem", "Cost (sum of line totals, all currencies)", "Mass (g)", "Power (W)"],
  ...subsystems.map((s): Cell[] => [s, { f: `=SUMIF(${range(1)},"${s}",${range(9)})` }, { f: `=SUMIF(${range(1)},"${s}",${range(11)})` }, { f: `=SUMIF(${range(1)},"${s}",${range(13)})` }]),
  ["Total", { f: `=SUM(${range(9)})` }, { f: `=SUM(${range(11)})` }, { f: `=SUM(${range(13)})` }],
  [null, null, null, null],
  ["Currency", "Cost", null, null],
  ...currencies.map((cur): Cell[] => [cur, { f: `=SUMIF(${range(7)},"${cur}",${range(9)})` }, null, null]),
  [null, null, null, null],
  ["Lines without a price", { f: `=COUNTBLANK(${range(6)})` }, null, null],
  ["Lines with an estimated (unverified) price", { f: `=COUNTIF(${range(8)},"estimated")` }, null, null],
  ["Lines without a mass", { f: `=COUNTBLANK(${range(10)})` }, null, null],
  [null, null, null, null],
  [seed ? "SEED DATA, NOT A SUBMISSION." : deliverableReady("components") ? "All BOM readiness checks pass." : "DRAFT: BOM readiness checks fail. Prices, part numbers and datasheets come only from dated supplier pages.", null, null, null],
  [`Generated ${today} from ${source}. Revision ${revision}.`, null, null, null],
];
write("03_BREEZE_Bill_of_Materials.xlsx", workbook([
  { name: "BOM", rows: bomRows, widths: [10, 14, 34, 18, 18, 9, 11, 9, 12, 11, 12, 12, 12, 12, 30, 30, 12, 24, 30] },
  { name: "Summary", rows: summary, widths: [44, 22, 14, 14], headerRows: 2 },
]));
write("Supporting_Evidence/Verification_Records/bom.csv", componentsCsv(ws));
const bomSummaryMd = [
  "## Totals from the records (computed by the exporter, for cross-checking the spreadsheet)",
  "",
  ...tot.byCurrency.map((c) => `- ${c.currency}: ${c.total.toFixed(2)} over ${c.lines} line(s), plus shipping ${c.shipping.toFixed(2)}`),
  `- Lines without a price: ${tot.missingPrice}; with an estimated (unverified) price: ${tot.estimatedPrice}`,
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
  const { html, headings } = mdToHtml(d.md);
  const ready = d.deliverable ? deliverableReady(d.deliverable) : r.ready;
  const status = seed ? "SEED DATA, NOT A SUBMISSION" : ready ? "READY FOR REVIEW" : `DRAFT, ${r.status.toUpperCase()}`;
  const toc = headings.filter((h) => h.level === 2 || (h.level === 3 && h.number)).map((h) => `<li class="l${h.level}"><a href="#${h.id}">${h.number ? `<span class="num">${h.number}</span> ` : ""}${h.text.replace(/[<>&]/g, "")}</a></li>`).join("");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${d.title}</title><style>
  @page { size: ${pageSize}; margin: 18mm 16mm 20mm; }
  :root { --ink: #111827; --navy: #0B1220; --steel: #9CA3AF; --ice: #0369a1; --rule: #d1d5db; }
  body { font: 10pt/1.45 "Segoe UI", Arial, sans-serif; color: var(--ink); }
  .cover { height: 245mm; display: flex; flex-direction: column; justify-content: space-between; page-break-after: always; border-left: 6px solid #38BDF8; padding-left: 12mm; }
  .cover svg { width: 70mm; height: auto; }
  .cover h1 { font-size: 26pt; margin: 0 0 4mm; color: var(--navy); }
  .cover .tag { color: #374151; font-size: 12pt; }
  .cover dl { display: grid; grid-template-columns: 38mm 1fr; gap: 2mm 6mm; font-size: 10pt; }
  .cover dt { color: #4b5563; } .cover dd { margin: 0; }
  .stamp { display: inline-block; border: 2px solid #b45309; color: #b45309; padding: 2mm 4mm; font-weight: 700; letter-spacing: .04em; }
  .toc { page-break-after: always; } .toc ol { list-style: none; padding: 0; } .toc li { margin: 1mm 0; } .toc .l3 { padding-left: 8mm; font-size: 9.5pt; }
  .toc a { color: var(--ink); text-decoration: none; }
  h2 { font-size: 14pt; color: var(--navy); border-bottom: 2px solid #38BDF8; padding-bottom: 1mm; margin-top: 8mm; break-after: avoid; }
  h3 { font-size: 11.5pt; color: var(--navy); margin-top: 5mm; break-after: avoid; } h4 { font-size: 10.5pt; }
  .num { color: var(--ice); font-variant-numeric: tabular-nums; margin-right: 1mm; }
  table { border-collapse: collapse; width: 100%; margin: 3mm 0; font-size: 8.5pt; page-break-inside: auto; }
  caption { caption-side: top; text-align: left; font-weight: 600; color: #374151; padding-bottom: 1mm; }
  th, td { border: 1px solid var(--rule); padding: 1.2mm 1.6mm; vertical-align: top; text-align: left; overflow-wrap: break-word; word-break: normal; hyphens: manual; }
  th { background: #f1f5f9; white-space: nowrap; } thead { display: table-header-group; } tr { break-inside: avoid; }
  caption, h2, h3 { break-after: avoid; } table { break-before: auto; }
  blockquote { margin: 2mm 0; padding: 1mm 4mm; border-left: 3px solid #b45309; background: #fffbeb; }
  blockquote p { margin: 1mm 0; }
  li.task { list-style: none; margin-left: -5mm; } li.task .box { display: inline-block; width: 5mm; font-weight: 700; }
  li.task.done .box { color: #15803d; } li.task.open .box { color: #b91c1c; }
  a { color: var(--ice); overflow-wrap: anywhere; } code { font-size: 9pt; }
  </style></head><body>
  <section class="cover"><div>${brand}</div>
  <div><h1>${d.title}</h1><p class="tag">${PRODUCT.name}<br>${PRODUCT.tagline}</p><p class="stamp">${status}</p></div>
  <dl><dt>Project lead</dt><dd>${PRODUCT.lead}</dd><dt>Team</dt><dd>${team || "(not set: pass --team)"}</dd><dt>Competition</dt><dd>ThermaLabs BREEZE Engineering Challenge</dd><dt>Design revision</dt><dd>Concept ${MODEL.revision} (conceptual, not validated)</dd><dt>Document revision</dt><dd>${revision}</dd><dt>Date</dt><dd>${today}</dd><dt>Source</dt><dd>${source}</dd></dl></section>
  <section class="toc"><h2 style="border:0">Contents</h2><ol>${toc}</ol></section>
  ${html}</body></html>`;
}
if (makePdf) {
  const { chromium } = await import("@playwright/test");
  const browser = await chromium.launch(process.env.PW_CHANNEL === "" || process.env.CI ? {} : { channel: process.env.PW_CHANNEL ?? "msedge" });
  const page = await browser.newPage();
  for (const d of docs) {
    await page.setContent(pageHtml(d), { waitUntil: "load" });
    const pdf = await page.pdf({
      format: pageSize, printBackground: true, displayHeaderFooter: true, margin: { top: "18mm", bottom: "20mm", left: "16mm", right: "16mm" },
      headerTemplate: "<span></span>",
      footerTemplate: `<div style="font:8px Arial;color:#4b5563;width:100%;padding:0 16mm;display:flex;justify-content:space-between"><span>${PRODUCT.name} · ${d.title} · Rev ${revision}</span><span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span></div>`,
    });
    write(d.file, pdf);
    docRevisions.push({ file: d.file, title: d.title, revision, status: d.deliverable && deliverableReady(d.deliverable) ? "ready for review" : `draft (${r.status})`, pages: (pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? []).length });
  }
  await browser.close();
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
