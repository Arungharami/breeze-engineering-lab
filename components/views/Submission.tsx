"use client";

import Link from "next/link";
import { useWorkspace } from "../WorkspaceProvider";
import { PageHeader, Section, TextField, Badge, ProgressBar } from "../ui";
import { RecordTable, type FieldDef } from "../RecordTable";
import { STAGE_LABEL } from "./Board";
import { DELIVERABLES, type ConstructionStep } from "@/lib/types";
import { newId, removeById, upsert } from "@/lib/ids";
import { progress, componentTotals } from "@/lib/calc";
import { reportMarkdown, requirementsCsv, componentsCsv, risksCsv, traceabilityCsv, diaryMarkdown } from "@/lib/exports";
import { downloadText, stamp } from "@/lib/download";
import { serializeWorkspace } from "@/lib/storage";

const stepFields: FieldDef<ConstructionStep>[] = [
  { key: "step", label: "Step", column: true, required: true },
  { key: "description", label: "What is done", type: "textarea", column: true },
  { key: "toolsAndParts", label: "Tools and parts", type: "textarea", column: true },
  { key: "hazards", label: "Hazards and controls", type: "textarea", column: true },
  { key: "check", label: "Check before next step", type: "textarea", column: true },
];

export function Submission() {
  const { ws, update } = useWorkspace();
  const setSub = (patch: Partial<typeof ws.submission>) => update((w) => ({ ...w, submission: { ...w.submission, ...patch } }));
  const samples = ws.diary.filter((d) => d.sample).length;
  const demos = ws.scenarios.filter((s) => s.demo).length;
  const bom = componentTotals(ws.components);
  const unratedRisks = ws.risks.filter((r) => r.severity == null || r.occurrence == null || r.detection == null).length;
  const pendingReqs = ws.requirements.filter((r) => r.status === "pending-brief").length;

  const checks: { label: string; ok: boolean; href: string }[] = [
    { label: "Executive summary written", ok: ws.submission.executiveSummary.trim().length > 0, href: "#summary" },
    { label: "Design summary written", ok: ws.submission.designSummary.trim().length > 0, href: "#summary" },
    { label: "Architecture selected with rationale", ok: !!ws.decision.selectedConceptId && ws.decision.rationale.trim().length > 0, href: "/concepts" },
    { label: "No requirement still pending the brief", ok: pendingReqs === 0, href: "/requirements" },
    { label: "Every BOM line priced", ok: ws.components.length > 0 && bom.missingPrice === 0, href: "/components" },
    { label: "Every risk rated", ok: ws.risks.length > 0 && unratedRisks === 0, href: "/risk" },
    { label: "Construction plan has steps", ok: ws.submission.construction.length > 0, href: "#construction" },
    { label: "No sample diary entries", ok: samples === 0, href: "/diary" },
    { label: "Demo twin scenarios removed or labelled", ok: demos === 0, href: "/twin" },
    { label: "Limitations stated", ok: ws.submission.limitations.trim().length > 0, href: "#limitations" },
  ];
  const passed = checks.filter((c) => c.ok).length;

  return (
    <>
      <PageHeader
        title="Submission centre"
        lead="Assemble the five deliverables, check readiness, and export the report. Review the competition agreement before sharing any competition-specific design publicly."
        actions={<Link href="/report" className="btn btn-primary">Open full report</Link>}
      />

      <div className="banner banner-warn">
        Exports are built from your browser data. Check them for confidential brief content before sending them anywhere public. The report never claims safety certification or standards compliance.
      </div>

      <div className="grid-2">
        <Section title="Readiness checklist" aside={<span className="muted small">{passed} of {checks.length} checks pass</span>}>
          <ul className="task-list">
            {checks.map((c) => (
              <li key={c.label}>
                <Badge tone={c.ok ? "good" : "warn"}>{c.ok ? "Done" : "To do"}</Badge>
                <span className="grow">{c.href.startsWith("#") ? <a href={c.href}>{c.label}</a> : <Link href={c.href}>{c.label}</Link>}</span>
              </li>
            ))}
          </ul>
        </Section>
        <Section title="Exports">
          <div className="btn-row">
            <button className="btn" onClick={() => downloadText(`breeze-report-${stamp()}.md`, reportMarkdown(ws), "text/markdown")}>Report (Markdown)</button>
            <Link className="btn" href="/report">Report (print to PDF)</Link>
            <button className="btn" onClick={() => downloadText(`breeze-requirements-${stamp()}.csv`, requirementsCsv(ws), "text/csv")}>Requirements CSV</button>
            <button className="btn" onClick={() => downloadText(`breeze-bom-${stamp()}.csv`, componentsCsv(ws), "text/csv")}>BOM CSV</button>
            <button className="btn" onClick={() => downloadText(`breeze-risks-${stamp()}.csv`, risksCsv(ws), "text/csv")}>Risk CSV</button>
            <button className="btn" onClick={() => downloadText(`breeze-traceability-${stamp()}.csv`, traceabilityCsv(ws), "text/csv")}>Traceability CSV</button>
            <button className="btn" onClick={() => downloadText(`breeze-design-diary-${stamp()}.md`, diaryMarkdown(ws, false), "text/markdown")}>Diary (no samples)</button>
            <button className="btn" onClick={() => downloadText(`breeze-workspace-${stamp()}.json`, serializeWorkspace(ws), "application/json")}>Full workspace JSON</button>
          </div>
          <p className="muted small" style={{ marginTop: "0.5rem" }}>The full workspace JSON can contain confidential targets you entered. Keep it private.</p>
        </Section>
      </div>

      <Section title="Deliverables">
        <div className="grid-2">
          {DELIVERABLES.map((d) => {
            const tasks = ws.tasks.filter((t) => t.deliverable === d.id);
            const p = progress(tasks);
            return (
              <div key={d.id}>
                <ProgressBar label={d.label} percent={p.percent} detail={`${p.done} of ${p.total} tasks completed`} />
                <ul className="task-list checklist">
                  {tasks.map((t) => (
                    <li key={t.id}>
                      <label>
                        <input type="checkbox" checked={t.stage === "completed"} onChange={(e) => update((w) => ({ ...w, tasks: upsert(w.tasks, { ...t, stage: e.target.checked ? "completed" : "review" }) }))} />
                        <span>{t.title}{t.stage !== "completed" && t.stage !== "backlog" && <> <Badge tone="info">{STAGE_LABEL[t.stage]}</Badge></>}</span>
                      </label>
                    </li>
                  ))}
                  {tasks.length === 0 && <li className="muted">No tasks. Add them on the task board.</li>}
                </ul>
              </div>
            );
          })}
        </div>
        <p className="muted small">Unticking a completed task moves it back to Review.</p>
      </Section>

      <Section title="Summaries" id="summary">
        <div className="form-grid">
          <div className="field-wide">
            <TextField label="Executive summary" multiline value={ws.submission.executiveSummary} onChange={(v) => setSub({ executiveSummary: v })} help="One paragraph: the problem, the chosen concept, the key numbers with their evidence level, and the main limitation." />
          </div>
          <div className="field-wide">
            <TextField label="Design summary" multiline value={ws.submission.designSummary} onChange={(v) => setSub({ designSummary: v })} help="How the jacket looks and works, in a few paragraphs." />
          </div>
        </div>
      </Section>

      <Section title="Construction and assembly plan" id="construction">
        <RecordTable
          caption="Construction plan steps"
          rows={ws.submission.construction}
          fields={stepFields}
          itemName="step"
          rowTitle={(s) => s.step}
          empty="No steps yet. Add the build steps in order."
          createRow={(): ConstructionStep => ({ id: newId("b"), step: "", description: "", toolsAndParts: "", hazards: "", check: "" })}
          onSave={(s) => update((w) => ({ ...w, submission: { ...w.submission, construction: upsert(w.submission.construction, s) } }))}
          onDelete={(id) => update((w) => ({ ...w, submission: { ...w.submission, construction: removeById(w.submission.construction, id) } }))}
        />
      </Section>

      <Section title="Limitations" id="limitations">
        <TextField label="Limitations stated in the report" multiline value={ws.submission.limitations} onChange={(v) => setSub({ limitations: v })} />
      </Section>
    </>
  );
}
