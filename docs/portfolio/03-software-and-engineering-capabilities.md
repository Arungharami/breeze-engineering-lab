# Software and Engineering Capabilities

{{DISCLOSURES}}

## The platform

BREEZE Engineering Lab is a static Next.js web application (React, TypeScript, three.js). It runs in the browser and keeps the workspace in the browser's local storage; the application makes no network requests with workspace data. It has 26 pages.

Table: Platform modules
| Group | Modules |
|---|---|
| Product | Landing page, product anatomy, 3D design studio, render gallery, specifications, presentation |
| Programme | Mission control, competition status, tasks and roadmap, requirements |
| Research and design | Research library, concept studio (weighted decision matrix with sensitivity analysis), architecture |
| Engineering labs | Thermal lab, electrical lab, control simulator, digital twin |
| Build, verify, record | Component library, bill of materials, risk and FMEA, verification and traceability, design diary, submission centre, report, data and privacy |

## Engineering calculations

The thermal and electrical labs implement the following models, each with units, range checks and step-by-step working. Every model exists twice, in TypeScript (`lib/calc.ts`) and in an independent Python version (`calculations/breeze_calcs.py`), and both must agree on ten shared reference cases whose expected values were derived by hand.

Table: Calculation models
| Area | Models |
|---|---|
| Heat load | Metabolic and environmental cooling demand; convection; layered conduction; evaporation with Magnus vapour pressure, vapour-pressure deficit and dew point |
| Cooling | Phase-change and ice storage duration; liquid heat transport; pipe pressure loss (Darcy–Weisbach with laminar, Blasius and transitional friction); thermoelectric module (Seebeck, Joule and conduction terms); heat rejection including electrical input |
| Electrical | Load summation with duty cycles and converter efficiency applied once; battery capacity, current and C-rate; runtime |
| Decision support | Weighted concept scoring over ten criteria; one-at-a-time sensitivity; weight sensitivity |

These are educational tools. They confirm that equations are implemented correctly; they do not prove that any design works.

## Safety and control concept

The control simulator has six modes: OFF, MANUAL, AUTO, ECO, FAULT and EMERGENCY SHUTDOWN. The emergency stop latches. In every fault mode the actuators go to their off state. The platform's design rule is that **hardware protection must not depend on firmware or AI**: fuses, battery protection and thermal cut-offs act on their own. The risk register supports FMEA with severity, occurrence and detection ratings and a risk priority number. No safety certification or standards compliance is claimed.

## Honest status by design

- Readiness for the competition deliverables is computed from records. Sample, illustrative or placeholder records can never satisfy a check.
- Six permission checks (team selection, signed agreement and NDA, official brief, permitted AI scope, IP terms, submission method) block competition-specific design work until each is confirmed by the project lead.
- Simulated outputs are labelled simulated. Evidence levels (proposed, calculated, simulated, bench-tested, validated) are kept separate.

## Document export

A command-line exporter produces the competition document set from a workspace backup: four PDFs (engineering design, mathematical validation, construction plan, design diary) and a bill-of-materials spreadsheet with live formulas, plus a manifest with SHA-256 hashes, a requirements coverage report, a confidentiality review and a final checklist. The spreadsheet's formulas were recalculated in Microsoft Excel against hand-derived values on 2026-12-09; a defect found that way was fixed. The same exporter produced the documents in this portfolio.

## Quality assurance

Table: Automated checks at release {{RELEASE}} (run {{QA_DATE}})
| Check | Result |
|---|---|
| TypeScript type check | Passed |
| Unit tests (Node) | {{UNIT}} passed |
| Python mirror tests | {{PY}} passed |
| Production build | Passed |
| Browser end-to-end and accessibility tests (Playwright with axe), desktop and mobile | {{E2E}} passed |

Continuous integration runs the same checks on every pull request. One browser test (a 3D screenshot) has timed out intermittently on the CI's software renderer in the past. Version 1.2.0 cut the studio's idle rendering load from about 14 to about 0.01 CPU-seconds per second, but the intermittent failure has not been shown to be gone by repeated runs.
