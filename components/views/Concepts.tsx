"use client";

import { useWorkspace } from "../WorkspaceProvider";
import { PageHeader, Section, NumberInput, TextField, Badge } from "../ui";
import { RecordTable, type FieldDef } from "../RecordTable";
import { newId, removeById, upsert } from "@/lib/ids";
import { fmt } from "@/lib/exports";
import type { Concept, Criterion, Workspace } from "@/lib/types";

const conceptFields: FieldDef<Concept>[] = [
  { key: "name", label: "Concept", column: true, required: true },
  { key: "principle", label: "Operating principle", type: "textarea", column: true },
  { key: "heatPath", label: "Heat-rejection or storage path", type: "textarea", column: true },
  { key: "ambientLimits", label: "Ambient limitations", type: "textarea", column: true },
  { key: "electricalDemand", label: "Electrical demand", type: "textarea", column: true },
  { key: "estimatedMass", label: "Estimated mass", help: "Leave blank until supported by a calculation or datasheet.", column: true },
  { key: "duration", label: "Duration", help: "Leave blank until supported.", column: true },
  { key: "maintenance", label: "Maintenance needs", type: "textarea" },
  { key: "evidence", label: "Evidence", type: "textarea", help: "Calculations, datasheets, papers, tests." },
  { key: "uncertainties", label: "Uncertainties", type: "textarea" },
];

const criterionFields: FieldDef<Criterion>[] = [
  { key: "name", label: "Criterion", column: true, required: true },
  { key: "weight", label: "Weight", type: "number", column: true, required: true, min: 0, help: "Relative importance. 0 excludes it." },
  { key: "note", label: "Note", column: true },
];

export function weightedScore(ws: Workspace, conceptId: string): { score: number | null; scored: number } {
  let num = 0;
  let den = 0;
  let scored = 0;
  for (const c of ws.criteria) {
    const v = ws.decision.scores[conceptId]?.[c.id];
    if (v == null || c.weight <= 0) continue;
    num += v * c.weight;
    den += c.weight;
    scored++;
  }
  return { score: den > 0 ? num / den : null, scored };
}

export function Concepts() {
  const { ws, update } = useWorkspace();
  const setScore = (conceptId: string, critId: string, v: number | null) =>
    update((w) => ({
      ...w,
      decision: { ...w.decision, scores: { ...w.decision.scores, [conceptId]: { ...(w.decision.scores[conceptId] ?? {}), [critId]: v } } },
    }));
  const activeCriteria = ws.criteria.filter((c) => c.weight > 0).length;

  return (
    <>
      <PageHeader
        title="Concept comparison"
        lead="Candidate cooling approaches. Record what is known, leave performance values blank until a calculation or source supports them, then score and explain your selection."
      />

      <Section title="Candidates">
        <RecordTable
          caption="Cooling concept candidates"
          rows={ws.concepts}
          fields={conceptFields}
          itemName="concept"
          rowTitle={(c) => c.name}
          createRow={() => ({ id: newId("c"), name: "", principle: "", heatPath: "", ambientLimits: "", electricalDemand: "", estimatedMass: "", duration: "", maintenance: "", evidence: "", uncertainties: "" })}
          onSave={(c) => update((w) => ({ ...w, concepts: upsert(w.concepts, c) }))}
          onDelete={(id) =>
            update((w) => {
              const scores = { ...w.decision.scores };
              delete scores[id];
              return { ...w, concepts: removeById(w.concepts, id), decision: { ...w.decision, scores, selectedConceptId: w.decision.selectedConceptId === id ? "" : w.decision.selectedConceptId } };
            })
          }
        />
      </Section>

      <Section title="Criteria and weights">
        <RecordTable
          caption="Comparison criteria"
          rows={ws.criteria}
          fields={criterionFields}
          itemName="criterion"
          rowTitle={(c) => c.name}
          createRow={() => ({ id: newId("k"), name: "", weight: 1, note: "" })}
          onSave={(c) => update((w) => ({ ...w, criteria: upsert(w.criteria, c) }))}
          onDelete={(id) => update((w) => ({ ...w, criteria: removeById(w.criteria, id) }))}
        />
      </Section>

      <Section title="Scoring matrix" aside={<span className="muted small">Score 0–5 (5 = best). Blank = not assessed. Total = weighted mean of scored criteria.</span>}>
        <div className="table-wrap" tabIndex={0} role="region" aria-label="Scoring matrix">
          <table>
            <caption className="sr-only">Concept scores by criterion</caption>
            <thead>
              <tr>
                <th scope="col">Criterion (weight)</th>
                {ws.concepts.map((c) => <th scope="col" key={c.id}>{c.name}</th>)}
              </tr>
            </thead>
            <tbody>
              {ws.criteria.map((k) => (
                <tr key={k.id}>
                  <th scope="row" style={{ position: "static", background: "transparent", whiteSpace: "normal" }}>{k.name} <span className="muted">({fmt(k.weight)})</span></th>
                  {ws.concepts.map((c) => (
                    <td key={c.id}>
                      <label className="sr-only" htmlFor={`sc-${c.id}-${k.id}`}>{`${c.name}, ${k.name} score`}</label>
                      <NumberInput id={`sc-${c.id}-${k.id}`} value={ws.decision.scores[c.id]?.[k.id] ?? null} min={0} max={5} step="1"
                        invalid={(() => { const v = ws.decision.scores[c.id]?.[k.id]; return v != null && (v < 0 || v > 5); })()}
                        onChange={(v) => setScore(c.id, k.id, v == null ? null : Math.max(0, Math.min(5, v)))} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td>Weighted score</td>
                {ws.concepts.map((c) => {
                  const s = weightedScore(ws, c.id);
                  return (
                    <td key={c.id} className="num">
                      {s.score == null ? "—" : fmt(s.score, 2)}
                      {s.scored < activeCriteria && <div className="muted small">{s.scored}/{activeCriteria} scored</div>}
                    </td>
                  );
                })}
              </tr>
            </tfoot>
          </table>
        </div>
        <p className="notes">Scores are judgement, not measurement. Record the evidence behind each score in the concept's Evidence field or in the diary.</p>
      </Section>

      <Section title="Selection">
        <div className="form-grid">
          <div className="field">
            <label htmlFor="sel-concept">Selected concept</label>
            <select id="sel-concept" value={ws.decision.selectedConceptId} onChange={(e) => update((w) => ({ ...w, decision: { ...w.decision, selectedConceptId: e.target.value } }))}>
              <option value="">Not selected yet</option>
              {ws.concepts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="field">
            <span className="field-label-like small muted">Status</span>
            {ws.decision.selectedConceptId ? <Badge tone="teal">Selected</Badge> : <Badge tone="warn">Pending. Score concepts against the official brief first.</Badge>}
          </div>
          <div className="field-wide">
            <TextField label="Rationale" multiline value={ws.decision.rationale} onChange={(v) => update((w) => ({ ...w, decision: { ...w.decision, rationale: v } }))} help="Why this concept beats the alternatives, which evidence supports it, and what would change the decision." />
          </div>
        </div>
      </Section>
    </>
  );
}
