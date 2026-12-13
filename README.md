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
| M or minimap | Open the campus map. Click a place or map point to navigate. Drag to pan and scroll to zoom. |
| N or clock | Switch between day and night during the four-minute cycle |
| Esc | Pause, resume or close the map |

On touchscreens, steer with the joystick, push forward to gallop and drag the scene to look around.

## Map and models

Both dev and build run `npm run convert`. It projects the supplied `data/ut_campus.geojson` into `public/campus.json` using a WGS84 local grid at the Tower (30.2861, −97.7394). One unit is one meter. X points east and Z points south. Heights use the OSM height, then levels × 3.8 m, then a type estimate. The terrain is level. Rooflines, landmark details, plantings and missing door locations are procedural interpretations of the survey.

Edit looks in `src/data/buildings.js` and custom geometry in `src/world/`. The original `HISTORY` records are preserved in `src/data/history.js` for later phases.

For later work, `src/main.js` creates the scene from a single campus dataset. Apply era filters before creating collision, map and world objects so they stay in sync. The frame loop passes elapsed time, player position and lighting to each animated system. `collision.nearest(x, z, range)` returns the nearby named building, including its map ID and campus code when available, for future history panels.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/). The converted map database is available under the same license. [Georgia Tech Simulator](https://github.com/saahilshah178/georgiatech_simulator) informed the preprocessing, facade and level-of-detail techniques.
