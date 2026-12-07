"use client";

import Link from "next/link";
import { useWorkspace } from "../WorkspaceProvider";
import { PageHeader, Section, ProgressBar, Badge } from "../ui";
import { RecordTable, type FieldDef } from "../RecordTable";
import { EVIDENCE_LABEL } from "./Requirements";
import { progress } from "@/lib/calc";
import { metrics } from "@/lib/metrics";
import { DELIVERABLES, LIFECYCLE, type Question } from "@/lib/types";
import { newId, removeById, upsert } from "@/lib/ids";

const questionFields: FieldDef<Question>[] = [
  { key: "question", label: "Question", type: "textarea", column: true, required: true },
  { key: "area", label: "Area", column: true },
  { key: "status", label: "Status", type: "select", column: true, options: [{ value: "open", label: "Open" }, { value: "resolved", label: "Resolved" }], render: (q) => <Badge tone={q.status === "open" ? "warn" : "good"}>{q.status === "open" ? "Open" : "Resolved"}</Badge> },
  { key: "resolution", label: "Resolution or source", type: "textarea" },
];

function daysUntil(date: string): number | null {
  const t = Date.parse(date + "T23:59:59Z");
  if (Number.isNaN(t)) return null;
  return Math.ceil((t - Date.now()) / 86_400_000);
}

function Stat({ label, value, formula, detail, href }: { label: string; value: string | number; formula: string; detail?: string; href?: string }) {
  return (
    <div className="stat">
      <div className="stat-label">{href ? <Link href={href}>{label}</Link> : label}</div>
      <div className="stat-value">{value}</div>
      {detail && <div className="muted small">{detail}</div>}
      <div className="stat-formula" title="How this number is calculated">{formula}</div>
    </div>
  );
}

