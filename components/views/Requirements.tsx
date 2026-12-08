"use client";

import { useState } from "react";
import { useWorkspace } from "../WorkspaceProvider";
import { PageHeader, Section, Badge } from "../ui";
import { RecordTable, type FieldDef } from "../RecordTable";
import { EVIDENCE_LEVEL, REQ_KIND, REQ_STATUS, type Requirement } from "@/lib/types";
import { newId, removeById, upsert } from "@/lib/ids";
import { requirementsCsv } from "@/lib/exports";
import { downloadText, stamp } from "@/lib/download";
import { PENDING } from "@/lib/seed";

export const KIND_LABEL: Record<Requirement["kind"], string> = { official: "Official", assumption: "Assumption", "proposed-target": "Proposed target", deliverable: "Submission deliverable" };
export const STATUS_LABEL: Record<Requirement["status"], string> = { "pending-brief": "Pending brief", draft: "Draft", agreed: "Agreed", verified: "Verified", "at-risk": "At risk" };
export const EVIDENCE_LABEL: Record<Requirement["evidenceLevel"], string> = { none: "None", proposed: "Proposed", calculated: "Calculated", simulated: "Simulated", "bench-tested": "Bench-tested", validated: "Validated" }

export function EvidenceBadge({ level }: { level: Requirement["evidenceLevel"] }) {
  const tone = level === "validated" || level === "bench-tested" ? "good" : level === "simulated" ? "sim" : level === "calculated" ? "info" : "muted";
  return <Badge tone={tone}>{EVIDENCE_LABEL[level]}</Badge>;
};

export function KindBadge({ kind }: { kind: Requirement["kind"] }) {
  return <Badge tone={kind === "official" ? "info" : kind === "deliverable" ? "teal" : "warn"}>{KIND_LABEL[kind]}</Badge>;
}
export function StatusBadge({ s }: { s: Requirement["status"] }) {
  return <Badge tone={s === "verified" ? "good" : s === "at-risk" || s === "pending-brief" ? "warn" : s === "agreed" ? "teal" : "muted"}>{STATUS_LABEL[s]}</Badge>;
}

const fields: FieldDef<Requirement>[] = [
  { key: "reqId", label: "ID", column: true, required: true, help: "OFF- official, ASM- assumption, PT- proposed target, DEL- deliverable." },
  { key: "kind", label: "Type", type: "select", column: true, options: REQ_KIND.map((k) => ({ value: k, label: KIND_LABEL[k] })), render: (r) => <KindBadge kind={r.kind} /> },
  { key: "requirement", label: "Requirement", type: "textarea", column: true, required: true },
  { key: "target", label: "Target", column: true, help: `Leave as "${PENDING}" until the brief gives a number.`, render: (r) => r.target === PENDING ? <Badge tone="warn">{PENDING}</Badge> : r.target || <span className="muted">—</span> },
  { key: "units", label: "Units", column: true },
  { key: "conditions", label: "Operating conditions", type: "textarea", column: true },
  { key: "source", label: "Source", type: "textarea", help: "Public page, brief section, standard or your own assumption." },
  { key: "verificationMethod", label: "Verification method", type: "textarea" },
  { key: "plannedCheck", label: "Planned check", type: "textarea" },
  { key: "calculationRef", label: "Calculation reference", help: "Lab and calculation name, e.g. Thermal lab › Cooling demand." },
  { key: "decisionRef", label: "Design decision reference", help: "Diary entry or concept decision that this requirement drives." },
  { key: "testIds", label: "Linked test IDs", type: "strings", column: true, help: "Comma-separated test plan IDs, e.g. TP-01, TP-04." },
  { key: "evidenceLevel", label: "Evidence level", type: "select", column: true, options: EVIDENCE_LEVEL.map((e) => ({ value: e, label: EVIDENCE_LABEL[e] })), render: (r) => <EvidenceBadge level={r.evidenceLevel} />, help: "Proposed → calculated → simulated → bench-tested → validated. Simulated results are never physical tests." },
  { key: "evidenceRef", label: "Evidence reference", help: "Calculation name, file, test record or link." },
  { key: "status", label: "Status", type: "select", column: true, options: REQ_STATUS.map((s) => ({ value: s, label: STATUS_LABEL[s] })), render: (r) => <StatusBadge s={r.status} /> },
  { key: "notes", label: "Notes", type: "textarea" },
];

export function Requirements() {
  const { ws, update } = useWorkspace();
  const [kind, setKind] = useState<"all" | Requirement["kind"]>("all");
  const [status, setStatus] = useState<"all" | Requirement["status"]>("all");
  const rows = ws.requirements.filter((r) => (kind === "all" || r.kind === kind) && (status === "all" || r.status === status));
  const counts = REQ_KIND.map((k) => [k, ws.requirements.filter((r) => r.kind === k).length] as const);

  return (
    <>
      <PageHeader
        title="Requirements"
        lead="Official requirements come from the organizer. Assumptions and proposed targets are yours until the brief confirms them. Exact targets stay pending until the official brief arrives."
        actions={<button className="btn" onClick={() => downloadText(`breeze-requirements-${stamp()}.csv`, requirementsCsv(ws), "text/csv")}>Download CSV</button>}
      />
      <div className="banner banner-warn">
        The official brief is confidential under the NDA. This app stores data only in this browser. Do not commit brief contents to the public repository.
      </div>
      <Section title="Requirement records" aside={<span className="muted small">{counts.map(([k, n]) => `${n} ${KIND_LABEL[k].toLowerCase()}`).join(" · ")}</span>}>
        <div className="btn-row" style={{ marginBottom: "0.75rem" }}>
          <label htmlFor="f-kind" className="small">Type</label>
          <select id="f-kind" style={{ width: "auto" }} value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
            <option value="all">All types</option>
            {REQ_KIND.map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
          </select>
          <label htmlFor="f-status" className="small">Status</label>
          <select id="f-status" style={{ width: "auto" }} value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
            <option value="all">All statuses</option>
            {REQ_STATUS.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </select>
          <span className="muted small" aria-live="polite">Showing {rows.length} of {ws.requirements.length}</span>
        </div>
        <RecordTable
          caption="Requirements"
          rows={rows}
          fields={fields}
          itemName="requirement"
          rowTitle={(r) => r.reqId}
          createRow={(): Requirement => ({
            id: newId("r"), reqId: "", requirement: "", kind: "assumption", target: PENDING, units: "", conditions: "", source: "",
            verificationMethod: "", plannedCheck: "", calculationRef: "", decisionRef: "", testIds: [], evidenceLevel: "none", evidenceRef: "", status: "draft", notes: "",
          })}
          onSave={(r) => update((w) => ({ ...w, requirements: upsert(w.requirements, r) }))}
          onDelete={(id) => update((w) => ({ ...w, requirements: removeById(w.requirements, id) }))}
          empty="No requirements match these filters."
        />
      </Section>
    </>
  );
}
