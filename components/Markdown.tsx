"use client";

import type { ReactNode } from "react";
import { SafeLink } from "./ui";

// Minimal Markdown renderer for the generated report: headings, paragraphs,
// lists, pipe tables, **bold**, _italic_, `code` and bare http(s) links.
// Builds React elements only (no raw HTML), so record text cannot inject markup.

const INLINE = /(\*\*[^*]+\*\*|_[^_\s][^_]*_|`[^`]+`|https?:\/\/[^\s)|]+)/g;

function inline(text: string, key = ""): ReactNode[] {
  return text.split(INLINE).filter((p) => p !== "").map((p, i) => {
    const k = `${key}-${i}`;
    if (p.startsWith("**") && p.endsWith("**") && p.length > 4) return <strong key={k}>{p.slice(2, -2)}</strong>;
    if (p.startsWith("_") && p.endsWith("_") && p.length > 2) return <em key={k}>{p.slice(1, -1)}</em>;
    if (p.startsWith("`") && p.endsWith("`")) return <code key={k}>{p.slice(1, -1)}</code>;
    if (/^https?:\/\//.test(p)) return <SafeLink key={k} href={p} />;
    return p;
  });
}

function cells(row: string): string[] {
  return row.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, "|"));
}

export function Markdown({ text }: { text: string }) {
  const lines = text.split(/\r?\n/);
  const out: ReactNode[] = [];
  let i = 0;
  let k = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    const h = /^(#{1,4})\s+(.*)$/.exec(line);
    if (h) {
      const level = h[1].length;
      const content = inline(h[2], `h${k}`);
      out.push(level === 1 ? <h1 key={k++}>{content}</h1> : level === 2 ? <h2 key={k++}>{content}</h2> : <h3 key={k++}>{content}</h3>);
      i++;
      continue;
    }
    if (line.trim().startsWith("|") && lines[i + 1]?.trim().startsWith("|") && /^\|\s*-/.test(lines[i + 1].trim())) {
      const head = cells(line);
      i += 2;
      const body: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) body.push(cells(lines[i++]));
      out.push(
        <div className="table-wrap" key={k++}>
          <table>
            <thead><tr>{head.map((c, j) => <th key={j} scope="col">{inline(c)}</th>)}</tr></thead>
            <tbody>{body.length === 0 ? <tr><td colSpan={head.length} className="empty">No records.</td></tr> : body.map((r, ri) => <tr key={ri}>{r.map((c, j) => <td key={j}>{inline(c, `t${ri}${j}`)}</td>)}</tr>)}</tbody>
          </table>
        </div>,
      );
      continue;
    }
    const ul = /^\s*[-*]\s+/;
    const ol = /^\s*\d+\.\s+/;
    if (ul.test(line) || ol.test(line)) {
      const ordered = ol.test(line);
      const re = ordered ? ol : ul;
      const items: string[] = [];
      while (i < lines.length && re.test(lines[i])) items.push(lines[i++].replace(re, ""));
      const lis = items.map((it, j) => <li key={j}>{inline(it, `l${j}`)}</li>);
      out.push(ordered ? <ol key={k++}>{lis}</ol> : <ul key={k++}>{lis}</ul>);
      continue;
    }
    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^#{1,4}\s/.test(lines[i]) && !lines[i].trim().startsWith("|") && !ul.test(lines[i]) && !ol.test(lines[i])) para.push(lines[i++]);
    out.push(<p key={k++}>{para.flatMap((p, j) => (j ? [<br key={`br${j}`} />, ...inline(p, `p${j}`)] : inline(p, `p${j}`)))}</p>);
  }
  return <>{out}</>;
}
