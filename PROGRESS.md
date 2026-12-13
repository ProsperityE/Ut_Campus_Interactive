# Visual quality pass

**Checkpoint 3 of 10.** Next is Step 4, landmark silhouettes and details.

## Reproduce the comparisons

Run `npm ci` on a clean checkout and `npm run dev -- --port 5173 --strictPort`. In another shell, run `npm run build` then `python3 tools/views.py after-stepN` with Python Playwright and Chromium at /usr/bin/chromium. Use `final` for the last comparison. This tests the local game through the Vite development hook with a frozen clock, hides the steer and HUD and fails on console errors, script errors and failed requests. JPEGs in `screenshots/` are 1080 × 675, 58° vertical FOV, identical ground-relative poses and 10 am or 10 pm light. The overview uses horizontal LOD selection, a longer depth range and extended fog to see the whole campus. It is a diagnostic camera. No remote reference imagery is bundled.

## Step 1 · Baseline and ranked gaps

Re-read the [Georgia Tech Simulator README](https://github.com/saahilshah178/georgiatech_simulator/blob/main/README.md) and [building guide](https://github.com/saahilshah178/georgiatech_simulator/blob/main/docs/BUILDINGS.md). The comparison uses their documented techniques and our baseline views. It is not a side-by-side measurement of the two engines.

| Rank | What the UT views reveal | Documented benchmark technique and response |
| --- | --- | --- |
| 1 | Flat South Mall, no valley behind DKR | USGS elevation via Mapzen with street grading. Build a local heightfield and grade at pedestrian scale. |
| 2 | Main Building loses surface detail up close, especially on the entrance limestone | A material texture array stores joints and brightness independently of wall tint. Add stone scale, age and contact shading. |
| 3 | Identical glass on consecutive Union floors | A per-facade lookup table controls opening proportions, blinds, reflectance and lit fraction. Add physical reveals and view-dependent glass. |
| 4 | DKR looks like an office block from San Jacinto. Show its bowl and tiered seating | Roughly 450 authored looks with per-wall overrides and extra volumes. Prioritize massing and exposed structural bays visible from the street. |
| 5 | Repeated blocks around the core | About twenty archetypes plus seeded variation in unspecified buildings. Vary bay rhythm, tones and details. |
| 6 | Smooth blanket of red roofs from above | Hip valleys, parapets, pitched roof options, plant and screens plus aerial colour sampling. Detail the clay courses and flat roofs. |
| 7 | Speedway reads as a narrow asphalt strip. Restore the width and character of the pedestrian mall | Separately baked surface data and district-specific paving. Reinstate pedestrian paving, kerbs and edge wear. |
| 8 | Empty sidewalk edges at the Union | Path-end inference, stoops and furnishing at entrances. Add furniture clusters, transport and signs. |
| 9 | Trees have repeated fork shapes, heavy opaque crowns | Distinct species and mulch beds across districts. Vary oaks, layer planting and keep view corridors. |
| 10 | Bright isolated windows surrounded by dark blank walls | Per-room lights and entrance pools in a time cycle. Balance lighting, improve depth haze and ground contacts. |

### Checklist and record

- **1** Saved `before/` and `after-step1/`. No visual changes expected. Build and seven-view Chromium checks passed.
- **2** Obtain public elevations or document a hill approximation. Drape surfaces, roads, foundations, doors, steps, creek banks, player and camera.
- **3** Upgrade facade, glass, roof and trim detail, wall variation and occlusion.
- **4** Use photo references for Tower, Union, Battle, Gregory, PCL, DKR, LBJ, Gates, EER, Moody, Blanton, fountain and pond.
- **5** Improve paving, streets, furniture, parking and landscaping.
- **6** Add varied spreading oaks, understory and protected views.
- **7** Balance sun, shadows, fog, sky, tone response and night light.
- **8** Refine camera clearance, movement and dust.
- **9** Add measured auto quality and Low / Medium / High, report calls, triangles and timed frames in all views.
- **10** Capture `after-step10/` and `final/`, document controls, assess limitations and rank ten follow-ups.

## Step 2 · Grading and water

USGS 3DEP, Mapzen Terrarium and Skadi requests returned HTTP 403. Heights are approximations in metres relative to the Tower. `node tools/relief.js` generates the bundled 20 m grid in `data/relief.json`. It models the Forty Acres ridge, Waller Creek valley, fall toward MLK and rise to the Capitol. Footprints, water outlines, bridges and two South Mall stair alignments come from OSM.

Road ribbons, landscape meshes, terraces, Waller's channel, rock banks, trees, doors, plinths, furniture and hoof support now sample this surface. Camera clearance follows the sightline. Treads overlay a smooth incline for travel. Banks and paths use finite tessellation, so thin intersections and short runs on steep grades can still show seams. The detailed relief increased triangle counts. Address that at Step 9.

Build passed. All seven `after-step2/` views passed the Chromium check with no console, script or request errors. Next is Step 3, facade depth and architectural materials.

## Step 3 · Facade depth and materials

The close-up now distinguishes individual limestone blocks, pores, recessed entrance glazing and weathering below the eaves. Near the player, instanced stone and metal surrounds stand proud of the window plane with dark returns and projecting sills. Historic arches follow the opening. Mullions and blinds use the texture array, with a material response lookup for sky tint, rougher brick and concrete and more reflective panels. Reflections estimate sky and vegetation from view direction. Room light levels vary at night. Courtyard tint, mortar, floor lines and recess shadows supply local occlusion.

Seeded bay spacing breaks up adjacent streets. Barrel rolls use filtered directional shading, with raised caps on regular hips and rafter ends. Flat roofs now carry coping, plant boxes and vent details at close range. Irregular pitched roofs still simplify the ridge line.

Build passed. All seven `after-step3/` views passed the Chromium check with no console, script or request errors. Next is Step 4, landmark silhouettes and details.
