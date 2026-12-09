# BREEZE Engineering Lab

**BREEZE Adaptive Cooling System**: *Intelligent Cooling. Engineered for Extreme Environments.*
Wearable Thermal Management and Engineering Research Platform. Software release 1.3.0 (software maturity, not design validation).

Engineering research platform for **Arun Kumar Gharami's independent entry** in the BREEZE Engineering Challenge: design a cooling jacket for people who work in extreme heat.

> Independent project. Not affiliated with, sponsored by or endorsed by ThermaLabs. Original branding.

**Current stage: preparation.** Team selection and the official technical brief are pending. Every exact performance target is marked **"Pending official brief"**. Nothing in this repository is an official requirement, a validated result, a safety certification or a claim of standards compliance.

## Modules

| Group | Page | Purpose |
|---|---|---|
| Product | Product overview (`/`) | Public landing page: hero render, engineering problem, interactive anatomy, principles, evidence status from records, project overview |
| | Product anatomy | Nine subsystem sheets: purpose, assumptions, candidates, interfaces, energy, linked risks, evidence, calculations |
| | 3D design studio | Parametric conceptual model C1: orbit, pan, zoom, views, exploded view, layers, hotspots, isolation, section cuts, wireframe, material map, heat/electrical/distribution overlays, screenshot, fullscreen, SVG drawings, 2D fallback. Not CAD |
| | Render gallery | 13 rendered views (R01–R12, R14; R13 not rendered) plus a transparent R01, with metadata and GLB download. Engine: three.js real-time WebGL (no V-Ray or Cycles available) |
| | Specifications | Printable specification sheet; unknown values read "Pending official requirements" or "Not yet validated" |
| | Presentation | Supplementary judge-facing presentation and concept brochure, printable |
| Programme | Mission control (`/mission`) | Progress, gate readiness, traceability, evidence, risk, tests and research coverage, all derived from records with the formula shown. Lifecycle pipeline, recommended next actions, pending decisions, open questions |
| | Competition | Application, agreement, NDA and brief status (status only, never their text), public dates, deliverables |
| | Tasks & roadmap | Kanban (Backlog → Completed) with priority, owner, dependencies and blocked flags; decision gates that need evidence to pass; roadmap; lifecycle stage |
| | Requirements | Official, assumption, proposed-target and deliverable records with calculation, decision and test links |
| Research & design | Research centre | Literature library by 12 topics, with findings, limitations and a "metadata verified" flag. Nothing is generated |
| | Concept studio | Six architectures including thermoelectric and hybrid; weighted decision matrix over ten criteria; selection rationale |
| | Architecture | Block diagram, subsystem table, six-state control plan |
| Engineering labs | Thermal lab | Cooling demand, PCM/ice storage, liquid transport, heat rejection, convection, layered conduction, evaporation (Magnus, VPD, dew point), thermoelectric module. Formulas, stepwise working, warnings, sensitivity charts |
| | Electrical lab | Component loads with per-component duty, runtime, battery Ah, mass, current and C-rate, protection notes, sensitivity charts. Converter loss applied once |
| | Control simulator | OFF, MANUAL, AUTO, ECO, FAULT, EMERGENCY SHUTDOWN. Virtual panel, simulated sensors, latching E-stop, event log |
| | Digital twin | Conceptual per-minute model of heat load, cooling, electrical draw, battery and storage; scenarios; time-series charts with table view. Every output labelled simulated |
| Build & verify | Component library | Searchable parts catalogue with datasheet, supplier and verified date; add to BOM. Starts empty: prices and specs are never invented |
| | Bill of materials | Price status (missing, estimate, listed, quoted), shipping, procurement status, alternatives, per-currency totals, CSV and print |
| | Risk & FMEA | Hazards, failure modes, S/O/D ratings (whole numbers 1–10), RPN, residual risk, severity × occurrence matrix |
| | Verification | Traceability matrix (requirement → calculation → decision → tests → evidence) and test plans. Evidence levels kept separate: proposed, calculated, simulated, bench-tested, validated |
| Record & submit | Design diary | Timestamped entries (objective, research, decision, calculations, observations, evidence, problems, changes, next actions); search, date filter, Markdown, JSON, print. Samples labelled |
| | Submission centre | Readiness for gate G0 and each of the five deliverables, derived from records (samples, placeholders and an empty diary never count), contents map, executive and design summaries, construction plan, limitations, all exports |
| | Report | Full report (executive summary → appendices) rendered from the same Markdown as the download; print to PDF |
| | Data & privacy | Storage status, JSON backup and validated restore, public-safe redacted export, reset, access model |

Global: Ctrl/Cmd+K command palette searching pages and records, light and dark themes, collapsible sidebar, error boundary.

## Stack

Next.js 16 (App Router, static pages), React 19, TypeScript, plain CSS design tokens, `three` for the 3D studio. Charts are small hand-written SVG components.

The master prompt preferred Tailwind, React Three Fiber, Recharts and Zod, but also said to keep the existing stack unless migration is justified. The v1 app already had a tested design system and a hand-written schema validator with clear error paths, so those were kept. Plain `three` covers the one 3D view without adding a React renderer. Chart needs (≤ 3 series, one axis, crosshair, table view) are met in about 150 lines without a charting library.

## Setup

