"use client";

import { useWorkspace } from "../WorkspaceProvider";
import { PageHeader, Section, NumberField, SelectField, TextField, Errors, Result, Badge } from "../ui";
import { RecordTable, type FieldDef } from "../RecordTable";
import { isIllustrativeExample, powerBudget, runtime, RUNTIME_EXAMPLE, toLoadSide } from "@/lib/calc";
import { fmt } from "@/lib/exports";
import { newId, removeById, upsert } from "@/lib/ids";
import type { PowerComponent, PowerSettings } from "@/lib/types";

const MEASURED = [
  { value: "load", label: "Load side (after converter)" },
  { value: "battery", label: "Battery side (includes converter loss)" },
] as const;

const fields: FieldDef<PowerComponent>[] = [
  { key: "name", label: "Component", column: true, required: true },
  { key: "activeW", label: "Active power", unit: "W", type: "number", column: true, min: 0 },
  { key: "idleW", label: "Idle power", unit: "W", type: "number", column: true, min: 0 },
  { key: "measuredAt", label: "Measured at", type: "select", options: MEASURED, column: true, render: (c) => (c.measuredAt === "battery" ? "Battery side" : "Load side"), help: "Where the value applies. Battery-side values already include converter loss." },
  { key: "source", label: "Source", column: true, help: "Datasheet, measurement or estimate." },
  { key: "notes", label: "Notes", type: "textarea" },
];

