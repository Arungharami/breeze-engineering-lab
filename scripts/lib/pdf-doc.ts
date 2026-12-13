// Shared document layout for the PDF exporters (submission package and public portfolio):
// cover page, contents, numbered sections, tables and figures, print-friendly styling,
// rendered to PDF with Playwright (Edge locally, Chromium in CI).

import { mdToHtml, type MdOptions } from "./md-html.ts";

export interface DocSpec {
  title: string;
  /** Markdown body. The first h1 is skipped (the cover carries the title). */
  md: string;
  /** Lines under the title on the cover. */
  subtitle: string[];
  /** Status stamp on the cover, e.g. "DRAFT, BLOCKED". */
  stamp: string;
  /** Label/value rows on the cover. */
  coverRows: [string, string][];
}

const escText = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function docHtml(d: DocSpec, pageSize: string, brandSvg: string, opts: MdOptions = {}): string {
  const { html, headings } = mdToHtml(d.md, opts);
  const toc = headings.filter((h) => h.level === 2 || (h.level === 3 && h.number)).map((h) => `<li class="l${h.level}"><a href="#${h.id}">${h.number ? `<span class="num">${h.number}</span> ` : ""}${escText(h.text)}</a></li>`).join("");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${escText(d.title)}</title><style>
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
  caption, h2, h3 { break-after: avoid; } table { break-before: auto; } table.short { break-inside: avoid; }
  blockquote ul { margin: 1mm 0; padding-left: 5mm; }
  figure { margin: 4mm 0; break-inside: avoid; text-align: center; }
  figure img { max-width: 100%; max-height: 105mm; border: 1px solid var(--rule); }
  figcaption { font-size: 8.5pt; color: #374151; margin-top: 1.5mm; text-align: left; }
  blockquote { margin: 2mm 0; padding: 1mm 4mm; border-left: 3px solid #b45309; background: #fffbeb; }
  blockquote p { margin: 1mm 0; }
  li.task { list-style: none; margin-left: -5mm; } li.task .box { display: inline-block; width: 5mm; font-weight: 700; }
  li.task.done .box { color: #15803d; } li.task.open .box { color: #b91c1c; }
  a { color: var(--ice); overflow-wrap: anywhere; } code { font-size: 9pt; }
  </style></head><body>
  <section class="cover"><div>${brandSvg}</div>
  <div><h1>${escText(d.title)}</h1><p class="tag">${d.subtitle.map(escText).join("<br>")}</p><p class="stamp">${escText(d.stamp)}</p></div>
  <dl>${d.coverRows.map(([k, v]) => `<dt>${escText(k)}</dt><dd>${escText(v)}</dd>`).join("")}</dl></section>
  <section class="toc"><h2 style="border:0">Contents</h2><ol>${toc}</ol></section>
  ${html}</body></html>`;
}

/** Renders HTML documents to PDF with a "name · title · Rev" footer and "Page x of y". */
export async function renderPdfs(items: { html: string; footer: string }[], pageSize: "A4" | "Letter"): Promise<{ pdf: Buffer; pages: number }[]> {
  const { chromium } = await import("@playwright/test");
  const browser = await chromium.launch(process.env.PW_CHANNEL === "" || process.env.CI ? {} : { channel: process.env.PW_CHANNEL ?? "msedge" });
  const out: { pdf: Buffer; pages: number }[] = [];
  try {
    const page = await browser.newPage();
    for (const it of items) {
      await page.setContent(it.html, { waitUntil: "load" });
      const pdf = await page.pdf({
        format: pageSize, printBackground: true, displayHeaderFooter: true, margin: { top: "18mm", bottom: "20mm", left: "16mm", right: "16mm" },
        headerTemplate: "<span></span>",
        footerTemplate: `<div style="font:8px Arial;color:#4b5563;width:100%;padding:0 16mm;display:flex;justify-content:space-between"><span>${escText(it.footer)}</span><span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span></div>`,
      });
      out.push({ pdf, pages: (pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? []).length });
    }
  } finally {
    await browser.close();
  }
  return out;
}
