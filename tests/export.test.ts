import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { inflateRawSync } from "node:zlib";
import { mdToHtml } from "../scripts/lib/md-html.ts";
import { workbook } from "../scripts/lib/xlsx.ts";
import { createSeedWorkspace } from "../lib/seed.ts";
import { serializeWorkspace } from "../lib/storage.ts";

/** Reads a ZIP produced by workbook() back into { name: text }. */
function unzip(buf: Buffer): Record<string, string> {
  const out: Record<string, string> = {};
  let p = 0;
  while (buf.readUInt32LE(p) === 0x04034b50) {
    const size = buf.readUInt32LE(p + 18), nameLen = buf.readUInt16LE(p + 26), extra = buf.readUInt16LE(p + 28);
    const name = buf.subarray(p + 30, p + 30 + nameLen).toString();
    const data = buf.subarray(p + 30 + nameLen + extra, p + 30 + nameLen + extra + size);
    out[name] = inflateRawSync(data).toString("utf8");
    p += 30 + nameLen + extra + size;
  }
  return out;
}

test("markdown converter numbers sections and tables, keeps a source's own numbers", () => {
  const a = mdToHtml("# Title\n\n## Intro\n\n### Part\n\n| A | B |\n|---|---|\n| 1 | 2 |\n");
  assert.deepEqual(a.headings.map((h) => h.number), ["1", "1.1"]);
  assert.match(a.html, /<caption>Table 1<\/caption>/);
  assert.doesNotMatch(a.html, /Title/); // first h1 is the cover page
  const b = mdToHtml("# T\n\n## Checks\n\n## 1. Review\n\n### Sub\n\n## Appendix\n");
  assert.deepEqual(b.headings.map((h) => h.number), ["", "1", "1.1", ""]); // "u-0" must not collide with "s-1"
  assert.equal(new Set(b.headings.map((h) => h.id)).size, 4);
  const c = mdToHtml("# T\n\nSee https://doi.org/10.1/abc(1996)x. and (https://ex.org/a).\n- [x] done\n- [ ] open\n");
  assert.match(c.html, /href="https:\/\/doi.org\/10.1\/abc\(1996\)x"/);
  assert.match(c.html, /href="https:\/\/ex.org\/a"/);
  assert.match(c.html, /class="task done"/);
  assert.match(mdToHtml("# T\n\n<script>x</script>").html, /&lt;script&gt;/);
});

test("markdown converter numbers figures, captions tables and lists inside quotes", () => {
  const md = [
    "# T", "", "## A", "",
    "> **Note.** Read first.", "> - one", "> - two", "",
    "![Front <view>](/r.webp)", "",
    "Table: Results & notes", "| a | b |", "|---|---|", "| 1 | 2 |", "",
    "| c |", "|---|", "| 3 |", "",
  ].join("\n");
  const seen: string[] = [];
  const r = mdToHtml(md, { image: (src) => { seen.push(src); return "data:image/webp;base64,AA=="; } });
  assert.equal(r.figures, 1);
  assert.deepEqual(seen, ["/r.webp"]);
  assert.match(r.html, /<figcaption>Figure 1\. Front &lt;view&gt;<\/figcaption>/);
  assert.match(r.html, /<caption>Table 1\. Results &amp; notes<\/caption>/);
  assert.match(r.html, /<caption>Table 2<\/caption>/); // caption applies to one table only
  assert.match(r.html, /<blockquote><p><strong>Note\.<\/strong> Read first\.<\/p><ul><li>one<\/li><li>two<\/li><\/ul><\/blockquote>/);
  assert.throws(() => mdToHtml("![x](/missing.webp)", { image: () => { throw new Error("missing"); } }), /missing/);
});

test("xlsx writer produces a valid package with formulas and escaped text", () => {
  const files = unzip(workbook([{ name: "BOM", rows: [["Part", "Qty"], ["A & B <c>", 2], [null, { f: "=SUM(B2:B2)" }]] }]));
  for (const n of ["[Content_Types].xml", "xl/workbook.xml", "xl/worksheets/sheet1.xml", "xl/styles.xml"]) assert.ok(files[n], n);
  const s = files["xl/worksheets/sheet1.xml"];
  assert.match(s, /A &amp; B &lt;c&gt;/);
  assert.match(s, /<f>SUM\(B2:B2\)<\/f>/);
  assert.match(files["xl/workbook.xml"], /fullCalcOnLoad="1"/);
});

