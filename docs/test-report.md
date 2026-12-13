# Test report

Results of commands actually run. A check is listed as passed only if it ran and exited successfully.

Environment: Windows 11, Node.js 26.4, Python 3, Microsoft Edge (Playwright channel `msedge`). Date: 2026-12-07.

## 1.3.0 (branch `feature/public-portfolio-and-verification`, 2026-12-09, local run)

| Check | Result |
|---|---|
| `npm ci` | Passed, 0 vulnerabilities |
| `npm run typecheck` | Passed |
| `npm test` | 76 of 76 passed (adds the BOM workbook regression test and the figure/caption converter test) |
| `npm run test:py` | 17 of 17 passed |
| `npm run build` | Passed, 29 routes |
| `npm run test:e2e` | 131 of 131 passed |
| Production (1.2.0, before this branch) | All 26 page routes HTTP 200 |
| BOM workbook in Microsoft Excel 16.0 | Opened and recalculated; every value matched the hand-derived expectations after the fix (docs/engineering/bom-spreadsheet-verification.md). Before the fix, Excel refused a workbook whose subsystem name contained a quote |
| Public portfolio PDFs | 5 documents (4, 10, 5, 4, 3 pages); every page rasterised and reviewed; fixed literal asterisks, plain-text list markers in the disclosure box, a table header split from its rows and a one-line overflow page |
| Submission PDFs after the layout refactor (seed) | Rendered; 15, 5, 3, 3 pages (longer literature section); pages reviewed for layout |
| Render manifest | 42 files and the GLB match their SHA-256 |

The studio screenshot flake is unchanged in status: no repeated CI runs have been made to show it is gone.

## 1.2.0 (branch `feature/competition-final-submission`, 2026-12-08, local run)

| Check | Result |
|---|---|
| `npm ci` | Passed, 0 vulnerabilities |
| `npm run typecheck` | Passed |
| `npm test` | 74 of 74 passed (adds v3→v4 migration, abstract labelling, software-diary exclusion, Markdown converter, XLSX writer and end-to-end export tests) |
| `npm run test:py` | 17 of 17 passed |
| `npm run build` | Passed, 29 routes |
| `npm run test:e2e` | 131 of 131 passed |
| `npm run export:submission` (seed) | 42 files, 4 PDFs (A4: 14, 4, 3, 3 pages), XLSX; status blocked, 3 of 30 |

PDF pages were rasterised with PyMuPDF and reviewed by eye; table word-splitting, a doubled section number and a truncated DOI link were found and fixed. The XLSX passed a ZIP integrity check and XML parsing; it has **not** been opened in Excel or LibreOffice (neither is installed), so its formula results are unverified.

Studio flakiness: the CI timeout did not reproduce locally under software WebGL with 6× CPU throttling, on either the old or the new code. Idle CPU in the GPU process was measured instead: about 14.1 CPU-seconds per second with the old continuous render loop and about 0.01 with render on demand. The fix addresses that load. A single green CI run does not prove the flake is gone.

## 1.1.0 (branch `feature/final-engineering-submission`, 2026-12-07, local run)

| Check | Result |
|---|---|
| `npm run typecheck` | Passed |
| `npm test` | 68 of 68 passed (adds 10 reference cases, pipe-flow, sensitivity, weight-sensitivity, gate and v2→v3 migration tests) |
| `npm run test:py` | 17 of 17 passed (adds shared reference cases, pipe flow, sensitivity, evaporation parity) |
| `npm run build` | Passed, 29 routes |
| `npm run test:e2e` | 131 of 131 passed (navigation, axe WCAG 2.2 A/AA light and dark, workflows, product, mobile) |
| `npm run export:submission` (seed) | Wrote 34 files; status blocked, 4 of 30 checks |

Two e2e expectations were updated for intended changes: the submission banner now reads "Blocked", and backups carry schema version 3.

## 1.0.0 (branch `feature/final-industrial-design`), 2026-12-07

| Check | Command | Result |
|---|---|---|
| Typecheck | `npm run typecheck` | Passed (exit 0) |
| Unit tests | `npm test` | 51 tests, 51 passed, 0 failed (adds readiness, model-consistency and render-asset validation) |
| Python tests | `npm run test:py` | 12 tests, OK |
| Build | `npm run build` | Passed; 29 static routes |
| Seed CSVs | `npm run seed:csv` | No content change (line endings only on Windows) |
| Render assets | `npm run render:assets` | 14 images at 3840×2160 (13 views plus a transparent R01), WebP at 1920/1280/640 px, GLB 5.8 MB. Engine: three.js r187 WebGL |
| End-to-end and accessibility | `npm run test:e2e` | 131 tests, 131 passed |

