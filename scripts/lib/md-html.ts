// Minimal Markdown → HTML for the documents the submission exporter generates
// (headings, paragraphs, lists, task lists, tables, block quotes, bold, inline code, links).
// Not a general Markdown parser. Section, table and figure numbers are added here.

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function inline(s: string): string {
  let t = esc(s);
  t = t.replace(/`([^`]+)`/g, "<code>$1</code>");
  t = t.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  t = t.replace(/(^|[\s(])_([^_]+)_(?=[\s).,;:]|$)/g, "$1<em>$2</em>");
  t = t.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2">$1</a>');
  t = t.replace(/(^|[\s(])(https?:\/\/\S+)/g, (_m, pre: string, url: string) => {
    // Trim trailing punctuation, and a closing bracket only when it is unbalanced.
    let u = url;
    let tail = "";
    while (/[.,;:]$/.test(u) || (u.endsWith(")") && (u.match(/\(/g) ?? []).length < (u.match(/\)/g) ?? []).length)) { tail = u.slice(-1) + tail; u = u.slice(0, -1); }
    return `${pre}<a href="${u}">${u}</a>${tail}`;
  });
  return t;
}

export interface Heading { level: number; number: string; text: string; id: string }
export interface HtmlDoc { html: string; headings: Heading[]; tables: number }

/** Converts Markdown; numbers h2/h3 sections ("3", "3.2") and tables ("Table n"). The first h1 is skipped (cover page). */
export function mdToHtml(md: string): HtmlDoc {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const out: string[] = [];
  const headings: Heading[] = [];
  let h2 = 0, h3 = 0, tables = 0, firstH1 = true;
  const preNumbered = /^##\s+\d+\.\s/m.test(md);
  let cur = "";
  let i = 0;
  const para: string[] = [];
  const flush = () => { if (para.length) { out.push(`<p>${inline(para.join(" "))}</p>`); para.length = 0; } };
  while (i < lines.length) {
    const l = lines[i];
    const h = /^(#{1,4})\s+(.*)$/.exec(l);
    if (h) {
      flush();
      const level = h[1].length;
      if (level === 1) { if (firstH1) { firstH1 = false; i++; continue; } out.push(`<h2 class="part">${inline(h[2])}</h2>`); i++; continue; }
      let number = "";
      const own = /^(\d+(?:\.\d+)*)\.?\s+(.*)$/.exec(h[2]);
      if (own) h[2] = own[2];
      if (preNumbered) {
        // The source numbers its own sections ("4. Literature review"): use those numbers only.
        if (level === 2) { cur = own ? own[1] : ""; h3 = 0; number = cur; }
        else if (level === 3) { h3++; number = own ? own[1] : cur ? `${cur}.${h3}` : ""; }
      } else if (level === 2) { h2++; h3 = 0; number = `${h2}`; }
      else if (level === 3) { h3++; number = `${h2}.${h3}`; }
      const id = number ? `s-${number.replace(/\./g, "-")}` : `u-${headings.length}`;
      headings.push({ level, number, text: h[2], id });
      out.push(`<h${level} id="${id}">${number ? `<span class="num">${number}</span> ` : ""}${inline(h[2])}</h${level}>`);
      i++; continue;
    }
    if (/^\|.*\|\s*$/.test(l) && /^\|\s*:?-{3,}/.test(lines[i + 1] ?? "")) {
      flush();
      const row = (r: string) => r.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, "|"));
      const head = row(l);
      i += 2;
      const body: string[][] = [];
      while (i < lines.length && /^\|.*\|\s*$/.test(lines[i])) body.push(row(lines[i++]));
      tables++;
      out.push(`<table><caption>Table ${tables}</caption><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join("")}</tr></thead><tbody>${body.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`);
      continue;
    }
    if (/^>\s?/.test(l)) {
      flush();
      const q: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) q.push(lines[i++].replace(/^>\s?/, ""));
      out.push(`<blockquote>${q.map((x) => `<p>${inline(x)}</p>`).join("")}</blockquote>`);
      continue;
    }
    if (/^(\s*)(- |\d+\. )/.test(l)) {
      flush();
      const ordered = /^\s*\d+\. /.test(l);
      const items: string[] = [];
      while (i < lines.length && /^\s*(- |\d+\. )/.test(lines[i])) {
        const t = lines[i++].replace(/^\s*(- |\d+\. )/, "");
        const task = /^\[( |x)\]\s+(.*)$/.exec(t);
        items.push(task ? `<li class="task ${task[1] === "x" ? "done" : "open"}"><span class="box">${task[1] === "x" ? "✓" : "✗"}</span> ${inline(task[2])}</li>` : `<li>${inline(t)}</li>`);
      }
      out.push(ordered ? `<ol>${items.join("")}</ol>` : `<ul>${items.join("")}</ul>`);
      continue;
    }
    if (!l.trim()) { flush(); i++; continue; }
    para.push(l.trim());
    i++;
  }
  flush();
  return { html: out.join("\n"), headings, tables };
}
