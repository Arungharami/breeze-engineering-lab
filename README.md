# BREEZE Engineering Lab

Engineering workspace for **Arun Kumar Gharami's independent entry** in the BREEZE Engineering Challenge: design a cooling jacket for people who work in extreme heat.

> Independent project. Not affiliated with, sponsored by or endorsed by ThermaLabs. Original branding.

**Current stage: preparation.** Team selection and the official technical brief are pending. All exact performance targets are marked **"Pending official brief"** and remain editable.

## What it does

| Section | Purpose |
|---|---|
| Overview | Stage, next tasks, open engineering questions, editable milestones, and deliverable progress calculated from task status |
| Requirements | Editable records: ID, requirement, target, units, conditions, source, verification method, evidence, status, notes. Official requirements, proposed assumptions and the five submission deliverables are kept distinct. CSV export |
| Concepts | Air circulation, evaporation, phase-change storage, circulating liquid and combined approaches. Weighted scoring matrix and a written selection rationale. Unsupported performance values stay blank |
| Electrical budget | Component power table (each value marked battery-side or load-side), runtime calculator with validation, formulas, assumptions and limitations, plus an illustrative worked example |
| Thermal feasibility | Stored-energy duration, liquid heat transport (ṁ·cp·ΔT) and active heat rejection (Q_rej = Q_ext + P_elec). Results are labelled as estimates. Each calculator asks for cited property sources |
| Architecture | Block diagram (power, signal, heat), editable subsystem table, and OFF / MANUAL / AUTO / FAULT state plan. Marked as pending engineering validation |
| Component list | Priced list with per-currency totals (no silent conversion), missing-price count, mass and power totals, CSV export |
| Design diary | Dated entries with question, inputs, alternatives, decision, result and next action. Sample entries are flagged. Markdown export |
| Verification | Evidence level per requirement (planned, calculated, simulated, measured), submission checklist, design summary, construction plan, limitations |
| Report | Printable report built from live data (print or save as PDF), plus Markdown, CSV and JSON downloads |
| Data & access | Storage status, JSON backup, validated import with confirmation, reset, access model |

## Setup

Requirements: Node.js ≥ 22.18 (tests use Node's built-in TypeScript support). Python ≥ 3.10 is needed for the calculation scripts.

```bash
npm install
npm run dev          # http://localhost:3000
npm run typecheck
npm test             # TypeScript reference cases, validation, persistence, CSV
npm run test:py      # Python reference cases
npm run build        # production build
npm run seed:csv     # regenerate data/*.csv from lib/seed.ts
python calculations/breeze_calcs.py   # prints the illustrative runtime example
```

## Project layout

```
app/                 Next.js routes (one per workspace section), global styles
components/          Shell, workspace provider (persistence), record editor, views
lib/                 Types, seed data, schema validation, calculations, exports
calculations/        Python equivalents of lib/calc.ts and their tests
data/                Seed requirements and component-list CSVs
docs/                Engineering process, sensors and control plan, diary template, access model
tests/               Node test-runner tests
```

Runtime dependencies: `next`, `react`, `react-dom` and `geist` (fonts). There is no database or backend.

## Data storage

- Edits are saved automatically to **this browser's local storage on this device**. They do not sync between browsers, devices or people, and they are lost if site data is cleared.
- **Data & access → Download backup (JSON)** exports everything. Restore imports a file only after schema validation and an explicit confirmation.
- If stored data is unreadable, the app loads a fresh workspace, keeps the damaged copy under a separate key, and offers it as a download. If storage is unavailable (for example, blocked by browser settings), a banner warns that edits will not survive the session.

## Access model

| Asset | Who can access it |
|---|---|
| Source code and seed data | **Public**. Anyone can read the GitHub repository |
| Deployed app (Vercel) | Serves only code and public seed data. See deployment protection below |
| Your workspace edits | Only this browser profile on this device. Never sent to a server |
| Exported files | Whoever you give them to |

Rules for this public repository:

- Never commit the official brief, NDA, entry agreement, application records, credentials or access keys. `.gitignore` excludes `.env*`, `private/` and `confidential/`. Keep confidential material outside the repository, or in a private repository.
- Confidential targets can be entered in the app, because they stay in browser storage. Treat exported JSON as confidential once it contains them.
- The public rules state that work made for the competition is handed over to ThermaLabs under the entry agreement, and that designs can be shared with other teams. Read the agreement before publishing further design work here.

### Deployment protection

The app has no server-side data, so the deployed URL alone exposes nothing confidential. **Before any confidential data is hosted** (for example, if a server-side store is added later):

1. Move the code to a **private** GitHub repository.
2. In Vercel → Project → Settings → Deployment Protection, enable **Vercel Authentication** for all deployments, including production. Plan limits apply. Password Protection or Trusted IPs are alternatives on eligible plans.
3. Check that an unauthenticated request receives the Vercel login page.

See [docs/access-model.md](docs/access-model.md).

## Deployment (Vercel)

The Vercel project is `breeze-engineering-lab`, linked to this GitHub repository. Every push to `main` deploys production. Framework preset: Next.js. No environment variables are needed.

Manual alternative: `npx vercel` (preview), then `npx vercel --prod`.

## Organizer references

- https://thermalabs.io/challenge/
- https://thermalabs.io/challenge/rules/ (rules revision noted when checked: Rev E, 22 Oct 2026)

Public information was last checked on 2026-12-06. Organizer dates and rules can change. Recheck them and edit the milestones in the app.

## Status of results

All calculations are first-order estimates. A simple thermal model cannot establish physiological safety or comfort. The illustrative runtime example (100 Wh, 0.8 usable, 0.9 efficiency, 30 W active, 2 W idle, 0.6 duty → ≈ 3.83 h) demonstrates the method only.
