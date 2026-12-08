"use client";

import { useMemo, useState } from "react";
import { useWorkspace } from "../WorkspaceProvider";
import { PageHeader, Section, Badge, SelectField } from "../ui";
import { RecordTable, type FieldDef } from "../RecordTable";
import { blockedBy } from "@/lib/metrics";
import { DELIVERABLES, LIFECYCLE, PRIORITY, TASK_STAGE, type Gate, type Milestone, type Task, type TaskStage } from "@/lib/types";
import { newId, removeById, upsert } from "@/lib/ids";

export const STAGE_LABEL: Record<TaskStage, string> = {
  backlog: "Backlog", research: "Research", design: "Design", implementation: "Implementation", testing: "Testing", review: "Review", completed: "Completed",
};
const DELIV_OPTIONS = [...DELIVERABLES.map((d) => ({ value: d.id, label: d.label })), { value: "general", label: "General" }];
const PRIORITY_TONE = { critical: "danger", high: "warn", medium: "info", low: "muted" } as const;
const GATE_TONE = { passed: "good", failed: "danger", iterate: "warn", pending: "muted" } as const;

const milestoneFields: FieldDef<Milestone>[] = [
  { key: "date", label: "Date", type: "date", column: true, required: true },
  { key: "title", label: "Milestone", column: true, required: true },
  { key: "status", label: "Status", type: "select", column: true, options: [{ value: "upcoming", label: "Upcoming" }, { value: "done", label: "Done" }, { value: "changed", label: "Changed by organizer" }] },
  { key: "note", label: "Note", type: "textarea", column: true },
  { key: "source", label: "Source", help: "Where this date came from. Organizer dates may change, so recheck." },
];

const gateFields: FieldDef<Gate>[] = [
  { key: "name", label: "Gate", column: true, required: true },
  { key: "lifecycleStage", label: "Closes lifecycle stage", type: "select", column: true, options: LIFECYCLE.map((s) => ({ value: s, label: s })) },
  { key: "criteria", label: "Exit criteria", type: "textarea", column: true },
  { key: "status", label: "Decision", type: "select", column: true, options: [{ value: "pending", label: "Pending" }, { value: "passed", label: "Passed" }, { value: "iterate", label: "Iterate" }, { value: "failed", label: "Failed" }], render: (g) => <Badge tone={GATE_TONE[g.status]}>{g.status[0].toUpperCase() + g.status.slice(1)}</Badge> },
  { key: "evidence", label: "Evidence for the decision", type: "textarea", help: "Required to pass a gate: name the records, files or tests." },
  { key: "date", label: "Decision date", type: "date", column: true },
];

