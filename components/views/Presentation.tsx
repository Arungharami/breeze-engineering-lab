"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useWorkspace } from "../WorkspaceProvider";
import { RenderImage } from "../RenderImage";
import { TechnicalDrawing } from "../TechnicalDrawing";
import { ANATOMY, MODEL, PRODUCT } from "@/lib/product";
import { metrics } from "@/lib/metrics";
import { readiness } from "@/lib/readiness";
import { weightedScore } from "@/lib/concepts";

function Slide({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="slide" aria-labelledby={`slide-${n}`}>
      <div className="slide-no" aria-hidden="true">{String(n).padStart(2, "0")}</div>
      <h2 id={`slide-${n}`}>{title}</h2>
      {children}
      <footer className="slide-foot">{PRODUCT.name} · concept {MODEL.revision} · conceptual, not validated</footer>
    </section>
  );
}

export function Presentation() {
  const { ws } = useWorkspace();
  const m = metrics(ws);
  const r = readiness(ws);
  const ranked = ws.concepts.map((c) => ({ c, s: weightedScore(ws, c.id) })).sort((a, b) => (b.s.score ?? -1) - (a.s.score ?? -1));
  const selected = ws.concepts.find((c) => c.id === ws.decision.selectedConceptId);

  return (
    <div className="presentation">
      <div className="no-print presentation-bar">
        <p className="small">Supplementary judge-facing presentation and concept brochure. The five official deliverables are prepared in the <Link href="/submission">Submission centre</Link>. Submit optional material only if the competition allows it.</p>
        <button className="btn btn-primary" onClick={() => window.print()}>Print or save as PDF</button>
      </div>

      <section className="slide slide-cover" aria-labelledby="cover-title">
        <div>
          <p className="eyebrow">Concept brochure</p>
          <h1 id="cover-title">{PRODUCT.name}</h1>
          <p className="hero-tagline">{PRODUCT.tagline}</p>
          <p className="small">{PRODUCT.lead} · {PRODUCT.disclaimer}</p>
        </div>
        <RenderImage id="R01" sizes="(max-width: 900px) 100vw, 60vw" />
      </section>

      <Slide n={1} title="Engineering challenge">
        <p>Design a wearable cooling system for people working in extreme heat that can be built, is mathematically supported and is safe. Exact targets come from the official brief, which is pending.</p>
        <p className="small muted">Public rules: any cooling method is allowed; appearance is not judged.</p>
      </Slide>
      <Slide n={2} title="Research objective">
        <p>Find the architecture that removes the most useful heat per kilogram and per watt-hour within the brief&apos;s limits, with independent safety protection and serviceable modules.</p>
        <p className="small">Research library: {m.research.records} sources across {m.research.topicsCovered} of {m.research.topics} topics.</p>
      </Slide>
      <Slide n={3} title="Product concept">
        <p>A sleeveless vest carrying a thermal interface on the chest and back, replaceable cooling cartridges, a removable battery, an embedded controller, sensors and a glove-friendly control panel.</p>
        <ol className="two-col small">{ANATOMY.map((a) => <li key={a.id}>{a.name}</li>)}</ol>
      </Slide>
      <Slide n={4} title="Design visualisation">
        <div className="slide-images"><RenderImage id="R02" sizes="50vw" /><RenderImage id="R11" sizes="50vw" /></div>
        <p className="small muted">Real-time three.js renders of the conceptual model. Not photographs; not a built prototype.</p>
      </Slide>
      <Slide n={5} title="Exploded assembly">
        <div className="slide-images"><RenderImage id="R07" sizes="50vw" /><TechnicalDrawing view="rear" compact /></div>
      </Slide>
      <Slide n={6} title="Thermal architecture">
        <p>Heat path: body → interface zones → distribution → cartridges → storage or rejection to ambient. The mechanism in the cartridges is chosen in the concept trade-off.</p>
        <RenderImage id="R12" sizes="70vw" />
      </Slide>
      <Slide n={7} title="Electrical architecture">
        <p>Battery → independent protection (protection circuit, fuse, thermal cut-out) → conversion → controller → actuators, sensors and user panel. Protection acts without firmware.</p>
        <p className="small">Proposed protection: {ws.power.protectionNotes}</p>
      </Slide>
      <Slide n={8} title="Mathematical feasibility">
        <p>The thermal and electrical labs compute cooling demand, storage duration, heat rejection, conduction, convection, evaporation, thermoelectric performance, runtime and battery sizing, each with formulas, units and working. Results are only as good as their sourced inputs.</p>
        <p className="small">Status: {r.deliverables.find((d) => d.id === "calculations")!.passed} of {r.deliverables.find((d) => d.id === "calculations")!.checks.length} calculation readiness checks pass.</p>
      </Slide>
      <Slide n={9} title="Innovation">
        <p>Mechanism-agnostic, modular architecture: the garment, interface and power system stay the same while the cooling cartridge changes, so the trade-off can follow the evidence instead of the other way round.</p>
        <p className="small">Concept ranking ({selected ? `selected: ${selected.name}` : "no concept selected yet"}): {ranked.map((x) => `${x.c.name} ${x.s.score == null ? "unscored" : x.s.score.toFixed(1)}`).join(" · ")}</p>
      </Slide>
      <Slide n={10} title="Safety">
        <p>{ws.risks.length} hazards in the register; {m.risk.rated} rated. Hardware protection is independent of firmware and AI. No certification or standards compliance is claimed.</p>
      </Slide>
      <Slide n={11} title="Buildability">
        <p>Construction plan: {ws.submission.construction.length} step(s) recorded. BOM: {ws.components.length} line(s); prices and part numbers are added only from verified sources.</p>
      </Slide>
      <Slide n={12} title="Limitations and next steps">
        <ul className="small">
          <li>Official targets pending; no concept validated.</li>
          <li>First-order models only; twin and simulator uncalibrated.</li>
          <li>Geometry is illustrative; no CAD or prototype.</li>
          <li>Submission readiness: {r.passed} of {r.total} checks pass.</li>
        </ul>
      </Slide>
    </div>
  );
}
