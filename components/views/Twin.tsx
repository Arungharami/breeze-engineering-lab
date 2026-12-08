"use client";

import { useState } from "react";
import { useWorkspace } from "../WorkspaceProvider";
import { PageHeader, Section, Errors, Result, SimBadge, Badge } from "../ui";
import { RecordTable, type FieldDef } from "../RecordTable";
import { LineChart } from "../LineChart";
import { simulate } from "@/lib/twin";
import { fmt } from "@/lib/exports";
import { newId, removeById, upsert } from "@/lib/ids";
import type { TwinScenario } from "@/lib/types";

const fields: FieldDef<TwinScenario>[] = [
  { key: "name", label: "Scenario", column: true, required: true, render: (s) => <>{s.name}{s.demo && <> <Badge tone="warn">Demo</Badge></>}</> },
  { key: "mode", label: "Control mode", type: "select", column: true, options: [{ value: "MANUAL", label: "MANUAL" }, { value: "AUTO", label: "AUTO" }, { value: "ECO", label: "ECO" }] },
  { key: "ambientC", label: "Ambient temperature", unit: "°C", type: "number", column: true },
  { key: "rhPct", label: "Relative humidity", unit: "%", type: "number", min: 0, max: 100 },
  { key: "durationMin", label: "Duration", unit: "min", type: "number", column: true, min: 1, max: 1440, integer: true },
  { key: "internalHeatW", label: "Internal heat to remove", unit: "W", type: "number", help: "Metabolic heat the jacket must take away (from the thermal lab)." },
  { key: "uaWK", label: "Environmental conductance UA", unit: "W/K", type: "number", help: "Heat gain per kelvin of ambient above the skin target." },
  { key: "skinTargetC", label: "Skin target", unit: "°C", type: "number" },
  { key: "coolingCapacityW", label: "Cooling capacity", unit: "W", type: "number", column: true },
  { key: "cop", label: "COP (blank = passive)", type: "number", help: "Thermal W per electrical W for an active system. Blank for passive storage." },
  { key: "baseElectricalW", label: "Base electrical load", unit: "W", type: "number", help: "Controller, sensors, fans. Load side." },
  { key: "batteryWh", label: "Battery capacity", unit: "Wh", type: "number", column: true },
  { key: "usableFraction", label: "Usable fraction", unit: "0–1", type: "number" },
  { key: "efficiency", label: "Conversion efficiency", unit: "0–1", type: "number" },
  { key: "storageWh", label: "Stored cooling (blank = none)", unit: "Wh", type: "number", help: "Ice or PCM reservoir. Blank for no reservoir." },
  { key: "manualLevelPct", label: "Manual level", unit: "%", type: "number" },
  { key: "ecoCapPct", label: "ECO cap", unit: "%", type: "number" },
  { key: "notes", label: "Notes and sources", type: "textarea" },
  { key: "demo", label: "Demo scenario (illustrative inputs, not design data)", type: "checkbox" },
];

