// Submission readiness, derived only from workspace records.
// A deliverable is ready only when every check passes. Sample, illustrative
// or placeholder content never counts as evidence.

import type { DeliverableId, Workspace } from "./types.ts";
import { componentTotals, isIllustrativeExample, rpn } from "./calc.ts";

export interface Check { label: string; ok: boolean; href: string; detail?: string }
export interface DeliverableReadiness { id: DeliverableId; title: string; checks: Check[]; passed: number; ready: boolean }
/**
 * blocked     - a permission check fails: only general preparation is allowed, no competition-specific design work
 * in-progress - permission is in place, some engineering checks still fail
 * ready       - every check passes
 * This is ENGINEERING readiness, derived from records. Software readiness (type check, tests, build,
 * accessibility) is reported by CI on each pull request and never counts toward it.
 */
export type ReadinessStatus = "blocked" | "in-progress" | "ready";
export interface Readiness { permission: Check[]; deliverables: DeliverableReadiness[]; ready: boolean; passed: number; total: number; status: ReadinessStatus; blockers: Check[] }

const PLACEHOLDER = /pending official brief|illustrative|placeholder|sample|to select|tbd|todo/i;

/** A source counts only if it is written and is not a placeholder. */
export function isSourced(text: string): boolean {
  const t = text.trim();
  return t.length >= 8 && !PLACEHOLDER.test(t);
}

function d(id: DeliverableId, title: string, checks: Check[]): DeliverableReadiness {
  const passed = checks.filter((c) => c.ok).length;
  return { id, title, checks, passed, ready: passed === checks.length };
}

