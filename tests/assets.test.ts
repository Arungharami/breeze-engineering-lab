// Render asset validation: every file in the manifest exists, matches its hash
// and size, and has the stated pixel dimensions. Views that were not produced
// carry a reason and no files.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { RENDER_VIEWS, type RenderManifest } from "../lib/render-views.ts";

const manifest: RenderManifest = JSON.parse(readFileSync("public/renders/manifest.json", "utf8"));

/** Width and height from a WebP header (VP8, VP8L or VP8X). */
function webpSize(b: Buffer): [number, number] {
  assert.equal(b.subarray(0, 4).toString(), "RIFF");
  assert.equal(b.subarray(8, 12).toString(), "WEBP");
  const kind = b.subarray(12, 16).toString();
  if (kind === "VP8X") return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (kind === "VP8L") { const bits = b.readUInt32LE(21); return [(bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1]; }
  if (kind === "VP8 ") return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  throw new Error("unknown WebP chunk " + kind);
}

test("manifest names the real engine and never claims V-Ray or Cycles", () => {
  assert.match(manifest.engine, /three\.js/);
  assert.match(manifest.engine, /Not V-Ray, not Cycles/);
  for (const e of manifest.entries.filter((x) => x.produced)) {
    assert.match(e.engine ?? "", /three\.js .*WebGLRenderer/);
    assert.equal(e.status, "conceptual");
  }
});

test("every render view is accounted for", () => {
  for (const v of RENDER_VIEWS) {
    const e = manifest.entries.find((x) => x.id === v.id);
    assert.ok(e, v.id);
    assert.equal(e.produced, v.produced, v.id);
    if (!v.produced) { assert.ok((e.reason ?? "").length > 20); assert.equal(e.files, undefined); }
    else assert.ok(e.alt.length > 20, `${v.id} alt text`);
  }
});

test("every web render exists with matching hash, size and dimensions", () => {
  let n = 0;
  for (const e of manifest.entries.filter((x) => x.produced)) {
    assert.ok(e.files && e.files.length >= 3, e.id);
    assert.ok(e.master && e.master.width >= 3840 && e.master.height >= 2160, `${e.id} master resolution`);
    for (const f of e.files!) {
      const p = join("public", f.path);
      assert.ok(existsSync(p), p);
      const buf = readFileSync(p);
      assert.equal(buf.length, f.bytes, p);
      assert.equal(createHash("sha256").update(buf).digest("hex"), f.sha256, p);
      assert.deepEqual(webpSize(buf), [f.width, f.height], p);
      n++;
    }
  }
  assert.ok(n > 30);
});

test("GLB export exists, is binary glTF 2.0 and contains the named assembly", () => {
  const buf = readFileSync(join("public", manifest.glb!.path));
  assert.equal(buf.subarray(0, 4).toString(), "glTF");
  assert.equal(buf.readUInt32LE(4), 2);
  assert.equal(createHash("sha256").update(buf).digest("hex"), manifest.glb!.sha256);
  const jsonLen = buf.readUInt32LE(12);
  const gltf = JSON.parse(buf.subarray(20, 20 + jsonLen).toString());
  const names = new Set(gltf.nodes.map((n: { name?: string }) => n.name));
  for (const n of ["BREEZE_ASSEMBLY", "GARMENT_OUTER", "COOLING_MODULES", "POWER_MODULE", "CONTROL_MODULE", "PROTECTIVE_HOUSING"]) assert.ok(names.has(n), n);
});
