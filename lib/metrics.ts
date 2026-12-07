// Mission Control metrics. Every figure is derived from workspace records;
// formulas are shown next to the numbers in the UI.

import { progress, rpn } from "./calc.ts";
import { EVIDENCE_LEVEL, RESEARCH_TOPICS, type Task, type Workspace } from "./types.ts";

const PRIORITY_RANK = { critical: 0, high: 1, medium: 2, low: 3 } as const;
const STRONG = new Set(["calculated", "simulated", "bench-tested", "validated"]);

export function blockedBy(task: Task, tasks: Task[]): Task[] {
  return task.dependsOn.map((id) => tasks.find((t) => t.id === id)).filter((t): t is Task => !!t && t.stage !== "completed");
}

export function metrics(ws: Workspace) {
  const reqs = ws.requirements;
  const traced = reqs.filter((r) => r.testIds.length > 0 || r.plannedCheck.trim()).length;
  const strongEvidence = reqs.filter((r) => STRONG.has(r.evidenceLevel)).length;
  const verified = reqs.filter((r) => r.status === "verified").length;
  const evidence = EVIDENCE_LEVEL.map((e) => ({ level: e, count: reqs.filter((r) => r.evidenceLevel === e).length }));
  const gatesPassed = ws.gates.filter((g) => g.status === "passed").length;
  const rated = ws.risks.filter((r) => rpn(r.severity, r.occurrence, r.detection) !== null);
  const openCritical = ws.risks.filter((r) => r.status === "open" && (r.severity ?? 0) >= 9).length;
  const maxRpn = rated.reduce((m, r) => Math.max(m, rpn(r.severity, r.occurrence, r.detection) ?? 0), 0);
  const tests = { total: ws.tests.length, passed: ws.tests.filter((t) => t.status === "passed").length, failed: ws.tests.filter((t) => t.status === "failed").length };
  const topicsCovered = RESEARCH_TOPICS.filter((t) => ws.research.some((r) => r.topic === t)).length;

  const pendingDecisions: string[] = [];
  if (!ws.decision.selectedConceptId) pendingDecisions.push("Select a cooling architecture (Concept studio)");
  for (const g of ws.gates.filter((g) => g.status !== "passed")) pendingDecisions.push(`${g.name}: ${g.status === "iterate" ? "iterate" : g.status === "failed" ? "failed, rework needed" : "pending"}`);

  const open = ws.tasks.filter((t) => t.stage !== "completed");
  const ready = open.filter((t) => blockedBy(t, ws.tasks).length === 0)
    .sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || (a.due || "9999").localeCompare(b.due || "9999"));
  const actions: { text: string; href: string }[] = [];
  if (ws.competition.briefStatus === "received" && reqs.some((r) => r.status === "pending-brief")) actions.push({ text: "Enter official targets from the brief (kept in this browser only)", href: "/requirements" });
  const unrated = ws.risks.length - rated.length;
  if (unrated) actions.push({ text: `Rate ${unrated} unrated risk${unrated === 1 ? "" : "s"} in the FMEA`, href: "/risk" });
  if (topicsCovered < RESEARCH_TOPICS.length) actions.push({ text: `Add sources for ${RESEARCH_TOPICS.length - topicsCovered} research topics with no records`, href: "/research" });
  const untraced = reqs.length - traced;
  if (untraced) actions.push({ text: `Link ${untraced} requirement${untraced === 1 ? "" : "s"} to a check or test`, href: "/verification" });
  for (const t of ready.slice(0, 4)) actions.push({ text: `${t.title} (${t.priority})`, href: "/board" });

  return {
    progress: progress(ws.tasks),
    requirements: { total: reqs.length, traced, strongEvidence, verified, pendingBrief: reqs.filter((r) => r.status === "pending-brief").length },
    evidence,
    readiness: { gatesPassed, gates: ws.gates.length, percent: ws.gates.length ? Math.round((gatesPassed / ws.gates.length) * 100) : 0 },
    risk: { total: ws.risks.length, rated: rated.length, openCritical, maxRpn },
    tests,
    research: { records: ws.research.length, topicsCovered, topics: RESEARCH_TOPICS.length },
    pendingDecisions,
    blocked: open.filter((t) => blockedBy(t, ws.tasks).length > 0).length,
    actions: actions.slice(0, 8),
  };
}
