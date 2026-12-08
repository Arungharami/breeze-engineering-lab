import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { inflateRawSync } from "node:zlib";
import { mdToHtml } from "../scripts/lib/md-html.ts";
import { workbook } from "../scripts/lib/xlsx.ts";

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
