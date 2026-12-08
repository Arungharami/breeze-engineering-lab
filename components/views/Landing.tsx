"use client";

import Link from "next/link";
import { useState } from "react";
import { useWorkspace } from "../WorkspaceProvider";
import { RenderImage } from "../RenderImage";
import { TechnicalDrawing } from "../TechnicalDrawing";
import { ANATOMY, MODEL, PRODUCT, type SubsystemId } from "@/lib/product";
import { metrics } from "@/lib/metrics";
import { readiness } from "@/lib/readiness";
import { manifest } from "@/lib/gallery";

const FEATURES: { name: string; subsystem: SubsystemId; text: string }[] = [
  { name: "Textile shell", subsystem: "garment", text: "Graphite ripstop shell with reinforced seams, bound edges and side mesh panels." },
  { name: "Inner thermal interface", subsystem: "interface", text: "Contact zones inside the liner where heat leaves the body." },
  { name: "Cooling distribution zones", subsystem: "cooling", text: "Chest and back zones linked to the cooling subsystem. The medium depends on the concept chosen." },
  { name: "Replaceable cooling subsystem", subsystem: "cooling", text: "Removable cartridges in upper-back pockets, placeholders for the selected mechanism." },
  { name: "Battery module", subsystem: "power", text: "Removable pack on the lower back, apart from the heat-rejection area." },
  { name: "Embedded controller", subsystem: "control", text: "Runs six operating states, including fault and emergency shutdown." },
  { name: "Temperature and humidity sensors", subsystem: "sensing", text: "Candidate skin-side, battery and ambient sensing positions." },
  { name: "Manual control interface", subsystem: "ui", text: "Three glove-friendly buttons and a status ring on the left chest." },
  { name: "Protective electronics", subsystem: "safety", text: "Independent hardware protection that works whatever the firmware does." },
  { name: "Serviceable connections", subsystem: "power", text: "Quick-disconnect points so modules can be charged, cleaned and replaced." },
];

const PRINCIPLES = [
  { title: "Heat transfer", text: "Heat must cross the interface layers by conduction and convection. Each layer adds thermal resistance, which the thermal lab estimates." },
  { title: "Heat storage or rejection", text: "Collected heat is either stored (phase-change, ice) or rejected to the surroundings. Active systems also reject their own electrical input." },
  { title: "Electrical energy management", text: "Runtime depends on usable battery energy, conversion efficiency and duty cycle. Thermal watts and electrical watts are kept separate." },
  { title: "Adaptive cooling", text: "A rule-based controller adjusts cooling from sensor readings and the wearer's commands. Learning-based control is optional and only if data justifies it." },
  { title: "Modular construction", text: "Removable modules make charging, cleaning, repair and replacement possible, and let the cooling mechanism change without redesigning the garment." },
  { title: "Independent safety protection", text: "Battery protection, fuses and thermal cut-outs must act on their own. Firmware and AI are never the only barrier." },
];

