# Konbini at night

A walkable 7-Eleven on a Tokyo side street, an hour after rain. Stand in the car park, cross the
wet asphalt, let the doors slide open and walk the aisles.

It is a second site in this repository, built with the methods documented in
[How Kōenji Station was built](../docs/HOW-IT-WAS-BUILT.md). It shares the root `package.json`
and imports the station's building blocks (`src/parts.ts`, `src/batch.ts`, `src/startup.ts`).

```sh
npm ci
npm run store
```

Then open http://localhost:5327/. Click to start, **WASD** to move, mouse to look, **Shift** to
walk faster, **C** to crouch, **R** to return to the start, **M** to mute, **H** for the controls.

`npm run build` builds the station and then the shop into `dist/seven-eleven/`, so the Pages
workflow publishes both.

## What is in it

- **Outside:** illuminated fascia with the three stripes, pole sign, glazed front with posters,
  sliding doors, guard pipes, wheel stops, a kei car, a bicycle, an umbrella stand, sorted bins,
  vending machines, banners, a street lamp, utility poles and the buildings across the road.
- **Inside:** four gondolas with end caps, an open chilled case, a twelve-door walk-in cooler,
  magazine rack along the window, ATM, multi-copier, ice-cream chest, coffee corner, and a counter
  with two registers, a hot-snack case, a bun steamer and the numbered tobacco wall.
- About 218,000 triangles and several thousand products, drawn in a handful of draw calls.

No model files and no image files: geometry is code, every print is a 2D canvas. The brand marks
are drawn to depict a real kind of place; product and magazine names are invented.

## How the station's methods were applied

| Method | Here |
| --- | --- |
| Geometry from code, in metres | `shell.ts`, `fixtures.ts`, `lot.ts` on the shared `box`/`slab`/`rod` helpers |
| Graphics on a canvas | `art.ts`: logo, fascia, posters, screens, and a 64-tile package atlas |
| Merge at load | `batchScene()` from the station, unchanged |
| One function per fact | `stock()` in `goods.ts` fills every shelf, case and cooler from a product table |
| Baked light, shared constants | `field.ts` defines two probe grids used by the builders, the bake and the shader |
| Detail in shaders | `light.ts`: tile joints, wet asphalt and paving computed from world position |
| Scripted browser runs | `scripts/shots.mjs` renders ten fixed views through an injected hook |

Three things were done differently, because the subject differs:

- **Night, so no sun.** There is no realtime light at all. Every surface is lit by the probe
  fields, whose only sources are emissive surfaces: ceiling strips, signs, case lighting, lamps.
- **Two probe grids.** A 0.2 m grid covers the sales floor and a 0.4 m grid the block. Wall faces
  sit midway between probe planes, so a lookup offset half a cell along the normal cannot read
  through a wall.
- **The bake runs on the CPU.** `scripts/bake.ts` traces rays with `three-mesh-bvh` in JavaScript,
  split across four headless pages, and samples the emitters at fixed points so that sampling
  error is smooth rather than blotchy. It takes about two and a half minutes on four cores and
  needs no GPU.

The floor and the ground share one mirror plane at `y = 0`. The scene is rendered once from below
it; polished tile reads that image sharply, damp asphalt reads its blurred mip levels.

## Commands

| Command | Use |
| --- | --- |
| `npm run store` | Dev server on port 5327 |
| `npm run store:bake` | Recompute `public/inner.bin` and `public/outer.bin`. Run after moving walls, fixtures or lights |
| `npm run store:shots` | Render the fixed views to `.cache/store/`. Pass view names to limit, `--small` for 960×540 |

The scripts use installed desktop Chrome. Set `CHROMIUM_PATH` to another Chromium build to run
them with software rendering on a machine without a GPU.

## Limits

Desktop browsers with WebGL 2 and float render targets. Fixed time of night. No people. Shadows
are only as fine as the probe spacing, with screen-space contact shading for small gaps. Only the
doors move.
