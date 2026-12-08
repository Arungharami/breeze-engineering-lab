"use client";

import { useWorkspace } from "../WorkspaceProvider";
import { PageHeader, Section, NumberField, TextField, Errors, Result, Badge } from "../ui";
import { RecordTable, type FieldDef } from "../RecordTable";
import { EnergyBalance } from "../EnergyBalance";
import { LineChart } from "../LineChart";
import { conductionSeries, convection, coolingDemand, evaporation, heatRejection, linspace, liquidTransport, storageDuration, sweep, thermoelectric } from "@/lib/calc";
import { fmt } from "@/lib/exports";
import { newId, removeById, upsert } from "@/lib/ids";
import type { LiquidCalc, RejectionCalc, StorageCalc, Thermal as ThermalData, ThermalLayer } from "@/lib/types";

const layerFields: FieldDef<ThermalLayer>[] = [
  { key: "name", label: "Layer", column: true, required: true },
  { key: "thicknessMm", label: "Thickness", unit: "mm", type: "number", column: true, min: 0 },
  { key: "kWmK", label: "Thermal conductivity", unit: "W/(m·K)", type: "number", column: true, min: 0 },
  { key: "source", label: "Conductivity source", column: true, help: "Datasheet or handbook. Fabric conductivity varies with compression and moisture." },
];

