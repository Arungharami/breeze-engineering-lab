# Test report

Results of commands actually run. A check is listed as passed only if it ran and exited successfully.

Environment: Windows 11, Node.js 26.4, Python 3, Microsoft Edge (Playwright channel `msedge`). Date: 2026-12-07.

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
