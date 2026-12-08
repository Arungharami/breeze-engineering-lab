"use client";

import Link from "next/link";
import { useWorkspace } from "../WorkspaceProvider";
import { PageHeader, Section, TextField, Badge, ProgressBar } from "../ui";
import { RecordTable, type FieldDef } from "../RecordTable";
import { STAGE_LABEL } from "./Board";
import { DELIVERABLES, type ConstructionStep, type DeliverableId } from "@/lib/types";
import { newId, removeById, upsert } from "@/lib/ids";
import { progress } from "@/lib/calc";
import { readiness, type Check } from "@/lib/readiness";
import { reportMarkdown, requirementsCsv, componentsCsv, risksCsv, traceabilityCsv, diaryMarkdown } from "@/lib/exports";
import { downloadText, stamp } from "@/lib/download";
import { serializeWorkspace } from "@/lib/storage";

const DELIVERABLE_LAYOUT: { id: DeliverableId; contents: [string, string][] }[] = [
  { id: "design", contents: [["Executive summary", "#summary"], ["Requirements", "/requirements"], ["Selected concept and trade-off", "/concepts"], ["Product visualisation", "/gallery"], ["Engineering drawings", "/studio"], ["System architecture", "/architecture"], ["Operating principles and interfaces", "/anatomy"], ["Operating states", "/control"], ["Safety considerations", "/risk"], ["Limitations", "#limitations"]] },
  { id: "calculations", contents: [["Thermal energy balance and models", "/thermal"], ["Electrical power budget and operating duration", "/power"], ["Sensitivity analysis", "/thermal"], ["Source references", "/research"], ["Assumptions and units", "/requirements"], ["Independent verification", "/verification"], ["Scenario model (simulated)", "/twin"]] },
  { id: "components", contents: [["Bill of materials: IDs, manufacturer, part number, quantity, price, currency, supplier, datasheet, mass, procurement notes, verification date", "/components"], ["Component library with verified dates", "/library"]] },
  { id: "construction", contents: [["Assembly drawings", "/studio"], ["Construction sequence, tools and parts", "#construction"], ["Mechanical and electrical interfaces", "/anatomy"], ["Inspection criteria and safety controls", "#construction"], ["Proposed verification procedures", "/verification"]] },
  { id: "diary", contents: [["Dated engineering entries: research, alternatives, decisions, calculations, evidence, failed approaches, changes, open questions", "/diary"]] },
];

function CheckList({ checks }: { checks: Check[] }) {
  return (
    <ul className="task-list">
      {checks.map((c) => (
        <li key={c.label}>
          <Badge tone={c.ok ? "good" : "warn"}>{c.ok ? "Pass" : "Missing"}</Badge>
          <span className="grow">{c.href.startsWith("/submission#") ? <a href={c.href.replace("/submission", "")}>{c.label}</a> : <Link href={c.href}>{c.label}</Link>}{c.detail && <span className="muted small"> ({c.detail})</span>}</span>
        </li>
      ))}
    </ul>
  );
}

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
  const r = readiness(ws);
  const byId = Object.fromEntries(r.deliverables.map((d) => [d.id, d]));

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

      <div className={`banner ${r.ready ? "banner-info" : "banner-warn"}`} role="status">
        <strong>
          {r.status === "ready" ? "All engineering readiness checks pass." : r.status === "blocked"
            ? `Blocked: ${r.blockers.length} permission check${r.blockers.length === 1 ? "" : "s"} outstanding. ${r.passed} of ${r.total} checks pass.`
            : `In progress: ${r.passed} of ${r.total} checks pass.`}
        </strong>{" "}
        {r.status === "blocked" && <>Until the gate below passes, only general research, software preparation, blank templates and generic calculations are permitted. </>}
        Checks are computed from the records. Sample diary entries, illustrative inputs, placeholder parts and an empty diary never count. Passing every check still needs your own review against the official brief.
      </div>

      <Section title="Permission and brief (gate G0)">
        <CheckList checks={r.permission} />
        <p className="notes">Engineering readiness only. Software readiness (type check, unit and Python tests, build, browser and accessibility tests) is reported by CI on each pull request and does not count toward these checks.</p>
      </Section>

      <div className="deliverable-grid">
        {DELIVERABLE_LAYOUT.map((dl, i) => {
          const d = byId[dl.id];
          return (
            <section key={dl.id} className="card deliverable-card" aria-labelledby={`dl-${dl.id}`}>
              <div className="card-head">
                <h2 id={`dl-${dl.id}`}><span className="sheet-no">{i + 1}</span> {d.title}</h2>
                <Badge tone={d.ready ? "good" : "warn"}>{d.ready ? "Ready" : `Not ready · ${d.passed}/${d.checks.length}`}</Badge>
              </div>
              <h3>Contents and where they come from</h3>
              <ul className="contents-list">
                {dl.contents.map(([label, href]) => <li key={label}>{href.startsWith("#") ? <a href={href}>{label}</a> : <Link href={href}>{label}</Link>}</li>)}
              </ul>
              <h3>Readiness checks</h3>
              <CheckList checks={d.checks} />
            </section>
          );
        })}
      </div>

      <div>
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

      <Section title="Deliverable task progress">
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