export function Landing() {
  const { ws, ready } = useWorkspace();
  const [drawing, setDrawing] = useState<"front" | "rear">("rear");
  const [feature, setFeature] = useState(0);
  const m = ready ? metrics(ws) : null;
  const r = ready ? readiness(ws) : null;
  const f = FEATURES[feature];
  const sub = ANATOMY.find((a) => a.id === f.subsystem)!;
  const produced = manifest.entries.filter((e) => e.produced).length;

  return (
    <div className="landing">
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="eyebrow">Conceptual design · Model revision {MODEL.revision}</p>
          <h1 id="hero-title">{PRODUCT.name}</h1>
          <p className="hero-tagline">{PRODUCT.tagline}</p>
          <p className="hero-problem">
            People who work in extreme heat need to lose heat their bodies cannot shed on their own. BREEZE is a wearable cooling system concept that moves heat away from the torso with modular, serviceable subsystems and independent safety protection.
          </p>
          <p className="hero-disclosure" role="note">
            <strong>Concept, not a product.</strong> No prototype has been built or tested. Performance, runtime and mass are not yet known and are not shown.
          </p>
          <div className="btn-row hero-actions">
            <Link className="btn btn-primary" href="/studio">Explore 3D design</Link>
            <Link className="btn" href="/mission">Open engineering lab</Link>
            <Link className="btn" href="/specifications">View technical specifications</Link>
          </div>
        </div>
        <figure className="hero-figure">
          <RenderImage id="R01" priority sizes="(max-width: 900px) 100vw, 58vw" className="hero-img" />
          <figcaption>Real-time three.js render of the conceptual model. Not a photograph and not a built prototype.</figcaption>
        </figure>
      </section>

      <section className="landing-section" aria-labelledby="problem-title">
        <div className="landing-head">
          <p className="eyebrow">The engineering problem</p>
          <h2 id="problem-title">Moving heat away from a working body</h2>
        </div>
        <div className="landing-cols">
          <p>Hot air, radiant heat from processes and the sun, physical work and protective clothing all add to the heat a body has to lose. When the surroundings are close to or above skin temperature, the body depends more on sweating, and humid air limits how much sweat can evaporate.</p>
          <p>A wearable system has to remove useful amounts of heat for a full shift while staying light enough to wear, safe against electrical, thermal and condensation hazards, and practical to charge, clean and repair. Every one of those targets is set by the official brief, which is still pending.</p>
          <p className="muted">This project does not claim that the concept prevents heat-related illness. That would need physiological evidence, standards and testing that do not exist yet.</p>
        </div>
      </section>

      <section className="landing-section" aria-labelledby="anatomy-title">
        <div className="landing-head">
          <p className="eyebrow">Product anatomy</p>
          <h2 id="anatomy-title">Ten configurable features, one consistent model</h2>
          <p className="muted">Every element is proposed and can change once the official requirements and the trade-off analysis are complete.</p>
        </div>
        <div className="anatomy-explorer">
          <div>
            <div className="btn-row" role="group" aria-label="Drawing view">
              <button className="btn btn-small" aria-pressed={drawing === "front"} onClick={() => setDrawing("front")}>Front</button>
              <button className="btn btn-small" aria-pressed={drawing === "rear"} onClick={() => setDrawing("rear")}>Rear</button>
            </div>
            <TechnicalDrawing view={drawing} compact />
          </div>
          <div>
            <ol className="feature-list">
              {FEATURES.map((x, i) => (
                <li key={x.name}>
                  <button type="button" className={`feature-btn ${i === feature ? "active" : ""}`} aria-pressed={i === feature} onClick={() => setFeature(i)}>
                    <span className="feature-no" aria-hidden="true">{ANATOMY.find((a) => a.id === x.subsystem)!.n}</span> {x.name}
                  </button>
                </li>
              ))}
            </ol>
            <div className="feature-detail" aria-live="polite">
              <h3>{f.name}</h3>
              <p>{f.text}</p>
              <p className="small muted">Subsystem {sub.n}: {sub.name}. Status: proposed, not validated.</p>
              <Link className="small" href={`/anatomy#${sub.id}`}>Open the subsystem sheet</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-section" aria-labelledby="principles-title">
        <div className="landing-head">
          <p className="eyebrow">Engineering principles</p>
          <h2 id="principles-title">What the design has to respect</h2>
        </div>
        <div className="principles">
          {PRINCIPLES.map((p) => (
            <div className="principle" key={p.title}>
              <h3>{p.title}</h3>
              <p>{p.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="landing-section" aria-labelledby="evidence-title">
        <div className="landing-head">
          <p className="eyebrow">Research and verification</p>
          <h2 id="evidence-title">Evidence status, counted from the records</h2>
          <p className="muted">Read from the workspace in this browser. A new visitor sees the public starting data.</p>
        </div>
        {m && r ? (
          <div className="evidence-grid">
            <div className="evidence-cell"><div className="evidence-value">{m.requirements.pendingBrief}</div><div className="evidence-label">requirements waiting for the official brief</div></div>
            <div className="evidence-cell"><div className="evidence-value">{m.requirements.strongEvidence} / {m.requirements.total}</div><div className="evidence-label">requirements with bench-tested or validated evidence</div></div>
            <div className="evidence-cell"><div className="evidence-value">{m.tests.passed} / {m.tests.total}</div><div className="evidence-label">test plans passed (software and calculation checks only so far)</div></div>
            <div className="evidence-cell"><div className="evidence-value">{m.research.topicsCovered} / {m.research.topics}</div><div className="evidence-label">research topics with at least one source</div></div>
            <div className="evidence-cell"><div className="evidence-value">{m.readiness.gatesPassed} / {m.readiness.gates}</div><div className="evidence-label">decision gates passed</div></div>
            <div className="evidence-cell"><div className="evidence-value">{r.passed} / {r.total}</div><div className="evidence-label">submission readiness checks passing</div></div>
          </div>
        ) : <p className="loading" role="status">Loading evidence status…</p>}
        <p className="small muted" style={{ marginTop: "0.8rem" }}>No cooling capacity, runtime, mass or temperature figures are shown, because none has been calculated from sourced inputs or measured. Physical testing: none.</p>
      </section>

      <section className="landing-section" aria-labelledby="project-title">
        <div className="landing-head">
          <p className="eyebrow">Project overview</p>
          <h2 id="project-title">{PRODUCT.platform}</h2>
          <p className="muted">{PRODUCT.subtitle}</p>
        </div>
        <dl className="project-facts">
          <div><dt>Engineering workspace</dt><dd><Link href="/mission">Mission control</Link> and 20 engineering pages</dd></div>
          <div><dt>3D and renders</dt><dd><Link href="/studio">3D design studio</Link> · <Link href="/gallery">{produced} rendered views</Link></dd></div>
          <div><dt>Source code</dt><dd><a href={PRODUCT.repo} rel="noopener noreferrer">GitHub repository</a></dd></div>
          <div><dt>Technical documentation</dt><dd><a href={`${PRODUCT.repo}/tree/main/docs`} rel="noopener noreferrer">docs/ in the repository</a> · <Link href="/report">Full report</Link></dd></div>
          <div><dt>Current release</dt><dd>Software {PRODUCT.release} (software maturity, not design validation)</dd></div>
          <div><dt>Project lead</dt><dd>{PRODUCT.lead}</dd></div>
        </dl>
        <p className="disclaimer-block">{PRODUCT.disclaimer}</p>
      </section>
    </div>
  );
}
