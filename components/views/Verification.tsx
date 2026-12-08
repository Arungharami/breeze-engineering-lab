"use client";

import Link from "next/link";
import { useState } from "react";
import { useWorkspace } from "../WorkspaceProvider";
import { PageHeader, Section, Badge } from "../ui";
import { RecordTable, type FieldDef } from "../RecordTable";
import { EVIDENCE_LABEL, EvidenceBadge, KindBadge, StatusBadge } from "./Requirements";
import { EVIDENCE_LEVEL, TEST_KIND, type Requirement, type TestPlan } from "@/lib/types";
import { newId, removeById, upsert } from "@/lib/ids";
import { traceabilityCsv } from "@/lib/exports";
import { downloadText, stamp } from "@/lib/download";

const EVIDENCE_HELP: Record<Requirement["evidenceLevel"], string> = {
  none: "Nothing yet",
  proposed: "Approach proposed, not checked",
  calculated: "Shown by hand or code calculation",
  simulated: "Shown by a model. Not a physical test",
  "bench-tested": "Measured on a bench prototype",
  validated: "Confirmed under representative conditions",
};

const TEST_STATUS = ["planned", "ready", "passed", "failed", "blocked"] as const;
const KIND_LABEL: Record<TestPlan["kind"], string> = {
  unit: "Unit test (software)", "calculation-validation": "Calculation validation", "thermal-bench": "Thermal bench", "electrical-bench": "Electrical bench",
  "battery-runtime": "Battery runtime", environmental: "Environmental", "sensor-calibration": "Sensor calibration", "fault-injection": "Fault injection",
  integration: "Integration", acceptance: "Acceptance",
};

function TestStatus({ s }: { s: TestPlan["status"] }) {
  return <Badge tone={s === "passed" ? "good" : s === "failed" ? "danger" : s === "blocked" ? "warn" : s === "ready" ? "info" : "muted"}>{s[0].toUpperCase() + s.slice(1)}</Badge>;
}

const testFields: FieldDef<TestPlan>[] = [
  { key: "testId", label: "Test ID", column: true, required: true, help: "e.g. TP-09" },
  { key: "title", label: "Title", column: true, required: true },
  { key: "kind", label: "Kind", type: "select", column: true, options: TEST_KIND.map((k) => ({ value: k, label: KIND_LABEL[k] })), render: (t) => KIND_LABEL[t.kind] },
  { key: "requirementIds", label: "Requirements covered", type: "strings", column: true, help: "Comma-separated requirement IDs, e.g. OFF-01, PT-01." },
  { key: "procedure", label: "Procedure", type: "textarea" },
  { key: "acceptance", label: "Acceptance criteria", type: "textarea", help: "Use official targets only once the brief provides them." },
  { key: "status", label: "Status", type: "select", column: true, options: TEST_STATUS.map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) })), render: (t) => <TestStatus s={t.status} />, help: "Mark passed only after the test was actually run and met its criteria." },
  { key: "evidenceLevel", label: "Evidence level produced", type: "select", column: true, options: EVIDENCE_LEVEL.map((e) => ({ value: e, label: EVIDENCE_LABEL[e] })), render: (t) => <EvidenceBadge level={t.evidenceLevel} /> },
  { key: "evidenceRef", label: "Evidence reference", help: "Log file, photo set, CI run or diary entry." },
  { key: "executedOn", label: "Executed on", type: "date", column: true },
];

