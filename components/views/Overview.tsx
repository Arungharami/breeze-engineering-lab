"use client";

import Link from "next/link";
import { useWorkspace } from "../WorkspaceProvider";
import { PageHeader, Section, ProgressBar, Badge, TextField } from "../ui";
import { RecordTable, type FieldDef } from "../RecordTable";
import { progress } from "@/lib/calc";
import { DELIVERABLES, TASK_STATUS, type Milestone, type Question, type Task, type TaskStatus } from "@/lib/types";
import { newId, removeById, upsert } from "@/lib/ids";

const STATUS_LABEL: Record<TaskStatus, string> = { todo: "To do", "in-progress": "In progress", done: "Done" };
const DELIV_OPTIONS = [...DELIVERABLES.map((d) => ({ value: d.id, label: d.label })), { value: "general", label: "General" }];

const taskFields: FieldDef<Task>[] = [
  { key: "title", label: "Task", column: true, required: true },
  { key: "deliverable", label: "Deliverable", type: "select", options: DELIV_OPTIONS, column: true, render: (t) => DELIV_OPTIONS.find((o) => o.value === t.deliverable)?.label },
  { key: "status", label: "Status", type: "select", options: TASK_STATUS.map((s) => ({ value: s, label: STATUS_LABEL[s] })), column: true, render: (t) => <StatusBadge s={t.status} /> },
  { key: "due", label: "Due", type: "date", column: true },
  { key: "note", label: "Notes", type: "textarea" },
];

const milestoneFields: FieldDef<Milestone>[] = [
  { key: "date", label: "Date", type: "date", column: true, required: true },
  { key: "title", label: "Milestone", column: true, required: true },
  { key: "status", label: "Status", type: "select", column: true, options: [{ value: "upcoming", label: "Upcoming" }, { value: "done", label: "Done" }, { value: "changed", label: "Changed by organizer" }] },
  { key: "note", label: "Note", type: "textarea", column: true },
  { key: "source", label: "Source", help: "Where this date came from. Organizer dates may change, so recheck." },
];

const questionFields: FieldDef<Question>[] = [
  { key: "question", label: "Question", type: "textarea", column: true, required: true },
  { key: "area", label: "Area", column: true },
  { key: "status", label: "Status", type: "select", column: true, options: [{ value: "open", label: "Open" }, { value: "resolved", label: "Resolved" }], render: (q) => <Badge tone={q.status === "open" ? "warn" : "good"}>{q.status === "open" ? "Open" : "Resolved"}</Badge> },
  { key: "resolution", label: "Resolution or source", type: "textarea" },
];

function StatusBadge({ s }: { s: TaskStatus }) {
  return <Badge tone={s === "done" ? "good" : s === "in-progress" ? "teal" : "muted"}>{STATUS_LABEL[s]}</Badge>;
}

function daysUntil(date: string): number | null {
  const t = Date.parse(date + "T23:59:59Z");
  if (Number.isNaN(t)) return null;
  return Math.ceil((t - Date.now()) / 86_400_000);
}

