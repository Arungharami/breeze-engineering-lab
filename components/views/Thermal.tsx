"use client";

import { useWorkspace } from "../WorkspaceProvider";
import { PageHeader, Section, NumberField, TextField, Errors, Result, Badge } from "../ui";
import { heatRejection, liquidTransport, storageDuration } from "@/lib/calc";
import { fmt } from "@/lib/exports";
import type { LiquidCalc, RejectionCalc, StorageCalc } from "@/lib/types";

function SourceStatus({ source }: { source: string }) {
  return source.trim() ? <Badge tone="good">Source cited</Badge> : <Badge tone="warn">No source. Cite property data before using this result.</Badge>;
}

export function Thermal() {
  const { ws, update } = useWorkspace();
  const { storage: s, liquid: l, rejection: r } = ws.thermal;
  const setS = (p: Partial<StorageCalc>) => update((w) => ({ ...w, thermal: { ...w.thermal, storage: { ...w.thermal.storage, ...p } } }));
  const setL = (p: Partial<LiquidCalc>) => update((w) => ({ ...w, thermal: { ...w.thermal, liquid: { ...w.thermal.liquid, ...p } } }));
  const setR = (p: Partial<RejectionCalc>) => update((w) => ({ ...w, thermal: { ...w.thermal, rejection: { ...w.thermal.rejection, ...p } } }));
  const sr = storageDuration(s);
  const lr = liquidTransport(l);
  const rr = heatRejection(r);

  return (
    <>
      <PageHeader
        title="Thermal feasibility"
        lead="First-order energy balances for screening concepts. Enter material properties yourself and cite where they came from."
      />
      <div className="banner banner-warn" role="note">
        <strong>All results are estimates.</strong> A simple thermal model cannot show that the jacket is physiologically safe or comfortable.
        Skin contact temperatures, heat strain and safety limits need cited standards, the official brief and testing.
      </div>
      <p className="notes" style={{ marginBottom: "1rem" }}>
        Labels: <Badge tone="warn">thermal W</Badge> means heat flow. <Badge tone="info">electrical W</Badge> means power drawn from the battery. Do not add them together except in the heat-rejection balance.
      </p>

      <Section title="1. Stored cooling energy and duration" aside={<SourceStatus source={s.source} />}>
        <div className="calc-layout">
          <div>
            <div className="form-grid">
              <TextField label="Storage material" value={s.material} onChange={(v) => setS({ material: v })} placeholder="e.g. ice, a PCM product" />
              <NumberField label="Mass" unit="kg" value={s.massKg} min={0} onChange={(v) => setS({ massKg: v })} />
              <NumberField label="Latent heat of fusion" unit="kJ/kg" value={s.latentHeatKJkg} min={0} onChange={(v) => setS({ latentHeatKJkg: v })} />
              <NumberField label="Specific heat (optional)" unit="kJ/(kg·K)" value={s.specificHeatKJkgK} min={0} onChange={(v) => setS({ specificHeatKJkgK: v })} help="For sensible heat. Leave blank to ignore." />
              <NumberField label="Sensible temperature range (optional)" unit="K" value={s.sensibleDeltaK} min={0} onChange={(v) => setS({ sensibleDeltaK: v })} />
              <NumberField label="Usable fraction" unit="0–1" value={s.usableFraction} min={0} max={1} onChange={(v) => setS({ usableFraction: v })} help="Share of stored energy that actually reaches the wearer, after losses to ambient." />
              <NumberField label="Heat absorbed (load)" unit="W thermal" value={s.heatLoadW} min={0} onChange={(v) => setS({ heatLoadW: v })} help="Heat removed from the wearer plus heat gained from the environment." />
            </div>
            <div style={{ marginTop: "0.85rem" }}>
              <TextField label="Property sources (required)" multiline value={s.source} onChange={(v) => setS({ source: v })} help="Datasheet, handbook or paper for latent heat, specific heat and heat load." />
            </div>
          </div>
          <div>
            {sr.ok ? (
              <>
                <div className="results">
                  <Result kind="thermal" label="Usable stored energy (estimate)" value={fmt(sr.value.usableWh)} unit="Wh thermal" />
                  <Result kind="thermal" label="Estimated duration" value={fmt(sr.value.durationH)} unit="h" />
                </div>
                <p className="notes">Latent {fmt(sr.value.latentKJ)} kJ + sensible {fmt(sr.value.sensibleKJ)} kJ, × usable fraction = {fmt(sr.value.usableKJ)} kJ.</p>
                {sr.warnings.map((w) => <p className="muted small" key={w}>{w}</p>)}
              </>
            ) : <Errors errors={sr.errors} />}
            <div className="formula">{`E_stored [kJ] = m·L + m·cp·ΔT
E_usable      = E_stored × usable fraction
E [Wh]        = E [kJ] / 3.6
Duration [h]  = E_usable [Wh] / heat absorbed [W]`}</div>
            <div className="notes"><ul>
              <li>Assumes a constant heat load and that all the material changes phase.</li>
              <li>Ignores melt-front resistance: cooling power can fall as the pack melts.</li>
              <li>Recharge (refreezing) energy and time are not included.</li>
            </ul></div>
          </div>
        </div>
      </Section>

      <Section title="2. Liquid heat transport" aside={<SourceStatus source={l.source} />}>
        <div className="banner banner-info" style={{ marginBottom: "0.85rem" }}>
          A circulating liquid only <strong>moves</strong> heat. It needs a separate heat sink or storage (ice or PCM reservoir, radiator, heat pump). Size that separately in sections 1 or 3.
        </div>
        <div className="calc-layout">
          <div>
            <div className="form-grid">
              <TextField label="Fluid" value={l.fluid} onChange={(v) => setL({ fluid: v })} placeholder="e.g. water, water–glycol" />
              <NumberField label="Volumetric flow" unit="L/min" value={l.flowLmin} min={0} onChange={(v) => setL({ flowLmin: v })} />
              <NumberField label="Density" unit="kg/m³" value={l.densityKgM3} min={0} onChange={(v) => setL({ densityKgM3: v })} />
              <NumberField label="Specific heat" unit="J/(kg·K)" value={l.specificHeatJkgK} min={0} onChange={(v) => setL({ specificHeatJkgK: v })} />
              <NumberField label="Temperature rise across garment" unit="K" value={l.deltaTK} min={0} onChange={(v) => setL({ deltaTK: v })} help="Outlet minus inlet temperature." />
            </div>
            <div style={{ marginTop: "0.85rem" }}>
              <TextField label="Property sources (required)" multiline value={l.source} onChange={(v) => setL({ source: v })} help="Fluid property source, and the reason for the chosen flow and ΔT." />
            </div>
          </div>
          <div>
            {lr.ok ? (
              <div className="results">
                <Result kind="thermal" label="Mass flow" value={fmt(lr.value.massFlowKgS * 1000, 3)} unit="g/s" />
                <Result kind="thermal" label="Heat transported (estimate)" value={fmt(lr.value.heatW)} unit="W thermal" />
              </div>
            ) : <Errors errors={lr.errors} />}
            <div className="formula">{`ṁ [kg/s] = flow [L/min] / 1000 / 60 × ρ [kg/m³]
Q [W]    = ṁ × cp [J/(kg·K)] × ΔT [K]`}</div>
            <div className="notes"><ul>
              <li>The heat transported depends on skin-to-liquid contact. A large ΔT at a given flow needs good thermal contact, and this model does not check that.</li>
              <li>Pump electrical power belongs in the electrical budget, not in this result.</li>
            </ul></div>
          </div>
        </div>
      </Section>

      <Section title="3. Heat rejection for an active cooling system" aside={<SourceStatus source={r.source} />}>
        <div className="calc-layout">
          <div>
            <div className="form-grid">
              <NumberField label="Heat extracted from wearer" unit="W thermal" value={r.extractedW} min={0} onChange={(v) => setR({ extractedW: v })} />
              <NumberField label="Electrical input to the active system" unit="W electrical" value={r.electricalW} min={0} onChange={(v) => setR({ electricalW: v })} help="Compressor, thermoelectric module or similar. All electrical input ends up as heat." />
            </div>
            <div style={{ marginTop: "0.85rem" }}>
              <TextField label="Sources (required)" multiline value={r.source} onChange={(v) => setR({ source: v })} help="Datasheet performance curve, at stated temperatures." />
            </div>
          </div>
          <div>
            {rr.ok ? (
              <div className="results">
                <Result kind="thermal" label="Heat to reject (estimate)" value={fmt(rr.value.rejectedW)} unit="W thermal" />
                <Result kind="estimate" label="Coefficient of performance" value={fmt(rr.value.cop)} unit="–" />
              </div>
            ) : <Errors errors={rr.errors} />}
            <div className="formula">{`Q_rejected [W thermal] = Q_extracted [W thermal] + P_electrical [W electrical]
COP = Q_extracted / P_electrical`}</div>
            <div className="notes"><ul>
              <li>Steady-state energy balance. COP depends strongly on the temperature lift, so use datasheet values at your operating point.</li>
              <li>The rejector (radiator or fan) must move this heat into hot ambient air. Check that it can at the target ambient.</li>
            </ul></div>
          </div>
        </div>
      </Section>
    </>
  );
}
