"use client";

import { useWorkspace } from "../WorkspaceProvider";
import { PageHeader, Section, Badge } from "../ui";
import { RecordTable, type FieldDef } from "../RecordTable";
import { newId, removeById, upsert } from "@/lib/ids";
import Link from "next/link";
import { CONTROL_STATES, type OperatingState, type Subsystem } from "@/lib/types";

const subFields: FieldDef<Subsystem>[] = [
  { key: "name", label: "Subsystem", column: true, required: true },
  { key: "role", label: "Role", type: "textarea", column: true },
  { key: "inputs", label: "Inputs", type: "textarea", column: true },
  { key: "outputs", label: "Outputs", type: "textarea", column: true },
  { key: "candidateParts", label: "Candidate parts", type: "textarea", column: true },
  { key: "openQuestions", label: "Open questions", type: "textarea" },
  {
    key: "status", label: "Status", type: "select", column: true,
    options: [{ value: "proposed", label: "Proposed" }, { value: "under-review", label: "Under review" }, { value: "validated", label: "Validated" }],
    render: (s) => <Badge tone={s.status === "validated" ? "good" : s.status === "under-review" ? "teal" : "muted"}>{s.status === "under-review" ? "Under review" : s.status === "validated" ? "Validated" : "Proposed"}</Badge>,
  },
];

const stateFields: FieldDef<OperatingState>[] = [
  { key: "state", label: "State", type: "select", column: true, options: CONTROL_STATES.map((s) => ({ value: s, label: s.replace("_", " ") })), render: (s) => <Badge tone={s.state === "EMERGENCY_SHUTDOWN" ? "danger" : s.state === "FAULT" ? "warn" : s.state === "OFF" ? "muted" : "info"}>{s.state.replace("_", " ")}</Badge> },
  { key: "behaviour", label: "Behaviour", type: "textarea", column: true },
  { key: "entry", label: "Entered when", type: "textarea", column: true },
  { key: "exit", label: "Transitions out", type: "textarea", column: true },
  { key: "faultDetection", label: "Fault detection", type: "textarea", column: true },
  { key: "response", label: "Proposed response", type: "textarea", column: true },
  { key: "notes", label: "Notes", type: "textarea" },
];

type Box = { x: number; y: number; t: string; s: string; heat?: boolean };
const W = 170;
const H = 56;
const BOXES: Box[] = [
  { x: 20, y: 30, t: "Battery", s: "stored electrical energy" },
  { x: 230, y: 30, t: "Protection + conversion", s: "BMS, fuse, DC-DC" },
  { x: 470, y: 30, t: "Controller", s: "states, control, faults" },
  { x: 710, y: 30, t: "User controls", s: "buttons, status, alerts" },
  { x: 230, y: 150, t: "Sensors", s: "temperature, flow, battery" },
  { x: 710, y: 150, t: "Actuators", s: "pump, fans, compressor" },
  { x: 20, y: 270, t: "Wearer", s: "body heat", heat: true },
  { x: 230, y: 270, t: "Cooling mechanism", s: "skin interface", heat: true },
  { x: 470, y: 270, t: "Heat rejection / storage", s: "radiator, reservoir, PCM", heat: true },
  { x: 710, y: 270, t: "Ambient or store", s: "final heat destination", heat: true },
];

