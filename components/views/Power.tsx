"use client";

import { useWorkspace } from "../WorkspaceProvider";
import { PageHeader, Section, NumberField, SelectField, TextField, Errors, Result, Badge } from "../ui";
import { LineChart } from "../LineChart";
import { RecordTable, type FieldDef } from "../RecordTable";
import { batteryDetails, isIllustrativeExample, linspace, powerBudget, runtime, RUNTIME_EXAMPLE, sweep, toLoadSide } from "@/lib/calc";
import { fmt } from "@/lib/exports";
import { newId, removeById, upsert } from "@/lib/ids";
import { POWER_CATEGORY, type PowerComponent, type PowerSettings } from "@/lib/types";

const MEASURED = [
  { value: "load", label: "Load side (after converter)" },
  { value: "battery", label: "Battery side (includes converter loss)" },
] as const;

const fields: FieldDef<PowerComponent>[] = [
  { key: "name", label: "Component", column: true, required: true },
  { key: "category", label: "Category", type: "select", column: true, options: POWER_CATEGORY.map((c) => ({ value: c, label: c.replace("-", " ") })) },
  { key: "activeW", label: "Active power", unit: "W", type: "number", column: true, min: 0 },
  { key: "idleW", label: "Idle power", unit: "W", type: "number", column: true, min: 0 },
  { key: "dutyFraction", label: "Own duty fraction", unit: "0–1", type: "number", column: true, min: 0, max: 1, help: "Leave blank to use the global duty fraction. Set e.g. 1 for an always-on controller." },
  { key: "measuredAt", label: "Measured at", type: "select", options: MEASURED, column: true, render: (c) => (c.measuredAt === "battery" ? "Battery side" : "Load side"), help: "Where the value applies. Battery-side values already include converter loss." },
  { key: "source", label: "Source", column: true, help: "Datasheet, measurement or estimate." },
  { key: "notes", label: "Notes", type: "textarea" },
];

