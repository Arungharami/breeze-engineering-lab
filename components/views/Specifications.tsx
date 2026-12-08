"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useWorkspace } from "../WorkspaceProvider";
import { PageHeader, Badge } from "../ui";
import { MODEL, PRODUCT, SENSORS } from "@/lib/product";
import { componentTotals, isIllustrativeExample, powerBudget } from "@/lib/calc";
import { isSourced, readiness } from "@/lib/readiness";
import { CONTROL_STATES, type Requirement } from "@/lib/types";

export const PENDING_REQ = "Pending official requirements";
export const NOT_VALIDATED = "Not yet validated";

type Tone = "warn" | "muted" | "info" | "neutral" | "good";
interface Row { field: string; target: ReactNode; value: ReactNode; status: string; tone: Tone; source: ReactNode }

function fmt(n: number, d = 2) {
  return Number.isFinite(n) ? n.toFixed(d).replace(/\.?0+$/, "") : "-";
}

function requirementTarget(r: Requirement | undefined): ReactNode {
  if (!r || r.status === "pending-brief" || !r.target.trim() || /pending/i.test(r.target)) return <span className="spec-pending">{PENDING_REQ}</span>;
  return <>{r.target} {r.units} <span className="muted small">({r.reqId}, {r.kind === "official" ? "official" : "proposed"} target)</span></>;
}