Node.js ≥ 22.18 (unit tests use Node's built-in TypeScript support). Python ≥ 3.10 for the calculation scripts.

```bash
npm install
npm run dev            # http://localhost:3000
npm run typecheck
npm test               # Node unit tests: calculations, validation, migration, control, twin, privacy
npm run test:py        # Python mirror, incl. the shared hand-derived reference cases
npm run build
npm run test:e2e       # Playwright + axe; builds must exist (run npm run build first)
npm run seed:csv       # regenerate data/*.csv from lib/seed.ts
npm run render:assets  # after npm run build: re-render R01–R14 and the GLB (docs/rendering/render-pipeline.md)
npm run export:submission -- --workspace backup.json  # private submission folder, git-ignored (docs/submission-package.md)
npm run export:portfolio -- --team "Team"              # public portfolio PDFs, git-ignored (docs/portfolio/)
```

`npm run test:e2e` starts `next start` on port 3217 (override with `E2E_PORT`). Locally it uses the installed Microsoft Edge; set `PW_CHANNEL=""` and run `npx playwright install chromium` to use Playwright's Chromium instead.

## Project layout

```
app/                 Routes (one per page), global styles, error boundary
components/          Shell, palette, provider (persistence), record editor, charts, Markdown renderer, views
lib/                 Types, seed, schema + migration, calculations, control, twin, metrics, search, privacy, exports
calculations/        Python equivalents of lib/calc.ts and their tests
tests/               Node unit tests and fixtures
e2e/                 Playwright end-to-end, responsive and accessibility tests
data/                Seed requirements and BOM CSVs
docs/                Process, access model, sensors and control, diary template, test report, auth proposal
```

## Data and privacy

- Edits are saved automatically to **this browser's local storage on this device** (key `breeze-lab:workspace:v2`). Nothing is sent to a server, and there are no analytics or cookies. No shared cloud storage is enabled.
- v1 workspaces are migrated on load. The v1 copy is left in place.
- Unreadable data is kept under a separate key and offered as a download while a fresh workspace loads.
- **Data & privacy → Download public-safe copy** redacts official requirement details, competition notes, diary evidence and gate evidence. Review any export before sharing.

## Access model

| Asset | Who can access it |
|---|---|
| Source code and seed data | **Public**. Anyone can read the GitHub repository |
| Production deployment | Public URL, serving only code and public seed data |
| Preview deployments | Vercel Authentication (team members only) |
| Workspace edits | This browser profile on this device only |
| Exported files | Whoever you give them to |

Never commit the official brief, NDA, entry agreement, application records, credentials or access keys. `.gitignore` excludes `.env*`, `private/` and `confidential/`. Read the entry agreement before publishing competition-specific design work: the public rules say competition work is handed over to ThermaLabs. See [docs/access-model.md](docs/access-model.md) and the proposal for authenticated, shared storage in [docs/architecture-proposal-auth.md](docs/architecture-proposal-auth.md) (not implemented; needs authorisation).

## Workflow, deployment and rollback

- Work happens on feature branches with a pull request. CI ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs typecheck, unit, Python, build, a seed-CSV drift check, then Playwright e2e and axe.
- Vercel builds a **preview deployment** for each pushed branch. Production deploys only when `main` changes. Pull requests are merged by a person after review, never automatically.
- **Rollback:** in Vercel → Deployments, promote the previous production deployment ("Instant Rollback"), or `git revert` the merge commit on `main` and push. Browser data is unaffected by a rollback. Schema v2 data cannot be read by the v1 app, so v1 users keep their untouched `v1` key, and a v2 user should export a JSON backup before rolling back.

## Organizer references

- https://thermalabs.io/challenge/
- https://thermalabs.io/challenge/rules/ (Rev E, 22 Oct 2026, when checked)

Public information was last checked on 2026-12-06. Organizer dates and rules can change.

## Design and visual assets

- Design note: [docs/design/industrial-design.md](docs/design/industrial-design.md)
- Asset provenance: [docs/design/asset-provenance.md](docs/design/asset-provenance.md)
- Render pipeline and manifest: [docs/rendering/render-pipeline.md](docs/rendering/render-pipeline.md), [docs/rendering/render-manifest.md](docs/rendering/render-manifest.md)

Renders are three.js real-time images of an illustrative model, not photographs, not V-Ray or Cycles output, and not images of a built prototype. 3840×2160 masters stay outside the repository.

## Engineering status

- Audit, permission gate and exact blockers: [docs/engineering/audit-and-blockers.md](docs/engineering/audit-and-blockers.md)
- Calculation verification (TypeScript and Python against hand derivations): [docs/engineering/calculation-verification.md](docs/engineering/calculation-verification.md)
- Commercial benchmark: [docs/research/benchmark.md](docs/research/benchmark.md)
- Mock judging review: [docs/engineering/mock-judging-review.md](docs/engineering/mock-judging-review.md)

Competition-specific design work stays blocked until the permission gate in /competition passes.

## Status of results

All calculations are first-order estimates; the digital twin and control simulator are uncalibrated models. None establishes physiological safety or comfort. The illustrative runtime example (100 Wh, 0.8 usable, 0.9 efficiency, 30 W active, 2 W idle, 0.6 duty → ≈ 3.83 h) shows the method only. Test results are in [docs/test-report.md](docs/test-report.md).
