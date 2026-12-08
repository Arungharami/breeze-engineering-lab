// Parametric conceptual model of the BREEZE jacket (three.js).
// Browser only: procedural textures use <canvas>. Used by the 3D studio and by
// the render/export pipeline (app/render) so every view shows the same geometry.
//
// CONCEPTUAL: dimensions come from lib/product.ts and are illustrative only.

import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  ASSEMBLIES, ARMHOLE, HEM_Y, INTERFACE_ZONES, MATERIALS, MESH_PANEL, NECK_Y, PLACEMENTS, SENSORS, SHELL_OFFSET,
  inArmhole, inGarment, inMeshPanel, necklineY, hemY, yokeY, torsoPoint, type AssemblyId, type MaterialClass,
} from "./product.ts";

export type MaterialMode = "pbr" | "class";
export type Overlay = "heat" | "electrical" | "flow";

export interface JacketModel {
  root: THREE.Group; // BREEZE_ASSEMBLY (exportable)
  overlays: THREE.Group; // conceptual overlays (never exported)
  groups: Record<AssemblyId, THREE.Group>;
  anchors: Record<AssemblyId, THREE.Vector3>;
  setExplode(k: number): void;
  setVisible(id: AssemblyId, on: boolean): void;
  setIsolated(ids: AssemblyId[] | null): void;
  setWireframe(on: boolean): void;
  setMaterialMode(mode: MaterialMode): void;
  setSection(plane: THREE.Plane | null): void;
  setOverlay(o: Overlay, on: boolean): void;
  animate(dtSeconds: number): void;
  dispose(): void;
}

export const OVERLAY_COLORS = { heatIn: "#F59E0B", heatOut: "#EF4444", electrical: "#A78BFA", flow: "#38BDF8" } as const;

const TAU = Math.PI * 2;

// ---------- Procedural textures (appearance only)
function canvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  return [c, c.getContext("2d")!];
}

