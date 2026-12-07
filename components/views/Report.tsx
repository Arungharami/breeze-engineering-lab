"use client";

import { useState } from "react";
import { useWorkspace } from "../WorkspaceProvider";
import { PageHeader } from "../ui";
import { componentTotals, heatRejection, liquidTransport, powerBudget, progress, storageDuration } from "@/lib/calc";
import { componentsCsv, diaryMarkdown, fmt, reportMarkdown, requirementsCsv } from "@/lib/exports";
import { serializeWorkspace } from "@/lib/storage";
import { downloadText, stamp } from "@/lib/download";
import { DELIVERABLES } from "@/lib/types";
import { KIND_LABEL, STATUS_LABEL, EVIDENCE_LABEL } from "./Requirements";
import { weightedScore } from "./Concepts";

const or = (s: string, fallback = "Not yet recorded.") => (s.trim() ? s : <em className="muted">{fallback}</em>);

export function Report() {
  const { ws } = useWorkspace();
  const [samples, setSamples] = useState(false);
  const selected = ws.concepts.find((c) => c.id === ws.decision.selectedConceptId);
  const pb = powerBudget(ws.power, ws.powerComponents);
  const sr = storageDuration(ws.thermal.storage);
  const lr = liquidTransport(ws.thermal.liquid);
  const rr = heatRejection(ws.thermal.rejection);
  const t = componentTotals(ws.components);
  const diary = [...ws.diary].filter((d) => samples || !d.sample).sort((a, b) => a.date.localeCompare(b.date));
  const open = ws.questions.filter((q) => q.status === "open");

  return (
    <>
      <div className="no-print">
        <PageHeader
          title="Report"
          lead="Printable report generated from the current workspace data. Use your browser's print dialog to save as PDF."
          actions={
            <>
              <button className="btn btn-primary" onClick={() => window.print()}>Print or save PDF</button>
              <button className="btn" onClick={() => downloadText(`breeze-report-${stamp()}.md`, reportMarkdown(ws), "text/markdown")}>Report (Markdown)</button>
              <button className="btn" onClick={() => downloadText(`breeze-requirements-${stamp()}.csv`, requirementsCsv(ws), "text/csv")}>Requirements CSV</button>
              <button className="btn" onClick={() => downloadText(`breeze-components-${stamp()}.csv`, componentsCsv(ws), "text/csv")}>Components CSV</button>
              <button className="btn" onClick={() => downloadText(`breeze-design-diary-${stamp()}.md`, diaryMarkdown(ws, samples), "text/markdown")}>Diary (Markdown)</button>
              <button className="btn" onClick={() => downloadText(`breeze-workspace-${stamp()}.json`, serializeWorkspace(ws), "application/json")}>Workspace JSON</button>
            </>
          }
        />
        <label className="small" style={{ display: "flex", gap: "0.5rem", alignItems: "center", marginBottom: "1rem" }}>
          <input type="checkbox" checked={samples} onChange={(e) => setSamples(e.target.checked)} /> Include sample diary entries
        </label>
      </div>

      <article className="report" aria-label="Engineering report">
        <header className="report-cover">
          <h1>{ws.meta.projectName}: engineering report</h1>
          <p>{ws.meta.owner}'s independent challenge project. Not affiliated with or endorsed by ThermaLabs.</p>
          <p className="muted small">Stage: {ws.meta.stage}. Generated {new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}. Last edit {new Date(ws.meta.updatedAt).toLocaleString("en-GB")}.</p>
        </header>

        <h2>1. Design summary</h2>
        <p className="prewrap">{or(ws.submission.designSummary)}</p>

        <h2>2. Requirements</h2>
        <div className="table-wrap">
          <table>
            <thead><tr><th>ID</th><th>Type</th><th>Requirement</th><th>Target</th><th>Units</th><th>Conditions</th><th>Status</th><th>Evidence</th></tr></thead>
            <tbody>
              {ws.requirements.map((r) => (
                <tr key={r.id}>
                  <td className="mono">{r.reqId}</td><td>{KIND_LABEL[r.kind]}</td><td>{r.requirement}</td><td>{r.target || "—"}</td><td>{r.units || "—"}</td>
                  <td>{r.conditions || "—"}</td><td>{STATUS_LABEL[r.status]}</td><td>{EVIDENCE_LABEL[r.evidenceLevel]}{r.evidenceRef ? `: ${r.evidenceRef}` : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h2>3. Concept decision</h2>
        <p><strong>Selected:</strong> {selected ? selected.name : <em className="muted">Not selected yet.</em>}</p>
        <p className="prewrap"><strong>Rationale:</strong> {or(ws.decision.rationale)}</p>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Concept</th><th>Principle</th><th>Heat path</th><th>Ambient limits</th><th className="num">Weighted score</th></tr></thead>
            <tbody>
              {ws.concepts.map((c) => {
                const s = weightedScore(ws, c.id);
                return <tr key={c.id}><td>{c.name}</td><td>{c.principle}</td><td>{c.heatPath}</td><td>{c.ambientLimits}</td><td className="num">{s.score == null ? "—" : fmt(s.score)}</td></tr>;
              })}
            </tbody>
          </table>
        </div>

        <h2>4. Calculations (estimates)</h2>
        <h3>Electrical runtime</h3>
        {pb.result.ok ? (
          <p>
            Delivered energy {fmt(pb.result.value.deliveredWh)} Wh = {fmt(pb.input.batteryWh)} Wh × {fmt(pb.input.usableFraction)} × {fmt(pb.input.efficiency)}.
            Average electrical load {fmt(pb.result.value.averageLoadW)} W = {fmt(pb.input.activeLoadW)} W × {fmt(pb.input.dutyFraction)} + {fmt(pb.input.idleLoadW)} W × (1 − {fmt(pb.input.dutyFraction)}).
            <strong> Estimated runtime {fmt(pb.result.value.runtimeH)} h.</strong> Loads are load side. Source: {ws.power.batterySource || "not cited"}.
          </p>
        ) : <p className="muted">Not calculated: {pb.result.errors.join(" ")}</p>}
        <h3>Stored cooling energy</h3>
        {sr.ok ? <p>{ws.thermal.storage.material || "Material"}: usable {fmt(sr.value.usableWh)} Wh thermal; estimated duration {fmt(sr.value.durationH)} h at {fmt(ws.thermal.storage.heatLoadW)} W thermal load. Source: {ws.thermal.storage.source || "not cited"}.</p> : <p className="muted">Not calculated: {sr.errors.join(" ")}</p>}
        <h3>Liquid heat transport</h3>
        {lr.ok ? <p>{ws.thermal.liquid.fluid || "Fluid"}: {fmt(lr.value.heatW)} W thermal at {fmt(ws.thermal.liquid.flowLmin)} L/min and ΔT {fmt(ws.thermal.liquid.deltaTK)} K (Q = ṁ·cp·ΔT). Needs a separate sink or storage. Source: {ws.thermal.liquid.source || "not cited"}.</p> : <p className="muted">Not calculated: {lr.errors.join(" ")}</p>}
        <h3>Heat rejection</h3>
        {rr.ok ? <p>Rejected heat {fmt(rr.value.rejectedW)} W thermal = {fmt(ws.thermal.rejection.extractedW)} W extracted + {fmt(ws.thermal.rejection.electricalW)} W electrical input; COP {fmt(rr.value.cop)}. Source: {ws.thermal.rejection.source || "not cited"}.</p> : <p className="muted">Not calculated: {rr.errors.join(" ")}</p>}
        <p className="small muted">Simple energy balances. They do not establish physiological safety or comfort.</p>

        <h2>5. Component list</h2>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Subsystem</th><th>Part</th><th>MPN</th><th className="num">Qty</th><th className="num">Unit price</th><th>Cur.</th><th className="num">Mass (g)</th><th className="num">Power (W)</th><th>Source date</th></tr></thead>
            <tbody>
              {ws.components.map((c) => (
                <tr key={c.id}>
                  <td>{c.subsystem}</td><td>{c.part}{c.supplierUrl && <> <a href={c.supplierUrl}>supplier</a></>}</td><td>{c.mpn || "—"}</td><td className="num">{fmt(c.quantity)}</td>
                  <td className="num">{fmt(c.unitPrice)}</td><td>{c.currency || "—"}</td><td className="num">{fmt(c.unitMassG)}</td><td className="num">{fmt(c.unitPowerW)}</td><td>{c.sourceDate || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          <strong>Totals:</strong> {t.byCurrency.length ? t.byCurrency.map((c) => `${fmt(c.total)} ${c.currency}`).join(" + ") : "no priced lines"}
          {t.byCurrency.length > 1 && " (mixed currencies, not converted)"}. {t.missingPrice} line(s) without a price. Mass {fmt(t.massG)} g ({t.massMissing} missing). Nameplate power {fmt(t.powerW)} W ({t.powerMissing} missing).
        </p>

        <h2>6. Construction plan</h2>
        {ws.submission.construction.length === 0 ? <p><em className="muted">Not yet written.</em></p> : (
          <ol>
            {ws.submission.construction.map((s) => (
              <li key={s.id}>
                <strong>{s.step}.</strong> {s.description}
                {s.toolsAndParts && <> <em>Tools and parts:</em> {s.toolsAndParts}.</>}
                {s.hazards && <> <em>Hazards:</em> {s.hazards}.</>}
                {s.check && <> <em>Check:</em> {s.check}.</>}
              </li>
            ))}
          </ol>
        )}

        <h2>7. Open limitations</h2>
        <p className="prewrap">{or(ws.submission.limitations)}</p>
        {open.length > 0 && (<><h3>Open engineering questions</h3><ul>{open.map((q) => <li key={q.id}>{q.question}</li>)}</ul></>)}
        <h3>Deliverable progress</h3>
        <ul>
          {DELIVERABLES.map((d) => { const p = progress(ws.tasks.filter((x) => x.deliverable === d.id)); return <li key={d.id}>{d.label}: {p.percent}% ({p.done} of {p.total} tasks done)</li>; })}
        </ul>

        <h2>8. Design diary</h2>
        {diary.length === 0 && <p><em className="muted">No entries.</em></p>}
        {diary.map((d) => (
          <section key={d.id} style={{ breakInside: "avoid" }}>
            <h3>{d.date}: {d.title}{d.sample ? " (SAMPLE ENTRY)" : ""}</h3>
            <p><strong>Question:</strong> {or(d.question)}</p>
            <p><strong>Inputs and sources:</strong> {or(d.inputs)}</p>
            <p><strong>Alternatives:</strong> {or(d.alternatives)}</p>
            <p><strong>Decision:</strong> {or(d.decision)}</p>
            <p><strong>Result or failure:</strong> {or(d.result)}</p>
            <p><strong>Next action:</strong> {or(d.nextAction)}</p>
          </section>
        ))}
      </article>
    </>
  );
}
