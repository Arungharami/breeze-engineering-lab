# Submission package export

Two packages are kept apart:

- **Package A, public portfolio**: `npm run export:portfolio -- --team "Team" [--institution "Name"]` renders `docs/portfolio/*.md` to `BREEZE_Public_Portfolio/` (five PDFs and a README with hashes). Public information only; every document carries the conceptual, AI-assistance and not-endorsed disclosures.
- **Package B, private competition submission**: the export described below. Never commit it or publish it, and build the final version only after the permission gate passes.

The BOM workbook's formulas were recalculated in Microsoft Excel on 2026-12-09 against hand-derived values (`docs/engineering/bom-spreadsheet-verification.md`).

```
npm run export:submission -- --workspace backup.json --team "Team name" --revision R1 --page-size A4
```

Options: `--page-size A4|Letter` (use the organizer's size once confirmed), `--revision` (document revision label), `--team` (cover pages only; never stored in the repository), `--no-pdf` (skip PDF rendering).

Export the workspace backup from the app's Data page first. Without `--workspace` the seed workspace is used and every file is stamped **SEED DATA, NOT A SUBMISSION**.

The script writes `BREEZE_Final_Submission/` (git-ignored, because a real workspace may contain confidential brief data):

```
BREEZE_Final_Submission/
  00_Submission_Manifest/   manifest (documents, revisions, page counts, every file with SHA-256),
                            readiness, requirements coverage, confidentiality review,
                            final checklist, sources/ (the Markdown behind each PDF)
  01_BREEZE_Engineering_Design.pdf
  02_BREEZE_Mathematical_Validation.pdf
  03_BREEZE_Bill_of_Materials.xlsx      BOM sheet with line-total formulas; Summary sheet with SUMIF totals
  04_BREEZE_Construction_Plan.pdf
  05_BREEZE_Design_Diary.pdf            real engineering entries only (no samples, no software-platform entries)
  Supporting_Evidence/
    Technical_Drawings/  Mathematical_Models/  Component_Datasheets/
    Safety_Analysis/     Verification_Records/ Research_References/  Product_Renders/
```

PDFs have a cover page (logo, project lead, team, design and document revision, date, status stamp), a contents page, numbered sections, numbered tables and page numbers. They are rendered with Playwright's Chromium print engine, with no extra dependencies. The XLSX is written with Node's built-in zlib; formulas recalculate when the file is opened, and no cached values are stored. Equation numbering is not implemented. A ZIP archive is not created: make one only if the organizer accepts ZIP.

Every document starts with its readiness checks. A deliverable whose checks fail is stamped **DRAFT: not ready**, and the overall status (blocked, in progress or ready) comes from `lib/readiness.ts`. Review every PDF page and open the spreadsheet in Excel or LibreOffice before submitting. The script never submits anything.
