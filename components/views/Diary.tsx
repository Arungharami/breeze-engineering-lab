"use client";

import { useState } from "react";
import { useWorkspace } from "../WorkspaceProvider";
import { PageHeader, Section, Badge } from "../ui";
import { RecordTable, type FieldDef } from "../RecordTable";
import { diaryMarkdown } from "@/lib/exports";
import { downloadText, stamp } from "@/lib/download";
import { newId, removeById, upsert } from "@/lib/ids";
import type { DiaryEntry } from "@/lib/types";

const fields: FieldDef<DiaryEntry>[] = [
  { key: "date", label: "Date", type: "date", column: true, required: true },
  { key: "time", label: "Time", type: "time", column: true },
  { key: "title", label: "Title", column: true, required: true, render: (d) => <>{d.title}{d.sample && <> <Badge tone="warn">Sample</Badge></>}</> },
  { key: "question", label: "Engineering objective", type: "textarea", column: true },
  { key: "inputs", label: "Research performed and sources", type: "textarea" },
  { key: "alternatives", label: "Alternatives considered", type: "textarea" },
  { key: "decision", label: "Decision and justification", type: "textarea", column: true },
  { key: "calculations", label: "Calculations", type: "textarea", help: "Name the lab and inputs so the result can be reproduced." },
  { key: "result", label: "Observations or result", type: "textarea", help: "Say whether a result is calculated, simulated or measured." },
  { key: "evidence", label: "Evidence", type: "textarea", help: "Photos, logs, files. Keep confidential material out of public exports." },
  { key: "problems", label: "Problems encountered", type: "textarea" },
  { key: "changes", label: "Design changes", type: "textarea" },
  { key: "nextAction", label: "Next action", type: "textarea", column: true },
  { key: "activity", label: "Activity", type: "select", column: true, options: [{ value: "engineering", label: "Engineering design work" }, { value: "software", label: "Software platform work" }], help: "Only engineering entries count toward the competition diary." },
  { key: "sample", label: "This is a sample entry (shown with a SAMPLE label in exports)", type: "checkbox" },
];

export function Diary() {
  const { ws, update } = useWorkspace();
  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [kind, setKind] = useState<"all" | "real" | "sample">("all");
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  const entries = [...ws.diary]
    .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))
    .filter((d) => (!from || d.date >= from) && (!to || d.date <= to))
    .filter((d) => kind === "all" || (kind === "sample" ? d.sample : !d.sample))
    .filter((d) => {
      if (!terms.length) return true;
      const hay = Object.values(d).filter((v) => typeof v === "string").join(" ").toLowerCase();
      return terms.every((t) => hay.includes(t));
    });
  const samples = ws.diary.filter((d) => d.sample).length;
  return (
    <>
      <PageHeader
        title="Design diary"
        lead="A timestamped record, kept as you go, of each objective, the research, the options, the decision, the calculations and what happened."
        actions={
          <>
            <button className="btn" onClick={() => downloadText(`breeze-design-diary-${stamp()}.md`, diaryMarkdown(ws, true), "text/markdown")}>Markdown</button>
            <button className="btn" onClick={() => downloadText(`breeze-design-diary-no-samples-${stamp()}.md`, diaryMarkdown(ws, false), "text/markdown")}>Markdown without samples</button>
            <button className="btn" onClick={() => downloadText(`breeze-design-diary-${stamp()}.json`, JSON.stringify({ kind: "breeze-design-diary", exportedAt: new Date().toISOString(), entries: ws.diary }, null, 2), "application/json")}>JSON backup</button>
            <button className="btn" onClick={() => window.print()}>Print</button>
          </>
        }
      />
      {samples > 0 && (
        <div className="banner banner-warn">
          {samples} sample {samples === 1 ? "entry is" : "entries are"} marked <strong>Sample</strong>. Delete or relabel them before submission.
        </div>
      )}
      <Section title="Entries">
        <div className="filters no-print" role="search">
          <div className="field" style={{ flex: "1 1 14rem" }}>
            <label htmlFor="d-q">Search entries</label>
            <input id="d-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Words in any field" />
          </div>
          <div className="field"><label htmlFor="d-from">From</label><input id="d-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
          <div className="field"><label htmlFor="d-to">To</label><input id="d-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} /></div>
          <div className="field">
            <label htmlFor="d-kind">Entries</label>
            <select id="d-kind" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
              <option value="all">All</option><option value="real">Real entries only</option><option value="sample">Samples only</option>
            </select>
          </div>
          <span className="muted small" aria-live="polite">Showing {entries.length} of {ws.diary.length}</span>
        </div>
        <RecordTable
          caption="Design diary entries"
          rows={entries}
          fields={fields}
          itemName="entry"
          rowTitle={(d) => `${d.date} ${d.title}`}
          rowClass={(d) => (d.sample ? "row-sample" : undefined)}
          empty="No entries match these filters."
          createRow={(): DiaryEntry => {
            const now = new Date();
            const pad = (n: number) => String(n).padStart(2, "0");
            return {
              id: newId("d"), date: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`, time: `${pad(now.getHours())}:${pad(now.getMinutes())}`,
              title: "", question: "", inputs: "", alternatives: "", decision: "", calculations: "", result: "", evidence: "", problems: "", changes: "", nextAction: "", sample: false, activity: "engineering",
            };
          }}
          onSave={(d) => update((w) => ({ ...w, diary: upsert(w.diary, d) }))}
          onDelete={(id) => update((w) => ({ ...w, diary: removeById(w.diary, id) }))}
        />
      </Section>
    </>
  );
}
