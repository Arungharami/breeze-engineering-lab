// Global search index for the command palette.
import type { Workspace } from "./types.ts";

export interface SearchItem { kind: string; title: string; detail: string; href: string }

export function buildIndex(ws: Workspace): SearchItem[] {
  const out: SearchItem[] = [];
  const push = (kind: string, title: string, detail: string, href: string) => title && out.push({ kind, title, detail, href });
  ws.requirements.forEach((r) => push("Requirement", `${r.reqId} ${r.requirement}`, r.target, "/requirements"));
  ws.research.forEach((r) => push("Research", r.title, `${r.authors} · ${r.topic}`, "/research"));
  ws.concepts.forEach((c) => push("Concept", c.name, c.principle, "/concepts"));
  ws.library.forEach((p) => push("Part", p.name, `${p.manufacturer} ${p.mpn}`, "/library"));
  ws.components.forEach((c) => push("BOM line", c.part, c.subsystem, "/components"));
  ws.risks.forEach((r) => push("Risk", `${r.riskId} ${r.hazard}`, r.failureMode, "/risk"));
  ws.tests.forEach((t) => push("Test", `${t.testId} ${t.title}`, t.kind, "/verification"));
  ws.tasks.forEach((t) => push("Task", t.title, t.stage, "/board"));
  ws.diary.forEach((d) => push("Diary", `${d.date} ${d.title}`, d.question, "/diary"));
  ws.questions.forEach((q) => push("Question", q.question, q.area, "/mission"));
  ws.subsystems.forEach((s) => push("Subsystem", s.name, s.role, "/architecture"));
  ws.scenarios.forEach((s) => push("Scenario", s.name, s.mode, "/twin"));
  return out;
}

export function searchItems(items: SearchItem[], query: string, limit = 30): SearchItem[] {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  return items
    .map((i) => {
      const hay = `${i.title} ${i.detail} ${i.kind}`.toLowerCase();
      if (!terms.every((t) => hay.includes(t))) return null;
      const score = terms.reduce((s, t) => s + (i.title.toLowerCase().includes(t) ? 2 : 1), 0);
      return { i, score };
    })
    .filter((x): x is { i: SearchItem; score: number } => x !== null)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.i);
}
