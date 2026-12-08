// Assembles the BREEZE_Final_Submission folder from workspace records.
//
//   npm run export:submission -- [--workspace path/to/breeze-workspace.json] [--out dir]
//
// --workspace  a backup exported from the app's Data page. Without it the SEED workspace is
//              used and every file is stamped "SEED DATA, NOT A SUBMISSION".
// --out        output folder (default: BREEZE_Final_Submission, git-ignored).
//
// Nothing is uploaded or submitted. Documents are built only from records; a deliverable
// whose readiness checks fail is stamped DRAFT with the failing checks listed. The output may
// contain confidential brief data from your workspace: keep it out of the public repository.

import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { createSeedWorkspace } from "../lib/seed.ts";
import { parseWorkspaceText } from "../lib/storage.ts";
import { readiness, type Check } from "../lib/readiness.ts";
import { componentsCsv, diaryMarkdown, reportMarkdown, requirementsCsv, risksCsv, traceabilityCsv, libraryCsv } from "../lib/exports.ts";
import { componentTotals } from "../lib/calc.ts";
import { PRODUCT, MODEL } from "../lib/product.ts";
import type { Workspace } from "../lib/types.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name: string) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined; };

const wsPath = arg("--workspace");
const out = join(ROOT, arg("--out") ?? "BREEZE_Final_Submission");
if (!out.startsWith(ROOT) || out === ROOT) throw new Error("--out must be a folder inside the project (it is git-ignored).");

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
function header(title: string, deliverableId?: string): string {
  const d = deliverableId ? r.deliverables.find((x) => x.id === deliverableId) : undefined;
  const ready = d ? d.ready && r.status !== "blocked" : r.ready;
  return [
    `# ${title}`,
    "",
    `${PRODUCT.name} · concept ${MODEL.revision} · generated ${generated.slice(0, 10)} from ${source}`,
    "",
    seed ? "> **SEED DATA, NOT A SUBMISSION.** Generated from the demonstration workspace." : "",
    ready ? "" : `> **DRAFT: not ready.** Overall status: ${r.status}. ${d ? `${d.passed} of ${d.checks.length} checks for this deliverable pass.` : ""}`,
    "> Conceptual design. Calculations are first-order estimates; no prototype has been built or tested. No safety certification or standards compliance is claimed.",
    "",
    d ? `## Readiness checks\n\n${checks(d.checks)}\n` : "",
  ].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n");
}

/* 00 manifest written last (it lists every file). */

/* 01 Engineering design: the full report is the design document's source. */
write("01_Engineering_Design/01_Engineering_Design.md", `${header("Document 1: Complete Engineering Design", "design")}\n\n${reportMarkdown(ws, { includeSamples: false })}`);

/* 02 Mathematical validation */
const ref = JSON.parse(readFileSync(join(ROOT, "calculations/reference_cases.json"), "utf8")) as { note: string; cases: { id: string; fn: string; expected: Record<string, number>; derivation: string }[] };
const t = ws.thermal;
write("02_Mathematical_Validation/02_Mathematical_Validation.md", [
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
  ref.note,
  "",
  "| Case | Model | Expected values | Derivation |",
  "|---|---|---|---|",
  ...ref.cases.map((c) => `| ${c.id} | ${c.fn} | ${Object.entries(c.expected).map(([k, v]) => `${k} = ${Number(v.toPrecision(6))}`).join("; ")} | ${c.derivation} |`),
  "",
  "Both lib/calc.ts (tests/reference-cases.test.ts) and calculations/breeze_calcs.py (calculations/test_breeze_calcs.py) must reproduce every case. Check the latest CI run for the result; this file does not record a pass.",
  "",
  "## Independent recalculation by a reviewer",
  "",
  ...(ws.tests.filter((x) => x.kind === "calculation-validation").map((x) => `- ${x.id} ${x.title}: status ${x.status}${x.evidenceRef ? `, evidence ${x.evidenceRef}` : ", no evidence recorded"}`)),
  "",
].join("\n"));
copy(join(ROOT, "calculations/breeze_calcs.py"), "Supporting_Evidence/Mathematical_Models/breeze_calcs.py");
copy(join(ROOT, "calculations/reference_cases.json"), "Supporting_Evidence/Mathematical_Models/reference_cases.json");

