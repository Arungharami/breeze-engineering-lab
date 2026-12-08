# Submission package export

```
npm run export:submission -- --workspace path/to/breeze-workspace.json
```

Export the workspace backup from the app's Data page first. Without `--workspace` the seed workspace is used and every file is stamped **SEED DATA, NOT A SUBMISSION**.

The script writes `BREEZE_Final_Submission/` (git-ignored, because a real workspace may contain confidential brief data):

```
BREEZE_Final_Submission/
  00_Submission_Manifest/     status, every readiness check, file list with SHA-256
  01_Engineering_Design/      full engineering report (samples excluded)
  02_Mathematical_Validation/ input sources, reference-case table, reviewer recalculations
  03_Priced_Bill_of_Materials/ BOM CSV and cost and mass summary
  04_Construction_Plan/       recorded steps and proposed verification procedures
  05_Engineering_Design_Diary/ real entries only
  Supporting_Evidence/
    Technical_Drawings/  Mathematical_Models/  Component_Datasheets/
    Safety_Analysis/     Verification_Records/ Research_References/  Product_Renders/
```

Every document starts with its readiness checks. A deliverable whose checks fail is stamped **DRAFT: not ready**, and the overall status (blocked, in progress or ready) comes from `lib/readiness.ts`. The files are Markdown and CSV: convert them to the organizer's required format (for example PDF via the /report page's print view), then review every page before submitting. The script never submits anything.
