# Bevo’s Campus Time Machine

**Independent fan project. Not affiliated with or endorsed by UT Austin.**

Explore UT Austin as Bevo in 1883, 1969 and Today. Pick a ride and press **Play**, or choose **Quick tour** to see how campus changes across three eras. [Browse the Campus Spirit gallery](screenshots/round-b).

The game requires a WebGL 2 browser. Use Node.js 22.12+ and npm. From the project root run

```sh
npm ci
npm run dev
```

In Windows PowerShell you can use `npm.cmd ci` and `npm.cmd run dev`. Open the address Vite prints. For a static site run `npm run build` and serve `dist/` over HTTP. Use `npm run preview` to try the production build locally. The fonts and map ship with the site.

| Control | Action |
| --- | --- |
| 1 / 2 / 3 or Tab | Walk, scooter or bicycle. Hold Shift to gallop, boost or sprint. Space hops on the bike. E borrows a parked ride. |
| Shift + 1 / 2 / 3 or the era buttons | Visit **1883 — The Founding**, **1969 — Mid-Century** or **Today** |
| W / S, A / D or arrow keys | Walk forward or backward, turn |
| Shift + W | Gallop on foot, boost on a scooter or sprint on a bike |
| Space | Jump on foot or hop on a bicycle |
| Drag, scroll | Orbit, zoom |
| E | Follow the prompt to chat, read, begin a challenge, enter a mission or borrow a ride. Orange **i** markers always open history. |
| Q | Wave in 1883 or give the Hook ’em sign in 1969 and Today. Cheer in a new area, recruit a crowd or call back your herd. |
| J | Open your Campus Journal, see medals and stamps, equip blankets or reset local progress. |
| P | Pause for a photo. Drag to orbit, scroll to zoom, select a filter and save a captioned PNG. |
| M or minimap | Open the campus map. Select a landmark or search result for **Set waypoint** and **Teleport here**. Click open ground to drop a pin. Drag to pan and scroll to zoom. |
| T or Esc → Fast travel | Choose a major landmark for immediate travel. Arriving clears the previous waypoint. |
| N or clock | Jump instantly to 10 am or 10 pm |
| H or Help | Show all controls. Press H again or Esc to return. |
| Esc or pause button | Close a story or the map, pause or resume. Adjust time, foliage density and graphics quality. |

## Campus Spirit

Press **J** to pick a mission from **Traditions restored**. Light the Tower works in 1969 and Today. Play Hex Rally and Gone to Texas on the mall in Today, navigate the crosswalk in Late for Class, or visit 1883 for Opening Day and Time Courier. The bike and scooter dashes are optional. The mission scripts and challenges are fictional. [Mission sources](src/data/missions.js), [game references](src/data/activities.js) and [story cards](src/data/facts.json) distinguish the historical details.

A new mission medal gives 20 Spirit, a stamp gives 6, a new conversation gives 4, a star gives 3 and a discovery or cheer in a new area gives 2. Some students ask a follow-up question. The first answer you choose earns its listed bonus of 0 to 2 Spirit. You can try another answer later without changing that reward. At 10, 40, 90 and 160 Spirit the mall adds banners, a band, Game Day crowds and fireworks controls. Use the **Visit** buttons in the journal. In 1883, the celebrations are simpler. Solve the window puzzle for early access to the Tower lighting controls. Approach the plaza and press **E**.

Choose **Customize Bevo** on the title or pause screen. The wardrobe shows how to earn locked items. **Wear it** saves changes locally. Look for the mint activity markers at the stadium, Gregory Gym, Bass Concert Hall and Turtle Pond for four skill games. The music is original.

## What to try

- **Explore.** Ride or walk up to a building. Your first visit in each era counts toward the total. An eight-second card unlocks a fact in the journal. Select **Next goal** for guidance.
- **Read and chat.** Select **Tell me more** or **Reveal the truth** to expand a fact. Use the arrows to browse that place’s other cards. **Open history** shows the timeline and sources. Click a speech bubble or follow the **E** prompt to chat. A related card can appear when you leave. Revisit conversations in **J → Overheard**.
- **Race.** Choose a gold flag or mission in the map. Follow the mint checkpoints and the arrow. Gold, silver and bronze times are on the briefing. Fast travel ends the run. Time Courier requires you to change eras after pickup. Press **E** at the prompt or use the era buttons.
- **Collect.** Find 60 stars. Eight appear across all three eras and count once. Dotted search areas unlock at 30. A keyboard or pointer gesture enables the pickup sound.
- **Play.** Look for mint diamonds or select **Pin activity** on a landmark. These fictional activities award journal stamps. The 25 achievements unlock three additional blanket colors. Progress saves in this browser on this site. Changing the server address or clearing site data can make that save unavailable.
- **Compare.** After saving a photo, exit photo mode and change eras within nine meters of the same spot. A faint overlay lasts eight seconds. Move to dismiss it. Only the latest comparison is kept in memory.

