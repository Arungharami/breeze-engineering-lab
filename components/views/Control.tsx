"use client";

import Link from "next/link";
import { useEffect, useReducer, useRef, useState } from "react";
import { useWorkspace } from "../WorkspaceProvider";
import { PageHeader, Section, NumberField, TextField, SimBadge, Badge } from "../ui";
import { INITIAL_CONTROLLER, step, type ControlEvent, type ControllerState, type SimSensors } from "@/lib/control";
import type { ControlConfig } from "@/lib/types";

const DEFAULT_SENSORS: SimSensors = { skinC: 35, ambientC: 40, rhPct: 40, batterySocPct: 80, batteryTempC: 30, flowOk: true, sensorOk: true };

function Slider({ id, label, value, min, max, step: st = 0.5, unit, onChange }: { id: string; label: string; value: number; min: number; max: number; step?: number; unit: string; onChange: (v: number) => void }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}: <span className="num">{value}</span> {unit}</label>
      <input id={id} type="range" min={min} max={max} step={st} value={value} onChange={(e) => onChange(Number(e.target.value))} aria-valuetext={`${value} ${unit}`} />
    </div>
  );
}

export function Control() {
  const { ws, update } = useWorkspace();
  const cfg = ws.control;
  const cfgRef = useRef(cfg);
  cfgRef.current = cfg;
  const [ctl, dispatch] = useReducer((s: ControllerState, e: ControlEvent) => step(s, e, cfgRef.current), INITIAL_CONTROLLER);
  const [sensors, setSensors] = useState<SimSensors>(DEFAULT_SENSORS);
  const [running, setRunning] = useState(false);
  const sensorsRef = useRef(sensors);
  sensorsRef.current = sensors;
  const setCfg = (p: Partial<ControlConfig>) => update((w) => ({ ...w, control: { ...w.control, ...p } }));
  const setS = (p: Partial<SimSensors>) => setSensors((s) => ({ ...s, ...p }));

  useEffect(() => {
    if (!running) return;
    const h = setInterval(() => dispatch({ type: "TICK", sensors: sensorsRef.current }), 1000);
    return () => clearInterval(h);
  }, [running]);

  const tick = () => dispatch({ type: "TICK", sensors });
  const isOff = ctl.mode === "OFF";
  const latched = ctl.mode === "FAULT" || ctl.mode === "EMERGENCY_SHUTDOWN";

  return (
    <>
      <PageHeader
        title="Control system simulator"
        lead="Explore the proposed rule-based control logic: OFF, MANUAL, AUTO, ECO, FAULT and EMERGENCY SHUTDOWN. Every sensor value here is simulated."
        actions={<Link className="btn" href="/architecture">State table</Link>}
      />
      <div className="banner banner-warn" role="note">
        <strong>Simulation only.</strong> Sensor values are set with sliders, not read from hardware. Thresholds are placeholders, not safety limits.
        The real jacket needs independent hardware protection (battery management, fuses, thermal cut-outs) that works whatever the firmware or any AI does.
      </div>

      <div className="calc-layout">
        <Section title="Virtual control panel" aside={<SimBadge />}>
          <div className="panel-display" role="status" aria-live="polite" aria-atomic="true">
            <div className="small">MODE</div>
            <div className="state">{ctl.mode.replace("_", " ")}</div>
            <div className="small" style={{ marginTop: "0.4rem" }}>COOLING OUTPUT <span className="num">{Math.round(ctl.outputPct)}%</span></div>
            <div className="level-meter" aria-hidden="true"><div style={{ width: `${ctl.outputPct}%` }} /></div>
            <div className="small" style={{ marginTop: "0.4rem" }}>STEP {ctl.t}</div>
            {ctl.faults.length > 0 && <div className="fault small" style={{ marginTop: "0.4rem" }}>FAULT: {ctl.faults.join("; ")}</div>}
          </div>
          <div className="btn-row" style={{ marginTop: "0.8rem" }}>
            <button className="btn btn-primary" onClick={() => dispatch({ type: "POWER_ON" })} disabled={!isOff}>Power on</button>
            <button className="btn" onClick={() => dispatch({ type: "POWER_OFF" })} disabled={isOff}>Power off</button>
            {(["MANUAL", "AUTO", "ECO"] as const).map((m) => (
              <button key={m} className="btn" aria-pressed={ctl.mode === m} disabled={isOff || latched} onClick={() => dispatch({ type: "SET_MODE", mode: m })}>{m}</button>
            ))}
          </div>
          <div className="btn-row" style={{ marginTop: "0.6rem" }}>
            <button className="btn" onClick={() => dispatch({ type: "ACK_FAULT" })} disabled={ctl.mode !== "FAULT"}>Acknowledge fault</button>
            <button className="btn btn-estop" onClick={() => dispatch({ type: "ESTOP" })}>EMERGENCY STOP</button>
          </div>
          <p className="muted small">Emergency stop latches. Only Power off resets it, as on a physical latching switch.</p>
          <div style={{ marginTop: "0.6rem" }}>
            <Slider id="lvl" label="Manual level" value={ctl.manualLevelPct} min={0} max={100} step={5} unit="%" onChange={(v) => dispatch({ type: "SET_LEVEL", pct: v })} />
          </div>
          <div className="btn-row" style={{ marginTop: "0.8rem" }}>
            <button className="btn" onClick={tick}>Step once</button>
            <button className="btn" aria-pressed={running} onClick={() => setRunning((r) => !r)}>{running ? "Pause" : "Run (1 step/s)"}</button>
          </div>
        </Section>

        <Section title="Simulated sensors" aside={<SimBadge />}>
          <div className="form-grid">
            <Slider id="s-skin" label="Skin interface" value={sensors.skinC} min={10} max={45} unit="°C" onChange={(v) => setS({ skinC: v })} />
            <Slider id="s-amb" label="Ambient" value={sensors.ambientC} min={0} max={55} unit="°C" onChange={(v) => setS({ ambientC: v })} />
            <Slider id="s-rh" label="Relative humidity" value={sensors.rhPct} min={0} max={100} step={1} unit="%" onChange={(v) => setS({ rhPct: v })} />
            <Slider id="s-soc" label="Battery charge" value={sensors.batterySocPct} min={0} max={100} step={1} unit="%" onChange={(v) => setS({ batterySocPct: v })} />
            <Slider id="s-bt" label="Battery temperature" value={sensors.batteryTempC} min={0} max={80} unit="°C" onChange={(v) => setS({ batteryTempC: v })} />
          </div>
          <div className="form-grid" style={{ marginTop: "0.6rem" }}>
            <div className="field field-check"><label htmlFor="s-flow"><input id="s-flow" type="checkbox" checked={sensors.flowOk} onChange={(e) => setS({ flowOk: e.target.checked })} /> Flow / actuator feedback OK</label></div>
            <div className="field field-check"><label htmlFor="s-ok"><input id="s-ok" type="checkbox" checked={sensors.sensorOk} onChange={(e) => setS({ sensorOk: e.target.checked })} /> Skin sensor connected</label></div>
          </div>
          <button className="btn btn-small" style={{ marginTop: "0.6rem" }} onClick={() => setSensors(DEFAULT_SENSORS)}>Reset sensors</button>
          <h3>Event log</h3>
          <div className="log" role="log" aria-label="Controller event log">
            {ctl.log.length === 0 ? <span className="muted">No events yet. Power on to start.</span> : [...ctl.log].reverse().map((l, i) => <div key={i}>[{l.t}] {l.msg}</div>)}
          </div>
        </Section>
      </div>

      <Section title="Rules and thresholds" aside={<Badge tone="warn">Placeholders, not safety limits</Badge>}>
        <div className="form-grid">
          <NumberField label="Skin low limit" unit="°C" value={cfg.skinLowC} onChange={(v) => setCfg({ skinLowC: v })} />
          <NumberField label="Skin high limit" unit="°C" value={cfg.skinHighC} onChange={(v) => setCfg({ skinHighC: v })} />
          <NumberField label="Battery over-temperature (FAULT)" unit="°C" value={cfg.batteryHighC} onChange={(v) => setCfg({ batteryHighC: v })} />
          <NumberField label="Battery shutdown (EMERGENCY)" unit="°C" value={cfg.batteryShutdownC} onChange={(v) => setCfg({ batteryShutdownC: v })} />
          <NumberField label="Battery critically low (FAULT)" unit="%" value={cfg.batteryLowPct} onChange={(v) => setCfg({ batteryLowPct: v })} />
          <NumberField label="AUTO → ECO below" unit="%" value={cfg.ecoEnterPct} onChange={(v) => setCfg({ ecoEnterPct: v })} />
          <NumberField label="AUTO skin setpoint" unit="°C" value={cfg.autoSetpointC} onChange={(v) => setCfg({ autoSetpointC: v })} />
          <NumberField label="AUTO gain" unit="%/K" value={cfg.autoGainPctPerK} min={0} onChange={(v) => setCfg({ autoGainPctPerK: v })} />
          <NumberField label="ECO maximum level" unit="%" value={cfg.ecoMaxLevelPct} min={0} max={100} onChange={(v) => setCfg({ ecoMaxLevelPct: v })} />
        </div>
        <div style={{ marginTop: "0.85rem" }}><TextField label="Source for thresholds" multiline value={cfg.source} onChange={(v) => setCfg({ source: v })} help="Replace placeholders with limits cited from the brief or a standard." /></div>
        <div className="formula" tabIndex={0} role="region" aria-label="Formula" style={{ marginTop: "0.85rem" }}>{`MANUAL: output = manual level
AUTO:   output = clamp(gain × (T_skin − setpoint), 0, 100)
ECO:    output = min(AUTO output, ECO maximum)
Any fault → FAULT (output 0); acknowledge only after faults clear → MANUAL
Battery temperature ≥ shutdown → EMERGENCY SHUTDOWN (latched)
AUTO and charge ≤ ECO threshold → ECO`}</div>
      </Section>

      <Section title="Protection layers: software control versus independent hardware" aside={<Badge tone="warn">Proposed</Badge>}>
        <div className="layers-diagram" role="list" aria-label="Protection layers from outermost to innermost">
          <div className="layer layer-hw" role="listitem">
            <div className="layer-title">Layer 1. Independent hardware protection</div>
            <p className="small">Battery protection circuit (over- and under-voltage, overcurrent, short circuit, over-temperature), main fuse, thermal cut-out on heat-producing parts, manual power disconnect.</p>
            <p className="small"><strong>Acts without firmware or AI.</strong> Disconnects power even if the controller has crashed. Not modelled in this simulator.</p>
          </div>
          <div className="layer layer-fw" role="listitem">
            <div className="layer-title">Layer 2. Firmware state machine (simulated above)</div>
            <p className="small">FAULT and latched EMERGENCY SHUTDOWN, threshold checks, sensor-plausibility checks, manual override and event log. Reduces exposure to hazards but is never the only barrier.</p>
          </div>
          <div className="layer layer-ai" role="listitem">
            <div className="layer-title">Layer 3. Optional adaptive control (not implemented)</div>
            <p className="small">TinyML or adaptive tuning could adjust comfort and energy use if measured data shows a benefit. It may only request cooling levels within Layer 2 limits and can never override Layer 1 or Layer 2.</p>
          </div>
        </div>
        <p className="notes">Safety-critical decisions never depend on AI. Hardware ratings are pending component selection; no certification or standards compliance is claimed.</p>
      </Section>
    </>
  );
}
