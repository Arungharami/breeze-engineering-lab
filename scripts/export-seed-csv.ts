// Regenerates data/requirements.csv and data/components.csv from lib/seed.ts.
// Run: npm run seed:csv
import { writeFileSync } from "node:fs";
import { createSeedWorkspace } from "../lib/seed.ts";
import { requirementsCsv, componentsCsv } from "../lib/exports.ts";

const ws = createSeedWorkspace("2026-12-06T00:00:00.000Z");
writeFileSync(new URL("../data/requirements.csv", import.meta.url), requirementsCsv(ws));
writeFileSync(new URL("../data/components.csv", import.meta.url), componentsCsv(ws));
console.log(`Wrote ${ws.requirements.length} requirements and ${ws.components.length} components.`);