export function Board() {
  const { ws, update } = useWorkspace();
  const [deliv, setDeliv] = useState("all");
  const [owner, setOwner] = useState("all");
  const owners = [...new Set(ws.tasks.map((t) => t.owner).filter(Boolean))];
  const visible = ws.tasks.filter((t) => (deliv === "all" || t.deliverable === deliv) && (owner === "all" || t.owner === owner));
  const setTask = (t: Task) => update((w) => ({ ...w, tasks: upsert(w.tasks, t) }));
  const move = (t: Task, dir: -1 | 1) => {
    const i = TASK_STAGE.indexOf(t.stage) + dir;
    if (i >= 0 && i < TASK_STAGE.length) setTask({ ...t, stage: TASK_STAGE[i] });
  };

  const taskFields = useMemo<FieldDef<Task>[]>(() => [
    { key: "id", label: "Task ID", column: true, readOnly: true, help: "Generated automatically. Use it in other tasks' dependencies." },
    { key: "title", label: "Task", column: true, required: true },
    { key: "deliverable", label: "Deliverable", type: "select", options: DELIV_OPTIONS, column: true, render: (t) => DELIV_OPTIONS.find((o) => o.value === t.deliverable)?.label },
    { key: "stage", label: "Stage", type: "select", options: TASK_STAGE.map((s) => ({ value: s, label: STAGE_LABEL[s] })), column: true, render: (t) => STAGE_LABEL[t.stage] },
    { key: "priority", label: "Priority", type: "select", options: PRIORITY.map((p) => ({ value: p, label: p[0].toUpperCase() + p.slice(1) })), column: true, render: (t) => <Badge tone={PRIORITY_TONE[t.priority]}>{t.priority}</Badge> },
    { key: "owner", label: "Owner", column: true },
    { key: "dependsOn", label: "Depends on (task IDs)", type: "strings", column: true, help: "Comma-separated task IDs from the first column, e.g. t-arch, t-bom." },
    { key: "milestoneId", label: "Milestone", type: "select", options: [{ value: "", label: "None" }, ...ws.milestones.map((m) => ({ value: m.id, label: `${m.date} ${m.title}` }))] },
    { key: "due", label: "Due", type: "date", column: true },
    { key: "note", label: "Notes", type: "textarea" },
  ], [ws.milestones]);

  const roadmap = [...ws.milestones].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <>
      <PageHeader
        title="Tasks, roadmap and gates"
        lead="Kanban board for engineering tasks, with dependencies, milestones and the decision gates that close each lifecycle stage."
      />

      <Section title="Lifecycle stage" id="lifecycle">
        <div className="form-grid">
          <SelectField
            label="Current lifecycle stage"
            value={ws.meta.lifecycleStage}
            onChange={(v) => update((w) => ({ ...w, meta: { ...w.meta, lifecycleStage: v } }))}
            options={LIFECYCLE.map((s) => ({ value: s, label: s }))}
            help="Advance only when the gate that closes the previous stage has passed with recorded evidence."
          />
        </div>
      </Section>

      <Section title="Board">
        <div className="filters">
          <div className="field">
            <label htmlFor="b-deliv">Deliverable</label>
            <select id="b-deliv" value={deliv} onChange={(e) => setDeliv(e.target.value)}>
              <option value="all">All</option>
              {DELIV_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="b-owner">Owner</label>
            <select id="b-owner" value={owner} onChange={(e) => setOwner(e.target.value)}>
              <option value="all">All</option>
              {owners.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>
          <span className="muted small" aria-live="polite">Showing {visible.length} of {ws.tasks.length} tasks</span>
        </div>
        <div className="kanban" role="region" aria-label="Kanban board" tabIndex={0}>
          {TASK_STAGE.map((stage, si) => {
            const col = visible.filter((t) => t.stage === stage);
            return (
              <section className="kanban-col" key={stage} aria-labelledby={`col-${stage}`}>
                <h2 id={`col-${stage}`}><span>{STAGE_LABEL[stage]}</span><span className="muted">{col.length}</span></h2>
                <ul>
                  {col.map((t) => {
                    const blockers = blockedBy(t, ws.tasks);
                    return (
                      <li key={t.id} className={`kcard ${blockers.length && stage !== "completed" ? "blocked" : ""}`}>
                        <div>{t.title}</div>
                        <div className="meta">
                          <Badge tone={PRIORITY_TONE[t.priority]}>{t.priority}</Badge>
                          {t.owner && <span className="muted small">{t.owner}</span>}
                          {t.due && <span className="muted small mono">{t.due}</span>}
                        </div>
                        {blockers.length > 0 && stage !== "completed" && (
                          <div className="small" style={{ marginTop: "0.3rem" }}><Badge tone="warn">Blocked</Badge> by {blockers.map((b) => b.title).join("; ")}</div>
                        )}
                        <div className="moves">
                          <button className="btn btn-small" disabled={si === 0} onClick={() => move(t, -1)} aria-label={`Move "${t.title}" back to ${si > 0 ? STAGE_LABEL[TASK_STAGE[si - 1]] : ""}`}>←</button>
                          <button className="btn btn-small" disabled={si === TASK_STAGE.length - 1} onClick={() => move(t, 1)} aria-label={`Move "${t.title}" forward to ${si < TASK_STAGE.length - 1 ? STAGE_LABEL[TASK_STAGE[si + 1]] : ""}`}>→</button>
                        </div>
                      </li>
                    );
                  })}
                  {col.length === 0 && <li className="muted small">No tasks</li>}
                </ul>
              </section>
            );
          })}
        </div>
      </Section>

      <Section title="Decision gates" id="gates" aside={<span className="muted small">A gate passes only with recorded evidence</span>}>
        <RecordTable
          caption="Decision gates"
          rows={ws.gates}
          fields={gateFields}
          itemName="gate"
          rowTitle={(g) => g.name}
          createRow={(): Gate => ({ id: newId("g"), name: "", lifecycleStage: LIFECYCLE[0], criteria: "", status: "pending", evidence: "", date: "" })}
          onSave={(g) => {
            if (g.status === "passed" && !g.evidence.trim()) {
              window.alert("Record the evidence before marking a gate as passed. The gate was saved as pending.");
              g = { ...g, status: "pending" };
            }
            update((w) => ({ ...w, gates: upsert(w.gates, g) }));
          }}
          onDelete={(id) => update((w) => ({ ...w, gates: removeById(w.gates, id) }))}
        />
      </Section>

      <Section title="Roadmap" id="milestones" aside={<span className="muted small">Organizer dates may change. Recheck the source.</span>}>
        <ol className="task-list" aria-label="Roadmap timeline">
          {roadmap.map((m) => {
            const linked = ws.tasks.filter((t) => t.milestoneId === m.id);
            return (
              <li key={m.id}>
                <span className="mono small" style={{ minWidth: "6.5rem" }}>{m.date}</span>
                <span className="grow">
                  {m.title} {m.status === "done" ? <Badge tone="good">Done</Badge> : m.status === "changed" ? <Badge tone="warn">Changed</Badge> : null}
                  {linked.length > 0 && <div className="muted small">Tasks: {linked.map((t) => `${t.title} (${STAGE_LABEL[t.stage]})`).join("; ")}</div>}
                </span>
              </li>
            );
          })}
        </ol>
        <h3>Edit milestones</h3>
        <RecordTable
          caption="Milestones"
          rows={roadmap}
          fields={milestoneFields}
          itemName="milestone"
          rowTitle={(m) => m.title}
          createRow={(): Milestone => ({ id: newId("ms"), title: "", date: "", status: "upcoming", source: "", note: "" })}
          onSave={(m) => update((w) => ({ ...w, milestones: upsert(w.milestones, m) }))}
          onDelete={(id) => update((w) => ({ ...w, milestones: removeById(w.milestones, id) }))}
        />
      </Section>

      <Section title="All tasks" id="all-tasks">
        <RecordTable
          caption="Tasks"
          rows={ws.tasks}
          fields={taskFields}
          itemName="task"
          rowTitle={(t) => t.title}
          createRow={(): Task => ({ id: newId("t"), title: "", deliverable: "general", stage: "backlog", priority: "medium", owner: ws.meta.owner.split(" ")[0] ?? "", dependsOn: [], milestoneId: "", due: "", note: "" })}
          onSave={(t) => setTask({ ...t, dependsOn: t.dependsOn.filter((d) => d !== t.id) })}
          onDelete={(id) => update((w) => ({ ...w, tasks: removeById(w.tasks, id).map((t) => ({ ...t, dependsOn: t.dependsOn.filter((d) => d !== id) })) }))}
        />
      </Section>
    </>
  );
}
