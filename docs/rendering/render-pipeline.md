# Render pipeline

## What was available

| Tool | Status on the build machine (2026-12-07) |
|---|---|
| Chaos V-Ray | Not installed. No V-Ray render was produced |
| Blender / Cycles | Not installed. No Cycles render was produced |
| CAD kernel for STEP | Not available. No STEP file was produced |
| three.js r187 (project dependency) | Used for every render and for the GLB export |

Every image in `public/renders/` is a **three.js real-time rasterised render** with physically based materials, image-based lighting from a procedural studio environment, three directional lights (key, fill, two rims) and PCF soft shadows. None is path-traced and none is a photograph.

## How to regenerate

```bash
npm run build
npm run render:assets           # all views
RENDER_ONLY=R01,R07 npm run render:assets   # selected views; others are kept from the manifest
```

The script (`scripts/render-assets.ts`) starts `next start` on port 3219 (refuses if the port is busy), opens `/render?view=Rxx&w=3840&h=2160` in Playwright (Edge by default, `PW_CHANNEL` to change), and writes:

- `renders-master/<id>-<slug>.png`: 3840×2160 masters (git-ignored)
- `public/renders/<category>/<id>-<slug>-<width>.webp`: 1920, 1280 and 640 px
- `public/models/breeze-concept-c1.glb`: binary glTF of the assembly
- `public/renders/manifest.json`: engine, GPU string, camera, resolution, materials, date, hashes, status

`tests/assets.test.ts` checks that every manifest file exists and matches its hash, byte size and pixel size, that the GLB is valid glTF 2.0 with the named assemblies, and that the manifest never claims V-Ray or Cycles.

## Scene setup

- **Cameras:** perspective views use full-frame equivalent focal lengths (50, 70, 85, 100 mm); R03–R06 are orthographic.
- **Lighting:** softbox-style key light front-left and high, fill right and low, two rim lights behind; neutral grey gradient backdrop; neutral tone mapping, sRGB output.
- **Materials:** graphite ripstop with a 5 mm reinforcing grid (normal map scaled in metres), titanium-grey yoke, hexagonal spacer mesh with alpha cut-out, knitted liner, matte polymer, rubberised covers, brushed titanium connectors with anisotropy, ice-blue accents.
- **Overlays:** R12 composites a caption stating the image is a conceptual heat path, not measured, simulated or CFD.

## Views not produced

R13 (industrial environment) needs a human figure and an environment scene. No original or licensed assets exist for these, so the view was not rendered and no stock image was substituted.

## Using a real V-Ray or Cycles pipeline later

Export the GLB from the gallery, import it into the host application (V-Ray for 3ds Max, Rhino, SketchUp or Blender), apply the material descriptions above, and reproduce the camera table in `lib/render-views.ts`. Record the actual engine in the manifest. Do not label a three.js image as V-Ray.