function heightToNormal(src: HTMLCanvasElement, strength: number): THREE.CanvasTexture {
  const w = src.width, h = src.height;
  const sd = src.getContext("2d")!.getImageData(0, 0, w, h).data;
  const [out, octx] = canvas(w);
  const img = octx.createImageData(w, h);
  const H = (x: number, y: number) => sd[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (H(x + 1, y) - H(x - 1, y)) * strength;
      const dy = (H(x, y + 1) - H(x, y - 1)) * strength;
      const len = Math.hypot(dx, dy, 1);
      const i = (y * w + x) * 4;
      img.data[i] = ((-dx / len) * 0.5 + 0.5) * 255;
      img.data[i + 1] = ((dy / len) * 0.5 + 0.5) * 255;
      img.data[i + 2] = ((1 / len) * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  }
  octx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(out);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Ripstop: fine plain weave with a reinforcing grid every 1/8 tile. */
function ripstopNormal(): THREE.CanvasTexture {
  const [c, x] = canvas(256);
  x.fillStyle = "#808080";
  x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 4) {
    for (let j = 0; j < 256; j += 4) {
      const v = ((i + j) / 4) % 2 ? 150 : 105;
      x.fillStyle = `rgb(${v},${v},${v})`;
      x.fillRect(i, j, 4, 4);
    }
  }
  x.fillStyle = "#e6e6e6";
  for (let k = 0; k < 256; k += 32) {
    x.fillRect(k, 0, 3, 256);
    x.fillRect(0, k, 256, 3);
  }
  return heightToNormal(c, 1.6);
}

function knitNormal(): THREE.CanvasTexture {
  const [c, x] = canvas(128);
  for (let j = 0; j < 128; j += 4) {
    for (let i = 0; i < 128; i += 4) {
      const g = x.createRadialGradient(i + 2, j + 2, 0.2, i + 2, j + 2, 2.6);
      g.addColorStop(0, "#c8c8c8");
      g.addColorStop(1, "#5a5a5a");
      x.fillStyle = g;
      x.fillRect(i, j, 4, 4);
    }
  }
  return heightToNormal(c, 1.2);
}

/** Hexagonal open mesh: white = solid, black = hole. */
function meshAlpha(): THREE.CanvasTexture {
  const [c, x] = canvas(128);
  x.fillStyle = "#ffffff";
  x.fillRect(0, 0, 128, 128);
  x.fillStyle = "#000000";
  const r = 6.2, dx = 16, dy = 13.86;
  for (let row = -1; row < 11; row++) {
    for (let col = -1; col < 10; col++) {
      const cx = col * dx + (row % 2 ? dx / 2 : 0), cy = row * dy;
      x.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = Math.PI / 6 + (k * Math.PI) / 3;
        x.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a));
      }
      x.closePath();
      x.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function brushedRoughness(): THREE.CanvasTexture {
  const [c, x] = canvas(128);
  x.fillStyle = "#6b6b6b";
  x.fillRect(0, 0, 128, 128);
  for (let j = 0; j < 128; j++) {
    const v = 90 + Math.floor(Math.random() * 60);
    x.fillStyle = `rgb(${v},${v},${v})`;
    x.fillRect(0, j, 128, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function wordmark(text: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const x = c.getContext("2d")!;
  x.clearRect(0, 0, 512, 128);
  x.fillStyle = "#38BDF8";
  x.font = "600 76px system-ui, 'Segoe UI', Arial, sans-serif";
  x.textBaseline = "middle";
  const chars = text.split("");
  const spacing = 14;
  const widths = chars.map((ch) => x.measureText(ch).width);
  const total = widths.reduce((s, w) => s + w, 0) + spacing * (chars.length - 1);
  let px = (512 - total) / 2;
  chars.forEach((ch, i) => { x.fillText(ch, px, 66); px += widths[i] + spacing; });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ---------- Geometry helpers
function surfaceNormal(theta: number, y: number): THREE.Vector3 {
  const e = 1e-3;
  const p = new THREE.Vector3(...torsoPoint(theta, y));
  const dt = new THREE.Vector3(...torsoPoint(theta + e, y)).sub(p);
  const dy = new THREE.Vector3(...torsoPoint(theta, y + e)).sub(p);
  return dt.cross(dy).normalize();
}

function surfaceTangent(theta: number, y: number): THREE.Vector3 {
  const e = 1e-3;
  return new THREE.Vector3(...torsoPoint(theta + e, y)).sub(new THREE.Vector3(...torsoPoint(theta - e, y))).normalize();
}

/** Matrix placing local +X along the surface tangent, +Y roughly up and +Z out of the surface. */
function surfaceFrame(theta: number, y: number, offset: number): THREE.Matrix4 {
  const n = surfaceNormal(theta, y);
  const t = surfaceTangent(theta, y);
  const up = new THREE.Vector3().crossVectors(n, t).normalize();
  const tx = new THREE.Vector3().crossVectors(up, n).normalize();
  const m = new THREE.Matrix4().makeBasis(tx, up, n);
  m.setPosition(new THREE.Vector3(...torsoPoint(theta, y, offset)));
  return m;
}

function fold(theta: number, y: number): number {
  const env = 0.35 + 0.65 * Math.min(1, Math.max(0, (0.25 - y) / 0.5));
  return 0.0021 * env * (Math.sin(theta * 9 + y * 14) * 0.55 + Math.sin(y * 33 - theta * 4) * 0.3 + Math.sin(theta * 23 + y * 5) * 0.15);
}

interface SurfaceOpts { t0: number; t1: number; y0: number; y1: number; nt: number; ny: number; offset: (t: number, y: number) => number; keep: (t: number, y: number) => boolean }

function surfaceGeometry(o: SurfaceOpts): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= o.ny; j++) {
    const y = o.y0 + ((o.y1 - o.y0) * j) / o.ny;
    for (let i = 0; i <= o.nt; i++) {
      const t = o.t0 + ((o.t1 - o.t0) * i) / o.nt;
      pos.push(...torsoPoint(t, y, o.offset(t, y)));
      uv.push(t * 0.16, y); // metres along the surface (approximate arc length)
    }
  }
  const row = o.nt + 1;
  for (let j = 0; j < o.ny; j++) {
    const yc = o.y0 + ((o.y1 - o.y0) * (j + 0.5)) / o.ny;
    for (let i = 0; i < o.nt; i++) {
      const tc = o.t0 + ((o.t1 - o.t0) * (i + 0.5)) / o.nt;
      if (!o.keep(tc, yc)) continue;
      const a = j * row + i, b = a + 1, c = a + row + 1, d = a + row;
      idx.push(a, b, c, a, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function paramCurve(points: [number, number][], offset: number, closed = false): THREE.CatmullRomCurve3 {
  return new THREE.CatmullRomCurve3(points.map(([t, y]) => new THREE.Vector3(...torsoPoint(t, y, offset + fold(t, y)))), closed, "centripetal");
}

function armholeLoop(side: 1 | -1, inset: number, n = 48): [number, number][] {
  const pts: [number, number][] = [];
  for (let k = 0; k < n; k++) {
    const a = (k / n) * TAU;
    pts.push([side * Math.PI / 2 + (ARMHOLE.wTheta - inset) * Math.cos(a), ARMHOLE.yc + (ARMHOLE.hy - inset * 0.2) * Math.sin(a)]);
  }
  return pts;
}

function ring(y: number, n = 96): [number, number][] {
  return Array.from({ length: n }, (_, k) => [-Math.PI + (k / n) * TAU, y] as [number, number]);
}

function line(t0: number, y0: number, t1: number, y1: number, n = 24): [number, number][] {
  return Array.from({ length: n + 1 }, (_, k) => [t0 + ((t1 - t0) * k) / n, y0 + ((y1 - y0) * k) / n] as [number, number]);
}

// ---------- Builder
export function buildJacket(): JacketModel {
  const disposables: { dispose(): void }[] = [];
  const track = <T extends { dispose(): void }>(x: T): T => { disposables.push(x); return x; };

  const tex = {
    ripstop: track(ripstopNormal()),
    knit: track(knitNormal()),
    mesh: track(meshAlpha()),
    brushed: track(brushedRoughness()),
    logo: track(wordmark("BREEZE")),
  };
  tex.ripstop.repeat.set(25, 25); // 1 tile = 40 mm, ripstop grid = 5 mm
  tex.knit.repeat.set(70, 70);
  tex.mesh.repeat.set(55, 55); // hex pitch about 2.3 mm
  tex.brushed.repeat.set(4, 4);

  // One material set per assembly so isolation and ghosting work per group.
  function makeMaterial(cls: MaterialClass): THREE.MeshPhysicalMaterial {
    switch (cls) {
      case "ripstop":
        return new THREE.MeshPhysicalMaterial({ color: 0x2b3039, roughness: 0.84, metalness: 0, normalMap: tex.ripstop, normalScale: new THREE.Vector2(0.55, 0.55), sheen: 0.55, sheenRoughness: 0.7, sheenColor: new THREE.Color(0x5b6472), side: THREE.DoubleSide });
      case "yoke":
        return new THREE.MeshPhysicalMaterial({ color: 0x4a515d, roughness: 0.8, metalness: 0, normalMap: tex.ripstop, normalScale: new THREE.Vector2(0.55, 0.55), sheen: 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color(0x9ca3af), side: THREE.DoubleSide });
      case "mesh":
        return new THREE.MeshPhysicalMaterial({ color: 0x2f353d, roughness: 0.9, alphaMap: tex.mesh, alphaTest: 0.5, alphaToCoverage: true, side: THREE.DoubleSide, sheen: 0.4, sheenColor: new THREE.Color(0x6b7280) });
      case "liner":
        return new THREE.MeshPhysicalMaterial({ color: 0x4a515c, roughness: 0.95, normalMap: tex.knit, normalScale: new THREE.Vector2(0.4, 0.4), sheen: 0.7, sheenColor: new THREE.Color(0x9ca3af), side: THREE.DoubleSide });
      case "interface":
        return new THREE.MeshPhysicalMaterial({ color: 0x56788c, roughness: 0.75, metalness: 0, transparent: true, opacity: 0.92, side: THREE.DoubleSide });
      case "polymer":
        return new THREE.MeshPhysicalMaterial({ color: 0x1e232a, roughness: 0.58, metalness: 0, clearcoat: 0.08, clearcoatRoughness: 0.6 });
      case "rubber":
        return new THREE.MeshPhysicalMaterial({ color: 0x14171c, roughness: 0.78, metalness: 0 });
      case "titanium":
        return new THREE.MeshPhysicalMaterial({ color: 0xa7adb5, roughness: 0.34, metalness: 1, roughnessMap: tex.brushed, anisotropy: 0.6 });
      case "accent":
        return new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, roughness: 0.4, emissive: new THREE.Color(0x38bdf8), emissiveIntensity: 0.35, map: null, transparent: false });
      case "binding":
        return new THREE.MeshPhysicalMaterial({ color: 0x15181d, roughness: 0.7, sheen: 0.3, sheenColor: new THREE.Color(0x4b5563) });
    }
  }
  const matCache = new Map<string, THREE.MeshPhysicalMaterial>();
  const mat = (assembly: AssemblyId, cls: MaterialClass) => {
    const key = assembly + ":" + cls;
    let m = matCache.get(key);
    if (!m) {
      m = makeMaterial(cls);
      m.name = `${assembly}_${cls}`;
      m.userData = { cls, baseOpacity: m.opacity, baseTransparent: m.transparent };
      matCache.set(key, m);
    }
    return m;
  };

  const root = new THREE.Group();
  root.name = "BREEZE_ASSEMBLY";
  root.userData = { conceptual: true, units: "m", note: "Illustrative geometry, not dimensionally validated" };
  const groups = {} as Record<AssemblyId, THREE.Group>;
  for (const a of ASSEMBLIES) {
    const g = new THREE.Group();
    g.name = a.id;
    g.userData = { assembly: a.id, label: a.label };
    groups[a.id] = g;
    root.add(g);
  }
  const add = (assembly: AssemblyId, name: string, geo: THREE.BufferGeometry, cls: MaterialClass, castShadow = true) => {
    const m = new THREE.Mesh(track(geo), mat(assembly, cls));
    m.name = name;
    m.castShadow = castShadow;
    m.receiveShadow = true;
    m.userData.assembly = assembly;
    groups[assembly].add(m);
    return m;
  };
  const tube = (curve: THREE.Curve<THREE.Vector3>, r: number, seg = 160, closed = false) => new THREE.TubeGeometry(curve, seg, r, 8, closed);

  // --- Garment
  const full = { t0: -Math.PI, t1: Math.PI, y0: HEM_Y, y1: NECK_Y, nt: 220, ny: 150 };
  add("GARMENT_OUTER", "shell_outer", surfaceGeometry({ ...full, offset: (t, y) => SHELL_OFFSET + fold(t, y), keep: (t, y) => inGarment(t, y) && !inMeshPanel(t, y) && y < yokeY(t) }), "ripstop");
  add("GARMENT_OUTER", "shoulder_yoke", surfaceGeometry({ ...full, y0: 0.22, ny: 60, offset: (t, y) => SHELL_OFFSET + 0.0006 + fold(t, y), keep: (t, y) => inGarment(t, y) && y >= yokeY(t) }), "yoke");
  add("GARMENT_INNER", "liner", surfaceGeometry({ ...full, nt: 120, ny: 80, offset: () => 0, keep: (t, y) => inGarment(t, y) }), "liner", false);
  for (const side of [1, -1] as const) {
    const c = side * Math.PI / 2;
    add("MESH_VENTILATION", side === 1 ? "mesh_panel_left" : "mesh_panel_right",
      surfaceGeometry({ t0: c - MESH_PANEL.halfTheta, t1: c + MESH_PANEL.halfTheta, y0: MESH_PANEL.y0, y1: MESH_PANEL.y1, nt: 40, ny: 60, offset: (t, y) => SHELL_OFFSET * 0.7 + fold(t, y) * 0.5, keep: () => true }), "mesh");
    // panel border tape
    const t0 = c - MESH_PANEL.halfTheta, t1 = c + MESH_PANEL.halfTheta;
    const border = [...line(t0, MESH_PANEL.y0, t1, MESH_PANEL.y0, 12), ...line(t1, MESH_PANEL.y0, t1, MESH_PANEL.y1, 16).slice(1), ...line(t1, MESH_PANEL.y1, t0, MESH_PANEL.y1, 12).slice(1), ...line(t0, MESH_PANEL.y1, t0, MESH_PANEL.y0, 16).slice(1, -1)];
    add("GARMENT_OUTER", `mesh_border_${side === 1 ? "left" : "right"}`, tube(paramCurve(border, SHELL_OFFSET + 0.001, true), 0.0028, 200, true), "binding");
    // armhole binding
    add("GARMENT_OUTER", `armhole_binding_${side === 1 ? "left" : "right"}`, tube(paramCurve(armholeLoop(side, 0.012), SHELL_OFFSET * 0.5, true), 0.0055, 160, true), "binding");
  }
  add("GARMENT_OUTER", "hem_binding", tube(paramCurve(ring(0).map(([t]) => [t, hemY(t) + 0.003] as [number, number]), SHELL_OFFSET * 0.5, true), 0.006, 220, true), "binding");
  add("GARMENT_OUTER", "neck_binding", tube(paramCurve(ring(0).map(([t]) => [t, necklineY(t) - 0.003] as [number, number]), SHELL_OFFSET * 0.5, true), 0.0065, 160, true), "binding");

  // seams (raised) + stitching
  const seams: [number, number][][] = [
    line(0.6, hemY(0.6) + 0.006, 0.76, 0.28, 40), line(-0.6, hemY(-0.6) + 0.006, -0.76, 0.28, 40),
    line(Math.PI - 0.62, hemY(Math.PI - 0.62) + 0.006, Math.PI - 0.8, 0.27, 40), line(-Math.PI + 0.62, hemY(-Math.PI + 0.62) + 0.006, -Math.PI + 0.8, 0.27, 40),
    line(Math.PI / 2, ARMHOLE.yc + ARMHOLE.hy + 0.008, Math.PI / 2, necklineY(Math.PI / 2) - 0.008, 16), line(-Math.PI / 2, ARMHOLE.yc + ARMHOLE.hy + 0.008, -Math.PI / 2, necklineY(-Math.PI / 2) - 0.008, 16),
    line(Math.PI - 0.0001, hemY(Math.PI) + 0.006, Math.PI - 0.0001, necklineY(Math.PI) - 0.008, 40),
    line(Math.PI - 1.05, yokeY(Math.PI), Math.PI + 1.05, yokeY(Math.PI), 40), // back yoke
    line(0.02, yokeY(0), 1.02, yokeY(0), 30), line(-0.02, yokeY(0), -1.02, yokeY(0), 30), // front yoke
  ];
  const stitchPositions: THREE.Matrix4[] = [];
  seams.forEach((s, k) => {
    if (!s.length) return;
    const curve = paramCurve(s, SHELL_OFFSET + 0.0006);
    add("GARMENT_OUTER", `seam_${k}`, tube(curve, 0.0016, 120), "binding", false);
    const len = curve.getLength();
    const count = Math.floor(len / 0.0045);
    for (let i = 1; i < count; i++) {
      const u = i / count;
      const p = curve.getPointAt(u);
      const tng = curve.getTangentAt(u);
      const nrm = p.clone().setY(0).normalize();
      const side = new THREE.Vector3().crossVectors(tng, nrm).normalize();
      for (const sgn of [1, -1]) {
        const m = new THREE.Matrix4().lookAt(new THREE.Vector3(), tng, nrm);
        m.setPosition(p.clone().addScaledVector(side, sgn * 0.0042).addScaledVector(nrm, 0.0009));
        stitchPositions.push(m);
      }
    }
  });
  {
    const stitch = new THREE.InstancedMesh(track(new THREE.BoxGeometry(0.0007, 0.0005, 0.0028)), mat("GARMENT_OUTER", "binding"), stitchPositions.length);
    stitchPositions.forEach((m, i) => stitch.setMatrixAt(i, m));
    stitch.name = "stitching";
    groups.GARMENT_OUTER.add(stitch);
  }

  // front zipper: tape, teeth, puller
  {
    const zipCurve = paramCurve(line(0, hemY(0) + 0.004, 0, necklineY(0) - 0.004, 60), SHELL_OFFSET + 0.0012);
    add("GARMENT_OUTER", "zip_tape", tube(zipCurve, 0.0042, 120), "binding", false);
    const n = Math.floor(zipCurve.getLength() / 0.0032);
    const teeth = new THREE.InstancedMesh(track(new THREE.BoxGeometry(0.0062, 0.0018, 0.0024)), mat("FASTENERS", "titanium"), n);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      const p = zipCurve.getPointAt(u);
      const m = new THREE.Matrix4().makeTranslation(p.x + (i % 2 ? 0.0008 : -0.0008), p.y, p.z + 0.0035);
      teeth.setMatrixAt(i, m);
    }
    teeth.name = "zip_teeth";
    teeth.castShadow = true;
    groups.FASTENERS.add(teeth);
    const pull = surfaceFrame(0, necklineY(0) - 0.03, SHELL_OFFSET + 0.008);
    const slider = add("FASTENERS", "zip_slider", new RoundedBoxGeometry(0.011, 0.016, 0.006, 2, 0.002), "titanium");
    slider.applyMatrix4(pull);
    const tab = add("FASTENERS", "zip_pull_tab", new RoundedBoxGeometry(0.008, 0.026, 0.0025, 2, 0.0011), "rubber");
    tab.applyMatrix4(new THREE.Matrix4().multiplyMatrices(pull, new THREE.Matrix4().makeTranslation(0, -0.019, 0.004)));
  }

  // --- Thermal interface zones (inside the liner)
  for (const z of INTERFACE_ZONES) {
    const pad = 0.025;
    add("THERMAL_INTERFACE", z.id, surfaceGeometry({
      t0: z.t0, t1: z.t1, y0: z.y0, y1: z.y1, nt: 36, ny: 28,
      offset: (t, y) => -0.004 - 0.0012 * Math.max(0, Math.sin(((y - z.y0) / 0.018) * Math.PI)),
      keep: (t, y) => {
        // rounded rectangle in parameter space
        const u = Math.min(t - z.t0, z.t1 - t) * 0.16, v = Math.min(y - z.y0, z.y1 - y);
        return !(u < pad && v < pad && Math.hypot(pad - u, pad - v) > pad);
      },
    }), "interface", false);
  }

  // --- Distribution paths (serpentine per zone + trunks to cartridges)
  const flowCurves: THREE.CatmullRomCurve3[] = [];
  for (const z of INTERFACE_ZONES) {
    const pts: [number, number][] = [];
    const rows = 5;
    for (let r = 0; r < rows; r++) {
      const y = z.y0 + 0.025 + ((z.y1 - z.y0 - 0.05) * r) / (rows - 1);
      const a = z.t0 + 0.12, b = z.t1 - 0.12;
      const seg = line(r % 2 ? b : a, y, r % 2 ? a : b, y, 10);
      pts.push(...(r === 0 ? seg : seg.slice(1)));
    }
    const curve = paramCurve(pts, -0.0018);
    flowCurves.push(curve);
    add("DISTRIBUTION_SYSTEM", `channel_${z.id}`, tube(curve, 0.0034, 260), "interface", false);
  }
  const cartR = PLACEMENTS.find((p) => p.id === "cart-l")!, cartL = PLACEMENTS.find((p) => p.id === "cart-r")!;
  const trunks: [number, number][][] = [
    [[0.9, 0.2], [1.25, 0.29], [Math.PI / 2, 0.3], [2.0, 0.27], [cartL.theta, cartL.y + 0.07]],
    [[-0.9, 0.2], [-1.25, 0.29], [-Math.PI / 2, 0.3], [-2.0, 0.27], [cartR.theta - TAU, cartR.y + 0.07]],
    [[Math.PI - 0.6, 0.02], [cartL.theta, cartL.y - 0.07]],
    [[Math.PI + 0.6 - TAU, 0.02], [cartR.theta - TAU, cartR.y - 0.07]],
    [[Math.PI - 0.6, -0.06], [Math.PI - 0.66, 0.0], [cartL.theta, cartL.y - 0.07]],
  ];
  trunks.forEach((tr, k) => {
    const curve = paramCurve(tr, -0.0035);
    flowCurves.push(curve);
    add("DISTRIBUTION_SYSTEM", `trunk_${k}`, tube(curve, 0.0042, 80), "interface", false);
  });

  // --- Modules on the back and chest
  const placed: Record<string, THREE.Matrix4> = {};
  for (const p of PLACEMENTS) {
    const frame = surfaceFrame(p.theta, p.y, SHELL_OFFSET + p.standOff + p.size[2] / 2);
    placed[p.id] = frame;
    const [w, h, d] = p.size;
    if (p.assembly === "COOLING_MODULES") {
      const body = add(p.assembly, p.id, new RoundedBoxGeometry(w, h, d, 4, 0.009), "polymer");
      body.applyMatrix4(frame);
      const grip = add(p.assembly, p.id + "_grip", new RoundedBoxGeometry(w * 1.02, h * 0.22, d * 1.04, 3, 0.006), "rubber");
      grip.applyMatrix4(new THREE.Matrix4().multiplyMatrices(frame, new THREE.Matrix4().makeTranslation(0, -h * 0.3, 0)));
      const strip = add("LABELS", p.id + "_status_strip", new RoundedBoxGeometry(w * 0.55, 0.0028, 0.0012, 1, 0.0005), "accent", false);
      strip.applyMatrix4(new THREE.Matrix4().multiplyMatrices(frame, new THREE.Matrix4().makeTranslation(0, h * 0.28, d / 2 + 0.0004)));
      for (const sy of [1, -1]) {
        const conn = add("CONNECTORS", `${p.id}_qd_${sy > 0 ? "top" : "bottom"}`, new THREE.CylinderGeometry(0.0055, 0.0055, 0.014, 24), "titanium");
        conn.applyMatrix4(new THREE.Matrix4().multiplyMatrices(frame, new THREE.Matrix4().makeTranslation(0, sy * (h / 2 + 0.006), -d * 0.15)));
      }
      // pocket outline with snaps
      for (const sx of [1, -1]) {
        const snap = add("FASTENERS", `${p.id}_snap_${sx}`, new THREE.CylinderGeometry(0.0042, 0.0042, 0.0025, 20), "titanium");
        snap.applyMatrix4(new THREE.Matrix4().multiplyMatrices(frame, new THREE.Matrix4().makeTranslation(sx * (w / 2 + 0.008), h / 2 + 0.008, -d / 2 + 0.001).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2))));
      }
    } else if (p.assembly === "POWER_MODULE") {
      const body = add(p.assembly, "battery_pack", new RoundedBoxGeometry(w, h, d, 4, 0.008), "polymer");
      body.applyMatrix4(frame);
      const conn = add("CONNECTORS", "battery_connector", new THREE.CylinderGeometry(0.006, 0.006, 0.016, 24), "titanium");
      conn.applyMatrix4(new THREE.Matrix4().multiplyMatrices(frame, new THREE.Matrix4().makeTranslation(w / 2 + 0.007, 0, 0).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2))));
    } else if (p.assembly === "PROTECTIVE_HOUSING") {
      const cover = add(p.assembly, "battery_cover", new RoundedBoxGeometry(w, h, d, 4, 0.0055), "rubber");
      cover.applyMatrix4(frame);
      for (let k = -2; k <= 2; k++) {
        const rib = add(p.assembly, `cover_rib_${k}`, new RoundedBoxGeometry(w * 0.7, 0.003, 0.0022, 1, 0.001), "polymer", false);
        rib.applyMatrix4(new THREE.Matrix4().multiplyMatrices(frame, new THREE.Matrix4().makeTranslation(0, k * 0.013, d / 2 + 0.0006)));
      }
    } else if (p.id === "controller") {
      const body = add(p.assembly, "controller_enclosure", new RoundedBoxGeometry(w, h, d, 4, 0.006), "polymer");
      body.applyMatrix4(frame);
      const led = add("LABELS", "controller_led", new THREE.CylinderGeometry(0.0018, 0.0018, 0.0012, 12), "accent", false);
      led.applyMatrix4(new THREE.Matrix4().multiplyMatrices(frame, new THREE.Matrix4().makeTranslation(w * 0.3, h * 0.28, d / 2).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2))));
    } else if (p.id === "ui") {
      const base = add(p.assembly, "ui_panel", new RoundedBoxGeometry(w, h, d, 4, 0.005), "rubber");
      base.applyMatrix4(frame);
      [0.016, 0, -0.016].forEach((oy, k) => {
        const btn = add(p.assembly, `ui_button_${k}`, new THREE.CylinderGeometry(0.0062, 0.0066, 0.004, 28), "polymer");
        btn.applyMatrix4(new THREE.Matrix4().multiplyMatrices(frame, new THREE.Matrix4().makeTranslation(-0.006, oy, d / 2 + 0.0015).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2))));
      });
      const ringMesh = add("LABELS", "ui_status_ring", new THREE.TorusGeometry(0.0085, 0.0011, 10, 40), "accent", false);
      ringMesh.applyMatrix4(new THREE.Matrix4().multiplyMatrices(frame, new THREE.Matrix4().makeTranslation(0.012, 0.016, d / 2 + 0.0008)));
    }
  }

  // --- Sensors
  const sensorPos: Record<string, THREE.Vector3> = {};
  for (const s of SENSORS) {
    const off = s.inside ? -0.006 : SHELL_OFFSET + 0.004;
    const frame = surfaceFrame(s.theta, s.y, off);
    const disc = add("SENSOR_MODULES", s.id, new THREE.CylinderGeometry(0.0095, 0.0095, 0.0045, 28), "polymer");
    disc.applyMatrix4(new THREE.Matrix4().multiplyMatrices(frame, new THREE.Matrix4().makeRotationX(Math.PI / 2)));
    const dot = add("SENSOR_MODULES", s.id + "_window", new THREE.CylinderGeometry(0.0035, 0.0035, 0.005, 16), "titanium", false);
    dot.applyMatrix4(new THREE.Matrix4().multiplyMatrices(frame, new THREE.Matrix4().makeRotationX(Math.PI / 2)));
    sensorPos[s.id] = new THREE.Vector3().setFromMatrixPosition(frame);
  }

  // --- Harness (integrated cable routing between layers)
  const ctrl = PLACEMENTS.find((p) => p.id === "controller")!;
  const ui = PLACEMENTS.find((p) => p.id === "ui")!;
  const harnessRoutes: [number, number][][] = [
    [[Math.PI, -0.2], [ctrl.theta, ctrl.y]],
    [[ctrl.theta, ctrl.y], [Math.PI - 0.5, 0.0], [cartL.theta, cartL.y - 0.06]],
    [[ctrl.theta, ctrl.y], [Math.PI, 0.0], [cartR.theta, cartR.y - 0.06]],
    [[ctrl.theta, ctrl.y], [1.95, -0.03], [Math.PI / 2, -0.035], [0.95, -0.02], [ui.theta, ui.y]],
    [[ctrl.theta, ctrl.y], [Math.PI + 0.1, 0.0], [Math.PI + 1.0, -0.03], [-Math.PI / 2, -0.035], [-0.45, 0.06]],
    [[-0.45, 0.06], [-0.8, 0.2], [-0.95, 0.29]],
    [[Math.PI, -0.2], [Math.PI + 0.3, -0.2]],
  ];
  // normalise theta continuity for routes crossing +-pi
  const continuous = (r: [number, number][]) => {
    const out: [number, number][] = [r[0]];
    for (let i = 1; i < r.length; i++) {
      let t = r[i][0];
      const prev = out[i - 1][0];
      while (t - prev > Math.PI) t -= TAU;
      while (prev - t > Math.PI) t += TAU;
      out.push([t, r[i][1]]);
    }
    return out;
  };
  const harnessCurves = harnessRoutes.map((r) => paramCurve(continuous(r), SHELL_OFFSET * 0.45));
  harnessCurves.forEach((c, k) => add("CONNECTORS", `harness_${k}`, tube(c, 0.0022, 100), "rubber", false));

  // --- Labels
  {
    const logoMat = new THREE.MeshBasicMaterial({ map: tex.logo, transparent: true, depthWrite: false, toneMapped: false });
    logoMat.name = "LABELS_wordmark";
    logoMat.userData = { cls: "accent", baseOpacity: 1, baseTransparent: true };
    const chest = new THREE.Mesh(track(new THREE.PlaneGeometry(0.064, 0.016)), logoMat);
    chest.name = "wordmark_chest";
    chest.applyMatrix4(surfaceFrame(-0.5, 0.205, SHELL_OFFSET + 0.0025));
    groups.LABELS.add(chest);
    const back = new THREE.Mesh(chest.geometry, logoMat);
    back.name = "wordmark_back";
    back.applyMatrix4(surfaceFrame(Math.PI, 0.29, SHELL_OFFSET + 0.0025));
    groups.LABELS.add(back);
    disposables.push(logoMat);
  }

  // --- Anchors for hotspots
  const anchorAt = (t: number, y: number, off: number) => new THREE.Vector3(...torsoPoint(t, y, off));
  const anchors: Record<AssemblyId, THREE.Vector3> = {
    GARMENT_OUTER: anchorAt(0.35, -0.16, SHELL_OFFSET),
    GARMENT_INNER: anchorAt(Math.PI / 2, 0.25, 0),
    MESH_VENTILATION: anchorAt(Math.PI / 2, -0.14, SHELL_OFFSET),
    THERMAL_INTERFACE: anchorAt(-0.5, 0.0, -0.004),
    COOLING_MODULES: new THREE.Vector3().setFromMatrixPosition(placed["cart-r"]),
    DISTRIBUTION_SYSTEM: anchorAt(1.35, 0.29, 0.004),
    POWER_MODULE: new THREE.Vector3().setFromMatrixPosition(placed["battery"]).add(new THREE.Vector3(-0.04, 0, 0)),
    CONTROL_MODULE: new THREE.Vector3().setFromMatrixPosition(placed["ui"]),
    SENSOR_MODULES: sensorPos["s-amb"].clone(),
    CONNECTORS: new THREE.Vector3().setFromMatrixPosition(placed["cart-l"]).add(new THREE.Vector3(0, 0.07, 0)),
    PROTECTIVE_HOUSING: new THREE.Vector3().setFromMatrixPosition(placed["housing"]).add(new THREE.Vector3(0.04, 0.02, 0)),
    FASTENERS: anchorAt(0, necklineY(0) - 0.04, SHELL_OFFSET + 0.01),
    LABELS: anchorAt(-0.5, 0.205, SHELL_OFFSET),
  };

  // --- Overlays (conceptual, never exported)
  const overlays = new THREE.Group();
  overlays.name = "CONCEPTUAL_OVERLAYS";
  const ov: Record<Overlay, THREE.Group> = { heat: new THREE.Group(), electrical: new THREE.Group(), flow: new THREE.Group() };
  (Object.keys(ov) as Overlay[]).forEach((k) => { ov[k].name = `overlay_${k}`; ov[k].visible = false; overlays.add(ov[k]); });
  const overlayMat = (color: string) => track(new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.92, depthTest: false, depthWrite: false, toneMapped: false }));
  const arrow = (from: THREE.Vector3, to: THREE.Vector3, color: string, r = 0.0035) => {
    const g = new THREE.Group();
    const dir = to.clone().sub(from);
    const len = dir.length();
    const m = overlayMat(color);
    const shaft = new THREE.Mesh(track(new THREE.CylinderGeometry(r, r, len * 0.78, 12)), m);
    shaft.position.y = len * 0.39;
    const head = new THREE.Mesh(track(new THREE.ConeGeometry(r * 2.6, len * 0.22, 16)), m);
    head.position.y = len * 0.89;
    g.add(shaft, head);
    g.position.copy(from);
    g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    g.traverse((o) => { o.renderOrder = 10; });
    return g;
  };
  for (const z of INTERFACE_ZONES) {
    const tc = (z.t0 + z.t1) / 2, yc = (z.y0 + z.y1) / 2;
    ov.heat.add(arrow(new THREE.Vector3(...torsoPoint(tc, yc, -0.07)), new THREE.Vector3(...torsoPoint(tc, yc, -0.006)), OVERLAY_COLORS.heatIn));
  }
  for (const id of ["cart-l", "cart-r"]) {
    const p = new THREE.Vector3().setFromMatrixPosition(placed[id]);
    const n = new THREE.Vector3(0, 0, 1).applyMatrix4(new THREE.Matrix4().extractRotation(placed[id]));
    ov.heat.add(arrow(p.clone().addScaledVector(n, 0.02), p.clone().addScaledVector(n, 0.1), OVERLAY_COLORS.heatOut, 0.004));
  }
  const elecMat = overlayMat(OVERLAY_COLORS.electrical);
  harnessCurves.forEach((c) => {
    const m = new THREE.Mesh(track(new THREE.TubeGeometry(c, 80, 0.0024, 6, false)), elecMat);
    m.renderOrder = 10;
    ov.electrical.add(m);
  });
  const particlesPer = 10;
  const flowMat = overlayMat(OVERLAY_COLORS.flow);
  const particles = new THREE.InstancedMesh(track(new THREE.SphereGeometry(0.0048, 10, 8)), flowMat, flowCurves.length * particlesPer);
  particles.renderOrder = 11;
  particles.frustumCulled = false;
  ov.flow.add(particles);
  const flowLines = overlayMat(OVERLAY_COLORS.flow);
  flowLines.opacity = 0.35;
  flowCurves.forEach((c) => {
    const m = new THREE.Mesh(track(new THREE.TubeGeometry(c, 160, 0.0016, 6, false)), flowLines);
    m.renderOrder = 10;
    ov.flow.add(m);
  });
  let phase = 0;
  const placeParticles = () => {
    const m = new THREE.Matrix4();
    flowCurves.forEach((c, ci) => {
      for (let k = 0; k < particlesPer; k++) {
        const u = (k / particlesPer + phase) % 1;
        m.makeTranslation(c.getPointAt(u));
        particles.setMatrixAt(ci * particlesPer + k, m);
      }
    });
    particles.instanceMatrix.needsUpdate = true;
  };
  placeParticles();

  // --- Behaviour
  const classMats = new Map<THREE.Material, THREE.Material>();
  const allMeshes: THREE.Mesh[] = [];
  root.traverse((o) => { if ((o as THREE.Mesh).isMesh) allMeshes.push(o as THREE.Mesh); });
  for (const m of allMeshes) m.userData.pbr = m.material;
  let materialMode: MaterialMode = "pbr";
  let wire = false;
  let isolated: AssemblyId[] | null = null;
  let clip: THREE.Plane[] = [];

  const applyState = () => {
    for (const mesh of allMeshes) {
      const pbr = mesh.userData.pbr as THREE.Material;
      let m: THREE.Material = pbr;
      if (materialMode === "class") {
        let c = classMats.get(pbr);
        if (!c) {
          const cls = (pbr.userData.cls ?? "polymer") as MaterialClass;
          c = track(new THREE.MeshStandardMaterial({ color: MATERIALS[cls].vis, roughness: 0.9, side: THREE.DoubleSide }));
          c.userData = { cls, baseOpacity: 1, baseTransparent: false };
          classMats.set(pbr, c);
        }
        m = c;
      }
      mesh.material = m;
    }
    const touched = new Set<THREE.Material>();
    for (const mesh of allMeshes) {
      const m = mesh.material as THREE.Material & { wireframe?: boolean };
      if (touched.has(m)) continue;
      touched.add(m);
      const ghost = isolated != null && !isolated.includes(mesh.userData.assembly);
      m.transparent = ghost || m.userData.baseTransparent;
      m.opacity = ghost ? 0.07 : m.userData.baseOpacity ?? 1;
      m.depthWrite = !ghost;
      if ("wireframe" in m && !(m instanceof THREE.MeshBasicMaterial)) m.wireframe = wire;
      m.clippingPlanes = clip;
      m.clipShadows = true;
      m.needsUpdate = true;
    }
  };

  return {
    root,
    overlays,
    groups,
    anchors,
    setExplode(k) {
      for (const a of ASSEMBLIES) groups[a.id].position.set(a.explode[0] * k, a.explode[1] * k, a.explode[2] * k);
      overlays.visible = k < 0.05;
    },
    setVisible(id, on) { groups[id].visible = on; },
    setIsolated(ids) { isolated = ids && ids.length ? ids : null; applyState(); },
    setWireframe(on) { wire = on; applyState(); },
    setMaterialMode(mode) { materialMode = mode; applyState(); },
    setSection(plane) { clip = plane ? [plane] : []; applyState(); },
    setOverlay(o, on) { ov[o].visible = on; },
    animate(dt) {
      if (!ov.flow.visible) return;
      phase = (phase + dt * 0.12) % 1;
      placeParticles();
    },
    dispose() {
      disposables.forEach((d) => d.dispose());
      matCache.forEach((m) => m.dispose());
    },
  };
}

