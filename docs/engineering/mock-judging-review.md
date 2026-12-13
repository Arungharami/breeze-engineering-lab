# Mock judging review (2026-12-08)

Self-review against the four public judging questions on the rules page. No score is estimated and no outcome is implied. Status at review: **BLOCKED**. The permission gate is not met: selection is announced by 18 December 2026, and the brief, agreement, NDA and permitted AI scope come after that. So there is no selected architecture, no official target and no design to judge yet. This review lists what a judge would find missing today and what to fix.

## Does the maths work?

| Present | Missing | Correction |
|---|---|---|
| First-order models for runtime, battery, PCM storage, liquid transport, pressure drop and pump power, convection, conduction, evaporation, thermoelectric and cooling demand; 10 hand-derived reference cases run by TypeScript and Python | Official targets; sourced inputs (every model input is blank or illustrative); a worked calculation for a chosen architecture; an uncertainty range; a reviewer's recalculation | After the brief: pick inputs from cited sources (the research library now holds abstract-level parameters, for example PCM cooling durations and rates from Lu 2015 and Gao 2010/2011); compute nominal, best and worst cases; run the sensitivity tools; record an independent recalculation linked to each official requirement |

Risk: the existing models are steady-state energy balances. Judges may ask for transient behaviour (PCM depletion over a shift, battery state over time). The digital twin covers this only conceptually and is uncalibrated.

## Is it safe?

| Present | Missing | Correction |
|---|---|---|
| Hazard register (12 hazards), FMEA fields, independent hardware protection concept (protection circuit, fuse, thermal cut-out), no certification claimed | Ratings, mitigations tied to a design, cited limits for skin-contact temperature and battery protection, a verification procedure per hazard | Rate each hazard for the selected design; cite limits; specify protection parts by part number; add a bench procedure per mitigation |

## Is it clever?

| Present | Missing | Correction |
|---|---|---|
| A mechanism-agnostic modular layout (interface, cartridges, battery, controller) | Any comparison with the two benchmarks on the brief's metrics; a specific technical idea that beats them | Use the verified benchmark (docs/research/benchmark.md): the organizer's bar is the CompCooler PRO (400 W at 40 °C, 9.5 kg, vehicle-powered) and the RINI PCS (body-worn, about 3.2 kg with battery, 50–100 W electrical, 2–4 h). A body-worn design that beats the PCS on the brief's metric is the likely target. State the idea as a hypothesis with the maths that supports it |

## Is the building plan realistic?

| Present | Missing | Correction |
|---|---|---|
| Construction-plan workspace and export, proposed bench procedures, illustrative C1 geometry | Construction steps, real parts with prices, dimensions, a drawing set for the chosen design | After selection: list parts from supplier pages, write numbered steps with tools, hazards and inspection checks, and revise the geometry to the chosen layout |

## Process risks

- **AI assistance.** The rules page says AI may help with spelling or translation in the application, "but please don't let it think for you". The design-round policy is in the entry agreement. Until it is confirmed, engineering decisions must be the team's own, and the diary must record them truthfully.
- **Publication.** The public repository and website must not carry competition-specific design work: the rules say teams hand over everything made for the competition, and designs may be shared with other teams.
- **Time.** The design round is three weeks over the winter break (21 December to 11 January). The tooling is ready, so that time can go on engineering.

## Addendum 2026-12-09

- **Maths.** Two full-text sources are warnings for any thermoelectric concept: a flexible module rated at 76.5 W gave 1.39 W in garment-like tests at 35 °C (Dąbrowska 2025), and the published wearable COP of 1.7 (Hong 2019) was measured at a resting 87 W/m² heat load with ambient no higher than 36 °C. A judge will expect sizing from measured, garment-level heat flux, not datasheet Q_max.
- **Ingenuity.** Five of six benchmarked products publish no cooling power in watts. A design that states and justifies its delivered cooling (heat removed from the wearer, with conditions) would address a real gap. This is a hypothesis to test after the brief, not a claim.
- **Realistic construction.** The priced list's spreadsheet formulas are now verified in Excel; component data stay empty until parts are selected after the gate.