function Warnings({ list }: { list: string[] }) {
  return <>{list.map((w) => <p className="field-error" key={w}>{w}</p>)}</>;
}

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
  const { convection: cv, conduction: cd, evaporation: ev, tec, balance: bl } = ws.thermal;
  function setT<K extends keyof ThermalData>(k: K, p: Partial<ThermalData[K]>) {
    update((w) => ({ ...w, thermal: { ...w.thermal, [k]: { ...w.thermal[k], ...p } } }));
  }
  const br = coolingDemand(bl);
  const cvr = convection(cv);
  const cdr = conductionSeries(cd);
  const evr = evaporation(ev);
  const tr = thermoelectric(tec);
  const demandSweep = br.ok && bl.ambientC != null
    ? sweep(linspace(Math.max(-20, bl.ambientC - 15), Math.min(60, bl.ambientC + 15), 13), (x) => { const q = coolingDemand({ ...bl, ambientC: x }); return q.ok ? q.value.demandW : null; })
    : [];
  const tecMaxI = tec.currentA != null && tec.currentA > 0 ? tec.currentA * 2 : 0;
  const tecI = tr.ok && tecMaxI > 0 ? linspace(0.05 * tecMaxI, tecMaxI, 16) : [];
  const tecQc = sweep(tecI, (x) => { const q = thermoelectric({ ...tec, currentA: x }); return q.ok ? q.value.coolingW : null; });
  const tecP = sweep(tecI, (x) => { const q = thermoelectric({ ...tec, currentA: x }); return q.ok ? q.value.electricalW : null; });

  return (
    <>
      <PageHeader
        title="Thermal lab"
        lead="First-order heat transfer models for screening concepts: demand, storage, liquid transport, rejection, convection, conduction, evaporation and thermoelectric cooling. Enter properties yourself and cite where they came from."
      />
      <div className="banner banner-warn" role="note">
        <strong>All results are estimates.</strong> A simple thermal model cannot show that the jacket is physiologically safe or comfortable.
        Skin contact temperatures, heat strain and safety limits need cited standards, the official brief and testing.
      </div>
      <p className="notes" style={{ marginBottom: "1rem" }}>
        Labels: <Badge tone="warn">thermal W</Badge> means heat flow. <Badge tone="info">electrical W</Badge> means power drawn from the battery. Do not add them together except in the heat-rejection balance.
      </p>

      <Section title="0. Cooling demand (simplified energy balance)" aside={<SourceStatus source={bl.source} />}>
        <div className="calc-layout">
          <div>
            <div className="form-grid">
              <NumberField label="Metabolic heat production" unit="W" value={bl.metabolicW} min={0} onChange={(v) => setT("balance", { metabolicW: v })} help="For the activity level in the brief. Cite a source." />
              <NumberField label="External work (optional)" unit="W" value={bl.externalWorkW} min={0} onChange={(v) => setT("balance", { externalWorkW: v })} />
              <NumberField label="Convective coefficient h" unit="W/(m²·K)" value={bl.hWm2K} min={0} onChange={(v) => setT("balance", { hWm2K: v })} />
              <NumberField label="Covered area" unit="m²" value={bl.areaM2} min={0} onChange={(v) => setT("balance", { areaM2: v })} />
              <NumberField label="Skin temperature" unit="°C" value={bl.skinC} onChange={(v) => setT("balance", { skinC: v })} />
              <NumberField label="Ambient temperature" unit="°C" value={bl.ambientC} onChange={(v) => setT("balance", { ambientC: v })} />
              <NumberField label="Radiant gain (optional)" unit="W" value={bl.radiantW} onChange={(v) => setT("balance", { radiantW: v })} help="Solar and surrounding surfaces. Negative = net radiant loss." />
              <NumberField label="Evaporative loss (optional)" unit="W" value={bl.evaporativeLossW} min={0} onChange={(v) => setT("balance", { evaporativeLossW: v })} help="Sweat evaporation that still happens with the jacket on." />
            </div>
            <div style={{ marginTop: "0.85rem" }}>
              <TextField label="Sources (required)" multiline value={bl.source} onChange={(v) => setT("balance", { source: v })} />
            </div>
          </div>
          <div>
            {br.ok ? (
              <>
                <div className="results">
                  <Result kind="thermal" label="Convective gain from air" value={fmt(br.value.convectiveGainW)} unit="W thermal" />
                  <Result kind="thermal" label="Cooling demand (estimate)" value={fmt(br.value.demandW)} unit="W thermal" />
                </div>
                <Warnings list={br.warnings} />
              </>
            ) : <Errors errors={br.errors} />}
            <div className="formula" tabIndex={0} role="region" aria-label="Formula">{`Q_conv  = h·A·(T_ambient − T_skin)
Q_demand = (M − W) + Q_conv + Q_rad − Q_evap`}</div>
            {br.ok && <ol className="steps">
              <li>{`Q_conv = ${fmt(bl.hWm2K)} × ${fmt(bl.areaM2)} × (${fmt(bl.ambientC)} − ${fmt(bl.skinC)}) = ${fmt(br.value.convectiveGainW)} W`}</li>
              <li>{`Q_demand = (${fmt(bl.metabolicW)} − ${fmt(bl.externalWorkW ?? 0)}) + ${fmt(br.value.convectiveGainW)} + ${fmt(bl.radiantW ?? 0)} − ${fmt(bl.evaporativeLossW ?? 0)} = ${fmt(br.value.demandW)} W`}</li>
            </ol>}
            <div className="notes"><ul>
              <li>Steady state, lumped. Not a physiological or heat-strain model; it cannot show the wearer is safe.</li>
              <li>Treats all metabolic heat as needing removal at the covered area, which overstates demand if the rest of the body still sheds heat.</li>
            </ul></div>
          </div>
        </div>
        {br.ok && (
          <div style={{ marginTop: "1rem" }}>
            <EnergyBalance
              terms={[
                { label: "Metabolic heat (M − W)", value: (bl.metabolicW ?? 0) - (bl.externalWorkW ?? 0) },
                { label: "Convection from air", value: br.value.convectiveGainW },
                { label: "Radiant gain", value: bl.radiantW ?? 0 },
                { label: "Evaporative loss", value: -(bl.evaporativeLossW ?? 0) },
              ]}
              total={br.value.demandW}
              totalLabel="Cooling demand"
            />
          </div>
        )}
        {demandSweep.length > 0 && (
          <div style={{ marginTop: "1rem" }}>
            <LineChart title="Sensitivity: cooling demand vs ambient temperature" series={[{ name: "Demand", points: demandSweep }]} xLabel="Ambient temperature" xUnit="°C" yLabel="Cooling demand" yUnit="W" markerX={bl.ambientC ?? undefined} markerLabel="current" note="Other inputs held at the values above." />
          </div>
        )}
      </Section>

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
            <div className="formula" tabIndex={0} role="region" aria-label="Formula">{`E_stored [kJ] = m·L + m·cp·ΔT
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
            <div className="formula" tabIndex={0} role="region" aria-label="Formula">{`ṁ [kg/s] = flow [L/min] / 1000 / 60 × ρ [kg/m³]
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
            <div className="formula" tabIndex={0} role="region" aria-label="Formula">{`Q_rejected [W thermal] = Q_extracted [W thermal] + P_electrical [W electrical]
COP = Q_extracted / P_electrical`}</div>
            <div className="notes"><ul>
              <li>Steady-state energy balance. COP depends strongly on the temperature lift, so use datasheet values at your operating point.</li>
              <li>The rejector (radiator or fan) must move this heat into hot ambient air. Check that it can at the target ambient.</li>
            </ul></div>
          </div>
        </div>
      </Section>
          <Section title="4. Convection at a surface" aside={<SourceStatus source={cv.source} />}>
        <div className="calc-layout">
          <div>
            <div className="form-grid">
              <NumberField label="Heat transfer coefficient h" unit="W/(m²·K)" value={cv.hWm2K} min={0} onChange={(v) => setT("convection", { hWm2K: v })} help="From a correlation for the air speed and geometry. Cite it." />
              <NumberField label="Area" unit="m²" value={cv.areaM2} min={0} onChange={(v) => setT("convection", { areaM2: v })} />
              <NumberField label="Surface temperature" unit="°C" value={cv.surfaceC} onChange={(v) => setT("convection", { surfaceC: v })} />
              <NumberField label="Fluid (air) temperature" unit="°C" value={cv.fluidC} onChange={(v) => setT("convection", { fluidC: v })} />
            </div>
            <div style={{ marginTop: "0.85rem" }}><TextField label="Sources (required)" value={cv.source} onChange={(v) => setT("convection", { source: v })} /></div>
          </div>
          <div>
            {cvr.ok ? (
              <>
                <div className="results">
                  <Result kind="thermal" label="Heat flow (+ leaves surface)" value={fmt(cvr.value.heatW)} unit="W thermal" />
                  <Result kind="estimate" label="Thermal resistance" value={fmt(cvr.value.resistanceKW, 4)} unit="K/W" />
                </div>
                <Warnings list={cvr.warnings} />
              </>
            ) : <Errors errors={cvr.errors} />}
            <div className="formula" tabIndex={0} role="region" aria-label="Formula">{`Q = h·A·(T_s − T_f)        R = 1 / (h·A)`}</div>
            <div className="notes"><ul><li>h is an input here, not computed. A negative result means the surface gains heat from the air.</li></ul></div>
          </div>
        </div>
      </Section>

      <Section title="5. Conduction through garment layers">
        <div className="calc-layout">
          <div>
            <div className="form-grid">
              <NumberField label="Area" unit="m²" value={cd.areaM2} min={0} onChange={(v) => setT("conduction", { areaM2: v })} />
              <NumberField label="Hot-side temperature" unit="°C" value={cd.hotC} onChange={(v) => setT("conduction", { hotC: v })} />
              <NumberField label="Cold-side temperature" unit="°C" value={cd.coldC} onChange={(v) => setT("conduction", { coldC: v })} />
            </div>
            <h3>Layers (hot side first)</h3>
            <RecordTable
              caption="Conduction layers"
              rows={cd.layers}
              fields={layerFields}
              itemName="layer"
              rowTitle={(l) => l.name}
              empty="No layers yet."
              createRow={(): ThermalLayer => ({ id: newId("ly"), name: "", thicknessMm: null, kWmK: null, source: "" })}
              onSave={(l) => update((w) => ({ ...w, thermal: { ...w.thermal, conduction: { ...w.thermal.conduction, layers: upsert(w.thermal.conduction.layers, l) } } }))}
              onDelete={(id) => update((w) => ({ ...w, thermal: { ...w.thermal, conduction: { ...w.thermal.conduction, layers: removeById(w.thermal.conduction.layers, id) } } }))}
            />
          </div>
          <div>
            {cdr.ok ? (
              <>
                <div className="results">
                  <Result kind="thermal" label="Heat flow" value={fmt(cdr.value.heatW)} unit="W thermal" />
                  <Result kind="estimate" label="Total resistance" value={fmt(cdr.value.totalResistanceKW, 5)} unit="K/W" />
                </div>
                <ol className="steps">{cdr.value.layers.map((l) => <li key={l.name}>{`${l.name}: R = ${fmt(l.resistanceKW, 5)} K/W, ΔT = ${fmt(l.dropK)} K`}</li>)}</ol>
                <Warnings list={cdr.warnings} />
              </>
            ) : <Errors errors={cdr.errors} />}
            <div className="formula" tabIndex={0} role="region" aria-label="Formula">{`R_i = L_i / (k_i·A)      R = Σ R_i
Q   = (T_hot − T_cold) / R`}</div>
            <div className="notes"><ul><li>One-dimensional plane wall, steady state, perfect contact between layers. Contact resistance and air gaps are ignored and can dominate in practice.</li></ul></div>
          </div>
        </div>
      </Section>

      <Section title="6. Evaporation, vapour pressure and dew point" aside={<SourceStatus source={ev.source} />}>
        <div className="calc-layout">
          <div>
            <div className="form-grid">
              <NumberField label="Evaporation rate" unit="g/h" value={ev.rateGh} min={0} onChange={(v) => setT("evaporation", { rateGh: v })} help="Measured or cited. Not predicted by this model." />
              <NumberField label="Latent heat of vaporisation" unit="kJ/kg" value={ev.latentKJkg} onChange={(v) => setT("evaporation", { latentKJkg: v })} help="Temperature dependent. Cite the value used." />
              <NumberField label="Wet surface temperature" unit="°C" value={ev.surfaceC} onChange={(v) => setT("evaporation", { surfaceC: v })} />
              <NumberField label="Ambient temperature" unit="°C" value={ev.ambientC} onChange={(v) => setT("evaporation", { ambientC: v })} />
              <NumberField label="Relative humidity" unit="%" value={ev.rhPct} min={0} max={100} onChange={(v) => setT("evaporation", { rhPct: v })} />
              <NumberField label="Magnus A" unit="hPa" value={ev.magnusA} onChange={(v) => setT("evaporation", { magnusA: v })} />
              <NumberField label="Magnus B" unit="–" value={ev.magnusB} onChange={(v) => setT("evaporation", { magnusB: v })} />
              <NumberField label="Magnus C" unit="°C" value={ev.magnusC} onChange={(v) => setT("evaporation", { magnusC: v })} />
            </div>
            <div style={{ marginTop: "0.85rem" }}><TextField label="Sources (required)" multiline value={ev.source} onChange={(v) => setT("evaporation", { source: v })} /></div>
          </div>
          <div>
            {evr.ok ? (
              <>
                <div className="results">
                  <Result kind="thermal" label="Evaporative cooling" value={fmt(evr.value.heatW)} unit="W thermal" />
                  <Result kind="estimate" label="Vapour pressure difference" value={fmt(evr.value.vpdHPa)} unit="hPa" />
                  <Result kind="estimate" label="Ambient dew point" value={fmt(evr.value.dewPointC)} unit="°C" />
                </div>
                <ol className="steps">
                  <li>{`e_s(surface) = ${fmt(evr.value.esSurfaceHPa)} hPa`}</li>
                  <li>{`e(air) = RH × e_s(ambient) = ${fmt(evr.value.eAirHPa)} hPa`}</li>
                </ol>
                <Warnings list={evr.warnings} />
              </>
            ) : <Errors errors={evr.errors} />}
            <div className="formula" tabIndex={0} role="region" aria-label="Formula">{`e_s(T) = A·exp(B·T / (T + C))         [hPa, T in °C]
VPD    = e_s(T_surface) − RH·e_s(T_ambient)
T_dew  = C·γ / (B − γ),  γ = ln(e_air / A)
Q_evap = ṁ·h_fg = rate[g/h] × h_fg[kJ/kg] / 3600`}</div>
            <div className="notes"><ul>
              <li>Magnus coefficients default to values commonly attributed to Alduchov and Eskridge (1996). Verify against the paper before citing.</li>
              <li>The rate is an input. Achievable evaporation depends on air speed, fabric and VPD, and falls sharply in humid heat.</li>
            </ul></div>
          </div>
        </div>
      </Section>

      <Section title="7. Thermoelectric (Peltier) module" aside={<SourceStatus source={tec.source} />}>
        <div className="calc-layout">
          <div>
            <div className="form-grid">
              <NumberField label="Seebeck coefficient α (module)" unit="V/K" value={tec.seebeckVK} min={0} onChange={(v) => setT("tec", { seebeckVK: v })} help="Derive from the datasheet (V_max, I_max, ΔT_max) and cite the method." />
              <NumberField label="Electrical resistance R" unit="Ω" value={tec.resistanceOhm} min={0} onChange={(v) => setT("tec", { resistanceOhm: v })} />
              <NumberField label="Thermal conductance K" unit="W/K" value={tec.conductanceWK} min={0} onChange={(v) => setT("tec", { conductanceWK: v })} />
              <NumberField label="Current I" unit="A" value={tec.currentA} min={0} onChange={(v) => setT("tec", { currentA: v })} />
              <NumberField label="Cold-side temperature" unit="°C" value={tec.coldC} onChange={(v) => setT("tec", { coldC: v })} />
              <NumberField label="Hot-side temperature" unit="°C" value={tec.hotC} onChange={(v) => setT("tec", { hotC: v })} help="Depends on the heat sink. Must be above ambient to reject heat." />
              <NumberField label="Number of modules" unit="–" value={tec.modules} min={1} onChange={(v) => setT("tec", { modules: v })} />
            </div>
            <div style={{ marginTop: "0.85rem" }}><TextField label="Sources (required)" multiline value={tec.source} onChange={(v) => setT("tec", { source: v })} /></div>
          </div>
          <div>
            {tr.ok ? (
              <>
                <div className="results">
                  <Result kind="thermal" label="Cooling Q_c (all modules)" value={fmt(tr.value.coolingW)} unit="W thermal" />
                  <Result kind="electrical" label="Electrical input" value={fmt(tr.value.electricalW)} unit="W electrical" />
                  <Result kind="thermal" label="Hot-side rejection Q_h" value={fmt(tr.value.hotSideW)} unit="W thermal" />
                  <Result kind="estimate" label="COP" value={fmt(tr.value.cop, 3)} unit="–" />
                  <Result kind="electrical" label="Module voltage" value={fmt(tr.value.voltageV, 3)} unit="V" />
                </div>
                <Warnings list={tr.warnings} />
              </>
            ) : <Errors errors={tr.errors} />}
            <div className="formula" tabIndex={0} role="region" aria-label="Formula">{`Q_c = α·I·T_c − ½·I²·R − K·ΔT      (T_c in K)
P   = α·I·ΔT + I²·R
Q_h = Q_c + P        COP = Q_c / P
V   = α·ΔT + I·R`}</div>
            <div className="notes"><ul>
              <li>Lumped model with constant properties. Real α, R and K vary with temperature.</li>
              <li>Hot-side heat Q_h must be rejected to hot ambient air; size the heat sink and fan from it (section 3).</li>
            </ul></div>
          </div>
        </div>
        {tecQc.length > 0 && (
          <div style={{ marginTop: "1rem" }}>
            <LineChart title="Sensitivity: cooling and electrical power vs current" series={[{ name: "Cooling Q_c", points: tecQc }, { name: "Electrical P", points: tecP }]} xLabel="Current" xUnit="A" yLabel="Power" yUnit="W" markerX={tec.currentA ?? undefined} markerLabel="current" note="Temperatures held fixed. Both are thermal or electrical watts as labelled; do not add them except as Q_h." />
          </div>
        )}
      </Section>
    </>
  );
}
