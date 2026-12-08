"use client";

import { useMemo, useState } from "react";
import { useWorkspace } from "../WorkspaceProvider";
import { PageHeader } from "../ui";
import { Markdown } from "../Markdown";
import { componentsCsv, diaryMarkdown, reportMarkdown, requirementsCsv, risksCsv, traceabilityCsv } from "@/lib/exports";
import { serializeWorkspace } from "@/lib/storage";
import { downloadText, stamp } from "@/lib/download";

/** The on-screen and printed report render the same Markdown as the download, so they cannot drift apart. */
export function Report() {
  const { ws } = useWorkspace();
  const [samples, setSamples] = useState(false);
  const md = useMemo(() => reportMarkdown(ws, { includeSamples: samples }), [ws, samples]);
  const sampleCount = ws.diary.filter((d) => d.sample).length;

  return (
    <>
      <div className="no-print">
        <PageHeader
          title="Report"
          lead="Full engineering report generated from the current workspace. Use the print button to save a PDF. The Markdown download has the same content."
          actions={
            <>
              <button className="btn btn-primary" onClick={() => window.print()}>Print or save PDF</button>
              <button className="btn" onClick={() => downloadText(`breeze-report-${stamp()}.md`, md, "text/markdown")}>Markdown</button>
              <button className="btn" onClick={() => downloadText(`breeze-requirements-${stamp()}.csv`, requirementsCsv(ws), "text/csv")}>Requirements CSV</button>
              <button className="btn" onClick={() => downloadText(`breeze-bom-${stamp()}.csv`, componentsCsv(ws), "text/csv")}>BOM CSV</button>
              <button className="btn" onClick={() => downloadText(`breeze-risks-${stamp()}.csv`, risksCsv(ws), "text/csv")}>Risk CSV</button>
              <button className="btn" onClick={() => downloadText(`breeze-traceability-${stamp()}.csv`, traceabilityCsv(ws), "text/csv")}>Traceability CSV</button>
              <button className="btn" onClick={() => downloadText(`breeze-design-diary-${stamp()}.md`, diaryMarkdown(ws, samples), "text/markdown")}>Diary</button>
              <button className="btn" onClick={() => downloadText(`breeze-workspace-${stamp()}.json`, serializeWorkspace(ws), "application/json")}>Workspace JSON</button>
            </>
          }
        />
        <label className="small" style={{ display: "flex", gap: "0.5rem", alignItems: "center", marginBottom: "1rem" }}>
          <input type="checkbox" checked={samples} onChange={(e) => setSamples(e.target.checked)} /> Include {sampleCount} sample diary {sampleCount === 1 ? "entry" : "entries"}
        </label>
      </div>
      <article className="report" aria-label="Engineering report">
        <Markdown text={md} />
      </article>
    </>
  );
}
