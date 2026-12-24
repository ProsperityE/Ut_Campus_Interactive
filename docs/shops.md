# Shops and restaurants on the Drag

In Today, open **M**, turn on **Food & shops** and try `food drag`, `bike rental` or the name of a shop. The teal awning marks a shop entrance. Zoom in to see more names. Search can reach every listing, including those sharing a pin or hidden by another label. Pick **Set waypoint** or **Teleport here**.

[![A shop on the Drag selected in the map](../screenshots/shops/map.jpg)](../screenshots/shops/map.jpg)

## What the export supports

The [OSM snapshot](../data/shops.geojson) contains 184 points and feature centers. The [converter](../tools/convert-shops.js) omits ten unnamed items and merges a duplicate node and way for the same credit union. It preserves distinct branches and projects all 173 remaining entries on the [campus meter grid](../tools/projection.js). The [listing coordinates](../src/data/shops.json) describe the source point. The [site planner](../tools/shop-sites.js) chooses an approach for the game. These can be different, especially in a large building.

| Today | Listings | Treatment |
| --- | ---: | --- |
| Street-facing shops | 104 | [Display windows, doors and awnings](../screenshots/shops/street.jpg), with [tables](../screenshots/shops/cafe.jpg) where there is room |
| Indoor venues and tenants | 51 | Shared entrance and [directory](../screenshots/shops/union-directory.jpg) to preserve landmark architecture |
| Freestanding stalls | 14 | [Kiosks](../screenshots/shops/stalls.jpg) with paved approaches and solid footprints |
| Bike rental sites | 3 | [Racks and signs](../screenshots/shops/rack.jpg) on the nearest clear walk |
| Standalone attraction | 1 | A name sign at the site |

Business data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Listings may be out of date. The game infers the doors, displays and furniture from the surrounding map. It uses plain lettering and a position-based color palette. See [data and reference credits](../THIRD_PARTY_NOTICES.md).

## One block across three eras

| [1883](../screenshots/shops/founding.jpg) | [1969](../screenshots/shops/period.jpg) | [Today](../screenshots/shops/food.jpg) |
| --- | --- | --- |
| ![Open ground](../screenshots/shops/founding.jpg) | ![Illustrative type signs](../screenshots/shops/period.jpg) | ![Street-facing listings](../screenshots/shops/food.jpg) |
| Open ground | Generic period storefronts | Names from the supplied export |

The 29 illustrative 1969 fronts use modern block outlines and four generic labels. The HUD flags this interpretation on the Drag. Neither historical era enables the modern business layer.

## Medium performance

The baseline is the game before Round C2 at `dc090e4`. The paired views use the same cameras, clock, resolution and Medium settings. Each frame time is the median of nine timed renders after three warm-up renders per view. Draw counts and triangle counts stayed constant across the nine samples of each view.

| View | Before (ms) | After (ms) | Draw calls | Triangles |
| --- | ---: | ---: | ---: | ---: |
| Looking south by the Union · [before](../screenshots/shops/before/union.jpg) / [after](../screenshots/shops/after/union.jpg) | 946.7 | 957.2 | 113 → 113 | 497,059 → 497,001 |
| Guadalupe crossing · [before](../screenshots/shops/before/crossing.jpg) / [after](../screenshots/shops/after/crossing.jpg) | 1,047.0 | 1,040.1 | 94 → 95 | 438,014 → 438,456 |
| South end · [before](../screenshots/shops/before/south.jpg) / [after](../screenshots/shops/after/south.jpg) | 979.5 | 1,025.1 | 98 → 98 | 477,241 → 480,541 |

The pooled median of [27 samples per version](drag-samples.csv) increased from 979.5 to 1,000.5 ms (+2.1%). The largest slowdown was 45.6 ms at the south end. The peak stayed at 113 draw calls. Only the crossing added a call in these views. These measurements cover three static views. They cannot exclude brief spikes elsewhere.

Chromium 156 ran at 960 × 540 using SwiftShader software WebGL in the cloud. The script advances the world at a fixed 1/60 second per frame and reads back one pixel to wait for rendering to finish. These synchronized software timings include CPU rendering and readback. They cannot establish whether a laptop GPU reaches 60 fps.

Storefronts use the existing spatial facade batches and shared lettering texture. Near geometry and signs drop out with the quality preset. Tables and bike docks each use one instanced batch with distance and camera culling, with a 65.6 m distance cutoff on Medium. Kiosk approaches join the ground mesh.

### Reproduce

1. Run `npm ci` and `npm run dev` with port 5173 available. Install Python Playwright and Chromium at `/usr/bin/chromium` for the browser benchmark.
2. In another terminal, run `python3 tools/bench-drag.py /tmp/drag-capture` for the [fixed-camera comparison](../tools/bench-drag.py). The optional output folder receives each view's photo and timing samples.
3. After conversion, run `node tools/test-shops.mjs` for listing, entrance, era and travel checks. Run `npm run test:dialogue` to exercise topic weighting and variety.