export function Twin() {
  const { ws, update } = useWorkspace();
  const [selId, setSelId] = useState(ws.scenarios[0]?.id ?? "");
  const sel = ws.scenarios.find((s) => s.id === selId) ?? ws.scenarios[0];
  const run = sel ? simulate(sel) : null;
  const pts = run?.ok ? run.result.points : [];
  const thermal = [
    { name: "Demand", points: pts.map((p) => ({ x: p.tMin, y: p.demandW })), dash: true },
    { name: "Cooling", points: pts.map((p) => ({ x: p.tMin, y: p.coolingW })) },
    { name: "Unmet", points: pts.map((p) => ({ x: p.tMin, y: p.unmetW })) },
  ];
  const energy = [
    { name: "Battery", points: pts.map((p) => ({ x: p.tMin, y: p.socPct })) },
    ...(pts.some((p) => p.storagePct !== null) ? [{ name: "Storage", points: pts.map((p) => ({ x: p.tMin, y: p.storagePct })) }] : []),
  ];

  return (
    <>
      <PageHeader
        title="Conceptual digital twin"
        lead="A lumped, per-minute model linking environment, heat load, cooling capacity, control mode, electrical draw and battery state. It is uncalibrated and not validated against physical data."
      />
      <div className="banner banner-warn" role="note">
        <strong>Every output on this page is simulated.</strong> Results are model estimates for comparing scenarios. They are never physical test results and never evidence that the jacket is safe.
      </div>

      <Section title="Scenarios">
        <RecordTable
          caption="Twin scenarios"
          rows={ws.scenarios}
          fields={fields}
          itemName="scenario"
          rowTitle={(s) => s.name}
          rowClass={(s) => (s.demo ? "row-sample" : undefined)}
          createRow={(): TwinScenario => ({
            id: newId("sc"), name: "", demo: false, ambientC: null, rhPct: null, durationMin: 240, internalHeatW: null, uaWK: null, skinTargetC: null,
            coolingCapacityW: null, cop: null, baseElectricalW: null, batteryWh: null, usableFraction: null, efficiency: null, storageWh: null,
            mode: "AUTO", manualLevelPct: 50, ecoCapPct: 50, notes: "",
          })}
          onSave={(s) => { update((w) => ({ ...w, scenarios: upsert(w.scenarios, s) })); setSelId(s.id); }}
          onDelete={(id) => update((w) => ({ ...w, scenarios: removeById(w.scenarios, id) }))}
        />
      </Section>

      {sel ? (
        <Section title={`Run: ${sel.name || "unnamed"}`} aside={<div className="btn-row"><SimBadge />{sel.demo && <Badge tone="warn">Demo inputs</Badge>}</div>}>
          <div className="filters">
            <div className="field">
              <label htmlFor="tw-sel">Scenario</label>
              <select id="tw-sel" value={sel.id} onChange={(e) => setSelId(e.target.value)}>
                {ws.scenarios.map((s) => <option key={s.id} value={s.id}>{s.name || s.id}</option>)}
              </select>
            </div>
          </div>
          {!run?.ok ? <Errors errors={run ? run.errors : []} /> : (
            <>
              <div className="results">
                <Result kind="electrical" label="Battery empty at" value={run.result.batteryEmptyMin == null ? "not within run" : fmt(run.result.batteryEmptyMin, 0)} unit={run.result.batteryEmptyMin == null ? "" : "min"} />
                <Result kind="thermal" label="Storage empty at" value={run.result.storageEmptyMin == null ? (sel.storageWh == null ? "no storage" : "not within run") : fmt(run.result.storageEmptyMin, 0)} unit={run.result.storageEmptyMin == null ? "" : "min"} />
                <Result kind="thermal" label="Cooling delivered" value={fmt(run.result.deliveredCoolingWh)} unit="Wh thermal" />
                <Result kind="thermal" label="Unmet heat" value={fmt(run.result.unmetHeatWh)} unit="Wh thermal" />
                <Result kind="electrical" label="Battery energy used" value={fmt(run.result.energyUsedWh)} unit="Wh" />
              </div>
              {run.result.warnings.map((w) => <p key={w} className="field-error">{w}</p>)}
              <div className="grid-2" style={{ marginTop: "1rem" }}>
                <LineChart title="Thermal: demand, cooling and unmet heat (simulated)" series={thermal} xLabel="Time" xUnit="min" yLabel="Heat flow" yUnit="W" />
                <LineChart title="Energy state (simulated)" series={energy} xLabel="Time" xUnit="min" yLabel="Remaining" yUnit="%" />
              </div>
              <LineChart title="Electrical load, load side (simulated)" series={[{ name: "Electrical", points: pts.map((p) => ({ x: p.tMin, y: p.electricalW })) }]} xLabel="Time" xUnit="min" yLabel="Power" yUnit="W" />
            </>
          )}
          <div className="formula" tabIndex={0} role="region" aria-label="Formula" style={{ marginTop: "1rem" }}>{`demand   = max(0, Q_internal + UA·(T_ambient − T_skin,target))
cooling  = MANUAL: level × capacity | AUTO: min(demand, capacity) | ECO: min(demand, cap × capacity)
           limited by remaining storage; 0 once the battery is empty
electric = base + cooling / COP       (COP blank → base only)
battery −= electric / η · Δt          storage −= cooling · Δt          Δt = 1 min`}</div>
          <div className="notes"><ul>
            <li>No thermal mass of the body or garment, no transient skin temperature, no humidity effect on cooling capacity. Humidity is recorded for context only.</li>
            <li>Calibrate UA, capacity and COP from bench tests before using results in the report, and still label them simulated.</li>
          </ul></div>
        </Section>
      ) : <Section title="Run"><p className="empty-state">Add a scenario to run the twin.</p></Section>}
    </>
  );
}
