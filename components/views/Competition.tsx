"use client";

import Link from "next/link";
import { useWorkspace } from "../WorkspaceProvider";
import { PageHeader, Section, SelectField, TextField, Badge } from "../ui";
import type { Competition as CompetitionData } from "@/lib/types";

const APP = [
  { value: "not-submitted", label: "Not submitted" }, { value: "submitted", label: "Submitted" },
  { value: "selected", label: "Selected" }, { value: "not-selected", label: "Not selected" },
] as const;
const DOC = [{ value: "not-received", label: "Not received" }, { value: "received", label: "Received" }, { value: "signed", label: "Signed" }] as const;
const BRIEF = [{ value: "not-received", label: "Not received" }, { value: "received", label: "Received" }] as const;
const AI = [{ value: "not-confirmed", label: "Not confirmed" }, { value: "permitted", label: "Confirmed: permitted" }, { value: "restricted", label: "Confirmed: restricted" }] as const;
const IP = [{ value: "not-reviewed", label: "Not reviewed" }, { value: "reviewed", label: "Reviewed" }] as const;
const METHOD = [{ value: "not-confirmed", label: "Not confirmed" }, { value: "confirmed", label: "Confirmed" }] as const;

export function Competition() {
  const { ws, update } = useWorkspace();
  const c = ws.competition;
  const set = (p: Partial<CompetitionData>) => update((w) => ({ ...w, competition: { ...w.competition, ...p } }));
  const official = ws.requirements.filter((r) => r.kind === "official");
  const deliverables = ws.requirements.filter((r) => r.kind === "deliverable");
  const sourceMilestones = [...ws.milestones].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <>
      <PageHeader
        title="Competition management"
        lead="Status of the application, agreements and brief, plus the public rules and dates. Record status only. Agreement, NDA and brief text never belongs in this public app."
      />

      <div className="banner banner-warn" role="note">
        <strong>Confidentiality.</strong> The technical brief and agreement are confidential. Enter official targets in <Link href="/requirements">Requirements</Link> only after
        receiving the brief: they stay in this browser. Never commit them, paste them into exports you share, or publish competition-specific designs before checking the agreement.
      </div>

      <Section title="Status">
        <div className="form-grid">
          <SelectField label="Application" value={c.applicationStatus} onChange={(v) => set({ applicationStatus: v })} options={APP} />
          <SelectField label="Entry agreement" value={c.agreementStatus} onChange={(v) => set({ agreementStatus: v })} options={DOC} />
          <SelectField label="NDA" value={c.ndaStatus} onChange={(v) => set({ ndaStatus: v })} options={DOC} />
          <SelectField label="Technical brief" value={c.briefStatus} onChange={(v) => set({ briefStatus: v })} options={BRIEF} help="Mission control suggests entering targets once this is Received." />
          <SelectField label="Permitted AI assistance" value={c.aiScopeStatus} onChange={(v) => set({ aiScopeStatus: v })} options={AI} help="What the agreement or organizer allows. Restricted or unconfirmed blocks AI-assisted competition design work." />
          <SelectField label="IP and publication terms" value={c.ipTermsStatus} onChange={(v) => set({ ipTermsStatus: v })} options={IP} help="Decides what may be published in this public repository." />
          <SelectField label="Submission method and formats" value={c.submissionMethodStatus} onChange={(v) => set({ submissionMethodStatus: v })} options={METHOD} />
        </div>
        <div className="form-grid" style={{ marginTop: "0.85rem" }}>
          <div className="field-wide"><TextField label="Eligibility notes" multiline value={c.eligibilityNotes} onChange={(v) => set({ eligibilityNotes: v })} /></div>
          <div className="field-wide"><TextField label="Notes" multiline value={c.notes} onChange={(v) => set({ notes: v })} help="Status and reminders only. No confidential text." /></div>
        </div>
      </Section>

      <div className="grid-2">
        <Section title="Official requirements recorded" aside={<Link className="small" href="/requirements">Requirements</Link>}>
          <p className="stat-value">{official.length}</p>
          <p className="muted small">{official.filter((r) => r.status === "pending-brief").length} still pending the brief. Targets are never invented: they stay "Pending official brief" until a sourced value exists.</p>
        </Section>
        <Section title="Submission deliverables" aside={<Link className="small" href="/submission">Submission centre</Link>}>
          <ul className="task-list">
            {deliverables.map((d) => <li key={d.id}><span className="mono small">{d.reqId}</span><span className="grow">{d.requirement}</span></li>)}
            {deliverables.length === 0 && <li className="muted">No deliverable records.</li>}
          </ul>
        </Section>
      </div>

      <Section title="Public dates" aside={<Link className="small" href="/board#milestones">Edit milestones</Link>}>
        <div className="table-wrap" tabIndex={0} role="region" aria-label="Competition dates">
          <table>
            <caption className="sr-only">Competition dates and their sources</caption>
            <thead><tr><th scope="col">Date</th><th scope="col">Milestone</th><th scope="col">Status</th><th scope="col">Note</th></tr></thead>
            <tbody>
              {sourceMilestones.map((m) => (
                <tr key={m.id}>
                  <td className="mono">{m.date}</td>
                  <td>{m.title}</td>
                  <td><Badge tone={m.status === "done" ? "good" : m.status === "changed" ? "warn" : "muted"}>{m.status}</Badge></td>
                  <td className="small">{m.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted small">Dates come from the organizer's public pages and can change. Recheck the source before relying on them.</p>
      </Section>
    </>
  );
}