test("submission export writes the package from seed data, stamped and blocked", () => {
  const out = "BREEZE_Final_Submission_test";
  rmSync(out, { recursive: true, force: true });
  execFileSync(process.execPath, ["scripts/export-submission.ts", "--out", out, "--no-pdf"], { stdio: "pipe" });
  try {
    const manifest = JSON.parse(readFileSync(`${out}/00_Submission_Manifest/manifest.json`, "utf8"));
    assert.equal(manifest.seedData, true);
    assert.equal(manifest.readiness.status, "blocked");
    assert.ok(existsSync(`${out}/03_BREEZE_Bill_of_Materials.xlsx`));
    for (const f of ["requirements-coverage.md", "confidentiality-review.md", "final-checklist.md"]) assert.ok(existsSync(`${out}/00_Submission_Manifest/${f}`), f);
    const diary = readFileSync(`${out}/00_Submission_Manifest/sources/05_BREEZE_Design_Diary.md`, "utf8");
    assert.doesNotMatch(diary, /SOFTWARE PLATFORM|SAMPLE ENTRY/); // only engineering entries
    assert.match(diary, /SEED DATA, NOT A SUBMISSION/);
    for (const f of manifest.files) assert.match(f.sha256, /^[0-9a-f]{64}$/);
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

// Regression: a subsystem name containing a double quote used to be pasted into a SUMIF
// criterion, producing a workbook Microsoft Excel refused to open. Mixed currencies were
// also added together. Expected values below are hand-derived (see
// docs/engineering/bom-spreadsheet-verification.md), and the same workbook was recalculated in Excel.
test("BOM workbook keeps currencies apart and never embeds names in formulas", () => {
  const ws = createSeedWorkspace("2026-12-09T00:00:00.000Z");
  const base = { ...ws.components[0], mpn: "", shippingCost: null, unitMassG: null, unitPowerW: null, priceStatus: "quoted" as const, subsystem: "Thermal", currency: "USD" };
  ws.components = [
    { ...base, id: "T1", quantity: 2, unitPrice: 10.5, unitMassG: 50 },
    { ...base, id: "T3", quantity: 0, unitPrice: 99, currency: "EUR" },
    { ...base, id: "T4", quantity: -1, unitPrice: 5 },
    { ...base, id: "T5", quantity: 3, unitPrice: 2.25, currency: " usd ", shippingCost: 4 },
    { ...base, id: "T8", quantity: 1, unitPrice: 3, subsystem: 'Thermal "A"*' },
  ];
  const dir = mkdtempSync(join(tmpdir(), "breeze-bom-"));
  const out = "BREEZE_Final_Submission_test_bom";
  rmSync(out, { recursive: true, force: true });
  try {
    writeFileSync(join(dir, "ws.json"), serializeWorkspace(ws));
    execFileSync(process.execPath, ["scripts/export-submission.ts", "--workspace", join(dir, "ws.json"), "--out", out, "--no-pdf"], { stdio: "pipe" });
    const files = unzip(readFileSync(`${out}/03_BREEZE_Bill_of_Materials.xlsx`));
    const summary = files["xl/worksheets/sheet2.xml"];
    const formulas = [...summary.matchAll(/<f>([^<]*)<\/f>/g)].map((m) => m[1]);
    assert.ok(formulas.length > 0);
    for (const f of formulas) assert.doesNotMatch(f, /Thermal|USD|EUR/, f); // labels are cell references
    assert.ok(!formulas.some((f) => /^SUM\(BOM!\$J/.test(f)), "no cross-currency cost total");
    assert.match(summary, /Thermal &quot;A&quot;\*/); // the name is kept as a label cell
    const md = readFileSync(`${out}/00_Submission_Manifest/sources/03_BREEZE_Bill_of_Materials_summary.md`, "utf8");
    assert.match(md, /EUR: 0\.00 over 1 line/); // zero quantity is a priced line worth 0
    assert.match(md, /USD: 30\.75 over 3 line\(s\), plus shipping 4\.00/); // 21 + 6.75 + 3; T4 excluded
  } finally {
    rmSync(out, { recursive: true, force: true });
    rmSync(dir, { recursive: true, force: true });
  }
});
