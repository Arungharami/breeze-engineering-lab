import type { Workspace } from "./types.ts";

/** Weighted mean score: Σ(score × weight) / Σ(weight) over criteria that have a score and weight > 0. */
export function weightedScore(ws: Workspace, conceptId: string): { score: number | null; scored: number } {
  let num = 0;
  let den = 0;
  let scored = 0;
  for (const c of ws.criteria) {
    const v = ws.decision.scores[conceptId]?.[c.id];
    if (v == null || c.weight <= 0) continue;
    num += v * c.weight;
    den += c.weight;
    scored++;
  }
  return { score: den > 0 ? num / den : null, scored };
}
