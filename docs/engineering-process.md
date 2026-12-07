# Engineering process and decision gates

How work moves from public preparation to the final hand-in. Dates are taken from the public rules (checked 2026-12-06). They are editable in the app and must be rechecked.

## Principles

1. **No invented targets.** Performance numbers come from the official brief or a cited source. Until then they read "Pending official brief".
2. **Every number has a source.** Material properties, datasheet values and prices carry a citation and a date.
3. **Label the evidence level.** Proposed, calculated, simulated, bench-tested or validated. A calculation or simulation is not a physical test.
4. **Keep thermal W and electrical W separate.** Add them only in the heat-rejection balance.
5. **Do not infer safety from a simple model.** Physiological safety needs cited limits and validation.
6. **Write the diary as you go.** Record failures and rejected options too.

## Lifecycle

Official brief → Requirements analysis → Literature review → Concept generation → Trade-off analysis → Architecture selection → Mathematical modelling → Component selection → Virtual testing → Safety review → Prototype planning → Verification → Final documentation → Submission.

The current stage is set on the task board. Advance it only after the gate that closes the previous stage has passed. In the app a gate cannot be marked passed without recorded evidence.

## Gates

The app's seed holds gates G0–G6 (G2 literature and concepts, G3 architecture, G4 models and components, G5 safety and verification, G6 submission ready). The table below is the original plan with target dates.

| Gate | When | Entry criteria | Exit criteria (evidence) |
|---|---|---|---|
| G0 Preparation | Now → selection (by 18 Dec 2026) | Public rules recorded | Workspace running; candidate concepts described qualitatively; calculators verified against reference cases |
| G1 Brief intake | On receipt of brief | Entry agreement and NDA signed | Official targets entered (OFF- records) in browser storage or a private location only; assumptions (ASM-) confirmed, changed or retired; open questions updated |
| G2 Concept selection | ~24 Dec 2026 | G1 complete | Every concept scored against brief-derived criteria with evidence; selection and rationale recorded; diary entry written |
| G3 Architecture freeze | ~28 Dec 2026 | G2 complete | Subsystem table complete; OFF/MANUAL/AUTO/ECO/FAULT/EMERGENCY SHUTDOWN transitions and fault responses defined; sensing plan agreed (see sensors-and-control.md) |
| G4 Budgets closed | ~6 Jan 2027 | G3 complete | Electrical runtime and thermal calculations use sourced inputs; web and Python results agree; every requirement has a planned check |
| G5 Submission ready | 10 Jan 2027 | G4 complete | Component list fully priced and dated; construction plan with hazards and checks; limitations stated; sample diary entries removed; report printed and reviewed |
| Hand-in | 11 Jan 2027 | G5 complete | Design, calculations, priced component list, construction plan and design diary submitted |

## Judging criteria (public rules)

Does the maths work? Is it safe? Is it clever? Is the plan for building it realistic? Cost is not judged, but the component list must still be priced.

## Calculation checking

- Web calculators: `lib/calc.ts`, tested in `tests/calc.test.ts`.
- Python equivalents: `calculations/breeze_calcs.py`, tested in `calculations/test_breeze_calcs.py`.
- Each reported result must come out the same in both tools, and each input must cite its source.

## Safety boundaries

- The control simulator, digital twin and any future AI assistance are design tools. None may override independent hardware protection (battery management, fuses, thermal cut-outs).
- No safety certification or standards compliance is claimed without evidence.
- Any trial worn by a person needs independent engineering, ethics and safety review first.
