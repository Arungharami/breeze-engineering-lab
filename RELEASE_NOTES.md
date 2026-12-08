# Release notes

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
