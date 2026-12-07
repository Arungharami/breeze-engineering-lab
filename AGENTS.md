# Agent instructions

- Public repository: never add brief contents, NDA or agreement text, credentials or personal application data.
- Do not invent performance targets. Use "Pending official brief" (`PENDING` in lib/seed.ts) until a sourced value exists.
- `lib/calc.ts` and `calculations/breeze_calcs.py` must stay equivalent. Update both, together with `tests/calc.test.ts` and `calculations/test_breeze_calcs.py`.
- Changing the data model means updating `lib/types.ts`, `lib/schema.ts` (`SPECS`), and `lib/seed.ts`. Bump `SCHEMA_VERSION` and add a migration if stored data would no longer validate.
- Before committing, run `npm run typecheck && npm test && npm run test:py && npm run build`.
