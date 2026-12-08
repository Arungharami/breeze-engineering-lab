# Calculation verification

## What is verified

`lib/calc.ts` (used by the app) and `calculations/breeze_calcs.py` (independent mirror) both run the hand-derived cases in [`calculations/reference_cases.json`](../../calculations/reference_cases.json):

| Case | Model | Independent derivation |
|---|---|---|
| RC-01 | Battery runtime | Arithmetic of delivered energy and duty-weighted load |
| RC-02 | Phase-change storage | m·L + m·cp·ΔT, × usable fraction, ÷ load |
| RC-03 | Liquid transport | ṁ·cp·ΔT with round numbers |
| RC-04 | Heat rejection | First law and COP |
| RC-05 | Convection | Q = h·A·ΔT, R = 1/(hA) |
| RC-06 | Layered conduction | Series plane-wall resistances |
| RC-07 | Thermoelectric module | Lumped Peltier equations evaluated by hand |
| RC-08 | Cooling demand | Steady heat balance |
| RC-09 | Pipe flow, laminar | Hagen–Poiseuille Δp = 128·μ·L·Q / (π·D⁴), a different formula from the Darcy–Weisbach form in the code |
| RC-10 | Pipe flow, turbulent | Blasius friction factor with a minor loss |

Tests: `tests/reference-cases.test.ts` (TypeScript) and `ReferenceCaseTests` in `calculations/test_breeze_calcs.py` (Python). Boundary, invalid-input and regime tests sit beside them.

## Discrepancies found and corrected

| Date | Model | Discrepancy | Correction |
|---|---|---|---|
| 2026-12-07 | Evaporation | Python used fixed Magnus coefficients and no −40 to 60 °C range check; TypeScript takes the coefficients as inputs and checks the range | Python now takes `a, b, c` (same defaults) and applies the same range checks; parity test added |

## What this does not show

- Agreement between two implementations shows that the code matches the written equations. It does not show that the equations describe the garment, the wearer or the environment.
- Inputs in the reference cases are round test numbers, not sourced properties or design values.
- The pipe model assumes a smooth, straight, round tube and fully developed flow. Fittings, quick-disconnects, tube bends and entrance effects need sourced loss coefficients. Transitional flow (2300 ≤ Re < 4000) is uncertain; the larger friction factor is used.
- One-at-a-time sensitivity ignores interactions between parameters.
- An independent recalculation by the project lead or a qualified reviewer is still required, and is recorded in /verification as a `calculation-validation` test linked to an official requirement.