export function Power() {
  const { ws, update } = useWorkspace();
  const p = ws.power;
  const set = (patch: Partial<PowerSettings>) => update((w) => ({ ...w, power: { ...w.power, ...patch } }));
  const { loads, result, input } = powerBudget(p, ws.powerComponents);
  const example = isIllustrativeExample(p);
  const exampleResult = runtime(RUNTIME_EXAMPLE);
  const eff = p.efficiency != null && p.efficiency > 0 && p.efficiency <= 1 ? p.efficiency : 1;
  const duty = p.dutyFraction != null && p.dutyFraction >= 0 && p.dutyFraction <= 1 ? p.dutyFraction : null;

  const chartRows = ws.powerComponents
    .filter((c) => c.activeW != null && c.idleW != null && c.activeW >= 0 && c.idleW >= 0)
    .map((c) => ({
      name: c.name,
      w: duty == null ? 0 : toLoadSide(c.activeW!, c.measuredAt, eff) * duty + toLoadSide(c.idleW!, c.measuredAt, eff) * (1 - duty),
    }));
  const maxW = Math.max(0, ...chartRows.map((r) => r.w));

  return (
    <>
      <PageHeader
        title="Electrical budget"
        lead="Component power table and battery runtime estimate. Electrical power (W) here is separate from thermal cooling power."
        actions={
          <>
            <button className="btn" onClick={() => set({ inputMode: "manual", batteryWh: 100, usableFraction: 0.8, efficiency: 0.9, dutyFraction: 0.6, manualActiveW: 30, manualIdleW: 2, manualMeasuredAt: "load", batterySource: "ILLUSTRATIVE EXAMPLE. Not a design value. Replace with sourced data." })}>
              Load illustrative example
            </button>
            <button className="btn" onClick={() => { if (window.confirm("Clear all runtime inputs?")) set({ batteryWh: null, usableFraction: null, efficiency: null, dutyFraction: null, manualActiveW: null, manualIdleW: null, batterySource: "" }); }}>
              Clear inputs
            </button>
          </>
        }
      />
      {example && (
        <div className="banner banner-warn" role="note">
          <strong>Illustrative example loaded.</strong> These inputs (100 Wh, 80% usable, 90% efficiency, 30 W active, 2 W idle, 60% duty) only demonstrate the method. They are not design values.
        </div>
      )}

      <div className="calc-layout">
        <Section title="Runtime inputs">
          <div className="form-grid">
            <NumberField label="Battery capacity" unit="Wh" value={p.batteryWh} min={0} onChange={(v) => set({ batteryWh: v })} help="Nominal energy at the battery." />
            <NumberField label="Usable fraction" unit="0–1" value={p.usableFraction} min={0} max={1} onChange={(v) => set({ usableFraction: v })} help="Share of capacity you allow to be used (depth of discharge, ageing, cold)." />
            <NumberField label="Conversion efficiency" unit="0–1" value={p.efficiency} min={0} max={1} onChange={(v) => set({ efficiency: v })} help="Battery-to-load converter efficiency. Applied once." />
            <NumberField label="Active duty fraction" unit="0–1" value={p.dutyFraction} min={0} max={1} onChange={(v) => set({ dutyFraction: v })} help="Share of time in the active state." />
            <SelectField
              label="Load input"
              value={p.inputMode}
              onChange={(v) => set({ inputMode: v })}
              options={[{ value: "table", label: "Sum of component table" }, { value: "manual", label: "Manual totals" }]}
            />
          </div>
          {p.inputMode === "manual" ? (
            <div className="form-grid" style={{ marginTop: "0.85rem" }}>
              <NumberField label="Active load" unit="W" value={p.manualActiveW} min={0} onChange={(v) => set({ manualActiveW: v })} />
              <NumberField label="Idle load" unit="W" value={p.manualIdleW} min={0} onChange={(v) => set({ manualIdleW: v })} />
              <SelectField label="Loads measured at" value={p.manualMeasuredAt} onChange={(v) => set({ manualMeasuredAt: v })} options={MEASURED} />
            </div>
          ) : (
            <p className="notes" style={{ marginTop: "0.85rem" }}>
              Table totals (load side): active <strong className="num">{fmt(loads.activeW)} W</strong>, idle <strong className="num">{fmt(loads.idleW)} W</strong>.
              {loads.incomplete.length > 0 && <> <Badge tone="warn">Excluded, values missing: {loads.incomplete.join(", ")}</Badge></>}
              {loads.invalid.length > 0 && <> <Badge tone="warn">Excluded, negative: {loads.invalid.join(", ")}</Badge></>}
            </p>
          )}
          <div style={{ marginTop: "0.85rem" }}>
            <TextField label="Source for battery and efficiency values" value={p.batterySource} onChange={(v) => set({ batterySource: v })} />
          </div>
        </Section>

        <Section title="Result (estimate)">
          {result.ok ? (
            <>
              <div className="results">
                <Result kind="electrical" label="Delivered energy" value={fmt(result.value.deliveredWh)} unit="Wh" />
                <Result kind="electrical" label="Average electrical load" value={fmt(result.value.averageLoadW)} unit="W" />
                <Result kind="electrical" label="Estimated runtime" value={fmt(result.value.runtimeH)} unit="h" />
              </div>
              {result.warnings.map((w) => <p key={w} className="field-error">{w}</p>)}
            </>
          ) : (
            <Errors errors={result.errors} />
          )}
          <h3>Formulas</h3>
          <div className="formula">
            {`E  = C × u × η                     [Wh]
   = ${fmt(input.batteryWh)} × ${fmt(input.usableFraction)} × ${fmt(input.efficiency)}
P̄  = Pa × d + Pi × (1 − d)           [W]
   = ${fmt(input.activeLoadW)} × ${fmt(input.dutyFraction)} + ${fmt(input.idleLoadW)} × (1 − ${fmt(input.dutyFraction)})
t  = E / P̄                           [h]`}
          </div>
          <p className="muted small">E delivered energy · C battery capacity · u usable fraction · η conversion efficiency · Pa, Pi active and idle load (load side) · d active duty fraction · P̄ average electrical load · t runtime</p>
          <h3>Assumptions</h3>
          <div className="notes">
            <ul>
              <li>Loads in the formula are <strong>load-side</strong> values. A battery-side value is converted with load-side = battery-side × efficiency, so the conversion loss is applied exactly once.</li>
              <li>One duty fraction applies to every component. Constant power in each state.</li>
            </ul>
          </div>
          <h3>Limitations</h3>
          <div className="notes">
            <ul>
              <li>Ignores capacity loss with temperature, discharge rate and ageing unless you include it in the usable fraction.</li>
              <li>Ignores startup surges and peak current limits. Check these separately against battery and protection ratings.</li>
              <li>This is electrical energy only. It says nothing about the cooling delivered.</li>
            </ul>
          </div>
        </Section>
      </div>

      <Section title="Component power table">
        <RecordTable
          caption="Component power table"
          rows={ws.powerComponents}
          fields={fields}
          itemName="load"
          rowTitle={(c) => c.name}
          createRow={(): PowerComponent => ({ id: newId("p"), name: "", activeW: null, idleW: null, measuredAt: "load", source: "", notes: "" })}
          onSave={(c) => update((w) => ({ ...w, powerComponents: upsert(w.powerComponents, c) }))}
          onDelete={(id) => update((w) => ({ ...w, powerComponents: removeById(w.powerComponents, id) }))}
        />
      </Section>

      <Section title="Average load by component (load side)" aside={<span className="muted small">Uses the duty fraction and efficiency above</span>}>
        {chartRows.length === 0 || maxW === 0 ? (
          <p className="muted">Enter active and idle power for components to see the breakdown.</p>
        ) : (
          <div className="bars" role="list" aria-label="Average load by component">
            {chartRows.map((r) => (
              <div key={r.name} className="bar-row" role="listitem" title={`${r.name}: ${fmt(r.w)} W average`}>
                <span>{r.name}</span>
                <div className="bar-track" aria-hidden="true"><div className="bar-fill" style={{ width: `${(r.w / maxW) * 100}%` }} /></div>
                <span className="bar-value">{fmt(r.w)} W</span>
              </div>
            ))}
          </div>
        )}
      </Section>

      <Section title="Worked example (illustrative, not design data)">
        <p className="notes">Inputs: 100 Wh capacity, 80% usable fraction, 90% efficiency, 30 W active load, 2 W idle load, 60% active duty. All loads are load side.</p>
        <div className="formula">
          {exampleResult.ok
            ? `Delivered energy = 100 × 0.8 × 0.9 = ${fmt(exampleResult.value.deliveredWh)} Wh
Average load     = 30 × 0.6 + 2 × 0.4 = ${fmt(exampleResult.value.averageLoadW)} W
Runtime          = ${fmt(exampleResult.value.deliveredWh)} / ${fmt(exampleResult.value.averageLoadW)} ≈ ${fmt(exampleResult.value.runtimeH)} h`
            : "Example failed to compute."}
        </div>
        <p className="notes">The same case is checked in <code>calculations/breeze_calcs.py</code> and in the automated tests.</p>
      </Section>
    </>
  );
}
