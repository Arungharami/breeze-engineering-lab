// Public/confidential separation. Fields that may hold confidential brief
// content are cleared in a "public-safe" export. Everything else is kept.

import type { Workspace } from "./types.ts";
import { PENDING } from "./seed.ts";

export const REDACTED = "[REDACTED: confidential, not included in public export]";

/** Fields that may contain confidential competition content, for the privacy notice. */
export const CONFIDENTIAL_FIELDS = [
  "Official requirements: target, units, conditions, source and notes",
  "Competition notes and eligibility notes",
  "Diary evidence fields",
  "Gate evidence",
] as const;

export function redactForPublic(ws: Workspace): Workspace {
  const hasValue = (s: string) => s.trim() !== "" && s !== PENDING;
  return {
    ...ws,
    competition: { ...ws.competition, notes: ws.competition.notes ? REDACTED : "", eligibilityNotes: ws.competition.eligibilityNotes ? REDACTED : "" },
    requirements: ws.requirements.map((r) =>
      r.kind !== "official"
        ? r
        : {
            ...r,
            target: hasValue(r.target) ? REDACTED : r.target,
            units: r.units ? REDACTED : "",
            conditions: r.conditions ? REDACTED : "",
            source: r.source ? REDACTED : "",
            notes: r.notes ? REDACTED : "",
          },
    ),
    diary: ws.diary.map((d) => ({ ...d, evidence: d.evidence ? REDACTED : "" })),
    gates: ws.gates.map((g) => ({ ...g, evidence: g.evidence ? REDACTED : "" })),
  };
}