export function Verification() {
  const { ws, update } = useWorkspace();
  const [level, setLevel] = useState<"all" | Requirement["evidenceLevel"]>("all");
  const setReq = (r: Requirement) => update((w) => ({ ...w, requirements: upsert(w.requirements, r) }));
  const counts = EVIDENCE_LEVEL.map((e) => ({ e, n: ws.requirements.filter((r) => r.evidenceLevel === e).length }));
  const rows = ws.requirements.filter((r) => level === "all" || r.evidenceLevel === level);
  const testById = new Map(ws.tests.map((t) => [t.testId, t]));
  const issues = ws.tests.filter((t) => t.status === "passed" && t.evidenceLevel === "simulated" && (t.kind.includes("bench") || t.kind === "environmental" || t.kind === "battery-runtime"));
  const unknownLinks = ws.requirements.flatMap((r) => r.testIds.filter((id) => !testById.has(id)).map((id) => `${r.reqId} → ${id}`));

  return (
    <>
      <PageHeader
        title="Verification and traceability"
        lead="Trace each requirement to its calculation, design decision, tests and evidence. Proposed, calculated, simulated, bench-tested and validated evidence are kept separate."
        actions={<>
          <button className="btn" onClick={() => downloadText(`breeze-traceability-${stamp()}.csv`, traceabilityCsv(ws), "text/csv")}>Download traceability CSV</button>
          <Link href="/report" className="btn btn-primary">Open report</Link>
        </>}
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
        {(issues.length > 0 || unknownLinks.length > 0) && (
          <div className="calc-errors" role="status">
            <strong>Traceability warnings</strong>
            <ul>
              {issues.map((t) => <li key={t.id}>{t.testId} is a physical test marked passed with simulated evidence. Physical tests need bench or field evidence.</li>)}
              {unknownLinks.map((l) => <li key={l}>Requirement link {l} does not match any test plan ID.</li>)}
            </ul>
          </div>
        )}
      </Section>

      <Section title="Traceability matrix" aside={<Link className="small" href="/requirements">Edit full requirements</Link>}>
        <div className="filters">
          <div className="field">
            <label htmlFor="f-level">Evidence level</label>
            <select id="f-level" value={level} onChange={(e) => setLevel(e.target.value as typeof level)}>
              <option value="all">All levels</option>
              {EVIDENCE_LEVEL.map((e) => <option key={e} value={e}>{EVIDENCE_LABEL[e]}</option>)}
            </select>
          </div>
          <span className="muted small" aria-live="polite">Showing {rows.length} of {ws.requirements.length}</span>
        </div>
        <div className="table-wrap" tabIndex={0} role="region" aria-label="Traceability matrix">
          <table>
            <caption className="sr-only">Requirement to calculation, decision, test and evidence</caption>
            <thead>
              <tr>
                <th scope="col">Requirement</th><th scope="col">Status</th><th scope="col">Calculation</th><th scope="col">Decision</th>
                <th scope="col">Tests</th><th scope="col">Evidence level</th><th scope="col">Evidence reference</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && <tr><td colSpan={7} className="empty">No requirements at this evidence level.</td></tr>}
              {rows.map((r) => (
                <tr key={r.id}>
                  <td style={{ minWidth: "15rem" }}><span className="mono">{r.reqId}</span> <KindBadge kind={r.kind} /><div>{r.requirement}</div></td>
                  <td><StatusBadge s={r.status} /></td>
                  <td className="small" style={{ minWidth: "9rem" }}>{r.calculationRef || <span className="muted">—</span>}</td>
                  <td className="small" style={{ minWidth: "9rem" }}>{r.decisionRef || <span className="muted">—</span>}</td>
                  <td className="nowrap">
                    {r.testIds.length === 0 ? <span className="muted">None</span> : r.testIds.map((id) => {
                      const t = testById.get(id);
                      return <div key={id}><span className="mono">{id}</span> {t ? <TestStatus s={t.status} /> : <Badge tone="warn">Unknown</Badge>}</div>;
                    })}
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
        <p className="notes">Simulated evidence shows what a model predicts. It never replaces a physical test of the built hardware.</p>
      </Section>

      <Section title="Test plans">
        <RecordTable
          caption="Test plans"
          rows={ws.tests}
          fields={testFields}
          itemName="test plan"
          rowTitle={(t) => t.testId}
          empty="No test plans yet."
          createRow={(): TestPlan => ({ id: newId("t"), testId: "", title: "", kind: "thermal-bench", procedure: "", acceptance: "", requirementIds: [], status: "planned", evidenceLevel: "none", evidenceRef: "", executedOn: "" })}
          onSave={(t) => update((w) => ({ ...w, tests: upsert(w.tests, t) }))}
          onDelete={(id) => update((w) => ({ ...w, tests: removeById(w.tests, id) }))}
        />
      </Section>
    </>
  );
}