export function Power() {
  const { ws, update } = useWorkspace();
  const p = ws.power;
  const set = (patch: Partial<PowerSettings>) => update((w) => ({ ...w, power: { ...w.power, ...patch } }));
  const { loads, result, input, perComponentDuty } = powerBudget(p, ws.powerComponents);
  const avgW = result.ok ? result.value.averageLoadW : null;
  const peakW = input.activeLoadW;
  const bat = batteryDetails({ batteryWh: p.batteryWh, voltageV: p.batteryVoltageV, specificEnergyWhKg: p.specificEnergyWhKg, averageLoadW: avgW, peakLoadW: peakW, efficiency: p.efficiency });
  const runtimeAt = (patch: Partial<PowerSettings>) => { const r = powerBudget({ ...p, ...patch }, ws.powerComponents).result; return r.ok ? r.value.runtimeH : null; };
  const capSweep = result.ok && p.batteryWh ? sweep(linspace(p.batteryWh * 0.25, p.batteryWh * 2, 15), (x) => runtimeAt({ batteryWh: x })) : [];
  const dutySweep = result.ok && !perComponentDuty ? sweep(linspace(0.1, 1, 10), (x) => runtimeAt({ dutyFraction: x })) : [];
  const example = isIllustrativeExample(p);
  const exampleResult = runtime(RUNTIME_EXAMPLE);
  const eff = p.efficiency != null && p.efficiency > 0 && p.efficiency <= 1 ? p.efficiency : 1;
  const duty = p.dutyFraction != null && p.dutyFraction >= 0 && p.dutyFraction <= 1 ? p.dutyFraction : null;

  const chartRows = ws.powerComponents
    .filter((c) => c.activeW != null && c.idleW != null && c.activeW >= 0 && c.idleW >= 0)
    .map((c) => {
      const d = c.dutyFraction ?? duty;
      return { name: c.name, w: d == null ? 0 : toLoadSide(c.activeW!, c.measuredAt, eff) * d + toLoadSide(c.idleW!, c.measuredAt, eff) * (1 - d) };
    });
  const maxW = Math.max(0, ...chartRows.map((r) => r.w));

  return (
    <>
      <PageHeader
        title="Electrical lab"
        lead="Component power table, battery sizing and runtime estimate with sensitivity. Electrical power (W) here is separate from thermal cooling power."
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
          <div className="formula" tabIndex={0} role="region" aria-label="Formula">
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
              <li>{perComponentDuty ? "Components with their own duty fraction use it; the rest use the global duty. The formula line above shows the global-duty case; the result uses the per-component sum." : "One duty fraction applies to every component."} Constant power in each state.</li>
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

      <div className="calc-layout">
        <Section title="Battery sizing">
          <div className="form-grid">
            <NumberField label="Nominal pack voltage" unit="V" value={p.batteryVoltageV} min={1} max={60} onChange={(v) => set({ batteryVoltageV: v })} help="From the cell chemistry and series count on the datasheet." />
            <NumberField label="Pack specific energy" unit="Wh/kg" value={p.specificEnergyWhKg} min={10} max={500} onChange={(v) => set({ specificEnergyWhKg: v })} help="Pack-level, including case and protection board. Leave blank if unknown." />
          </div>
          {bat.ok ? (
            <div className="results">
              <Result kind="electrical" label="Capacity" value={fmt(bat.value.capacityAh, 3)} unit="Ah" />
              <Result kind="electrical" label="Pack mass" value={bat.value.massKg == null ? "—" : fmt(bat.value.massKg, 3)} unit="kg" />
              <Result kind="electrical" label="Average battery current" value={bat.value.averageCurrentA == null ? "—" : fmt(bat.value.averageCurrentA, 3)} unit="A" />
              <Result kind="electrical" label="Peak battery current" value={bat.value.peakCurrentA == null ? "—" : fmt(bat.value.peakCurrentA, 3)} unit="A" />
              <Result kind="electrical" label="Average C-rate" value={bat.value.cRateAvg == null ? "—" : fmt(bat.value.cRateAvg, 3)} unit="C" />
            </div>
          ) : <Errors errors={bat.errors} />}
          {bat.ok && bat.value.averageCurrentA == null && <p className="muted small">Currents need a valid runtime result and efficiency.</p>}
          {bat.ok && bat.warnings.map((w) => <p key={w} className="field-error">{w}</p>)}
          <div className="formula" tabIndex={0} role="region" aria-label="Formula">{`Ah = Wh / V
m  = Wh / e_spec
I  = P_load / η / V        (battery side; η applied once)
C  = I_avg / Ah`}</div>
          <p className="muted small">Peak current uses the summed active load with every component active at once, which is the worst case.</p>
        </Section>
        <Section title="Protection and safety notes">
          <TextField label="Protection design notes" multiline value={p.protectionNotes} onChange={(v) => set({ protectionNotes: v })} help="Fuse rating, BMS cut-offs, connector ratings, thermal cut-out. Cite datasheets. Hardware protection must work without the controller." />
          <div className="notes">
            <ul>
              <li>Size fuses and wiring from the peak current with margin from the component datasheets.</li>
              <li>Use a battery pack with an independent protection circuit (over-current, over-/under-voltage, over-temperature).</li>
              <li>No figure on this page is a safety certification or a claim of standards compliance.</li>
            </ul>
          </div>
        </Section>
      </div>

      <Section title="Sensitivity" aside={<span className="muted small">One input varied at a time; the others stay as entered</span>}>
        {!result.ok ? <p className="muted">Complete the runtime inputs to see sensitivity charts.</p> : (
          <div className="grid-2">
            <LineChart title="Runtime vs battery capacity" series={[{ name: "Runtime", points: capSweep }]} xLabel="Battery capacity" xUnit="Wh" yLabel="Runtime" yUnit="h" markerX={p.batteryWh ?? undefined} markerLabel="current" />
            {dutySweep.length ? (
              <LineChart title="Runtime vs active duty fraction" series={[{ name: "Runtime", points: dutySweep }]} xLabel="Duty fraction" yLabel="Runtime" yUnit="h" markerX={p.dutyFraction ?? undefined} markerLabel="current" />
            ) : <p className="muted">Duty sensitivity is hidden while components use their own duty fractions.</p>}
          </div>
        )}
      </Section>

      <Section title="Component power table">
        <RecordTable
          caption="Component power table"
          rows={ws.powerComponents}
          fields={fields}
          itemName="load"
          rowTitle={(c) => c.name}
          createRow={(): PowerComponent => ({ id: newId("p"), name: "", category: "other", dutyFraction: null, activeW: null, idleW: null, measuredAt: "load", source: "", notes: "" })}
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
        <div className="formula" tabIndex={0} role="region" aria-label="Formula">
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