### End-to-end breakdown (1.0.0)

| Suite | Project | Passed |
|---|---|---|
| Navigation: 25 routes load with a heading, no console or CSP errors, no horizontal overflow; 404; security headers | desktop | 27 / 27 |
| Accessibility: axe WCAG 2.0/2.1/2.2 A and AA on 25 routes, light and dark | desktop | 50 / 50 |
| Workflows (existing, updated for `/mission` and the new studio) | desktop | 20 / 20 |
| Product pages: landing, specification sheet, gallery images, alt text and GLB, anatomy, submission refusal with sample and empty diary, studio hotspots, isolation, exploded view and screenshot (real WebGL), WebGL-unavailable fallback, print of specification and presentation | desktop | 8 / 8 |
| Responsive: mobile menu; no overflow on 25 routes | mobile (Pixel 7) | 26 / 26 |

Screenshots were reviewed by eye at 1440×900 (desktop), 820×1180 (tablet) and 390×844 (mobile), light and dark. Render images were reviewed by eye at 1280 px.

## Baseline: v1 (commit 8ca9f56)

Run in a separate worktree of 8ca9f56 before the upgrade was committed.

| Check | Command | Result |
|---|---|---|
| Typecheck | `npx tsc --noEmit` | Passed (exit 0) |
| Unit tests | `npm test` | 19 tests, 19 passed, 0 failed |
| Python tests | `npm run test:py` | 6 tests, OK |
| Build | `next build` | Not re-run in the worktree (Turbopack refused the linked `node_modules`). The Vercel production deployment of 8ca9f56 is in state READY |
| End-to-end | — | v1 had no in-repo e2e suite |

## v0.2.0 (branch `feature/research-platform`)

| Check | Command | Result |
|---|---|---|
| Typecheck | `npm run typecheck` | Passed (exit 0) |
| Unit tests | `npm test` | 39 tests, 39 passed, 0 failed |
| Python tests | `npm run test:py` | 12 tests, OK |
| Build | `npm run build` | Passed; 22 static routes (20 pages, not-found, icon) |
| Seed CSVs | `npm run seed:csv` | Regenerated for schema v2 and committed |
| End-to-end and accessibility | `npm run test:e2e` | 103 tests, 103 passed |

### End-to-end breakdown

| Suite | Project | Passed |
|---|---|---|
| Navigation: every page loads with a heading, no console errors (including CSP violations), no horizontal overflow; 404 page; security headers | desktop | 22 / 22 |
| Accessibility: axe-core, WCAG 2.0/2.1/2.2 A and AA tags, all 20 pages in light and dark themes | desktop | 40 / 40 |
| Workflows: derived metrics, persistence after reload, dialog validation, invalid import, export/import round trip, public-safe export, corrupt storage recovery, v1 migration, control simulator faults and E-stop, digital twin labels, Kanban move and blocked flags, gate evidence rule, command palette, diary search, library → BOM, electrical lab, thermal lab working, theme persistence, report sections and print, 3D studio and 2D fallback | desktop | 20 / 20 |
| Responsive: mobile menu navigation; no horizontal overflow on all 20 pages | mobile (Pixel 7) | 21 / 21 |

### What the unit tests cover

- Calculations against hand-computed reference cases, mirrored in Python: runtime and per-component duty, battery Ah and mass, convection, series conduction, Magnus saturation pressure, evaporation, thermoelectric module, cooling demand, RPN.
- Schema validation, invalid input and corruption handling, v1 → v2 migration, CSV formula-injection guard, report and diary Markdown.
- Control state machine (faults, acknowledgement, latching E-stop, AUTO → ECO), digital twin energy accounting, metrics, search, URL safety, public-safe redaction, weighted concept scoring.

## Not covered

- Automated accessibility checks find only part of WCAG issues. Manual screen-reader and keyboard-only review has not been done.
- WebGL rendering is checked for presence only; visual correctness of the 3D view was checked by screenshot, not by an automated test.
- PDF output is checked for size only, not layout.
- No physical hardware has been tested. Every simulated result is labelled as simulated.