function Diagram() {
  return (
    <figure style={{ margin: 0 }}>
      <svg className="diagram" viewBox="0 0 900 345" role="img" aria-labelledby="arch-title arch-desc">
        <title id="arch-title">System architecture block diagram</title>
        <desc id="arch-desc">
          Power flows from the battery through protection and conversion to the controller, sensors and actuators. The user controls and sensors send signals to the controller,
          which commands the actuators. The actuators drive the cooling mechanism and heat rejection. Heat flows from the wearer to the cooling mechanism, then to heat rejection or storage, then to ambient air or a store.
        </desc>
        <defs>
          {[["ap", "#2563eb"], ["as", "#0f766e"], ["ah", "#c2410c"]].map(([id, c]) => (
            <marker key={id} id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0 0 L10 5 L0 10 z" fill={c} />
            </marker>
          ))}
        </defs>
        {/* power */}
        <path className="p" d="M190 58 H228" markerEnd="url(#ap)" />
        <path className="p" d="M400 58 H468" markerEnd="url(#ap)" />
        <path className="p" d="M315 86 V148" markerEnd="url(#ap)" />
        <path className="p" d="M315 118 H805 V148" markerEnd="url(#ap)" />
        {/* signal */}
        <path className="s" d="M710 58 H642" markerEnd="url(#as)" />
        <path className="s" d="M400 178 H555 V88" markerEnd="url(#as)" />
        <path className="s" d="M610 86 V102 H760 V148" markerEnd="url(#as)" />
        <path className="s" d="M315 270 V208" markerEnd="url(#as)" />
        <path className="s" d="M795 206 V240 H580 V268" markerEnd="url(#as)" />
        <path className="s" d="M795 240 H360 V268" markerEnd="url(#as)" />
        {/* heat */}
        <path className="h" d="M190 298 H228" markerEnd="url(#ah)" />
        <path className="h" d="M400 298 H468" markerEnd="url(#ah)" />
        <path className="h" d="M640 298 H708" markerEnd="url(#ah)" />
        {BOXES.map((b) => (
          <g key={b.t} className={`blk ${b.heat ? "heat" : ""}`}>
            <rect x={b.x} y={b.y} width={W} height={H} rx="6" />
            <text x={b.x + W / 2} y={b.y + 24} textAnchor="middle">{b.t}</text>
            <text className="sub" x={b.x + W / 2} y={b.y + 42} textAnchor="middle">{b.s}</text>
          </g>
        ))}
      </svg>
      <figcaption className="legend">
        <span className="lp">Electrical power</span>
        <span className="ls">Signal or command</span>
        <span className="lh">Heat flow</span>
      </figcaption>
    </figure>
  );
}

export function Architecture() {
  const { ws, update } = useWorkspace();
  return (
    <>
      <PageHeader title="System architecture" lead="Subsystems, interfaces and operating states for the jacket." />
      <div className="banner banner-warn" role="note">
        <strong>Design specification pending engineering validation.</strong> Blocks and states describe intent. They have not been validated by analysis or test.
      </div>
      <Section title="Block diagram">
        <Diagram />
      </Section>
      <Section title="Subsystems">
        <RecordTable
          caption="Subsystems"
          rows={ws.subsystems}
          fields={subFields}
          itemName="subsystem"
          rowTitle={(s) => s.name}
          createRow={(): Subsystem => ({ id: newId("s"), name: "", role: "", inputs: "", outputs: "", candidateParts: "", openQuestions: "", status: "proposed" })}
          onSave={(s) => update((w) => ({ ...w, subsystems: upsert(w.subsystems, s) }))}
          onDelete={(id) => update((w) => ({ ...w, subsystems: removeById(w.subsystems, id) }))}
        />
      </Section>
      <Section title="Operating states" aside={<span className="muted small">OFF → MANUAL ⇄ AUTO ⇄ ECO; any active state → FAULT; E-stop or battery over-temperature → EMERGENCY SHUTDOWN. <Link href="/control">Try the simulator</Link></span>}>
        <RecordTable
          caption="Operating states"
          rows={ws.states}
          fields={stateFields}
          itemName="state"
          rowTitle={(s) => s.state}
          createRow={(): OperatingState => ({ id: newId("st"), state: "MANUAL", behaviour: "", entry: "", exit: "", faultDetection: "", response: "", notes: "" })}
          onSave={(s) => update((w) => ({ ...w, states: upsert(w.states, s) }))}
          onDelete={(id) => update((w) => ({ ...w, states: removeById(w.states, id) }))}
        />
        <p className="notes">Each fault response needs a detection threshold, a reaction time and a test before it counts as validated. See docs/sensors-and-control.md.</p>
      </Section>
    </>
  );
}
