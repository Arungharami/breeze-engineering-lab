"use client";

import { useState } from "react";
import { useWorkspace } from "../WorkspaceProvider";
import { PageHeader, Section, Badge } from "../ui";
import { RecordTable, type FieldDef } from "../RecordTable";
import { rpn } from "@/lib/calc";
import { risksCsv } from "@/lib/exports";
import { downloadText, stamp } from "@/lib/download";
import { newId, removeById, upsert } from "@/lib/ids";
import type { Risk as RiskRecord } from "@/lib/types";

const STATUS: RiskRecord["status"][] = ["open", "mitigated", "accepted", "closed"];
const rating = (label: string, help: string, key: keyof RiskRecord & ("severity" | "occurrence" | "detection" | "residualSeverity" | "residualOccurrence" | "residualDetection"), column = false): FieldDef<RiskRecord> =>
  ({ key, label, type: "number", min: 1, max: 10, integer: true, column, help });

function RpnBadge({ value }: { value: number | null }) {
  if (value == null) return <Badge tone="muted">Unrated</Badge>;
  return <Badge tone={value >= 200 ? "danger" : value >= 100 ? "warn" : "good"}>{value}</Badge>;
}

const fields: FieldDef<RiskRecord>[] = [
  { key: "riskId", label: "ID", column: true, required: true },
  { key: "hazard", label: "Hazard", column: true, required: true },
  { key: "failureMode", label: "Failure mode", type: "textarea", column: true },
  { key: "effect", label: "Effect on the wearer or system", type: "textarea" },
  { key: "cause", label: "Cause", type: "textarea" },
  rating("Severity (S)", "1 = negligible … 10 = hazardous without warning. Whole numbers.", "severity", true),
  rating("Occurrence (O)", "1 = remote … 10 = almost certain.", "occurrence", true),
  rating("Detection (D)", "1 = almost certainly detected before harm … 10 = cannot be detected.", "detection", true),
  { key: "id", label: "RPN", column: true, columnOnly: true, render: (r) => <RpnBadge value={rpn(r.severity, r.occurrence, r.detection)} /> },
  { key: "mitigation", label: "Mitigation", type: "textarea", help: "Prefer independent hardware protections (fuse, BMS, thermal cut-out) over software for severe hazards." },
  { key: "owner", label: "Owner", column: true },
  { key: "verification", label: "How the mitigation is verified", type: "textarea", help: "Link a test plan ID where possible." },
  rating("Residual severity", "After mitigation.", "residualSeverity"),
  rating("Residual occurrence", "After mitigation.", "residualOccurrence"),
  rating("Residual detection", "After mitigation.", "residualDetection"),
  { key: "status", label: "Status", type: "select", column: true, options: STATUS.map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) })) },
];

export function Risk() {
  const { ws, update } = useWorkspace();
  const [sort, setSort] = useState<"id" | "rpn">("id");
  const rows = [...ws.risks].sort((a, b) => sort === "rpn" ? (rpn(b.severity, b.occurrence, b.detection) ?? -1) - (rpn(a.severity, a.occurrence, a.detection) ?? -1) : a.riskId.localeCompare(b.riskId));
  const rated = ws.risks.filter((r) => rpn(r.severity, r.occurrence, r.detection) != null);

  // Severity × occurrence matrix of rated risks.
  const cell = (s: number, o: number) => rated.filter((r) => Math.ceil(r.severity! / 2) === s && Math.ceil(r.occurrence! / 2) === o);

  return (
    <>
      <PageHeader
        title="Risk register and FMEA"
        lead="Failure modes and effects analysis for the jacket. RPN = severity × occurrence × detection, each rated 1–10. Ratings start blank: rate them from evidence, not guesses."
        actions={<>
          <button className="btn" onClick={() => downloadText(`breeze-risks-${stamp()}.csv`, risksCsv(ws), "text/csv")}>Download CSV</button>
          <button className="btn" onClick={() => window.print()}>Print</button>
        </>}
      />
      <div className="banner banner-warn" role="note">
        This register supports design review. It is not a safety certification and does not show compliance with any standard.
        Any trial on people needs independent ethics and safety review first. Software and AI must never replace independent hardware safety protections.
      </div>

      <div className="grid-2">
        <Section title="Summary">
          <div className="stats">
            <div className="stat"><div className="stat-label">Risks</div><div className="stat-value">{ws.risks.length}</div></div>
            <div className="stat"><div className="stat-label">Rated</div><div className="stat-value">{rated.length}</div></div>
            <div className="stat"><div className="stat-label">Open</div><div className="stat-value">{ws.risks.filter((r) => r.status === "open").length}</div></div>
            <div className="stat"><div className="stat-label">Highest RPN</div><div className="stat-value">{rated.length ? Math.max(...rated.map((r) => rpn(r.severity, r.occurrence, r.detection)!)) : "—"}</div></div>
          </div>
        </Section>
        <Section title="Severity × occurrence (rated risks)">
          {rated.length === 0 ? <p className="muted">Rate risks to populate the matrix.</p> : (
            <div className="table-wrap">
              <table>
                <caption className="sr-only">Risk IDs by severity band (rows) and occurrence band (columns)</caption>
                <thead><tr><th scope="col">S \ O</th>{[1, 2, 3, 4, 5].map((o) => <th scope="col" key={o} className="num">{o * 2 - 1}–{o * 2}</th>)}</tr></thead>
                <tbody>
                  {[5, 4, 3, 2, 1].map((s) => (
                    <tr key={s}><th scope="row">{s * 2 - 1}–{s * 2}</th>{[1, 2, 3, 4, 5].map((o) => <td key={o} className="small">{cell(s, o).map((r) => r.riskId).join(", ")}</td>)}</tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>
      </div>

      <Section title="FMEA" aside={
        <div className="btn-row">
          <label htmlFor="rk-sort" className="small">Sort by</label>
          <select id="rk-sort" style={{ width: "auto" }} value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}><option value="id">ID</option><option value="rpn">RPN (highest first)</option></select>
        </div>
      }>
        <RecordTable
          caption="FMEA risk register"
          rows={rows}
          fields={fields}
          itemName="risk"
          rowTitle={(r) => `${r.riskId} ${r.hazard}`}
          createRow={(): RiskRecord => ({ id: newId("rk"), riskId: `R-${String(ws.risks.length + 1).padStart(2, "0")}`, hazard: "", failureMode: "", effect: "", cause: "", severity: null, occurrence: null, detection: null, mitigation: "", owner: "", verification: "", residualSeverity: null, residualOccurrence: null, residualDetection: null, status: "open" })}
          onSave={(r) => update((w) => ({ ...w, risks: upsert(w.risks, r) }))}
          onDelete={(id) => update((w) => ({ ...w, risks: removeById(w.risks, id) }))}
        />
        <p className="notes">RPN ≥ 200 is shown red and ≥ 100 amber as a review prompt only. Treat any severity of 9–10 as needing mitigation regardless of RPN.</p>
      </Section>
    </>
  );
}
