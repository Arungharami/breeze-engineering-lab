"use client";

import Link from "next/link";
import { useWorkspace } from "../WorkspaceProvider";
import { PageHeader, Section, Badge } from "../ui";
import { RenderImage } from "../RenderImage";
import { TechnicalDrawing } from "../TechnicalDrawing";
import { EVIDENCE_LABEL } from "./Requirements";
import { ANATOMY, ASSEMBLIES } from "@/lib/product";
import { rpn } from "@/lib/calc";

const STATUS_TONE = { proposed: "warn", "under-review": "info", validated: "good" } as const;

export function Anatomy() {
  const { ws } = useWorkspace();
  return (
    <>
      <PageHeader
        title="Product anatomy"
        lead="The jacket as nine connected subsystems. Each sheet shows purpose, assumptions, candidate components, interfaces, energy considerations, linked risks and evidence, read from the workspace records."
        actions={<><Link className="btn" href="/studio">Open in 3D</Link><Link className="btn" href="/architecture">Architecture</Link></>}
      />
      <div className="banner banner-warn" role="note">
        <strong>Every subsystem is proposed.</strong> Candidate components are categories under evaluation, not selected parts. Nothing here is validated.
      </div>

      <div className="grid-2">
        <Section title="Exploded assembly (render)">
          <RenderImage id="R07" sizes="(max-width: 900px) 100vw, 45vw" />
          <p className="small muted">Real-time render of the conceptual model, exploded. Not a CAD assembly.</p>
        </Section>
        <Section title="Rear arrangement (drawing)">
          <TechnicalDrawing view="rear" compact />
        </Section>
      </div>

      <nav aria-label="Subsystems" className="card anatomy-index">
        <ol>
          {ANATOMY.map((a) => <li key={a.id}><a href={`#${a.id}`}>{a.n}. {a.name}</a></li>)}
        </ol>
      </nav>

      {ANATOMY.map((a) => {
        const subs = ws.subsystems.filter((s) => a.workspaceSubsystems.includes(s.id));
        const risks = ws.risks.filter((r) => a.riskIds.includes(r.riskId));
        const bom = ws.components.filter((c) => subs.some((s) => s.name === c.subsystem));
        const status = subs.length ? (subs.every((s) => s.status === "validated") ? "validated" : subs.some((s) => s.status === "under-review") ? "under-review" : "proposed") : "proposed";
        return (
          <section key={a.id} id={a.id} className="card subsystem-sheet" aria-labelledby={`${a.id}-h`}>
            <div className="card-head">
              <h2 id={`${a.id}-h`}><span className="sheet-no">{a.n}</span> {a.name}</h2>
              <Badge tone={STATUS_TONE[status]}>{status === "under-review" ? "Under review" : status === "validated" ? "Validated" : "Proposed"}</Badge>
            </div>
            <p>{a.purpose}</p>
            <div className="sheet-grid">
              <div>
                <h3>Design assumptions</h3>
                <ul>{a.assumptions.map((x) => <li key={x}>{x}</li>)}</ul>
                <h3>Candidate components</h3>
                <ul>{a.candidates.map((x) => <li key={x}>{x}</li>)}</ul>
                {subs.some((s) => s.candidateParts.trim()) && <p className="small muted">Workspace: {subs.map((s) => s.candidateParts).filter(Boolean).join("; ")}</p>}
              </div>
              <div>
                <h3>Inputs and outputs</h3>
                <dl className="kv"><dt>In</dt><dd>{a.inputs}</dd><dt>Out</dt><dd>{a.outputs}</dd></dl>
                <h3>Interface requirements</h3>
                <ul>{a.interfaces.map((x) => <li key={x}>{x}</li>)}</ul>
                <h3>Energy or thermal considerations</h3>
                <p className="small">{a.energy}</p>
              </div>
              <div>
                <h3>Associated risks</h3>
                {risks.length ? (
                  <ul className="plain-list">
                    {risks.map((r) => {
                      const v = rpn(r.severity, r.occurrence, r.detection);
                      return <li key={r.id}><Link href="/risk">{r.riskId}</Link> {r.hazard} <Badge tone={v == null ? "warn" : "neutral"}>{v == null ? "Not rated" : `RPN ${v}`}</Badge></li>;
                    })}
                  </ul>
                ) : <p className="small muted">No linked risks in the register.</p>}
                <h3>Evidence status</h3>
                <p className="small">{subs.length ? subs.map((s) => `${s.name}: ${s.status}`).join("; ") : "No workspace subsystem record; treated as proposed."}</p>
                {bom.length > 0 && <p className="small">BOM lines: {bom.length} ({bom.filter((c) => c.priceStatus === "missing").length} without a price). <Link href="/components">Open BOM</Link></p>}
                <p className="small"><Badge tone="muted">{EVIDENCE_LABEL.proposed}</Badge> No calculation, simulation or test result is attached to this subsystem yet.</p>
                <h3>Relevant calculations</h3>
                <ul className="plain-list">{a.calculations.map((c) => <li key={c.label}><Link href={c.href}>{c.label}</Link></li>)}</ul>
                <p className="small muted">3D: {a.assemblies.map((x) => ASSEMBLIES.find((y) => y.id === x)!.label).join(", ")}</p>
              </div>
            </div>
          </section>
        );
      })}
    </>
  );
}
