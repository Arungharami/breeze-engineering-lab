// Renders the conceptual model views (R01–R14) and exports the GLB.
//
//   npm run build && npm run render:assets
//
// Starts `next start` on RENDER_PORT (default 3219), opens /render in a
// headless browser through Playwright and saves:
//   renders-master/<id>-<slug>.png          3840×2160 masters (git-ignored, kept outside the repo)
//   public/renders/<category>/<id>-<slug>-<w>.webp   web sizes
//   public/models/breeze-concept-c1.glb
//   public/renders/manifest.json            metadata, hashes and the actual render engine
//
// The engine is three.js real-time WebGL rasterisation. Nothing here is a
// V-Ray, Cycles or other path-traced render, and the manifest says so.

import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync, existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { chromium } from "@playwright/test";
import { RENDER_VIEWS, type ManifestEntry, type RenderManifest } from "../lib/render-views.ts";
import { ASSEMBLIES, MATERIALS, MODEL } from "../lib/product.ts";

const port = Number(process.env.RENDER_PORT ?? 3219);
const base = `http://localhost:${port}`;
const W = Number(process.env.RENDER_W ?? 3840), H = Number(process.env.RENDER_H ?? 2160);
const WIDTHS = [1920, 1280, 640];
const only = process.env.RENDER_ONLY?.split(",");
const channel = process.env.PW_CHANNEL ?? "msedge";

const sha = (b: Buffer) => createHash("sha256").update(b).digest("hex");
const write = (p: string, b: Buffer) => { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, b); };

async function waitForServer(): Promise<void> {
  for (let i = 0; i < 120; i++) {
    try { const r = await fetch(`${base}/render`); if (r.ok) return; } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("server did not start");
}

// Refuse to attach to a server that is already on the port (it may serve an old build).
const inUse = await fetch(`${base}/render`).then(() => true, () => false);
if (inUse) throw new Error(`Port ${port} is already in use. Stop that server or set RENDER_PORT.`);

const server = spawn(process.platform === "win32" ? "npx.cmd" : "npx", ["next", "start", "-p", String(port)], { stdio: "ignore", shell: process.platform === "win32" });
try {
  await waitForServer();
  const browser = await chromium.launch(channel ? { channel, args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] } : { args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.setDefaultTimeout(300_000);
  page.on("pageerror", (e) => console.error("page error:", e.message));

  const manifestPath = "public/renders/manifest.json";
  const previous: RenderManifest | null = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, "utf8")) : null;
  const entries: ManifestEntry[] = [];
  let gpu = "", three = "";
  const materialsUsed = [...new Set(ASSEMBLIES.map((a) => MATERIALS[a.material].label))];

  for (const v of RENDER_VIEWS) {
    if (!v.produced) {
      entries.push({ id: v.id, slug: v.slug, title: v.title, category: v.category, produced: false, reason: v.reason, alt: v.alt, status: "conceptual" });
      continue;
    }
    if (only && !only.includes(v.id)) {
      previous?.entries.filter((e) => e.id === v.id || e.id === v.id + "-T").forEach((e) => entries.push(e));
      continue;
    }
    const variants: { alpha: boolean; suffix: string }[] = [{ alpha: false, suffix: "" }, ...(v.alpha ? [{ alpha: true, suffix: "-transparent" }] : [])];
    for (const variant of variants) {
      const t0 = Date.now();
      await page.goto(`${base}/render?view=${v.id}&w=${W}&h=${H}${variant.alpha ? "&alpha=1" : ""}`);
      await page.waitForFunction(() => window.__render?.done === true);
      const err = await page.evaluate(() => window.__render?.error);
      if (err) throw new Error(`${v.id}: ${err}`);
      const info = await page.evaluate(() => window.__render!.info!);
      gpu = info.gpu; three = info.three;
      const out = await page.evaluate((w) => window.__render!.exportImages!(w), WIDTHS);
      const name = `${v.id}-${v.slug}${variant.suffix}`;
      const masterBuf = Buffer.from(out.master, "base64");
      write(`renders-master/${name}.png`, masterBuf);
      const files: NonNullable<ManifestEntry["files"]> = [];
      for (const w of WIDTHS) {
        const buf = Buffer.from(out.webp[w], "base64");
        const rel = `/renders/${v.category}/${name}-${w}.webp`;
        write(join("public", rel), buf);
        files.push({ width: w, height: Math.round((H * w) / W), path: rel, bytes: buf.length, sha256: sha(buf), format: "webp" });
      }
      entries.push({
        id: v.id + (variant.alpha ? "-T" : ""), slug: v.slug + variant.suffix, title: v.title + (variant.alpha ? " (transparent background)" : ""), category: v.category, produced: true, alt: v.alt,
        files,
        master: { width: out.width, height: out.height, format: "png", sha256: sha(masterBuf), bytes: masterBuf.length, location: `renders-master/${name}.png (local only, not in the repository)` },
        camera: v.camera, engine: `three.js r${info.three} WebGLRenderer (real-time rasterisation, PBR materials, PCF soft shadows)`, renderer: info.gpu,
        modelRevision: MODEL.revision, materials: materialsUsed, renderedAt: new Date().toISOString(), status: "conceptual",
      });
      console.log(`${name}: ${out.width}×${out.height} in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
    }
  }

  // GLB export
  await page.goto(`${base}/render?export=glb`);
  await page.waitForFunction(() => window.__render?.done === true);
  const glbErr = await page.evaluate(() => window.__render?.error);
  if (glbErr) throw new Error(`GLB: ${glbErr}`);
  const glb = Buffer.from(await page.evaluate(() => window.__render!.glb!), "base64");
  const glbPath = `/models/${MODEL.id}.glb`;
  write(join("public", glbPath), glb);
  console.log(`GLB: ${glb.length} bytes`);

  const manifest: RenderManifest = {
    generatedAt: new Date().toISOString(),
    engine: `three.js r${three} WebGLRenderer, real-time rasterisation. Not V-Ray, not Cycles, not path-traced.`,
    three,
    gpu,
    modelRevision: MODEL.revision,
    note: "Conceptual visualisations of an illustrative parametric model. Not photographs, not a manufactured or tested prototype, not measured or simulated thermal data.",
    glb: { path: glbPath, bytes: glb.length, sha256: sha(glb) },
    entries,
  };
  write(manifestPath, Buffer.from(JSON.stringify(manifest, null, 2) + "\n"));
  await browser.close();
} finally {
  if (process.platform === "win32" && server.pid) spawnSync("taskkill", ["/pid", String(server.pid), "/T", "/F"], { stdio: "ignore" });
  else server.kill();
}