export function readiness(ws: Workspace): Readiness {
  // Only genuine engineering entries count: samples and software-platform entries never do.
  const real = ws.diary.filter((e) => !e.sample && e.activity === "engineering");
  const officialReqs = ws.requirements.filter((r) => r.kind === "official");
  const bom = componentTotals(ws.components);
  const t = ws.thermal;

  const permission: Check[] = [
    { label: "Selected for the competition", ok: ws.competition.applicationStatus === "selected", href: "/competition" },
    { label: "Entry agreement and NDA signed", ok: ws.competition.agreementStatus === "signed" && ws.competition.ndaStatus === "signed", href: "/competition" },
    { label: "Official technical brief received", ok: ws.competition.briefStatus === "received", href: "/competition" },
    { label: "Permitted scope of AI assistance confirmed", ok: ws.competition.aiScopeStatus === "permitted", href: "/competition", detail: "Confirmed with the organizer or the agreement. \"Restricted\" also blocks AI-assisted design work." },
    { label: "IP ownership and publication terms reviewed", ok: ws.competition.ipTermsStatus === "reviewed", href: "/competition", detail: "Decides what may appear in this public repository" },
    { label: "Submission method and file formats confirmed", ok: ws.competition.submissionMethodStatus === "confirmed", href: "/competition" },
  ];

  const deliverables: DeliverableReadiness[] = [
    d("design", "Engineering design", [
      { label: "Executive summary written", ok: ws.submission.executiveSummary.trim().length >= 80, href: "/submission#summary", detail: "At least a full paragraph" },
      { label: "Design summary written", ok: ws.submission.designSummary.trim().length >= 80, href: "/submission#summary" },
      { label: "Cooling architecture selected with rationale", ok: !!ws.decision.selectedConceptId && ws.decision.rationale.trim().length >= 40, href: "/concepts" },
      { label: "No requirement still waiting for the brief", ok: ws.requirements.length > 0 && ws.requirements.every((r) => r.status !== "pending-brief"), href: "/requirements" },
      { label: "Every subsystem reviewed (none left at proposed)", ok: ws.subsystems.length > 0 && ws.subsystems.every((s) => s.status !== "proposed"), href: "/architecture" },
      { label: "Every risk rated and mitigated", ok: ws.risks.length > 0 && ws.risks.every((r) => rpn(r.severity, r.occurrence, r.detection) !== null && r.mitigation.trim().length > 0), href: "/risk" },
      { label: "Limitations stated", ok: ws.submission.limitations.trim().length >= 40, href: "/submission#limitations" },
    ]),
    d("calculations", "Mathematical calculations", [
      { label: "Cooling demand inputs cite a source", ok: isSourced(t.balance.source), href: "/thermal" },
      { label: "Cooling-concept calculation cites a source", ok: [t.storage.source, t.liquid.source, t.tec.source, t.evaporation.source, t.convection.source].some(isSourced) && isSourced(t.rejection.source), href: "/thermal", detail: "Storage, transport, thermoelectric or evaporation, plus heat rejection" },
      { label: "Power budget uses sourced values, not the worked example", ok: !isIllustrativeExample(ws.power) && isSourced(ws.power.batterySource), href: "/power" },
      { label: "Every official requirement linked to a calculation", ok: officialReqs.length > 0 && officialReqs.every((r) => r.calculationRef.trim().length > 0), href: "/requirements" },
      { label: "Independent recalculation recorded as passed", ok: ws.tests.some((x) => x.kind === "calculation-validation" && x.status === "passed" && x.evidenceRef.trim().length > 0 && x.requirementIds.some((id) => officialReqs.some((r) => r.id === id || r.reqId === id))), href: "/verification", detail: "A passed calculation check linked to an official requirement" },
    ]),
    d("components", "Priced bill of materials", [
      { label: "BOM has lines", ok: ws.components.length > 0, href: "/components" },
      { label: "Every line has a listed or quoted price", ok: ws.components.length > 0 && ws.components.every((c) => c.unitPrice != null && (c.priceStatus === "listed" || c.priceStatus === "quoted")), href: "/components", detail: bom.missingPrice ? `${bom.missingPrice} line(s) without a price` : undefined },
      { label: "Every line has manufacturer, part number and datasheet", ok: ws.components.length > 0 && ws.components.every((c) => c.manufacturer.trim() && c.mpn.trim() && c.datasheetUrl.trim() && !PLACEHOLDER.test(c.part)), href: "/components" },
      { label: "Every price is dated", ok: ws.components.length > 0 && ws.components.every((c) => /^\d{4}-\d{2}-\d{2}$/.test(c.sourceDate)), href: "/components" },
      { label: "Every line has a mass", ok: ws.components.length > 0 && ws.components.every((c) => c.unitMassG != null), href: "/components" },
    ]),
    d("construction", "Construction plan", [
      { label: "Construction steps recorded", ok: ws.submission.construction.length > 0, href: "/submission#construction" },
      { label: "Every step lists tools, hazards and an inspection check", ok: ws.submission.construction.length > 0 && ws.submission.construction.every((s) => s.toolsAndParts.trim() && s.hazards.trim() && s.check.trim()), href: "/submission#construction" },
      { label: "Proposed verification procedures written", ok: ws.tests.some((x) => ["integration", "acceptance", "electrical-bench", "thermal-bench"].includes(x.kind) && x.procedure.trim().length >= 40), href: "/verification" },
    ]),
    d("diary", "Engineering design diary", [
      { label: "At least three real dated entries", ok: real.filter((e) => /^\d{4}-\d{2}-\d{2}$/.test(e.date)).length >= 3, href: "/diary", detail: `${real.length} real engineering entr${real.length === 1 ? "y" : "ies"}; software-platform entries do not count` },
      { label: "Entries record alternatives and decisions", ok: real.some((e) => e.alternatives.trim() && e.decision.trim()), href: "/diary" },
      { label: "Entries record calculations or evidence", ok: real.some((e) => e.calculations.trim() || e.evidence.trim()), href: "/diary" },
      { label: "No sample entries left", ok: ws.diary.every((e) => !e.sample), href: "/diary" },
    ]),
  ];

  const all = [...permission, ...deliverables.flatMap((x) => x.checks)];
  const passed = all.filter((c) => c.ok).length;
  const blockers = permission.filter((c) => !c.ok);
  const ready = passed === all.length;
  return { permission, deliverables, ready, passed, total: all.length, status: blockers.length ? "blocked" : ready ? "ready" : "in-progress", blockers };
}
