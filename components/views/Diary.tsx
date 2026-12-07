"use client";

import { useWorkspace } from "../WorkspaceProvider";
import { PageHeader, Section, Badge } from "../ui";
import { RecordTable, type FieldDef } from "../RecordTable";
import { diaryMarkdown } from "@/lib/exports";
import { downloadText, stamp } from "@/lib/download";
import { newId, removeById, upsert } from "@/lib/ids";
import type { DiaryEntry } from "@/lib/types";

const fields: FieldDef<DiaryEntry>[] = [
  { key: "date", label: "Date", type: "date", column: true, required: true },
  { key: "title", label: "Title", column: true, required: true, render: (d) => <>{d.title}{d.sample && <> <Badge tone="warn">Sample</Badge></>}</> },
  { key: "question", label: "Question", type: "textarea", column: true },
  { key: "inputs", label: "Inputs and sources", type: "textarea" },
  { key: "alternatives", label: "Alternatives considered", type: "textarea" },
  { key: "decision", label: "Decision", type: "textarea", column: true },
  { key: "result", label: "Result or failure", type: "textarea" },
  { key: "nextAction", label: "Next action", type: "textarea", column: true },
  { key: "sample", label: "This is a sample entry (shown with a SAMPLE label in exports)", type: "checkbox" },
];

export function Diary() {
  const { ws, update } = useWorkspace();
  const entries = [...ws.diary].sort((a, b) => b.date.localeCompare(a.date));
  const samples = ws.diary.filter((d) => d.sample).length;
  return (
    <>
      <PageHeader
        title="Design diary"
        lead="A short record, kept as you go, of each question, the evidence used, the options, the decision and what happened."
        actions={
          <>
            <button className="btn" onClick={() => downloadText(`breeze-design-diary-${stamp()}.md`, diaryMarkdown(ws, true), "text/markdown")}>Download Markdown</button>
            <button className="btn" onClick={() => downloadText(`breeze-design-diary-no-samples-${stamp()}.md`, diaryMarkdown(ws, false), "text/markdown")}>Download without samples</button>
          </>
        }
      />
      {samples > 0 && (
        <div className="banner banner-warn">
          {samples} sample {samples === 1 ? "entry is" : "entries are"} marked <strong>Sample</strong>. Delete or relabel them before submission.
        </div>
      )}
      <Section title="Entries">
        <RecordTable
          caption="Design diary entries"
          rows={entries}
          fields={fields}
          itemName="entry"
          rowTitle={(d) => `${d.date} ${d.title}`}
          rowClass={(d) => (d.sample ? "row-sample" : undefined)}
          createRow={() => ({ id: newId("d"), date: new Date().toISOString().slice(0, 10), title: "", question: "", inputs: "", alternatives: "", decision: "", result: "", nextAction: "", sample: false })}
          onSave={(d) => update((w) => ({ ...w, diary: upsert(w.diary, d) }))}
          onDelete={(id) => update((w) => ({ ...w, diary: removeById(w.diary, id) }))}
        />
      </Section>
    </>
  );
}
