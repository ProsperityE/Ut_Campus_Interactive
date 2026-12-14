# Bevo’s Campus Time Machine

Phase 1 is a present-day, outdoor exploration game for a WebGL 2 browser. Use Node.js 22.12+ and npm. From the project root run

```sh
npm ci
npm run dev
```

Open the address Vite prints. For a static site run `npm run build` and serve `dist/` over HTTP. Use `npm run preview` to try the production build locally. The fonts and map ship with the site.

| Control | Action |
| --- | --- |
| W / S, A / D or arrow keys | Walk forward or backward, turn |
| Shift + W | Gallop |
| Space | Jump |
| Drag, scroll | Orbit, zoom |
| M or minimap | Open the campus map. Select a landmark or search result for **Set waypoint** and **Teleport here**. Click open ground to drop a pin. Drag to pan and scroll to zoom. |
| T or Esc → Fast travel | Choose a major landmark for immediate travel. Arriving clears the previous waypoint. |
| N or clock | Jump instantly to 10 am or 10 pm |
| Esc or pause button | Pause, resume or close the map. Adjust time and graphics quality. |

The default day lasts 24 real minutes. **Esc** opens the time slider and clock presets. Paused freezes sunlight while you explore. Slow takes 96 minutes per day, Normal 24 and Fast 4.

On touchscreens, steer with the joystick, push forward to gallop and drag the scene to look around.

## Graphics and comparisons

Use a current Chrome or Edge browser with WebGL 2 and hardware acceleration enabled. On the first run the game measures frame rate, picks a graphics preset and saves it in this browser. Press **Esc** to change it. The presets adjust shadow resolution, refresh rate, plant and building detail, and draw distance. Resolution also adapts during play.

Open [screenshots/index.html](screenshots/index.html) directly from the extracted project folder to compare the playtest fixes with the previous release. Drag the divider or use the arrow keys. The menu also compares the earlier steps with the original views. The viewer works offline. [PROGRESS.md](PROGRESS.md) covers references, technical choices, performance measurements and remaining limitations.

## Map and models

Both dev and build run `npm run convert`. It projects the supplied `data/ut_campus.geojson` into `public/campus.json` using a WGS84 local grid at the Tower (30.2861, −97.7394). One unit is one meter. X points east and Z points south. Heights use the OSM height, then levels × 3.8 m, then a type estimate. The game bundles a smoothed USGS 3DEP heightmap in `data/relief.json` at approximately 5 m spacing. No elevation requests are made during play or the normal build. To refresh the survey, run `python3 tools/relief.py` with Pillow installed and network access to [USGS 3DEP](https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer). `src/world/grading.js` and `elevation.js` shape roads, plazas, creek banks, bridges and terraces on the measured terrain. Rooflines, landmark details, plantings and missing door locations are procedural interpretations of the survey.

Edit looks in `src/data/buildings.js` and custom geometry in `src/world/`. The original `HISTORY` records are preserved in `src/data/history.js` for later phases.

For later work, `src/main.js` creates the scene from a single campus dataset. Apply era filters before creating collision, map and world objects so they stay in sync. The frame loop passes elapsed time, player position and lighting to each animated system. `collision.nearest(x, z, range)` returns the nearby named building, including its map ID and campus code when available, for future history panels.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/). The converted map database is available under the same license. [Georgia Tech Simulator](https://github.com/saahilshah178/georgiatech_simulator) informed the preprocessing, facade and level-of-detail techniques. The [Austin 3D photogrammetry survey](https://github.com/seanhlewis/utimagery) provided visual references for the Tower and stadium.
