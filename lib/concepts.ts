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

/** Concept with the highest weighted score, or null if none is scored or the top score is tied. */
export function leader(ws: Workspace): string | null {
  const s = ws.concepts.map((c) => ({ id: c.id, v: weightedScore(ws, c.id).score })).filter((x) => x.v != null) as { id: string; v: number }[];
  if (!s.length) return null;
  s.sort((a, b) => b.v - a.v);
  return s.length > 1 && Math.abs(s[0].v - s[1].v) < 1e-9 ? null : s[0].id;
}

export interface WeightSensitivityRow { criterionId: string; name: string; weight: number; lowLeader: string | null; highLeader: string | null; zeroLeader: string | null; changesLeader: boolean }

/**
 * Decision robustness: each criterion weight is scaled by (1 − fraction), (1 + fraction) and set to 0, one at a time.
 * A row where the leading concept changes marks a weight the decision depends on. Ties count as "no leader".
 */
export function weightSensitivity(ws: Workspace, fraction = 0.5): { baseLeader: string | null; rows: WeightSensitivityRow[] } {
  const baseLeader = leader(ws);
  const withWeight = (id: string, w: number): Workspace => ({ ...ws, criteria: ws.criteria.map((c) => (c.id === id ? { ...c, weight: w } : c)) });
  const rows = ws.criteria.map((c) => {
    const lowLeader = leader(withWeight(c.id, c.weight * (1 - fraction)));
    const highLeader = leader(withWeight(c.id, c.weight * (1 + fraction)));
    const zeroLeader = leader(withWeight(c.id, 0));
    return { criterionId: c.id, name: c.name, weight: c.weight, lowLeader, highLeader, zeroLeader, changesLeader: [lowLeader, highLeader, zeroLeader].some((l) => l !== baseLeader) };
  });
  return { baseLeader, rows };
}