On the map, select **View history** for a landmark or **About this building** for a short card. In 1883 and 1969, switch to **Future sites** to preview places still to come. Travel stays in the current era. Click outside a story or press **Esc** to return.

**Bevo size** in the pause menu scales Bevo, the chase camera and his collision radius together. Choose 1× (default), 1.5× or 2×. The size lasts through fast travel and era changes until you reload.

The default day lasts 24 real minutes. **Esc** opens the time slider and clock presets. Paused freezes sunlight while you explore. Slow takes 96 minutes per day, Normal 24 and Fast 4.

On touchscreens, steer with the joystick, push forward to gallop and drag the scene to look around.

## Traveling through time

Start on the South Mall in Today. Face the Tower, press **Shift + 1** to visit Old Main under construction, then **N** to see the gas lamps. In **1969**, head to Speedway for two-way traffic or use **T** to visit Memorial Stadium. Return with **Shift + 3** to see the expanded bowl and pedestrian mall.

Changing era keeps Bevo at the same coordinates and adjusts his height. If a building occupies that spot, he moves to nearby open ground. The map, minimap, search and travel list switch together and clear the previous waypoint. Walk toward a future landmark to see its footprint and expected year. The first visit to each era prepares its scenery, which can take a moment.

## Graphics and comparisons

Use a current Chrome or Edge browser with WebGL 2 and hardware acceleration enabled. On the first run the game measures frame rate, picks a graphics preset and saves it in this browser. Press **Esc** to change it. The presets adjust shadow resolution, refresh rate, plant and building detail, and draw distance. Resolution also adapts during play.

Open [the Round B gallery](screenshots/round-b/index.html) directly in a browser. With Vite running on port 5173 and Python Playwright and Chromium installed, run `python3 tools/round-b.py 7` to capture it again. Use 1 through 6 for focused checks. Run `node tools/test-contests.mjs` to exercise the four skill games from their visual cues. After a build, `node tools/test-routes.mjs` and `node tools/test-stars.mjs` check route clearance and reachability.

## Content pack

