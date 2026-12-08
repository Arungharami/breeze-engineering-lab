"use client";
import { useState } from "react";
import { Section, NumberField, Errors, Result } from "../ui";
import { convection, requiredBatteryWh } from "@/lib/screening";

export function Screening() {
  const [h, setH] = useState<number|null>(10);
  const [area, setArea] = useState<number|null>(0.5);
  const [surface, setSurface] = useState<number|null>(35);
  const [ambient, setAmbient] = useState<number|null>(25);
  const [load, setLoad] = useState<number|null>(18);
  const [hours, setHours] = useState<number|null>(4);
  const [usable, setUsable] = useState<number|null>(0.8);
  const [eff, setEff] = useState<number|null>(0.9);
  function evaluate(fn: () => number) {
    try { return {value: fn(), error: ""}; }
    catch (e) { return {value: null, error: e instanceof Error ? e.message : "Invalid input"}; }
  }
  const q = evaluate(()=>convection(h??NaN,area??NaN,surface??NaN,ambient??NaN));
  const e = evaluate(()=>requiredBatteryWh(load??NaN,hours??NaN,usable??NaN,eff??NaN));
  return <>
    <Section title="4. Dry convection — generic screening">
      <p className="notes">Illustrative inputs only, not competition requirements. Enter sourced coefficients for the actual geometry and airflow. Positive heat flow leaves the surface; negative heat flow enters it. Does not model evaporation, radiation or physiology. Inputs are temporary and not included in report exports.</p>
      <div className="form-grid">
        <NumberField label="Heat transfer coefficient" unit="W/(m²·K)" value={h} min={0} onChange={setH}/>
        <NumberField label="Surface area" unit="m²" value={area} min={0} onChange={setArea}/>
        <NumberField label="Surface temperature" unit="°C" value={surface} onChange={setSurface}/>
        <NumberField label="Ambient temperature" unit="°C" value={ambient} onChange={setAmbient}/>
      </div>
      <div className="formula">Q = h × A × (T_surface − T_ambient)</div>
      {q.value !== null ? <Result kind="thermal" label="Net outward convective heat flow" value={q.value.toFixed(2)} unit="W thermal"/> : <Errors errors={[q.error]}/>}
      {q.value !== null && q.value < 0 && <p role="note">Warning: this model predicts heat gain at the surface.</p>}
    </Section>
    <Section title="5. Battery sizing — generic screening">
      <p className="notes">Illustrative load-side average power and constant efficiency. Does not model peak current, voltage sag, temperature or aging. Inputs are temporary and not included in report exports.</p>
      <div className="form-grid">
        <NumberField label="Average load-side power" unit="W" value={load} min={0} onChange={setLoad}/>
        <NumberField label="Operating duration" unit="h" value={hours} min={0} onChange={setHours}/>
        <NumberField label="Usable fraction" unit="0–1" value={usable} min={0} max={1} onChange={setUsable}/>
        <NumberField label="Conversion efficiency" unit="0–1" value={eff} min={0} max={1} onChange={setEff}/>
      </div>
      <div className="formula">E_nominal = P_average × duration / (usable fraction × efficiency)</div>
      {e.value !== null ? <Result kind="estimate" label="Estimated nominal battery capacity" value={e.value.toFixed(2)} unit="Wh"/> : <Errors errors={[e.error]}/>}
    </Section>
  </>;
}
