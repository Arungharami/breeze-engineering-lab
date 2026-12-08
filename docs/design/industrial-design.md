# Industrial design: concept model C1

**Status: conceptual.** One parametric model drives the 3D studio, the drawings, the renders and the GLB, so every view shows the same geometry. Dimensions are illustrative and chosen only so the shape reads as a garment. They are not anthropometric data, garment sizes or design values.

## Source of truth

| File | Contents |
|---|---|
| `lib/product.ts` | Product identity, torso profile, armhole, neckline, hem and yoke curves, module placements, sensor positions, interface zones, assembly hierarchy, material classes, nine-subsystem anatomy |
| `lib/jacket-model.ts` | three.js builder: garment surfaces, seams and stitching, zipper, modules, harness, labels, overlays, studio lighting |
| `components/TechnicalDrawing.tsx` | Orthographic front, rear and left drawings projected from the same functions |
| `lib/render-views.ts` | Cameras and options for R01–R14 |

The editable source geometry is this code. The GLB in `public/models/` is an export of it, not the master.

## Coordinate system

Metres. +X toward the wearer's left, +Y up, +Z toward the wearer's front; origin on the torso centreline at mid-height. Angular position θ = 0 at the front centre line, +π/2 at the wearer's left side, π at the back.

## Object hierarchy

```
BREEZE_ASSEMBLY
  GARMENT_OUTER        ripstop shell, shoulder yoke, bindings, seams, stitching, zipper tape
  GARMENT_INNER        knitted liner
  MESH_VENTILATION     side spacer-mesh panels
  THERMAL_INTERFACE    four contact zones inside the liner
  COOLING_MODULES      two removable cartridges (mechanism not selected)
  DISTRIBUTION_SYSTEM  zone channels and trunks to the cartridges
  POWER_MODULE         battery pack
  CONTROL_MODULE       controller enclosure and chest control panel
  SENSOR_MODULES       four candidate sensor positions
  CONNECTORS           quick disconnects and harness
  PROTECTIVE_HOUSING   rubberised battery cover
  FASTENERS            zipper teeth and puller, pocket snaps
  LABELS               wordmarks, status strips and lights
```

## Placement rationale (to be checked by analysis)

| Module | Position | Reasoning | Open question |
|---|---|---|---|
| Cooling cartridges | Upper back, either side of the spine | Large flat area, near the back zones, away from arm swing | Hot-side rejection near the neck; mass on the shoulders |
| Battery | Lower back, centre, under a cover | Mass close to the centre of gravity and the hips; away from the cartridges' heat | Sitting on a hard pack; strap load path |
| Controller | Lower back, left | Short cable to the battery; away from the cartridges | Access for service |
| Control panel | Left chest | Reachable with the right hand, visible to the wearer | Clash with harness straps or other PPE |
| Ambient sensor | Right shoulder, outside | Away from body heat and module heat | Solar heating of the sensor |
| Skin sensors | Chest and back, inside | Representative torso sites | Contact pressure and accuracy |

None of these is a verified engineering selection. The cooling mechanism stays open until the official brief and the trade-off analysis are complete.

## Visual identity

Palette: graphite #111827, deep navy #0B1220, titanium #9CA3AF, ice blue #38BDF8, arctic white #F8FAFC. Thermal amber #F59E0B and red #EF4444 appear only where they mean heat. Text-bearing accents use darker steps of ice blue (#0369A1 in light theme) to pass WCAG AA. The mark (`public/brand/`) is original: three ice-blue airflow lines on a graphite tile.
