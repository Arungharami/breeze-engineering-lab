"use client";

import Link from "next/link";
import { useWorkspace } from "../WorkspaceProvider";
import { PageHeader, Section, TextField, Badge, ProgressBar } from "../ui";
import { RecordTable, type FieldDef } from "../RecordTable";
import { EVIDENCE_LABEL, KindBadge, StatusBadge } from "./Requirements";
import { EVIDENCE_LEVEL, DELIVERABLES, type ConstructionStep, type Requirement } from "@/lib/types";
import { newId, removeById, upsert } from "@/lib/ids";
import { progress } from "@/lib/calc";

const EVIDENCE_HELP: Record<Requirement["evidenceLevel"], string> = {
  none: "No check planned yet",
  planned: "Check defined, not yet done",
  calculated: "Shown by calculation",
  simulated: "Shown by simulation",
  measured: "Shown by physical test",
};

const stepFields: FieldDef<ConstructionStep>[] = [
  { key: "step", label: "Step", column: true, required: true },
  { key: "description", label: "What is done", type: "textarea", column: true },
  { key: "toolsAndParts", label: "Tools and parts", type: "textarea", column: true },
  { key: "hazards", label: "Hazards and controls", type: "textarea", column: true },
  { key: "check", label: "Check before next step", type: "textarea", column: true },
];

export function Verification() {
  const { ws, update } = useWorkspace();
  const setReq = (r: Requirement) => update((w) => ({ ...w, requirements: upsert(w.requirements, r) }));
  const counts = EVIDENCE_LEVEL.map((e) => ({ e, n: ws.requirements.filter((r) => r.evidenceLevel === e).length }));
  const samples = ws.diary.filter((d) => d.sample).length;

  return (
    <>
      <PageHeader
        title="Verification and deliverables"
        lead="Track how each requirement will be checked, and the evidence behind it. Then finish the submission content."
        actions={<Link href="/report" className="btn btn-primary">Open printable report</Link>}
      />

      <Section title="Evidence summary">
        <div className="stats">
          {counts.map(({ e, n }) => (
            <div className="stat" key={e}>
              <div className="stat-label">{EVIDENCE_LABEL[e]}</div>
              <div className="stat-value">{n}</div>
              <div className="muted small">{EVIDENCE_HELP[e]}</div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Verification matrix" aside={<Link className="small" href="/requirements">Edit full requirements</Link>}>
        <div className="table-wrap" tabIndex={0} role="region" aria-label="Verification matrix">
          <table>
            <caption className="sr-only">Planned check and evidence for each requirement</caption>
            <thead>
              <tr>
                <th scope="col">ID</th><th scope="col">Requirement</th><th scope="col">Status</th><th scope="col">Planned check</th>
                <th scope="col">Evidence level</th><th scope="col">Evidence reference</th>
              </tr>
            </thead>
            <tbody>
              {ws.requirements.map((r) => (
                <tr key={r.id}>
                  <td className="mono">{r.reqId}<div><KindBadge kind={r.kind} /></div></td>
                  <td style={{ minWidth: "14rem" }}>{r.requirement}</td>
                  <td><StatusBadge s={r.status} /></td>
                  <td style={{ minWidth: "12rem" }}>
                    <label className="sr-only" htmlFor={`pc-${r.id}`}>Planned check for {r.reqId}</label>
                    <input id={`pc-${r.id}`} type="text" value={r.plannedCheck} onChange={(e) => setReq({ ...r, plannedCheck: e.target.value })} />
                  </td>
                  <td>
                    <label className="sr-only" htmlFor={`ev-${r.id}`}>Evidence level for {r.reqId}</label>
                    <select id={`ev-${r.id}`} value={r.evidenceLevel} onChange={(e) => setReq({ ...r, evidenceLevel: e.target.value as Requirement["evidenceLevel"] })}>
                      {EVIDENCE_LEVEL.map((e) => <option key={e} value={e}>{EVIDENCE_LABEL[e]}</option>)}
                    </select>
                  </td>
                  <td style={{ minWidth: "11rem" }}>
                    <label className="sr-only" htmlFor={`er-${r.id}`}>Evidence reference for {r.reqId}</label>
                    <input id={`er-${r.id}`} type="text" value={r.evidenceRef} onChange={(e) => setReq({ ...r, evidenceRef: e.target.value })} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="notes">Planned, calculated, simulated and measured are different strengths of evidence. Only measured evidence shows how the built hardware behaves.</p>
      </Section>

      <Section title="Submission checklist" aside={<span className="muted small">Ticking a task marks it done. Progress on the overview updates.</span>}>
        <div className="grid-2">
          {DELIVERABLES.map((d) => {
            const tasks = ws.tasks.filter((t) => t.deliverable === d.id);
            const p = progress(tasks);
            return (
              <div key={d.id}>
                <ProgressBar label={d.label} percent={p.percent} detail={`${p.done} of ${p.total} done`} />
                <ul className="task-list checklist">
                  {tasks.map((t) => (
                    <li key={t.id}>
                      <label>
                        <input type="checkbox" checked={t.status === "done"} onChange={(e) => update((w) => ({ ...w, tasks: upsert(w.tasks, { ...t, status: e.target.checked ? "done" : "todo" }) }))} />
                        <span>{t.title}{t.status === "in-progress" && <> <Badge tone="teal">In progress</Badge></>}</span>
                      </label>
                    </li>
                  ))}
                  {tasks.length === 0 && <li className="muted">No tasks. Add them on the overview.</li>}
                </ul>
              </div>
            );
          })}
        </div>
        {samples > 0 && <p className="field-error" style={{ marginTop: "0.75rem" }}>The design diary still contains {samples} sample {samples === 1 ? "entry" : "entries"}.</p>}
      </Section>

      <Section title="Design summary">
        <TextField label="Design summary for the report" multiline value={ws.submission.designSummary} onChange={(v) => update((w) => ({ ...w, submission: { ...w.submission, designSummary: v } }))} help="How the jacket looks and works, in a few paragraphs." />
      </Section>

      <Section title="Construction plan">
        <RecordTable
          caption="Construction plan steps"
          rows={ws.submission.construction}
          fields={stepFields}
          itemName="step"
          rowTitle={(s) => s.step}
          empty="No steps yet. Add the build steps in order."
          createRow={() => ({ id: newId("b"), step: "", description: "", toolsAndParts: "", hazards: "", check: "" })}
          onSave={(s) => update((w) => ({ ...w, submission: { ...w.submission, construction: upsert(w.submission.construction, s) } }))}
          onDelete={(id) => update((w) => ({ ...w, submission: { ...w.submission, construction: removeById(w.submission.construction, id) } }))}
        />
      </Section>

      <Section title="Open limitations">
        <TextField label="Limitations stated in the report" multiline value={ws.submission.limitations} onChange={(v) => update((w) => ({ ...w, submission: { ...w.submission, limitations: v } }))} />
      </Section>
    </>
  );
}
