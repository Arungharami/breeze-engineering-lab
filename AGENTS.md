# Agent instructions

- Public repository: never add brief contents, NDA or agreement text, credentials or personal application data.
- Do not invent performance targets. Use "Pending official brief" (`PENDING` in lib/seed.ts) until a sourced value exists.
- `lib/calc.ts` and `calculations/breeze_calcs.py` must stay equivalent. Update both, together with `tests/calc.test.ts` and `calculations/test_breeze_calcs.py`.
- Changing the data model means updating `lib/types.ts`, `lib/schema.ts` (`SPECS`), and `lib/seed.ts`. Bump `SCHEMA_VERSION` and add a migration if stored data would no longer validate.
- Before committing, run `npm run typecheck && npm test && npm run test:py && npm run build`. Run `npm run test:e2e` for UI changes.
- Never fabricate research papers, DOIs, citations, supplier prices, specifications or test results. Never label simulated output as a physical test.
- Do not claim safety certification or standards compliance. Hardware protection must not depend on firmware or AI.
- Do not enable shared cloud storage or authentication without the owner's authorisation (see docs/architecture-proposal-auth.md).
- Work on a feature branch and open a pull request. Never merge to `main` automatically.
- The jacket geometry lives in `lib/product.ts` and `lib/jacket-model.ts`. After changing it, run `npm run build && npm run render:assets` and commit the updated `public/renders/`, `public/models/` and manifest. Never label a three.js render as V-Ray or Cycles, and never add a placeholder image for a view that was not rendered.
- Submission readiness comes from `lib/readiness.ts`. Sample, illustrative or placeholder records must never satisfy a check.