export function Overview() {
  const { ws, update } = useWorkspace();
  const m = metrics(ws);
  const open = ws.questions.filter((q) => q.status === "open");
  const handin = ws.milestones.find((x) => x.id === "ms-handin") ?? null;
  const handinDays = handin ? daysUntil(handin.date) : null;
  const upcoming = [...ws.milestones].filter((x) => x.status !== "done").sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5);
  const stageIndex = LIFECYCLE.indexOf(ws.meta.lifecycleStage as (typeof LIFECYCLE)[number]);

  return (
    <>
      <PageHeader
        title="Mission control"
        lead={<>Research platform for a cooling jacket for people working in extreme heat. <strong>{ws.meta.owner}</strong>'s independent challenge project. Not affiliated with or endorsed by ThermaLabs. Every number here is derived from your records.</>}
        actions={<Link href="/board" className="btn">Open task board</Link>}
      />

      <div className="banner banner-info">
        <strong>Stage: {ws.meta.stage}.</strong> {ws.meta.stageNote}
      </div>

      <Section title="Engineering lifecycle" aside={<Link className="small" href="/board#gates">Decision gates</Link>}>
        <ol className="pipeline" aria-label="Lifecycle stages">
          {LIFECYCLE.map((s, i) => (
            <li key={s} className={i < stageIndex ? "done" : i === stageIndex ? "current" : ""} aria-current={i === stageIndex ? "step" : undefined}>
              {s}
            </li>
          ))}
        </ol>
        <p className="muted small" style={{ marginTop: "0.5rem" }}>
          Current lifecycle stage: <strong>{ws.meta.lifecycleStage || "not set"}</strong>. Change it on the task board after the gate for the stage passes.
        </p>
      </Section>

      <div className="stats" style={{ marginBottom: "1.1rem" }}>
        <Stat label="Overall progress" value={`${m.progress.percent}%`} formula="(done + ½·active) ÷ tasks" detail={`${m.progress.done} of ${m.progress.total} tasks done`} href="/board" />
        <Stat label="Gate readiness" value={`${m.readiness.percent}%`} formula="passed gates ÷ gates" detail={`${m.readiness.gatesPassed} of ${m.readiness.gates} gates passed`} href="/board#gates" />
        <Stat label="Requirement traceability" value={m.requirements.total ? `${Math.round((m.requirements.traced / m.requirements.total) * 100)}%` : "—"} formula="reqs with check or test ÷ reqs" detail={`${m.requirements.traced} of ${m.requirements.total} linked`} href="/verification" />
        <Stat label="Evidence beyond proposal" value={m.requirements.strongEvidence} formula="calc + sim + bench + validated" detail={`of ${m.requirements.total} requirements`} href="/verification" />
        <Stat label="Risk register" value={`${m.risk.rated}/${m.risk.total}`} formula="rated risks / risks" detail={m.risk.rated ? `Highest RPN ${m.risk.maxRpn}${m.risk.openCritical ? `, ${m.risk.openCritical} open with severity ≥ 9` : ""}` : "No risks rated yet"} href="/risk" />
        <Stat label="Tests passed" value={`${m.tests.passed}/${m.tests.total}`} formula="test plans with status passed" detail={m.tests.failed ? `${m.tests.failed} failed` : "None failed"} href="/verification" />
        <Stat label="Research coverage" value={`${m.research.topicsCovered}/${m.research.topics}`} formula="topics with ≥ 1 record" detail={`${m.research.records} records`} href="/research" />
        <Stat label="Final hand-in" value={handin ? (handinDays !== null && handinDays >= 0 ? `${handinDays} days` : handin.date) : "—"} formula="milestone ms-handin − today" detail={handin ? handin.date : "Add milestone ms-handin"} href="/board#milestones" />
      </div>

      <div className="grid-2">
        <Section title="Recommended next actions" aside={<span className="muted small">Rule-based, from your records</span>}>
          {m.actions.length === 0 ? <p className="muted">Nothing outstanding.</p> : (
            <ol className="task-list">
              {m.actions.map((a, i) => <li key={i}><span className="grow"><Link href={a.href}>{a.text}</Link></span></li>)}
            </ol>
          )}
          {m.blocked > 0 && <p className="muted small">{m.blocked} open task{m.blocked === 1 ? " is" : "s are"} waiting on dependencies.</p>}
        </Section>
        <Section title="Pending decisions">
          {m.pendingDecisions.length === 0 ? <p className="muted">No decisions pending.</p> : (
            <ul className="task-list">{m.pendingDecisions.map((d) => <li key={d}><span className="grow">{d}</span></li>)}</ul>
          )}
        </Section>
      </div>

      <div className="grid-2">
        <Section title="Deliverable progress" aside={<span className="muted small">From task stages. Active stages count as half.</span>}>
          {DELIVERABLES.map((d) => {
            const p = progress(ws.tasks.filter((t) => t.deliverable === d.id));
            return <ProgressBar key={d.id} label={d.label} percent={p.percent} detail={p.total ? `${p.done} of ${p.total} tasks done${p.inProgress ? `, ${p.inProgress} active` : ""}` : "No tasks yet."} />;
          })}
        </Section>
        <Section title="Requirement evidence" aside={<Link className="small" href="/verification">Traceability</Link>}>
          <div className="bars" role="list" aria-label="Requirements by evidence level">
            {m.evidence.map((e) => (
              <div className="bar-row" role="listitem" key={e.level}>
                <span>{EVIDENCE_LABEL[e.level]}</span>
                <div className="bar-track" aria-hidden="true"><div className="bar-fill" style={{ width: m.requirements.total ? `${(e.count / m.requirements.total) * 100}%` : 0 }} /></div>
                <span className="bar-value">{e.count}</span>
              </div>
            ))}
          </div>
          <p className="notes">Simulated evidence is a model prediction, not a physical test.</p>
        </Section>
      </div>

      <div className="grid-2">
        <Section title="Unresolved engineering questions">
          {open.length === 0 ? <p className="muted">No open questions.</p> : (
            <ul className="task-list">{open.map((q) => <li key={q.id}><Badge tone="warn">{q.area || "General"}</Badge><span className="grow">{q.question}</span></li>)}</ul>
          )}
        </Section>
        <Section title="Upcoming milestones" aside={<span className="muted small">Organizer dates may change. Recheck the source.</span>}>
          {upcoming.length === 0 ? <p className="muted">No upcoming milestones.</p> : (
            <ul className="task-list">
              {upcoming.map((x) => (
                <li key={x.id}><span className="num mono small" style={{ minWidth: "6.5rem" }}>{x.date}</span><span className="grow">{x.title}{x.status === "changed" && <> <Badge tone="warn">Changed</Badge></>}</span></li>
              ))}
            </ul>
          )}
        </Section>
      </div>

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
