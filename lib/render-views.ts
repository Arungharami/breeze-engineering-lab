// Render set definitions. The render page (app/render) and the export script
// (scripts/render-assets.ts) use these; the gallery reads the manifest the
// script writes. A view with `produced: false` is listed with the reason it
// was not rendered, never with a placeholder image.

import type { AssemblyId } from "./product.ts";

export type RenderCategory = "hero" | "orthographic" | "exploded" | "details" | "environments";

export interface RenderView {
  id: string;
  slug: string;
  title: string;
  category: RenderCategory;
  produced: boolean;
  reason?: string; // why not produced
  camera?: { kind: "perspective"; focalMm: number; position: [number, number, number]; target: [number, number, number] } | { kind: "orthographic"; height: number; position: [number, number, number]; target: [number, number, number] };
  explode?: number;
  section?: "sagittal" | "coronal";
  overlays?: ("heat" | "electrical" | "flow")[];
  isolate?: AssemblyId[];
  hidden?: AssemblyId[];
  lineup?: boolean;
  background?: "light" | "dark";
  alpha?: boolean; // also export a transparent-background version
  caption?: string; // burned into the image
  alt: string;
}

/** Vertical field of view (degrees) for a full-frame 36 × 24 mm sensor. */
export function fovForFocal(mm: number): number {
  return (2 * Math.atan(12 / mm) * 180) / Math.PI;
}

const dir = (x: number, y: number, z: number, d: number): [number, number, number] => {
  const l = Math.hypot(x, y, z);
  return [(x / l) * d, (y / l) * d, (z / l) * d];
};