export function Overview() {
  const { ws, update } = useWorkspace();
  const overall = progress(ws.tasks);
  const open = ws.questions.filter((q) => q.status === "open");
  const pendingBrief = ws.requirements.filter((r) => r.status === "pending-brief").length;
  const handin = ws.milestones.find((m) => m.id === "ms-handin") ?? null;
  const handinDays = handin ? daysUntil(handin.date) : null;
  const nextTasks = ws.tasks.filter((t) => t.status !== "done").sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999")).slice(0, 6);
  const upcoming = [...ws.milestones].filter((m) => m.status !== "done").sort((a, b) => a.date.localeCompare(b.date));

  const setTask = (t: Task) => update((w) => ({ ...w, tasks: upsert(w.tasks, t) }));

  return (
    <>
      <PageHeader
        title="Overview"
        lead={<>Workspace for a cooling jacket for people working in extreme heat. <strong>{ws.meta.owner}</strong>'s independent challenge project. Not affiliated with or endorsed by ThermaLabs.</>}
      />

      <div className="banner banner-info">
        <strong>Stage: {ws.meta.stage}.</strong> {ws.meta.stageNote}
      </div>

      <div className="stats" style={{ marginBottom: "1.1rem" }}>
        <div className="stat"><div className="stat-label">Overall progress</div><div className="stat-value">{overall.percent}%</div><div className="muted small">{overall.done} of {overall.total} tasks done</div></div>
        <div className="stat"><div className="stat-label">Open questions</div><div className="stat-value">{open.length}</div></div>
        <div className="stat"><div className="stat-label">Requirements pending brief</div><div className="stat-value">{pendingBrief}</div></div>
        <div className="stat">
          <div className="stat-label">Final hand-in</div>
          <div className="stat-value">{handin ? (handinDays !== null && handinDays >= 0 ? `${handinDays} days` : handin.date) : "—"}</div>
          <div className="muted small">{handin ? handin.date + " (editable below)" : "Add a milestone with id ms-handin"}</div>
        </div>
      </div>

      <div className="grid-2">
        <Section title="Deliverable progress" aside={<span className="muted small">From task status. In progress counts as half.</span>}>
          {DELIVERABLES.map((d) => {
            const p = progress(ws.tasks.filter((t) => t.deliverable === d.id));
            return <ProgressBar key={d.id} label={d.label} percent={p.percent} detail={p.total ? `${p.done} of ${p.total} tasks done${p.inProgress ? `, ${p.inProgress} in progress` : ""}` : "No tasks yet. Add tasks below."} />;
          })}
        </Section>

        <Section title="Next tasks" aside={<Link href="#all-tasks" className="small">All tasks</Link>}>
          {nextTasks.length === 0 ? <p className="muted">All tasks are done.</p> : (
            <ul className="task-list">
              {nextTasks.map((t) => (
                <li key={t.id}>
                  <div className="grow">
                    <div>{t.title}</div>
                    <div className="muted small">{DELIV_OPTIONS.find((o) => o.value === t.deliverable)?.label} · due {t.due || "—"}</div>
                  </div>
                  <label className="sr-only" htmlFor={`ts-${t.id}`}>Status of {t.title}</label>
                  <select id={`ts-${t.id}`} className="inline-input" style={{ width: "auto" }} value={t.status} onChange={(e) => setTask({ ...t, status: e.target.value as TaskStatus })}>
                    {TASK_STATUS.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                  </select>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      <div style={{ height: "1.1rem" }} />

      <div className="grid-2">
        <Section title="Unresolved engineering questions">
          {open.length === 0 ? <p className="muted">No open questions.</p> : (
            <ul className="task-list">{open.map((q) => <li key={q.id}><Badge tone="warn">{q.area || "General"}</Badge><span className="grow">{q.question}</span></li>)}</ul>
          )}
        </Section>
        <Section title="Upcoming milestones" aside={<span className="muted small">Organizer dates may change. Recheck the source.</span>}>
          <ul className="task-list">
            {upcoming.map((m) => (
              <li key={m.id}><span className="num mono small" style={{ minWidth: "6.5rem" }}>{m.date}</span><span className="grow">{m.title}{m.status === "changed" && <> <Badge tone="warn">Changed</Badge></>}</span></li>
            ))}
          </ul>
        </Section>
      </div>

      <div style={{ height: "1.1rem" }} />

      <Section title="Project stage">
        <div className="form-grid">
          <TextField label="Current stage" value={ws.meta.stage} onChange={(v) => update((w) => ({ ...w, meta: { ...w.meta, stage: v } }))} />
          <div className="field-wide">
            <TextField label="Stage note" multiline value={ws.meta.stageNote} onChange={(v) => update((w) => ({ ...w, meta: { ...w.meta, stageNote: v } }))} />
          </div>
        </div>
      </Section>

      <Section title="Milestones" id="milestones">
        <RecordTable
          caption="Milestones"
          rows={[...ws.milestones].sort((a, b) => a.date.localeCompare(b.date))}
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
          createRow={(): Task => ({ id: newId("t"), title: "", deliverable: "general", status: "todo", due: "", note: "" })}
          onSave={setTask}
          onDelete={(id) => update((w) => ({ ...w, tasks: removeById(w.tasks, id) }))}
        />
      </Section>

      <Section title="Engineering questions" id="questions">
        <RecordTable
          caption="Engineering questions"
          rows={ws.questions}
          fields={questionFields}
          itemName="question"
          rowTitle={(q) => q.question.slice(0, 60)}
          createRow={(): Question => ({ id: newId("q"), question: "", area: "", status: "open", resolution: "" })}
          onSave={(q) => update((w) => ({ ...w, questions: upsert(w.questions, q) }))}
          onDelete={(id) => update((w) => ({ ...w, questions: removeById(w.questions, id) }))}
        />
      </Section>
    </>
  );
}
