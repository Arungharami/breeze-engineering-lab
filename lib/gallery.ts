// Access to the render manifest written by scripts/render-assets.ts.
import manifestJson from "@/public/renders/manifest.json";
import type { ManifestEntry, RenderManifest } from "./render-views";

export const manifest = manifestJson as unknown as RenderManifest;

export function renderEntry(id: string): ManifestEntry | undefined {
  return manifest.entries.find((e) => e.id === id && e.produced);
}

export function srcSet(e: ManifestEntry): string {
  return (e.files ?? []).map((f) => `${f.path} ${f.width}w`).join(", ");
}

export function largest(e: ManifestEntry) {
  return [...(e.files ?? [])].sort((a, b) => b.width - a.width)[0];
}

export function smallest(e: ManifestEntry) {
  return [...(e.files ?? [])].sort((a, b) => a.width - b.width)[0];
}
