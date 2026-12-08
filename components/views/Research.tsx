"use client";

import { useState } from "react";
import { useWorkspace } from "../WorkspaceProvider";
import { PageHeader, Section, Badge, SafeLink } from "../ui";
import { RecordTable, type FieldDef } from "../RecordTable";
import { RESEARCH_TOPICS, type ResearchRecord } from "@/lib/types";
import { newId, removeById, upsert } from "@/lib/ids";

const STATUS_LABEL: Record<ResearchRecord["status"], string> = { "to-review": "To review", reviewed: "Reviewed", cited: "Cited in report" };

function doiLink(v: string): string {
  const t = v.trim();
  return /^10\.\d{4,9}\//.test(t) ? `https://doi.org/${t}` : t;
}

const fields: FieldDef<ResearchRecord>[] = [
  { key: "topic", label: "Topic", type: "select", column: true, options: RESEARCH_TOPICS.map((t) => ({ value: t, label: t })) },
  { key: "title", label: "Title", column: true, required: true, help: "Copy exactly from the source. Never write a citation you have not seen." },
  { key: "authors", label: "Authors or organisation", column: true },
  { key: "published", label: "Published (date, venue)" },
  { key: "doiOrUrl", label: "DOI or URL", column: true, help: "A DOI like 10.xxxx/… or a full https:// address.", render: (r) => r.doiOrUrl ? <SafeLink href={doiLink(r.doiOrUrl)}>{r.doiOrUrl.length > 38 ? r.doiOrUrl.slice(0, 36) + "…" : r.doiOrUrl}</SafeLink> : <span className="muted">—</span> },
  { key: "keyFindings", label: "Key findings", type: "textarea", help: "Your summary after reading. Leave blank until you have read it." },
  { key: "limitations", label: "Limitations", type: "textarea" },
  { key: "methodology", label: "Research methodology", type: "textarea", help: "Experiment, simulation, review or standard. From the source, after reading." },
  { key: "parameters", label: "Engineering parameters reported", type: "textarea", help: "Values with units exactly as the source reports them." },
  { key: "conditions", label: "Experimental conditions", type: "textarea", help: "Ambient temperature, humidity, activity, subjects, duration." },
  { key: "relevance", label: "Relevance to BREEZE", type: "textarea" },
  { key: "status", label: "Status", type: "select", column: true, options: (Object.keys(STATUS_LABEL) as ResearchRecord["status"][]).map((s) => ({ value: s, label: STATUS_LABEL[s] })), render: (r) => <Badge tone={r.status === "cited" ? "good" : r.status === "reviewed" ? "info" : "muted"}>{STATUS_LABEL[r.status]}</Badge> },
  { key: "metadataVerified", label: "Bibliographic details checked against the publisher or Crossref", type: "checkbox", column: true, render: (r) => r.metadataVerified ? <Badge tone="good">Verified</Badge> : <Badge tone="warn">Unverified</Badge> },
  { key: "verifiedNote", label: "Verification note", help: "How and when you checked the details." },
];

export function Research() {
  const { ws, update } = useWorkspace();
  const [topic, setTopic] = useState("all");
  const [q, setQ] = useState("");
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  const rows = ws.research
    .filter((r) => topic === "all" || r.topic === topic)
    .filter((r) => !terms.length || terms.every((t) => `${r.title} ${r.authors} ${r.keyFindings} ${r.relevance}`.toLowerCase().includes(t)));
  const unverified = ws.research.filter((r) => !r.metadataVerified).length;

  return (
    <>
      <PageHeader
        title="Research intelligence centre"
        lead="Literature library organised by topic. Each record keeps the source, your findings, limitations and whether the bibliographic details were verified."
      />
      <div className="banner banner-info" role="note">
        This library only holds sources you have found and checked. Nothing here is generated: no papers, DOIs or findings are filled in automatically.
        Mark a record verified only after checking the details against the publisher, Crossref or the official page.
      </div>

      <Section title="Coverage by topic">
        <div className="bars" role="list" aria-label="Records per topic">
          {RESEARCH_TOPICS.map((t) => {
            const n = ws.research.filter((r) => r.topic === t).length;
            const max = Math.max(1, ...RESEARCH_TOPICS.map((x) => ws.research.filter((r) => r.topic === x).length));
            return (
              <div className="bar-row" role="listitem" key={t}>
                <span>{t}</span>
                <div className="bar-track" aria-hidden="true">{n > 0 && <div className="bar-fill" style={{ width: `${(n / max) * 100}%` }} />}</div>
                <span className="bar-value">{n === 0 ? "none" : n}</span>
              </div>
            );
          })}
        </div>
      </Section>

      <Section title="Library" aside={unverified > 0 ? <Badge tone="warn">{unverified} unverified</Badge> : undefined}>
        <div className="filters" role="search">
          <div className="field" style={{ flex: "1 1 14rem" }}>
            <label htmlFor="r-q">Search</label>
            <input id="r-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Title, author, findings" />
          </div>
          <div className="field">
            <label htmlFor="r-topic">Topic</label>
            <select id="r-topic" value={topic} onChange={(e) => setTopic(e.target.value)}>
              <option value="all">All topics</option>
              {RESEARCH_TOPICS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <span className="muted small" aria-live="polite">Showing {rows.length} of {ws.research.length}</span>
        </div>
        <RecordTable
          caption="Research library"
          rows={rows}
          fields={fields}
          itemName="source"
          rowTitle={(r) => r.title}
          empty="No sources match. Add a source you have read."
          createRow={(): ResearchRecord => ({ id: newId("res"), topic: topic === "all" ? RESEARCH_TOPICS[0] : topic, title: "", authors: "", published: "", doiOrUrl: "", keyFindings: "", limitations: "", relevance: "", methodology: "", parameters: "", conditions: "", status: "to-review", metadataVerified: false, verifiedNote: "" })}
          onSave={(r) => update((w) => ({ ...w, research: upsert(w.research, r) }))}
          onDelete={(id) => update((w) => ({ ...w, research: removeById(w.research, id) }))}
        />
      </Section>
    </>
  );
}
