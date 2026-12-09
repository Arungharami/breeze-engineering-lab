# Release notes

## 1.3.0: Public portfolio, spreadsheet fix and research evidence (branch `feature/public-portfolio-and-verification`, unreleased)

The permission gate is still not met: no architecture, scores, parts or geometry changed. 1.2.0 was merged in PR #5.

### Fixed
- **BOM spreadsheet.** Recalculating the workbook in Microsoft Excel showed that a subsystem name containing a double quote made Excel refuse to open the file, that costs in different currencies were added together, and that rules differed from the app (negative quantities, blank currency, shipping, estimated-price count). Summary formulas now compare against label cells, never quoted literals; cost is reported only per currency and per subsystem–currency pair; line rules match `componentTotals`. Verified in Excel against hand-derived values (docs/engineering/bom-spreadsheet-verification.md); regression test added.

### Added
- `npm run export:portfolio`: public engineering portfolio (Package A, five PDFs and a README with hashes) from `docs/portfolio/`, with the disclosures on every document. Output is git-ignored.
- Shared PDF layout module (`scripts/lib/pdf-doc.ts`) used by both exporters; the Markdown converter now supports numbered figures with captions, table captions (`Table: …`) and lists inside block quotes.
- Research: full texts read for DuBois 1916 (body surface area formula reproduced by hand), Hong 2019 and Dąbrowska 2025; abstract notes from OpenAlex for NIOSH 2016 and Mokhtari 2014/2015. Each record says what was read; AI-read full texts are marked as not yet checked by the project lead. Literature evidence table (docs/research/evidence-table.md) with four separate review levels.
- Benchmark: four more products verified on manufacturer pages on 2026-12-09 (Makita DFJ214 fan jacket, Ergodyne Chill-Its 6225 PCM vest, Polar Products Cool Flow liquid vest, Sony REON POCKET 6).

### Not changed
- Data schema (still v4). Browsers that already hold a v4 workspace keep their own research notes; the new notes appear in the seed and in a fresh workspace.

## 1.2.0: Submission package and research evidence (branch `feature/competition-final-submission`, unreleased)

The permission gate is still not met, so this release contains preparation only: no architecture, scores, parts or geometry changes.

### Added
- Submission export produces `01_…pdf`, `02_…pdf`, `04_…pdf`, `05_…pdf` (cover, contents, numbered sections and tables, page numbers, status stamp; A4 or Letter) and `03_BREEZE_Bill_of_Materials.xlsx` (line-total formulas, SUMIF subsystem and currency totals), plus requirements coverage, confidentiality review, final checklist, document revisions and a SHA-256 inventory. No new dependencies.
- Commercial benchmark: CompCooler Racing Driver Liquid Cooling Unit PRO and RINI/TacMed PCS Vest, verified from the makers' own pages on 2026-12-08, with comparability notes.
- Research: abstract-level findings, methods, conditions, parameters and limitations for 12 references from PubMed, labelled "Full text not reviewed".
- Mock judging review against the four public criteria.

### Changed
- Diary entries have an activity (engineering or software). Only engineering entries count toward readiness and the exported diary. Seed readiness: blocked, 3 of 30.
- 3D studio renders on demand instead of every frame. Measured idle CPU under software WebGL: about 14 CPU-seconds per second in the GPU process before, about 0.01 after.

### Migration
Schema 3 → 4: the two seeded platform diary entries become "software", other entries "engineering"; abstract notes fill only blank reference fields.

## 1.1.0: Engineering Submission Readiness (merged in PR #4)

Preparation only. The permission gate is not met (no selection, agreement, brief or confirmed AI scope), so no architecture is selected and no competition-specific design work was done.

### Added
- Permission gate: checks for the permitted scope of AI assistance, IP and publication terms, and the submission method. Readiness now reports **blocked**, **in progress** or **ready**, lists blockers, and states that software (CI) readiness never counts toward engineering readiness. Seed workspace: blocked, 4 of 30 checks.
- Research library: 22 references whose bibliographic metadata was checked against Crossref or the publisher page on 2026-12-07 (heat stress, thermoregulation, PCM, ventilation, liquid and thermoelectric garments, battery safety, IEC 62133-2). Content not yet read; findings left blank. New fields: methodology, parameters, experimental conditions. Five new research topics.
- Models (TypeScript and Python): Darcy–Weisbach pressure drop and pump power for a liquid loop; one-at-a-time sensitivity; decision-weight sensitivity shown in the concept studio.
- Verification: 10 hand-derived reference cases (`calculations/reference_cases.json`) run by both implementations; laminar pipe case checked with Hagen–Poiseuille.
- `npm run export:submission`: builds the `BREEZE_Final_Submission/` structure (git-ignored) from a workspace backup, with manifest, hashes and DRAFT/BLOCKED stamps.
- Docs: audit and blockers, calculation verification, benchmark method (matrix empty until datasheets are checked), submission package.