export const RENDER_VIEWS: RenderView[] = [
  {
    id: "R01", slug: "hero-three-quarter-front", title: "Hero three-quarter front view", category: "hero", produced: true, alpha: true,
    camera: { kind: "perspective", focalMm: 85, position: dir(0.52, 0.14, 0.84, 2.75), target: [0, 0.01, 0] },
    alt: "Conceptual BREEZE cooling vest in graphite ripstop with side mesh panels, a front zipper, a three-button control panel on the left chest and a small ice-blue wordmark, seen from the front at three-quarter angle.",
  },
  {
    id: "R02", slug: "rear-three-quarter", title: "Rear three-quarter view", category: "hero", produced: true,
    camera: { kind: "perspective", focalMm: 85, position: dir(-0.55, 0.16, -0.82, 2.75), target: [0, 0.01, 0] },
    alt: "Back of the conceptual vest at three-quarter angle, showing two removable cooling cartridges on the upper back, the battery under a rubberised cover on the lower back and the controller enclosure.",
  },
  {
    id: "R03", slug: "orthographic-front", title: "Orthographic front view", category: "orthographic", produced: true,
    camera: { kind: "orthographic", height: 0.92, position: [0, 0.01, 3], target: [0, 0.01, 0] },
    alt: "Orthographic front view of the conceptual vest.",
  },
  {
    id: "R04", slug: "orthographic-rear", title: "Orthographic rear view", category: "orthographic", produced: true,
    camera: { kind: "orthographic", height: 0.92, position: [0, 0.01, -3], target: [0, 0.01, 0] },
    alt: "Orthographic rear view of the conceptual vest with cartridges, battery cover and controller.",
  },
  {
    id: "R05", slug: "orthographic-left", title: "Orthographic left-side view", category: "orthographic", produced: true,
    camera: { kind: "orthographic", height: 0.92, position: [3, 0.01, 0], target: [0, 0.01, 0] },
    alt: "Orthographic view from the wearer's left side, showing the armhole, the side mesh panel and the depth of the back modules.",
  },
  {
    id: "R06", slug: "orthographic-right", title: "Orthographic right-side view", category: "orthographic", produced: true,
    camera: { kind: "orthographic", height: 0.92, position: [-3, 0.01, 0], target: [0, 0.01, 0] },
    alt: "Orthographic view from the wearer's right side.",
  },
  {
    id: "R07", slug: "exploded-assembly", title: "Exploded assembly view", category: "exploded", produced: true, explode: 1,
    camera: { kind: "perspective", focalMm: 70, position: dir(-0.86, 0.2, -0.48, 3.3), target: [0, 0.0, -0.08] },
    alt: "Exploded view from the rear-left: cartridges, battery, protective cover, controller and connectors pulled back from the garment, with the thermal interface zones moved forward.",
  },
  {
    id: "R08", slug: "sectional-cutaway", title: "Sectional cutaway view", category: "exploded", produced: true, section: "sagittal",
    camera: { kind: "perspective", focalMm: 70, position: dir(0.86, 0.2, 0.46, 3.0), target: [0, 0.0, 0] },
    alt: "Cutaway with the wearer's left half removed, showing the outer shell, the inner liner, the thermal interface zones inside the liner and the modules on the back in section.",
  },
  {
    id: "R09", slug: "cooling-subsystem-detail", title: "Cooling subsystem detail", category: "details", produced: true,
    camera: { kind: "perspective", focalMm: 100, position: [0.32, 0.3, -1.05], target: [0, 0.11, -0.12] },
    alt: "Close-up of the two cooling cartridges on the upper back with grip bands, ice-blue status strips, quick-disconnect connectors and pocket snaps.",
  },
  {
    id: "R10", slug: "battery-electronics-detail", title: "Battery and electronics detail", category: "details", produced: true,
    camera: { kind: "perspective", focalMm: 100, position: [-0.42, -0.02, -0.98], target: [0.04, -0.19, -0.12] },
    alt: "Close-up of the lower back: rubberised battery cover with ribs, the battery connector and the controller enclosure with a status light.",
  },
  {
    id: "R11", slug: "textile-material-detail", title: "Textile and material detail", category: "details", produced: true,
    camera: { kind: "perspective", focalMm: 100, position: [-0.13, 0.26, 0.72], target: [-0.03, 0.17, 0.12] },
    alt: "Macro view of the chest: ripstop weave, bound neckline, metal zipper teeth and puller, raised seams with stitching and the BREEZE wordmark.",
  },
  {
    id: "R12", slug: "conceptual-thermal-visualisation", title: "Conceptual thermal visualisation", category: "details", produced: true,
    isolate: ["THERMAL_INTERFACE", "COOLING_MODULES", "DISTRIBUTION_SYSTEM"], overlays: ["heat", "flow"], background: "dark",
    camera: { kind: "perspective", focalMm: 70, position: dir(-0.62, 0.22, -0.75, 3.1), target: [0, 0.02, 0] },
    caption: "CONCEPTUAL HEAT PATH. NOT MEASURED, NOT SIMULATED, NOT CFD",
    alt: "Schematic overlay on a ghosted vest: amber arrows show body heat entering the interface zones, blue markers show a possible distribution path to the cartridges, and red arrows show heat leaving the cartridges. Conceptual only, not a measured or simulated temperature field.",
  },
  {
    id: "R13", slug: "industrial-environment", title: "Industrial environment use case", category: "environments", produced: false,
    reason: "Not rendered. It needs a human figure and an environment scene, and no licensed or original assets for those exist in this project. No photograph or stock image is substituted.",
    alt: "",
  },
  {
    id: "R14", slug: "configuration-lineup", title: "Configuration lineup", category: "environments", produced: true, lineup: true,
    camera: { kind: "perspective", focalMm: 50, position: dir(0.3, 0.12, 0.95, 2.9), target: [0, 0.0, 0] },
    alt: "Three copies of the same conceptual model side by side: the complete assembly, the garment layers only, and the engineering assemblies only.",
  },
];

export interface ManifestEntry {
  id: string;
  slug: string;
  title: string;
  category: RenderCategory;
  produced: boolean;
  reason?: string;
  alt: string;
  files?: { width: number; height: number; path: string; bytes: number; sha256: string; format: "webp" | "png" }[];
  master?: { width: number; height: number; format: "png"; sha256: string; bytes: number; location: string };
  camera?: RenderView["camera"];
  engine?: string;
  renderer?: string;
  modelRevision?: string;
  materials?: string[];
  renderedAt?: string;
  status: "conceptual";
}

export interface RenderManifest {
  generatedAt: string;
  engine: string;
  three: string;
  gpu: string;
  modelRevision: string;
  note: string;
  glb?: { path: string; bytes: number; sha256: string };
  entries: ManifestEntry[];
}