/* 03 BOM */
const tot = componentTotals(ws.components);
write("03_Priced_Bill_of_Materials/03_Priced_BOM.csv", componentsCsv(ws));
write("03_Priced_Bill_of_Materials/03_Priced_BOM_summary.md", [
  header("Document 3: Priced Bill of Materials", "components"),
  "## Totals from the records",
  "",
  ...tot.byCurrency.map((c) => `- ${c.currency}: ${c.total.toFixed(2)} over ${c.lines} line(s), plus shipping ${c.shipping.toFixed(2)}`),
  `- Lines without a price: ${tot.missingPrice}; with an estimated (unverified) price: ${tot.estimatedPrice}`,
  `- Mass: ${(tot.massG / 1000).toFixed(3)} kg from priced lines; ${tot.massMissing} line(s) without a mass`,
  "",
  "Prices, part numbers and datasheets are entered only from verified supplier pages, with the date checked.",
  "",
].join("\n"));

/* 04 Construction plan */
write("04_Construction_Plan/04_Construction_Plan.md", [
  header("Document 4: Construction Plan", "construction"),
  "This is a proposed plan. No construction step has been carried out unless a diary entry says so.",
  "",
  ...(ws.submission.construction.length ? ws.submission.construction.map((s, i) => [
    `## Step ${i + 1}. ${s.step}`, "", s.description, "", `- Tools and parts: ${s.toolsAndParts || "not recorded"}`, `- Hazards and controls: ${s.hazards || "not recorded"}`, `- Inspection check: ${s.check || "not recorded"}`, "",
  ].join("\n")) : ["No construction steps recorded yet.", ""]),
  "## Proposed verification procedures",
  "",
  ...ws.tests.filter((x) => ["integration", "acceptance", "electrical-bench", "thermal-bench"].includes(x.kind)).map((x) => `- ${x.id} ${x.title} (${x.kind}, ${x.status}): ${x.procedure || "procedure not written"}`),
  "",
].join("\n"));

/* 05 Diary: real entries only */
write("05_Engineering_Design_Diary/05_Design_Diary.md", `${header("Document 5: Engineering Design Diary", "diary")}\n\n${diaryMarkdown(ws, false)}`);

/* Supporting evidence */
write("Supporting_Evidence/Safety_Analysis/risk-register.csv", risksCsv(ws));
write("Supporting_Evidence/Verification_Records/requirements.csv", requirementsCsv(ws));
write("Supporting_Evidence/Verification_Records/traceability.csv", traceabilityCsv(ws));
write("Supporting_Evidence/Component_Datasheets/component-library.csv", libraryCsv(ws));
write("Supporting_Evidence/Component_Datasheets/README.md", "Save each selected component's datasheet here as <MPN>.pdf, from the manufacturer's site. Do not commit datasheets whose licence forbids redistribution.\n");
write("Supporting_Evidence/Research_References/references.md", [
  "# Research references", "",
  ...ws.research.map((x) => `- ${x.authors || "Unknown"} (${x.published || "n.d."}). ${x.title}. ${x.doiOrUrl}. ${x.metadataVerified ? "Metadata verified" : "METADATA UNVERIFIED"}; status ${x.status}.`),
  "",
].join("\n"));
write("Supporting_Evidence/Technical_Drawings/README.md", "Download the front, rear and side SVG drawings from the 3D design studio (/studio, Drawings). They show concept C1 geometry: illustrative, not dimensioned for manufacture.\n");
const renderDir = join(ROOT, "public/renders");
const renders = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? renders(join(d, f)) : [join(d, f)]));
for (const f of renders(renderDir).filter((f) => /-1920\.webp$|manifest\.json$/.test(f))) copy(f, join("Supporting_Evidence/Product_Renders", relative(renderDir, f)));

/* 00 manifest */
const manifest = {
  product: PRODUCT.name, modelRevision: MODEL.revision, generatedAt: generated, source, seedData: seed,
  readiness: { status: r.status, passed: r.passed, total: r.total, blockers: r.blockers.map((b) => b.label) },
  note: "Engineering readiness only, derived from records. Nothing has been submitted. Check the organizer's required formats before submitting.",
  files,
};
write("00_Submission_Manifest/manifest.json", JSON.stringify(manifest, null, 2) + "\n");
write("00_Submission_Manifest/00_Submission_Manifest.md", [
  header("Submission manifest"),
  `Status: **${r.status}**. ${r.passed} of ${r.total} readiness checks pass.`,
  "",
  "## Permission gate",
  "",
  checks(r.permission),
  "",
  ...r.deliverables.flatMap((d) => [`## ${d.title}: ${d.ready ? "ready" : `${d.passed} of ${d.checks.length}`}`, "", checks(d.checks), ""]),
  "## Files",
  "",
  ...files.map((f) => `- ${f.path} (${f.bytes} bytes, sha256 ${f.sha256.slice(0, 16)}…)`),
  "",
].join("\n"));

console.log(`Wrote ${files.length + 2} files to ${relative(ROOT, out)} · status ${r.status} · ${r.passed}/${r.total} checks${seed ? " · SEED DATA" : ""}`);