### Fixed
- Python `evaporation()` now takes the Magnus coefficients and applies the same temperature range checks as TypeScript.

### Migration
Schema 2 → 3. Stored workspaces migrate on load: the three new gate statuses start unconfirmed, research records gain blank fields, and verified references are added only where their id is not already present. User records are unchanged.


## 1.0.0: Engineering Platform Release (merged in PR #3)

The version describes software maturity. It does not mean the design is validated: the cooling mechanism is not selected and no prototype exists.

### Added
- Product identity: BREEZE Adaptive Cooling System, original mark and wordmark, new graphite, navy, titanium and ice-blue palette in light and dark themes.
- Public landing page at `/`: hero render, engineering problem, interactive anatomy of ten configurable features, engineering principles, evidence status counted from records, project overview.
- Parametric conceptual model (revision C1) shared by the 3D studio, drawings, renders and GLB: shaped torso with scooped neckline, shoulder yoke, armholes, side mesh panels, seams and stitching, zipper, interface zones, distribution paths, cartridges, battery and cover, controller, control panel, sensors, connectors and harness.
- 3D design studio rewrite: orbit, pan and zoom; front, rear, side and three-quarter views; reset; exploded view; layer visibility; subsystem hotspots and isolation; side and front section cuts; wireframe; material map; conceptual heat-flow, electrical-routing and distribution overlays; screenshot export; fullscreen; reduced-motion support; 2D drawing fallback.
- Orthographic drawings (front, rear, left) generated from the model, downloadable as SVG.
- Render pipeline (`npm run render:assets`): 14 views at 3840×2160 (13 produced, R13 not produced with reason), WebP at 1920, 1280 and 640 px, GLB export, manifest with engine, cameras and hashes. Engine: three.js real-time WebGL. No V-Ray or Cycles.
- Render gallery, product anatomy (nine subsystem sheets linked to risks, BOM and calculations), technical specification sheet (pending and unvalidated values stated as such; printable), judge-facing presentation and concept brochure (printable, supplementary).
- Submission centre: readiness derived from records for gate G0 and each of the five deliverables; sample, illustrative and placeholder content never counts; empty diary fails.
- Thermal lab energy-balance waterfall (thermal W only). Control simulator protection-layers panel (hardware, firmware, optional adaptive control).
- Tests: readiness, model consistency and render-asset validation unit tests; product-page, gallery, specification, studio, WebGL-fallback, print and submission e2e tests.

### Changed
- Mission control moved from `/` to `/mission`. Navigation gains a Product group.
- "Independent recalculation" readiness now needs a passed calculation check linked to an official requirement.

### Rollback
As for 0.2.0. No schema change: browser data is unaffected.


## 0.2.0: research platform (branch `feature/research-platform`, unreleased)

Upgrades the v1 workspace into a multidisciplinary research platform. Pending review; not merged to production.

### Added
- Mission control with metrics derived from records, each shown with its formula; lifecycle pipeline; rule-based next actions.
- Competition management, research intelligence centre, component library, risk register and FMEA, Kanban board with dependencies, decision gates and roadmap, submission centre.
- Thermal lab: cooling demand, convection, layered conduction, evaporation (Magnus, VPD, dew point), thermoelectric module, sensitivity charts.
- Electrical lab: per-component duty, battery Ah, mass, current and C-rate, protection notes, sensitivity charts.
- Control system simulator with six states and a latching emergency stop; conceptual digital twin with scenarios and time-series charts.
- 3D studio (three.js) with views, exploded view, layers, labels, fullscreen and a 2D fallback.
- Traceability matrix and test plans with separate evidence levels.
- Full report rendered from the same Markdown as the download.
- Light and dark themes, grouped and collapsible navigation, Ctrl/Cmd+K command palette, error boundary.
- Public-safe redacted export.
- Content-Security-Policy and Permissions-Policy headers.
- Playwright e2e, responsive and axe WCAG 2.2 A/AA tests; GitHub Actions CI.

### Changed
- Workspace schema v1 → v2. v1 data is migrated on load and the v1 copy is left untouched. Task status became a Kanban stage; evidence levels "planned" and "measured" became "proposed" and "bench-tested".
- Overview renamed Mission control; tasks and milestones moved to Tasks & roadmap; submission content moved from Verification to the Submission centre.

### Rollback
Promote the previous production deployment in Vercel, or revert the merge commit on `main`. v1 browser data is still under its original key. v2 users should export a JSON backup first.

## 0.1.0: first version (commit 8ca9f56)

Requirements, concepts, electrical and thermal calculators, architecture, component list, diary, verification, report and data pages with browser storage.