[The loader](src/data/content.js) reads [50 facts](src/data/facts.json) and [165 supplied student lines and six original Drag lunch lines](src/data/npc-lines.json), plus [two 1969 professor lines](src/data/professor-1969.json) based on [UT’s library history](https://news.utexas.edu/2026/06/15/the-librarys-heyday-1933-1977/). The default game includes 48 facts and 172 lines before era and context checks. Append `?unverified=1` to the site URL to review the other two cards and one line. Reload without the flag to hide them, including in Overheard. The filter controls display. The JSON files ship in the client bundle.

- Keep IDs stable. A fact has a place slug, `eras`, a type, a hook, a story, optional `tryIt`, source URLs and a verification flag. The earlier history timelines still supply dates, milestones and coverage for places outside the pack.
- A student line uses `era`, `archetype`, `places`, `timeOfDay`, `spiritMin` and an optional `trigger`. A student receives three distinct ambient lines at spawn. Place, time and matching Spirit tier multiply their draw weights by 3, 2 and 1.5 respectively. Near shop entrances (30 m), food and Drag topics get another 2.5× draw weight. When Bevo reaches a shop, a topical speaker wins ties between equally fresh greetings. Triggered lines have separate event, time and place requirements. The five periods begin at 06:00, 11:00, 14:00, 18:00 and 21:00. The game has no seasons.
- `{playerName}` uses the wardrobe name tag. Each `followUp` contains an NPC prompt and choices with labels, replies and Spirit deltas. A `factId` links to an eligible card in the conversation’s era. Editorial notes stay out of the interface.
- Add `?debugdialogue=1` to show a collapsible list of the last ten spoken lines. Each entry includes the line ID, speaker role, era and either the triggering event or the rotation slot and spawn weight. “Fresh” means the line was outside the last 40. Use `&debugdialogue=1` if the URL already has a query.
- Run `npm run test:dialogue` to check event eligibility, outfit odds, speaker cooldowns and variety. It simulates 300 encounters across three locations per era and a longer run with 300 per era. Both use the in-game selection functions and campus footprints.
- Run `node tools/test-content.mjs` after conversion to check the data against all three campuses. With Vite running on port 5173, `python3 tools/test-content.py` exercises the cards, choices, journal and review flag in Chromium.

## Earlier galleries

The [Round A viewer](screenshots/round-a/index.html) and `tools/round-a.py` document the earlier game at `43690bb`.

See the [Phase 3 gallery](screenshots/phase3) for five landmark sightlines and five live history panels, including the view of the future Gregory Gym site in 1883.

Open [screenshots/eras/index.html](screenshots/eras/index.html) directly from the extracted project folder to switch between all three eras at four locations. Select **12 landmarks** for the paired entrance and facade studies. With Vite running on port 5173, `python3 tools/views.py eras` captures the era views using Python Playwright and Chromium.

The [previous comparison viewer](screenshots/index.html) shows the playtest fixes. Drag the divider or use the arrow keys. The menu also compares the earlier steps with the original views. The viewer works offline. [PROGRESS.md](PROGRESS.md) covers references, technical choices, performance measurements and remaining limitations.

## Food & shops

[Street views, map and Medium performance comparison](docs/shops.md)

In Today, press **M** and use **Food & shops**. Zoom in on the teal shop signs or search by name, type or a phrase like `food drag`. Choose **Set waypoint** or **Teleport here**. Indoor listings share a host building entrance. In 1969 the generic storefronts are illustrative. There is no commercial strip in 1883.

Business data © OpenStreetMap contributors. Listings may be out of date. Find the attribution under **Pause → Credits and data** or see [third-party notices](THIRD_PARTY_NOTICES.md). The supplied [export](data/shops.geojson) is processed offline by `npm run convert`. It generates [shops.json](src/data/shops.json) and the placement records in the campus map. Run `node tools/test-shops.mjs` after conversion to check travel and era isolation.

## Map and models

Both dev and build run `npm run convert`. It projects the supplied `data/ut_campus.geojson` into `public/campus.json` using a WGS84 local grid at the Tower (30.2861, −97.7394). One unit is one meter. X points east and Z points south. Heights use the OSM height, then levels × 3.8 m, then a type estimate. The game bundles a smoothed USGS 3DEP heightmap in `data/relief.json` at approximately 5 m spacing. No elevation requests are made during play or the normal build. To refresh the survey, run `python3 tools/relief.py` with Pillow installed and network access to [USGS 3DEP](https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer). `src/world/grading.js` and `elevation.js` shape roads, plazas, creek banks, bridges and terraces on the measured terrain. Rooflines, landmark details, plantings and missing door locations are procedural interpretations of the survey.

Edit looks in `src/data/buildings.js` and custom geometry in `src/world/`. Edit the cards and their citations in [history.js](src/data/history.js). Run `node tools/history-sources.mjs` to check coverage and regenerate [the source index](HISTORY_SOURCES.md).

[Date records](src/data/dates.js) give sources for each landmark. [Era selection](src/data/eras.js) applies exact OSM start dates first, omits demolished sites and keeps undated buildings in Today. The past campuses are interpretations on modern measured topography. The 1883 paths are illustrative, and the Old Main model shows the west wing that opened in 1884. Historical road alignments, stadium seating and period vegetation are approximate. Landmarks due within the next two years appear under construction.

[Campus assembly](src/world/campus.js) builds each era on first visit. The player, collision system and HUD use the same active dataset. Use `python3 tools/test-history.py` to exercise history, map and era interactions on a production build. To run the era navigation smoke test after a build, use `python3 tools/test-eras.py` with Python Playwright and Chromium installed at `/usr/bin/chromium`.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/). The converted map database is available under the same license. [Georgia Tech Simulator](https://github.com/saahilshah178/georgiatech_simulator) informed the preprocessing, facade and level-of-detail techniques. The [Austin 3D photogrammetry survey](https://github.com/seanhlewis/utimagery) provided visual references for the Tower and stadium.