// ---------- Studio environment shared by the viewer and the renderer
export interface StudioOptions { background: "light" | "dark" | "transparent"; floor: boolean; shadowMapSize?: number }

export function setupStudio(renderer: THREE.WebGLRenderer, scene: THREE.Scene, o: StudioOptions): () => void {
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.localClippingEnabled = true;

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.7;

  const bgCanvas = document.createElement("canvas");
  bgCanvas.width = 4;
  bgCanvas.height = 256;
  const bx = bgCanvas.getContext("2d")!;
  const grad = bx.createLinearGradient(0, 0, 0, 256);
  if (o.background === "dark") { grad.addColorStop(0, "#1a2232"); grad.addColorStop(1, "#0b1220"); }
  else { grad.addColorStop(0, "#f8fafc"); grad.addColorStop(1, "#dfe4ea"); }
  bx.fillStyle = grad;
  bx.fillRect(0, 0, 4, 256);
  const bgTex = new THREE.CanvasTexture(bgCanvas);
  bgTex.colorSpace = THREE.SRGBColorSpace;
  scene.background = o.background === "transparent" ? null : bgTex;

  // Large softbox key (front-left, high), soft fill (right, low), rim (behind, high).
  const key = new THREE.DirectionalLight(0xffffff, 2.9);
  key.position.set(1.6, 2.2, 2.2);
  key.castShadow = true;
  key.shadow.mapSize.set(o.shadowMapSize ?? 2048, o.shadowMapSize ?? 2048);
  key.shadow.camera.left = -0.7; key.shadow.camera.right = 0.7; key.shadow.camera.top = 0.7; key.shadow.camera.bottom = -0.7;
  key.shadow.camera.near = 0.5; key.shadow.camera.far = 6;
  key.shadow.radius = 6;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.002;
  const fill = new THREE.DirectionalLight(0xe8f1ff, 0.7);
  fill.position.set(-2.2, 0.6, 1.4);
  const rim = new THREE.DirectionalLight(0xffffff, 2.4);
  rim.position.set(-1.2, 1.8, -2.4);
  const rim2 = new THREE.DirectionalLight(0xdbeafe, 1.5);
  rim2.position.set(1.8, 1.2, -2.0);
  const lights = new THREE.Group();
  lights.name = "STUDIO_LIGHTS";
  lights.add(key, fill, rim, rim2);
  scene.add(lights);

  let floor: THREE.Mesh | null = null;
  if (o.floor) {
    floor = new THREE.Mesh(new THREE.CircleGeometry(2.5, 64), new THREE.ShadowMaterial({ opacity: o.background === "dark" ? 0.35 : 0.16 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = HEM_Y - 0.14;
    floor.receiveShadow = true;
    floor.name = "STUDIO_FLOOR";
    scene.add(floor);
  }

  return () => {
    envTex.dispose();
    pmrem.dispose();
    bgTex.dispose();
    scene.remove(lights);
    if (floor) { scene.remove(floor); floor.geometry.dispose(); (floor.material as THREE.Material).dispose(); }
  };
}
