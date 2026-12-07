// Browser-storage persistence with migration and recovery. Pure functions over
// a Storage-like object so they can be tested without a browser.

import { validateWorkspace, type ValidationResult } from "./schema.ts";
import { migrateToLatest } from "./migrate.ts";
import { createSeedWorkspace } from "./seed.ts";
import type { Workspace } from "./types.ts";

export const STORAGE_KEY = "breeze-lab:workspace:v2";
export const LEGACY_KEYS = ["breeze-lab:workspace:v1"];
export const CORRUPT_KEY = "breeze-lab:workspace:corrupt";

export type KV = Pick<Storage, "getItem" | "setItem">;

export type LoadStatus =
  | { kind: "loaded" }
  | { kind: "migrated"; from: string }
  | { kind: "new" }
  | { kind: "unavailable"; detail: string }
  | { kind: "corrupt"; detail: string; preserved: boolean; raw: string };

export function loadWorkspace(store: KV | null): { workspace: Workspace; status: LoadStatus } {
  if (!store) return { workspace: createSeedWorkspace(), status: { kind: "unavailable", detail: "Browser storage is not available." } };
  let raw: string | null;
  let from = STORAGE_KEY;
  try {
    raw = store.getItem(STORAGE_KEY);
    if (raw === null) {
      for (const k of LEGACY_KEYS) {
        raw = store.getItem(k);
        if (raw !== null) {
          from = k;
          break;
        }
      }
    }
  } catch (e) {
    return { workspace: createSeedWorkspace(), status: { kind: "unavailable", detail: errorText(e) } };
  }
  if (raw === null) return { workspace: createSeedWorkspace(), status: { kind: "new" } };

  const parsed = parseWorkspaceText(raw);
  if (parsed.ok) {
    if (from !== STORAGE_KEY) {
      // Legacy copy is left untouched as a fallback; the migrated copy is saved under the new key.
      saveWorkspace(store, parsed.data);
      return { workspace: parsed.data, status: { kind: "migrated", from } };
    }
    return { workspace: parsed.data, status: { kind: "loaded" } };
  }

  let preserved = false;
  try {
    store.setItem(CORRUPT_KEY, raw);
    preserved = true;
  } catch {
    preserved = false;
  }
  return { workspace: createSeedWorkspace(), status: { kind: "corrupt", detail: parsed.errors.slice(0, 5).join(" "), preserved, raw } };
}

export function saveWorkspace(store: KV | null, ws: Workspace): { ok: true } | { ok: false; error: string } {
  if (!store) return { ok: false, error: "Browser storage is not available." };
  try {
    store.setItem(STORAGE_KEY, serializeWorkspace(ws));
    return { ok: true };
  } catch (e) {
    return { ok: false, error: errorText(e) };
  }
}

export function serializeWorkspace(ws: Workspace): string {
  return JSON.stringify(ws, null, 2);
}

/** Parses JSON, migrates older schema versions, then validates. */
export function parseWorkspaceText(text: string): ValidationResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (e) {
    return { ok: false, errors: ["The file is not valid JSON: " + errorText(e)] };
  }
  return validateWorkspace(migrateToLatest(raw));
}

function errorText(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}
