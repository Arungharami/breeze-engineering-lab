# Audit and competition blockers

## Update 2026-12-09 (release 1.3)

- **Release state.** PR #5 (1.2.0) was merged to `main` by the owner (`46767fe`); CI on `main` passed. Production serves 1.2.0 and all 26 page routes return HTTP 200. On a clean `main`: `npm ci` (0 vulnerabilities), typecheck, 74 unit, 17 Python, build (29 routes) and 131 browser tests passed.
- **Render inventory.** 13 unique views (R01–R12, R14) plus one transparent variant of R01, 42 WebP files at three widths, all matching the manifest's SHA-256; the GLB matches too. R13 was not rendered. A 2026-12-08 report that said "12 renders" was wrong.
- **Spreadsheet.** Opening the BOM workbook in Microsoft Excel found a real defect (Excel refused files whose subsystem names contain a quote) and two logic errors (mixed-currency totals, rules different from the app). Fixed and verified in Excel; see `bom-spreadsheet-verification.md`.
- **Research.** 3 full texts read (DuBois 1916, Hong 2019, Dąbrowska 2025), 13 abstract-only, 6 unread. See `docs/research/evidence-table.md`.
- **Benchmark.** Six products verified on manufacturer pages; only CompCooler publishes cooling watts.
- **Gate.** Unchanged: all six permission checks unconfirmed. Applications close 12 December 2026; selection by 18 December 2026.
- **Public portfolio (Package A)** can now be generated (`npm run export:portfolio`). The private submission (Package B) stays blocked.

## Update 2026-12-08 (release 1.2)

- PRs #1–#4 merged; production on `ea46ee4` (1.1.0).
- Public rules re-read on 2026-12-08 (Rev E). The only AI statement covers the application ("You can use AI to check your spelling or translate, but please don't let it think for you"). The design-round AI policy is in the entry agreement, which is not yet available. The permission gate stays **blocked**.
- Benchmark: both products the organizer names were verified on the makers' own pages (docs/research/benchmark.md).
- Research: 12 of the 22 references now carry abstract-level notes from PubMed (labelled abstract-only). 10 have no PubMed abstract and remain unread.
- Diary: entries now carry an activity (engineering or software). The two seeded platform entries are software and no longer satisfy diary checks. Seed readiness: blocked, 3 of 30.
- Exporter: PDFs, a formula-based XLSX, requirements coverage, a confidentiality review and a final checklist.
- 3D studio: renders on demand (fixes CPU saturation under software WebGL that made a CI test flaky).
- Mock judging review: docs/engineering/mock-judging-review.md.

# Release 1.1 audit

Audit date: 2026-12-07. Baseline: `main` at `8f5f005` (merge of PR #3, release 1.0.0).

## Audit findings

| Area | State at baseline | Gap found |
|---|---|---|
| Pull requests | #1, #2 and #3 merged by the owner | None |
| Tests | Type check, 51 unit, 12 Python, build, 131 browser tests passing on PR #3 | No shared reference cases between the TypeScript and Python models |
| Thermal and electrical models | Runtime, battery, storage, liquid transport, rejection, convection, conduction, evaporation, thermoelectric, cooling demand | No pressure-drop or pump-power model for a liquid loop; no sensitivity helper |
| Python mirror | Equivalent except evaporation | `evaporation()` hard-coded the Magnus coefficients and skipped the temperature range checks the TypeScript version applies (fixed in 1.1) |
| Concept decision | Weighted matrix | No check of how far the decision depends on the weights |
| Research library | 3 records (1 paper, 2 organizer pages) | Most of the 15 research areas had no source |
| Readiness | 27 checks; seed workspace passes 4 | Permission gate did not cover AI-assistance scope, IP and publication terms, or the submission method; no explicit "blocked" status |
| Diary | 2 dated platform entries and 1 sample | The two real entries record software work, not design work. The project lead should decide whether they belong in the competition diary |
| Geometry and renders | Concept C1, 13 of 14 views rendered with three.js | No architecture is selected, so no geometry revision is justified yet |

## Permission gate (G0)

All six checks fail in the seed workspace. Competition-specific design work is **blocked** until the project lead records each one in /competition:

1. Team selected (selection announced 2026-12-18 per the public rules page).
2. Entry agreement and NDA signed. Signing is the project lead's action; it is never recorded on their behalf.
3. Official technical brief received.
4. Permitted scope of AI assistance confirmed in writing by the organizer or the agreement.
5. IP ownership and publication terms reviewed. The public rules say the work is handed to ThermaLabs; this repository is public.
6. Final submission method and file formats confirmed.

## Exactly what is missing

| Needed for | Missing information | Where it comes from |
|---|---|---|
| Requirements matrix | Every target value, unit, operating condition and acceptance criterion | Official brief |
| Concept selection | Requirement weights, ambient conditions, mass and duration limits | Official brief |
| Mathematical proof | Sourced inputs: metabolic rate, ambient, humidity, h, areas, material properties, battery data | Brief plus cited literature and datasheets |
| Priced BOM | Selected parts, exact part numbers, dated prices, masses | Supplier pages, after architecture selection |
| FMEA ratings | Severity, occurrence and detection ratings, safety thresholds | Engineering review against cited limits |
| Construction plan | Selected architecture and parts | After selection |
| Diary | Genuine dated design activity | Project lead |
| Independent recalculation | A reviewer's recalculation linked to an official requirement | Project lead or qualified reviewer |

## Work done in release 1.1 (permitted preparation only)

- Gate: three new permission checks, "blocked / in progress / ready" status, and software readiness separated from engineering readiness.
- Research: 22 references added after checking their bibliographic metadata against Crossref or the publisher page. Content is unread; findings stay blank.
- Mathematics: Darcy–Weisbach pressure drop and pump power, one-at-a-time sensitivity, and decision-weight sensitivity, in TypeScript and Python.
- Verification: 10 hand-derived reference cases run by both implementations; Python evaporation parity fixed.
- Submission: `npm run export:submission` assembles the submission folder structure from a workspace backup, stamped DRAFT and BLOCKED where checks fail.
- Benchmark: method and an empty comparison matrix. No product figures are entered because none has been checked against a datasheet yet.

## Not done, and why

| Item | Reason |
|---|---|
| Architecture selection, concept scores | Needs official requirements and confirmed AI scope |
| C2 geometry revision and new renders | Depends on the selected architecture |
| Component selection and prices | Depends on selection; prices must come from dated supplier pages |
| FMEA ratings and safety thresholds | Need engineering review and cited limits |
| Benchmark figures | Each value needs a manufacturer datasheet; none collected yet |
| Reference content (findings, methods, parameters) | Sources have not been read; summarising unread papers would be fabrication |
| Final PDFs of the five deliverables | Would be drafts of empty records; the export produces the structure and stamps each file with its status |
| V-Ray or Cycles renders | Neither V-Ray nor Blender is installed |