export function Specifications() {
  const { ws } = useWorkspace();
  const req = (id: string) => ws.requirements.find((r) => r.reqId === id);
  const ambient = ws.requirements.find((r) => r.kind === "official" && /ambient|environment|operating condition/i.test(r.requirement));
  const illustrative = isIllustrativeExample(ws.power) || !isSourced(ws.power.batterySource);
  const pb = powerBudget(ws.power, ws.powerComponents);
  const bom = componentTotals(ws.components);
  const massKnown = ws.components.length > 0 && bom.massMissing === 0;
  const concept = ws.concepts.find((c) => c.id === ws.decision.selectedConceptId);
  const r = readiness(ws);
  const nv = <span className="spec-pending">{NOT_VALIDATED}</span>;

  const rows: Row[] = [
    { field: "Product revision", target: "-", value: <>Concept model {MODEL.revision}; software {PRODUCT.release}</>, status: "Conceptual", tone: "warn", source: <Link href="/studio">3D studio</Link> },
    { field: "Cooling architecture", target: "Any method allowed (public rules)", value: concept ? concept.name : <span className="spec-pending">Not selected. {PENDING_REQ}</span>, status: concept ? "Selected, not validated" : "Open", tone: concept ? "info" : "warn", source: <Link href="/concepts">Concept studio</Link> },
    { field: "Ambient operating conditions", target: requirementTarget(ambient), value: nv, status: ambient && ambient.status !== "pending-brief" ? "Target set" : "Pending", tone: "warn", source: <Link href="/requirements">Requirements</Link> },
    { field: "Cooling capacity", target: requirementTarget(req("OFF-01")), value: nv, status: "No sourced calculation or test", tone: "warn", source: <Link href="/thermal">Thermal lab</Link> },
    { field: "Battery capacity", target: requirementTarget(req("OFF-03")), value: illustrative ? <span className="spec-pending">{NOT_VALIDATED} (worked example only)</span> : <>{fmt(ws.power.batteryWh ?? NaN)} Wh <span className="muted small">(input, not measured)</span></>, status: illustrative ? "Illustrative input" : "Calculated input", tone: illustrative ? "warn" : "info", source: <Link href="/power">Electrical lab</Link> },
    { field: "Electrical consumption", target: requirementTarget(req("OFF-03")), value: !illustrative && pb.result.ok ? <>{fmt(pb.result.value.averageLoadW)} W average <span className="muted small">(calculated)</span></> : nv, status: !illustrative && pb.result.ok ? "Calculated" : "Not established", tone: !illustrative && pb.result.ok ? "info" : "warn", source: <Link href="/power">Electrical lab</Link> },
    { field: "Expected operating duration", target: requirementTarget(req("OFF-02")), value: !illustrative && pb.result.ok ? <>{fmt(pb.result.value.runtimeH)} h <span className="muted small">(calculated estimate)</span></> : nv, status: !illustrative && pb.result.ok ? "Calculated" : "Not established", tone: !illustrative && pb.result.ok ? "info" : "warn", source: <Link href="/power">Electrical lab</Link> },
    { field: "Total system mass", target: requirementTarget(req("OFF-03")), value: massKnown ? <>{fmt(bom.massG / 1000, 3)} kg <span className="muted small">(BOM sum, not weighed)</span></> : nv, status: massKnown ? "Calculated" : `${bom.massMissing} BOM line(s) without mass`, tone: massKnown ? "info" : "warn", source: <Link href="/components">Bill of materials</Link> },
    { field: "Materials", target: "-", value: <span className="spec-pending">Not selected. Model materials are appearance placeholders</span>, status: "Open", tone: "warn", source: <Link href="/studio">3D studio</Link> },
    { field: "Sensor configuration", target: "-", value: <>Proposed: {SENSORS.map((s) => s.label.toLowerCase()).join("; ")}</>, status: "Proposed", tone: "muted", source: <Link href="/anatomy#sensing">Anatomy</Link> },
    { field: "Controller configuration", target: "-", value: <>Proposed: {CONTROL_STATES.length} states ({CONTROL_STATES.join(", ").replace("EMERGENCY_SHUTDOWN", "EMERGENCY SHUTDOWN")}); simulated only</>, status: "Simulated", tone: "info", source: <Link href="/control">Control simulator</Link> },
    { field: "Protection mechanisms", target: "-", value: ws.power.protectionNotes || <span className="spec-pending">Not defined</span>, status: "Proposed, independent of firmware", tone: "muted", source: <Link href="/power">Electrical lab</Link> },
    { field: "Maintenance requirements", target: "-", value: <>Proposed: removable modules for charging, cleaning and replacement. Intervals and procedures not defined.</>, status: "Proposed", tone: "muted", source: <Link href="/anatomy#garment">Anatomy</Link> },
    { field: "Verification status", target: "-", value: <>{ws.tests.filter((t) => t.status === "passed").length} of {ws.tests.length} test plans passed (software and calculation checks); no physical tests. {r.passed} of {r.total} submission checks pass.</>, status: "Not validated", tone: "warn", source: <Link href="/verification">Verification</Link> },
  ];

  return (
    <>
      <PageHeader
        title="Technical specification sheet"
        lead={`${PRODUCT.name}, concept model ${MODEL.revision}. Values come from the workspace records. Anything unknown says so.`}
        actions={<button className="btn btn-primary" onClick={() => window.print()}>Print specification sheet</button>}
      />
      <div className="banner banner-warn" role="note">
        <strong>No established product performance.</strong> Targets are requirements, not achieved results. A value appears only when it has been calculated from sourced inputs, and it is labelled with its evidence level. No safety certification or standards compliance is claimed.
      </div>
      <div className="card spec-sheet">
        <div className="spec-head">
          <div>
            <div className="eyebrow">Specification sheet</div>
            <div className="spec-title">{PRODUCT.name}</div>
            <div className="muted small">{PRODUCT.tagline}</div>
          </div>
          <dl className="spec-meta">
            <dt>Model</dt><dd>{MODEL.id} rev {MODEL.revision}</dd>
            <dt>Status</dt><dd>Conceptual</dd>
            <dt>Generated</dt><dd>{new Date().toISOString().slice(0, 10)}</dd>
          </dl>
        </div>
        <div className="table-wrap" tabIndex={0} role="region" aria-label="Specification">
          <table className="spec-table">
            <caption className="sr-only">Technical specification with evidence status</caption>
            <thead><tr><th scope="col">Field</th><th scope="col">Requirement or target</th><th scope="col">Design value</th><th scope="col">Status</th><th scope="col">Source</th></tr></thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.field}>
                  <th scope="row">{row.field}</th>
                  <td>{row.target}</td>
                  <td>{row.value}</td>
                  <td><Badge tone={row.tone}>{row.status}</Badge></td>
                  <td className="no-print-link">{row.source}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="small muted spec-foot">{PRODUCT.disclaimer} Simulated results are labelled as simulated and are never physical test results.</p>
      </div>
    </>
  );
}
