// Builds the PUBLIC engineering portfolio (Package A) from docs/portfolio/*.md:
//   npm run export:portfolio -- [--team "Team"] [--institution "Name"] [--out dir] [--page-size A4|Letter]
//                               [--unit N --py N --e2e N --qa-date YYYY-MM-DD]
// Public information only: no workspace data, no brief, no agreement text. Team and institution
// are cover-page inputs and are never stored in the repository. Output is git-ignored.

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { PRODUCT } from "../lib/product.ts";
import { docHtml, renderPdfs } from "./lib/pdf-doc.ts";

const ROOT = resolve(import.meta.dirname, "..");
const argv = process.argv.slice(2);
const arg = (name: string) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };
const outDir = resolve(ROOT, arg("--out") ?? "BREEZE_Public_Portfolio");
if (relative(ROOT, outDir).startsWith("..")) throw new Error("--out must be inside the project folder (it is git-ignored there).");
const pageSize = (arg("--page-size") ?? "A4") as "A4" | "Letter";
const team = arg("--team") ?? "";
const institution = arg("--institution") ?? "";
const today = new Date().toISOString().slice(0, 10);
const qa = { UNIT: arg("--unit"), PY: arg("--py"), E2E: arg("--e2e"), QA_DATE: arg("--qa-date") };

const SRC = join(ROOT, "docs/portfolio");
const disclosures = readFileSync(join(SRC, "_disclosures.md"), "utf8").trim();
const fill = (md: string) => md
  .replace(/\{\{DISCLOSURES\}\}/g, disclosures)
  .replace(/\{\{RELEASE\}\}/g, PRODUCT.release)
  .replace(/\{\{(UNIT|PY|E2E|QA_DATE)\}\}/g, (_m, k: keyof typeof qa) => qa[k] ?? "see docs/test-report.md");

/** Embeds a render from public/ as a data URI; a missing image is an error, never a placeholder. */
const image = (src: string) => {
  const p = join(ROOT, "public", src.replace(/^\//, ""));
  if (!existsSync(p)) throw new Error(`Figure image not found: ${src}`);
  const type = p.endsWith(".webp") ? "image/webp" : p.endsWith(".png") ? "image/png" : "image/jpeg";
  return `data:${type};base64,${readFileSync(p).toString("base64")}`;
};

const DOCS = [
  { src: "01-project-overview.md", file: "01_Project_Overview.pdf", title: "Project Overview" },
  { src: "02-concept-visualization.md", file: "02_Concept_Visualization.pdf", title: "Concept Visualization" },
  { src: "03-software-and-engineering-capabilities.md", file: "03_Software_and_Engineering_Capabilities.pdf", title: "Software and Engineering Capabilities" },
  { src: "04-research-and-verification-methodology.md", file: "04_Research_and_Verification_Methodology.pdf", title: "Research and Verification Methodology" },
  { src: "05-project-links.md", file: "05_Project_Links.pdf", title: "Project Links" },
];
const brand = readFileSync(join(ROOT, "public/brand/breeze-wordmark.svg"), "utf8");
const coverRows: [string, string][] = [
  ["Project lead", PRODUCT.lead],
  ["Team", team || "(not set: pass --team)"],
  ...(institution ? [["Institution", institution] as [string, string]] : []),
  ["Status", "Conceptual. Not a competition submission"],
  ["Software release", PRODUCT.release],
  ["Design baseline", "Concept C1 (illustrative, not selected)"],
  ["Date", today],
];
const html = DOCS.map((d) => docHtml({
  title: d.title, md: fill(readFileSync(join(SRC, d.src), "utf8")), subtitle: [PRODUCT.name, PRODUCT.tagline],
  stamp: "PUBLIC PORTFOLIO · CONCEPTUAL", coverRows,
}, pageSize, brand, { image }));

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
const rendered = await renderPdfs(DOCS.map((d, i) => ({ html: html[i], footer: `${PRODUCT.name} · ${d.title} · Public portfolio ${today}` })), pageSize);
const sha = (b: Buffer) => createHash("sha256").update(b).digest("hex");
const rows = DOCS.map((d, i) => { writeFileSync(join(outDir, d.file), rendered[i].pdf); return `| ${d.file} | ${d.title} | ${rendered[i].pages} | \`${sha(rendered[i].pdf)}\` |`; });

writeFileSync(join(outDir, "README.md"), [
  `# ${PRODUCT.name}: public engineering portfolio`,
  "",
  `Generated ${today} from \`docs/portfolio/\` (software release ${PRODUCT.release}) with \`npm run export:portfolio\`. ${pageSize} pages.`,
  "",
  disclosures,
  "",
  "## Contents",
  "",
  "| File | Title | Pages | SHA-256 |",
  "|---|---|---|---|",
  ...rows,
  "",
  "## Links",
  "",
  "- Live platform: https://breeze-engineering-lab.vercel.app/",
  "- Source code: https://github.com/Arungharami/breeze-engineering-lab",
  "",
  "This folder holds only public information. It is not the private competition submission (Package B), which is produced separately with `npm run export:submission` and must never be published.",
  "",
].join("\n"));
console.log(`Wrote ${readdirSync(outDir).length} files to ${relative(ROOT, outDir)} (${rendered.map((r) => r.pages).join(", ")} pages)`);
