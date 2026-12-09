# Research and Verification Methodology

{{DISCLOSURES}}

## Source verification

The research library holds 22 references on occupational heat strain, human thermoregulation, cooling garments, phase-change materials, liquid and thermoelectric cooling, and lithium-ion battery safety. Four levels are recorded separately and never merged:

Table: Review levels of the 22 references (2026-12-09)
| Level | Count |
|---|---|
| Bibliographic metadata verified against Crossref | 22 |
| Full text read (by the AI assistant; the project lead still has to check the notes) | 3 |
| Abstract only | 13 |
| Nothing read yet | 6 |
| Engineering parameter checked independently | 1 (DuBois body surface area formula, worked example reproduced by hand) |

No finding is recorded for a source nobody has read. The full evidence table is in the repository at `docs/research/evidence-table.md`.

## What the full texts showed

- **Datasheet ratings are not garment performance.** Dąbrowska et al. (2025, _Materials_, doi:10.3390/ma18030633) measured at most 1.39 W of cold-side heat flow from a flexible thermoelectric module that its maker rates at 76.5 W, under garment-like conditions at 35 °C. Measured heat flux was 190–260 W/m² for all six modules tested.
- **Lab conditions matter.** Hong et al. (2019, _Science Advances_, doi:10.1126/sciadv.aaw0536) measured a COP of 1.7 for 7 °C of cooling on a heater at 87 W/m², a resting heat load, with ambient air no warmer than 36 °C. That is not evidence for heavy work in extreme heat.

## Commercial benchmark

Six products were checked on the manufacturers' own pages. One is a vehicle-mounted unit; the other five are body-worn.

Table: Benchmark summary (makers' stated figures; see the repository's docs/research/benchmark.md for sources and dates)
| Product | Type | Stated cooling | Mass | Runtime |
|---|---|---|---|---|
| CompCooler Racing Driver Unit PRO | Vehicle-mounted chiller, liquid garment | 400 W at 40 °C ambient | 9.5 kg unit | Depends on power source |
| RINI / TacMed PCS | Body-worn vapour-compression, liquid vest | Not stated (50–100 W electrical) | 1.8 kg plus 1.4 kg battery | 2–4 h per BB-2590 |
| Makita DFJ214 | Fan (ventilation) jacket | Not stated (2.1 m³/min airflow) | 0.54 kg | 13.5–33 h (fan, 6.0 Ah battery) |
| Ergodyne Chill-Its 6225 | Phase-change vest, 18 °C | Not stated | Not stated | Up to 4 h |
| Polar Products Cool Flow | Ice-water circulation vest, mains powered | Not stated | Vest 0.45 kg with water | 2–3 h per ice change (customer-reported) |
| Sony REON POCKET 6 | Thermoelectric neck device | Not stated | 0.165 kg with neckband | About 3–10 h at 30 °C, wearer still |

Only one product publishes a cooling capacity in watts, and figures from different conditions cannot be ranked. BREEZE makes no claim to outperform any of them.

## Calculation verification

- Each model has a TypeScript and an independent Python implementation.
- Ten reference cases (RC-01 to RC-10) have expected values derived by hand before any code was run. Both implementations must reproduce them.
- Matching software outputs show the arithmetic is right; they are not evidence of physical performance.

## Evidence levels

Every requirement, calculation and test is tagged with its evidence level: proposed, calculated, simulated, bench-tested or validated. Nothing in BREEZE today is above "calculated" or "simulated".
