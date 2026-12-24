# Round C2 · Shops and restaurants on the Drag

## Step 1 · Convert the supplied export

The [business export](data/shops.geojson) contains 184 mapped points and feature centers. The two converters now [share the Tower projection](tools/projection.js). [173 named listings](src/data/shops.json) remain after excluding ten unnamed features and merging a way and node at 2244 Guadalupe. Separate branches keep their own IDs. Run `npm run convert` to regenerate both datasets.

The production build, ID check and Chromium passed without script, request or console errors. The Medium baseline was captured before storefront changes at three fixed views along Guadalupe.

## Step 2 · Storefronts in Today

The [site planner](tools/shop-sites.js) projects listings onto usable wall segments with sidewalk access. The scene reuses the facade batches, lettering atlas and distance limits for 104 shop fronts, 14 freestanding stalls, three rental stations and one attraction sign. Another 51 listings share indoor entrances and directory boards so campus landmarks retain their architecture. Names are plain text. The muted fabric palette depends on position. Exact door locations, awnings and display windows are illustrative.

The build and Chromium street views passed without HTTP, script or console errors. Moved directory boards clear of grand stairs and snapped bike docks to sidewalks after the initial road clearance check suppressed them. All three docks rendered at their respective stops. Next is search and travel.

## Step 3 · Food & shops map layer

The map has a teal storefront filter and zoom-dependent name labels. Search understands business names, venue codes, categories and combinations such as `food drag`. Footprints with the same business name no longer duplicate their listing on the map. The existing discovery and history catalog remains separate. Waypoints and teleport use the individual door, or the main entrance for an indoor directory.

Production build and [site tests](tools/test-shops.mjs) passed. All 173 sites had clear approaches at 1×, 1.5× and 2×, at most 13 m from the entrance in the geometry test. Chromium exercised layer off/on, search, setting a waypoint and teleporting to the café on Guadalupe without HTTP, page or console errors. Next is the period strip.

## Step 4 · Illustrative strip in 1969

Guadalupe has 29 one- and two-story period fronts on present-day blocks. The four repeated labels are Drugstore, Record Shop, Cafe and Bookstore. Solid canopies, framed signs and a continuous sidewalk distinguish the strip. The location HUD explicitly calls the storefronts illustrative. These models have no historical business records, modern identifiers or discovery entries. The 1883 world has no storefronts.

The build, era tests, mission route checks and two historical street views passed. The 1969 map disabled the layer and a present-day shop name returned no match. Chromium reported no console, page or request errors. Next is player-facing attribution.

## Step 5 · Credits and listing dates

Open **Pause → Credits and data** for “Business data © OpenStreetMap contributors,” the copyright link, the age warning and the scope of the period interpretation. The map also shows the warning on shop selections. [Third-party notices](THIRD_PARTY_NOTICES.md) and the README link the original exports and explain how to regenerate the database.

Production build passed. Chromium opened the credits from the pause menu and checked both required messages without console, page or HTTP errors. Next is ambient dialogue.

## Step 6 · Lunch chatter

Six original present-day lines in [npc-lines.json](src/data/npc-lines.json) cover six student roles. They are fictional jokes about lunch on the Drag with no brand names or historical claims. Within 30 m of an entrance, food or Drag topics receive 2.5× weight at voice assignment. When Bevo approaches, equally fresh greetings favor a student whose next line is on topic. Event-only and cooldown rules still apply.

In 1,000 seeded opening draws at a fixed location, food or Drag lines increased from 183 to 364. The 300- and 900-encounter simulations produced 91 and 93 distinct lines, a 3.67% maximum share and zero trigger leaks. Build, content checks and Chromium passed. All six new lines appeared in the active student decks in the café view. Next is the Medium comparison.

## Step 7 · Performance and review

[Street views, map and benchmark](docs/shops.md) · [Raw samples](docs/drag-samples.csv) · [Capture script](tools/bench-drag.py)

Shop signs, window details and awnings share the existing spatial batches and distance limits. Each of the two fixture types uses one small instanced buffer with distance and frustum culling. Freestanding kiosks now have solid sides, matching collision and a paved approach in the terrain batch. The final map review caught a contrast regression on selected layer buttons and the corrected view is in the report.

On Medium at 960 × 540, median synchronized frame times before → after were 946.7 → 957.2 ms by the Union, 1,047.0 → 1,040.1 ms at the crossing and 979.5 → 1,025.1 ms farther south. Calls were 113 → 113, 94 → 95 and 98 → 98. Across 27 samples per version, the median rose 2.1%. These are Chromium software-rendering results. The laptop 60 fps target remains unmeasured.

Production build passed with the Vite chunk-size warning. All 173 listings returned an arrival with live tree and prop clearance. The map and kiosk checks and benchmark ran without Chromium console, HTTP or page errors. Mission routes and collectible reachability remain clear. Round C2 is complete.

# Round C1 · Real building heights

## Step 1 · Audit the original heights

The [audit](docs/heights-audit.md) accounts for all 1,201 exported footprints. 698 have a positive height, 145 use positive levels alone and 354 use archetype defaults. Three underground footprints and one grandstand have zero levels and separate handling. Today removes the demolished Erwin Center. The 80 priority buildings include all six requested corridors, with measured distances, original inputs and links to the map features.

Build, audit and Chromium passed without console, script or HTTP errors. The next step separates surveyed, published and estimated dimensions.

## Step 2 · Curate the priority heights

[60 height entries](src/data/building-heights.json) cover 59 map footprints with separate records for Main’s wings and Tower. [Sources and estimation notes](docs/heights-sources.md) distinguish one officially published height (UT’s 307 ft, 27-floor Tower), 15 OSM height tags and 44 estimates. The UT News searches, public UT building directory and Housing photos helped distinguish visible floors from full inventories. In particular the Rowling Hall article identifies five above grade and six underground. Rise, Waterloo and Union on San Antonio still need individual measurements. The neighborhood limits only establish a comparison class.

The 60 unique IDs, dimensions and URL formats passed validation. Production build and Chromium passed with no console, script or HTTP errors. Next, connect the table to the converter, adjust the meshes and check collisions.

## Step 3 · Apply the heights and check collisions

The converter now assigns 59 curated footprint heights plus the separate Tower, 683 remaining positive OSM heights, 114 positive level counts × 3.8 m, 340 [varied defaults](data/default-heights.csv) and five below-grade lips. The latter include two explicit underground features previously in the estimate list. Fallback variation is seeded by OSM ID within ±15% of one nominal value per type and size class. No runtime requests. Setbacks take floors from the overall count. Custom roofs, clock tower, facade bands, stage house and the west stand follow their own datums. The ground and collision polygons stay in place.

Production build and Chromium passed. The rendered roof apex measured 93.5736 m in both eras with a Tower. The stadium stayed at 22 m in 1969 and 63 m today. No page, console or request errors. `npm run test:heights` covers source precedence, deterministic variation, movement and camera collisions on 99 exterior and courtyard rings across the eras, 174 clear fast-travel arrivals at 1× and 2×, and all eight mission routes. Next, compare the four skylines to photographs.

## Step 4 · Compare the skylines

The [review with four screenshots and 13 reference photographs](docs/skyline-review.md) compares the South Mall, Speedway, the Drag and a high southwest overview. Camera positions and dates differ, so the ranking is visual. The first overview revealed Dobie was extruded over the entire retail center. The revised glass shaft rises from a separate low podium. Two Commons captions also replaced proxy heights for Waterloo and Union on San Antonio. [Current evidence](docs/heights-sources.md) now includes **1 official, 17 secondary and 42 estimated heights**. The caption figures have no independent confirmation.

The ten largest remaining discrepancies, ranked by their effect on the skyline, are as follows.

1. PMA appears as a nearly uniform high block. The [UT photo](https://news.utexas.edu/2026/02/24/and-just-like-that-its-30-years-later-did-we-follow-the-campus-master-plan/) shows a lower wing and a pronounced tall core.
2. The McCombs area east of the South Mall has oversized continuous tile roofs. The [CBA photos](https://utdirect.utexas.edu/apps/campus/buildings/information/nlogon/maps/UTM/CBA/) show a flat-topped block over a lower glass front.
3. The West Campus residential skyline repeats wide slab tops. Different setbacks, stepped crowns and separate cores are visible in the reference photos.
4. Dobie’s stepped glass corners and rooftop crown are still too simple. Its position on the retail roof needs a survey.
5. Neighboring MLK and Guadalupe commercial roofs form nearly uniform strips. The shops along the Drag have shorter sections and more changes in parapet height.
6. The Tower belfry looks too wide relative to the shaft and the setback at the clocks is shallow. The published overall height holds.
7. The broad pale wall over Main’s entrance hides much of the red roof profile seen above Littlefield.
8. The two Gates Dell wings merge visually. The real projecting eaves and gap between wings split the roofline more clearly.
9. Both malls expose much more wall and sky than in the photos. Narrow, short crowns make nearby halls look taller. Lowering the buildings alone would distort their scale.
10. Distant roof silhouettes give way to open ground at the edge of the export. The aerial reference shows city blocks continuing to the horizon.

Build and Chromium captures passed without page, console or request errors. The differences in upper-floor footprints and remaining estimates warrant the optional metadata-only lidar check.

## Step 5 · Check 3DEP coverage for campus buildings and grounds

The [feasibility report](docs/lidar-feasibility.md) identifies the [public Central Texas EPT project](https://usgs-lidar-public.s3.us-west-2.amazonaws.com/USGS_LPC_TX_Central_B1_2017_LAS_2019/ept.json) and sizes ten campus study areas. The full campus window intersects 564 objects totaling **144,697,570 compressed bytes**. All ten areas have full level 11 tile presence. The broader box has 395 of 399 cells at that depth. Only `usgs-lidar-public.s3.us-west-2.amazonaws.com` is needed for the EPT data. Both the regional and global endpoints responded.

The first campus priority is PMA’s split roof elevation and nearby ground (4.47 MB). McCombs, GSB and UTC together would take 8.26 MB. The [USGS survey](docs/lidar-feasibility.md#access-and-survey-vintage) dates to 2017. Construction and later changes must be checked before adopting measurements. Individual roof returns remain untested.

The [metadata tool](tools/lidar-coverage.py) used only indexes, object listings and headers. No point tiles downloaded. A temporary Python LAZ codec round-tripped 8,192 synthetic records. Production build and Chromium passed without console, script or request errors. Vite still warns about large chunks. Round C1 is complete. This step changed no game models, apartment details or runtime dependencies.

# Student dialogue · Variety and timing

## Step 1 · Keep triggered lines out of the ambient pool

Wearing an item, remaining on a ride or walking past another student at night used to re-enter triggered lines in every draw. The new [selector](src/game/chatter.js) keeps separate pools. It handles Q, movement transitions, Tower lighting transitions, equipment changes and completed missions as events. The saved wardrobe is silent on load.

The build passed. Chromium entered with both the confetti trail and horn wraps equipped, got an ambient line and exercised bike pickup, sustained riding, mission completion and Q without console, page or HTTP errors. Next are per-change odds and cooldowns.

## Step 2 · Limit wardrobe reactions

A committed change in the wardrobe or journal gives nearby students one 10% draw each. A winner can describe a newly equipped item. Saving an unchanged outfit, taking an item off, previewing clothes and loading a save do not reannounce retained gear. The cooldown lasts 60 seconds across outfits and 180 seconds for each item. The last outfit comment cannot repeat consecutively.

The build passed. [Selector tests](tools/test-chatter.mjs) accepted 100 of 1,000 evenly spaced draws and checked both cooldown boundaries. Chromium tested unchanged gear, adding sunglasses and immediately changing accessories without console, page or HTTP errors. Next are per-student ambient lines.

## Step 3 · Give each student a rotation

Students draw three different eligible lines on first spawn. Place, time and exact Spirit tier matches multiply the odds by 3, 2 and 1.5. Other matches use weight 1. Ambient lines rotate on return. All speech shares a 90-second per-student cooldown, stored with the voice across distance culling and era visits. Idling nearby no longer rotates the bubble every nine seconds.

The supplied 1969 professor had one ambient line. [Two new original lines](src/data/professor-1969.json) draw on [UT News’ history of the Main and Undergraduate Libraries](https://news.utexas.edu/2026/06/15/the-librarys-heyday-1933-1977/), which describes request tubes, the book elevator and open stacks. The supplied JSON files are unchanged. There are now 166 default lines and one additional review-only line.

Build, content and weighted selection checks passed. Chromium tested the assigned lines, idle time and a trip away and back with no console, script or HTTP errors. Next is global repetition control.

## Step 4 · Remember recent speech and limit nearby speakers

The shared history records the last 40 utterances across student routes and era switches. Students prefer unused lines in their current rotation. If every option has appeared, the least recent eligible one wins. That fallback matters because 1883 has 13 ambient lines and 1969 has 15. Each utterance occupies an eight-second slot. Two within 30 meters block further starts in that area until a slot expires.

The build and selection checks passed, including the 40-entry limit, exact radius and time boundaries, and small-pool fallback. Chromium approached a cluster of walkers and checked that the history survived reloading the student routes. No console, page or HTTP errors appeared. Next is strict archetype matching for reactions.

## Step 5 · Keep the speaker’s archetype

The first ambient draw establishes the student’s role. The two remaining lines and role-specific event replies must match it. Only triggered lines may use the wildcard `any`, and the student retains the same title in the prompt, conversation and journal. If a specific reaction has no compatible speaker, students keep their own roles.

The build and selector tests passed. Chromium checked the speaker title and chat text, then exercised Q and journal entries in Today, 1969 and 1883 with no console, page or HTTP errors. Next is an opt-in dialogue overlay.

## Step 6 · Inspect the last ten lines

Open `?debugdialogue=1` for a collapsible speech log, also available in a production build. Newest is first. Each row shows ID, speaker archetype, era and either the event or the ambient rotation slot, weight, matching conditions and recent-history fallback. There is no extra panel without the flag.

The build passed. A Chromium walk through a group of students produced more than ten lines, including Q responses. The latest ten UI rows matched the selection log in order, with IDs, archetypes and reasons. No console, page or HTTP errors appeared. Next is the multi-era encounter simulation.

## Step 7 · Simulate encounters at nine sites

**All seven dialogue steps are complete.** Run `npm run test:dialogue` from the repo root. The [seeded simulation](tools/test-dialogue.mjs) uses the game’s site distances, line weights, student voices, cooldowns and shared history. It revisits groups of 12 students and varies the hour and Spirit tier at spawn.

| Encounters | Distinct ambient IDs | Most frequent line | Share | Event lines chosen as ambient |
| --- | ---: | --- | ---: | ---: |
| 300 total, 100 per era | 92 | `s83-tuition` · 11 | 3.67% | 0 |
| 900 total, 300 per era | 93 | `s83-equal` · 33 | 3.67% | 0 |

Both runs passed the requirements of at least 40 distinct lines, at most 5% for any single ID and zero triggered lines in ambient speech. The 300-encounter run used 13 distinct IDs in 1883, 15 in 1969 and 64 in Today. The thresholds apply to each combined run. An individual historical era has fewer than 40 available ambient lines. Timing and placement are simulated, so a particular playthrough can differ.

The final build passed with Vite’s existing bundle-size warning. A separate Chromium check started with horn wraps and confetti equipped, then observed ambient speech near Old Main, the Battle Oaks and the College Hill approach in 1883, the Tower, Memorial Stadium and LBJ construction site in 1969, and PCL, Main Mall and Gregory Gym today. No outfit reactions leaked into the walk. No console, script or HTTP errors appeared.

# Content pack · Facts and student conversations

Integrated [facts.json](src/data/facts.json) and [npc-lines.json](src/data/npc-lines.json) byte for byte. The [loader](src/data/content.js) applies the pack’s verification flags and strips editorial notes. The default pool contains 48 facts and 164 lines. Adding `?unverified=1` makes `old-main-razed`, `jester-big` and `s69-jester` available in their allowed eras. This is a display filter. The static game ships all 50 facts and 165 lines.

- The start screen, discovery cards, history sidebar and journal use the pack. Players can browse cards for a site, reveal the truth behind a myth, follow an activity prompt and inspect [sources](HISTORY_SOURCES.md). Existing timelines and short building records remain available. The Drag and the malls have their own cards. The whitewashed fence, 1882 stone and blond squirrel are stylized in-game landmarks with approximate positions.
- Students respond to place, time, Spirit tier, clothing, rides, gallops, the Tower lights, Q and six mission completions. The wardrobe name tag supplies `{playerName}`. The first chat with a line earns the existing 4 Spirit. Its first selected reply adds the exact 0, 1 or 2 Spirit from the pack. Overheard stores the chosen reply and reopens eligible cards. Earlier conversations retain their Spirit credit. Retired or hidden lines stay out of the journal.
- Q is a wave in 1883. The two confused reactions are available. The shared `rd-gallop1` line would name Bevo before the mascot existed, so the loader excludes it in 1883. In 1969, `ob-party` and `s69-bevo` can play, but their link to the Today-only `bevo-handlers` card stays hidden. The library is still in the Tower, LBJ is under construction, PCL is a future site and the pterosaur cards wait until Today. Extra short student paths bring location-based dialogue to entrances outside the 1969 path network.
- The 1969 gate, map, travel list and history panel say **Memorial Stadium**. [UT’s 1969 retrospective](https://news.utexas.edu/2015/11/03/my-all-american-campus-ut-in-1969/) uses that name in a period caption and also uses the longer name elsewhere. This change makes no claim about the exact legal date of a rename. [UT’s campus plan retrospective](https://news.utexas.edu/2026/02/24/and-just-like-that-its-30-years-later-did-we-follow-the-campus-master-plan/) describes Speedway’s conversion to a pedestrian mall.

The game relies on the pack’s research flags. The bell schedules are labeled as 2018 archive material, and the restoration card is labeled as a UT News archive item. No real-world calendar or live restoration status is implied. The optional season hints have no effect because the game has no seasons.

**Checks.** Both files match the uploads. `npm run build` passed with Vite’s bundle-size warning. `node tools/test-content.mjs` checked all 50 facts against the era catalogs, all 165 lines, 23 triggers and both verification modes. `python3 tools/test-content.py` exercised the interface in Chromium, including all 43 choices across 21 follow-ups, repeat rewards, journal links, period reactions and a saved review conversation after removing the flag. No console, script or HTTP errors appeared.

The updated Round B checks for steps 5 and 6 also passed. The card navigation check caught a click that opened the history sidebar after changing slides. The discovery handler now checks the original click path. The check browses to the Tower lighting card and opens its mission directly.

# Round B · Campus Spirit

**Round B checkpoint · Step 7 of 7.** Campus Spirit is complete. [Browse the gallery](screenshots/round-b) or [see how to play](README.md).

## Step 1 · Make Campus Spirit change the mall

Spirit counts existing saves. Each new discovery or 50 m cheer zone adds 2, a star adds 3, a new conversation adds 4, a first stamp adds 6 and a medal at a new mission adds 20. The journal opens to Traditions restored and links to the mall. Five stars unlock Sunset. The crowd, pennants, improvised picnic in 1883, band, synthetic chant and fireworks are game celebrations. The band plays an original sequence. [UT’s account of the band on the mall](https://news.utexas.edu/2026/11/22/texas-hexes/) informed the scene. Q uses the [hand sign](https://news.utexas.edu/2014/10/09/district-judge-harley-clark-man-behind-hook-em-horns-sign-dies-at-78/) as a player emote across time.

Build and Chromium passed without console, script or HTTP errors. Tested Q, a discovery, journal tabs, reset and the four tier transitions with seeded balances. Student conversations follow in Step 5.

## Step 2 · Restore six traditions and keep two ride dashes

The [mission data](src/data/missions.js) links to UT’s historical sketch, Tower history and lighting policy, red candle rally, hand sign, Gone to Texas and Gates Dell reporting. Research used UT News search and the allowed first-party sites. The puzzles, dangers and rewards are fictional. Today and 1969 share the Tower puzzle. Finishing it or attaining tier four unlocks the plaza controls. A simulated class of ’29 display follows the 2025 event. Q recruits a candle procession and recalls scattered orientation groups. Opening Day uses three type-setting choices. Late for Class adds a signal, jump and crowd penalties. Time Courier carries a letter across eras with timed postmarks. New mission limits range from 90 to 120 seconds. Existing ride medals remain valid. Retired race times are archived locally with their Spirit credit.

Build and Chromium passed with no console, HTTP or script errors. Scripted checks solved the puzzle, cleared both crowd missions, Late for Class and the time delivery, and exercised the printing choices and timeout. The route tool checked full-size clearance on the new routes. Timing, following and shortcuts still need human playtesting.

## Step 3 · Add four games with escalating difficulty

Memorial Stadium has random defensive gaps and a hurdle cooldown. Gregory requires a separate aim and release for three baskets. At the pond, steer three red-eared sliders past drifting logs. At Bass Concert Hall, conduct an original accelerating rhythm exercise. The [venue and wildlife references](src/data/activities.js) include UT reporting on Gregory basketball, DKR, pond life and the Longhorn Band. The rescue and concert are imagined activities. The first win earns Spirit and a gear entitlement. Winning at the pond also brings the 3D turtles to the surface.

The production build and Chromium test passed without console, script or HTTP errors. Exercised the controls in all four games and a shootout replay. Difficulty and audio balance need human feedback.

## Step 4 · Dress Bevo in earned and free gear

Customize Bevo opens from the title and pause menus. A second small 3D scene shows the same animated rig, patterns, saddle lettering, horn fittings, accessories and name tag. The crest on the blanket has been replaced by original fabric patterns. Galloping on foot can leave confetti or sparks. Gear earned in the missions and skill games now appears in the locker. Randomize chooses available options. Wear it saves on this device. The eight-character filter catches common profanity and several substitutions. It is a local filter and can miss creative spellings.

Build and Chromium passed with no script, console or HTTP errors. Tested both entry points, randomize, letter filtering, storage, the class cap lock and photo mode with the new outfit.

## Step 5 · Meet students on the paths in each era

Walkers follow segments of the current campus path data, including the reconstructed 1883 tracks. Low, Medium and High admit 12, 24 and 38 nearby walkers respectively, with one speaking bubble at a time. Press E or click a bubble, choose a reply and keep the exchange in Overheard. Q gets waves and attracts extra walkers to both crowd missions. The six mission students remain available on every quality level.

The [60 original seed lines](src/data/npc-lines.json) use five voices, places, time, era, outfit and Spirit conditions. They are fictional, so verified is false. The first matching voice topic selects a speaker. Place keys match history IDs or displayed names. A string followUp supplies the second line. The production build and Chromium passed without console, HTTP or script errors. Exercised chats and waves in each era, both choices and three saved entries. Walkers patrol local stretches and can turn around abruptly.

## Step 6 · Turn campus stories into playable fact cards

[32 sourced cards](src/data/facts.json) use verified accounts and the earlier Three Moments citations. Find out what happened to four tons of spinach, why a book you could fetch yourself was a big change, or how office lights became pixels. Actions offer a relevant mission, emote, photograph or landmark game. Read more opens the existing historical panel. The title screen rotates through eleven cards. Sites without a selected story keep their shorter description and reading link.

The production build and Chromium passed with no console, HTTP or script errors. Exercised the title rotation, two different Tower cards on successive visits, the full reading panel and the linked mission briefing.

## Step 7 · Review Campus Spirit

[Browse the 35 captures](screenshots/round-b) or open [the viewer](screenshots/round-b/index.html) in the extracted project. The title screen and README identify this as an independent fan project. The game icon, midfield and promenade banners now carry the time machine’s hourglass. The artwork and music in this round are original.

**What felt fun.** The Tower is the clearest payoff. A few clicks in a switchboard change the skyline, and you can come back later to run the lights yourself. Hex Rally makes walking a choice when the wind picks up. Trying to lead a group without scattering everyone makes the familiar route up the hill feel different. The fastest joke is equipping glasses, typing a name and looking back at Bevo in photo mode.

**What still feels dull.** Opening Day can turn into a memory test once you know the answers. Time Courier has long stretches of travel between postmarks. Repeated wins have fewer surprises after the first reward. Several smaller activities still share the earlier timing or memory games. The walkers reverse at the ends of short paths and followers can bunch together. The crowd sounds are synthesized. Dialogue and gear filters are intentionally simple.

**Changes during review.** A flag filled the chase camera by the Tower. Its pole now lowers at close range. The first candle capture showed six recruits but still asked for the first pair. A successful call now counts across the full recruitment radius. Unused offices darken during number displays. An eight-second view shows the whole Tower, with movement returning the camera to Bevo. The player stays at the plaza.

**Test scope.** The production build passed with Vite’s chunk-size advisory. The full Chromium pass and the updated views completed without console, script or HTTP errors. Both gallery versions loaded all 35 images and passed the arrow key check. `node tools/test-contests.mjs` cleared all four games by reading the painted cues. The gallery uses scripted movement, selected outfits and seeded Spirit to show later tiers. Counts vary between captures. These are desktop Chromium views using software WebGL. They cannot establish frame rates on laptops, touchscreen usability, human medal times or how well the audio mix works in a crowd.

### Ten next improvements

1. Test mission routes with first-time players and tune medals around their runs.
2. Add a handoff animation and an object that visibly ages in Time Courier.
3. Give Opening Day a printing press with movable type and several invitation layouts.
4. Let walkers choose connected paths at intersections and steer around one another.
5. Let scattered students signal from off-screen so recovery takes less guesswork.
6. Give each of the five student voices a short conversation that continues on a later visit.
7. Add a second set of starting formations and a practice option to the rhythm game.
8. Replace more of the smaller timing games with location-specific challenges.
9. Add independent volume controls and visual cues for off-screen music and cheers.
10. Test the wardrobe, dialogue and mission HUD on touchscreens and narrow laptops.

# Round A · A campus adventure

**Round A checkpoint · Step 10 of 10.** Round A is complete. [Open the gallery](screenshots/round-a) or see [how to play](README.md).

## Step 1 · Discover places as you explore

Walking near a footprint unlocks its era-specific entry, a hands-free eight-second card and a toast. The counter also shows all eras together. The available stops follow the historical map, with 2 in 1883, 41 in 1969 and 373 today. Missing years remain omitted. E or clicking the card opens the sidebar. [Story leads and citations](HISTORY_SOURCES.md) come from the original sourced events. The note about 1966 was checked against [UT’s Tower history](https://tower.utexas.edu/history/) and appears only in Read more.

Production build and the Step 1 Chromium check passed with no console, HTTP or script errors. It exercised a Tower discovery, E, Read more, dismissal and automatic fade.

## Step 2 · Ride a scooter or bike across campus

Choose Walk, Scooter or Bike with 1/2/3, Tab or the mode bar. Era shortcuts moved to Shift+1/2/3 and the era buttons still work. Shift spends boost or stamina, Space hops on a bike, and approaches and steep grades cap speed. E borrows a ride near a scooter or rack. Racks act as shared pickup points and stay visible. The 1969 bikes are fictional gameplay props.

Production build and Chromium passed without errors. The exercise covered acceleration, energy drain, cycling modes, borrowing a bike and both historical restrictions.

## Step 3 · Race eight routes and deliver across eras

Gold flags on the map and in the world start missions. Mint flags mark checkpoints. The HUD shows progress, the next objective, elapsed time and the medal still in reach. Retry restores the starting era and mode. Choosing another destination ends the run. Old Main Errand, Made in the Shade and Time Courier start in 1883. 1969 Courier, Reel Rush and Postcard from ’69 start in 1969. Late for Class and Speedway Dash start today. The two deliveries require an era change after pickup.

The production build and Chromium passed without errors, including a medal, retry, timeout and a cross-era delivery. `node tools/test-routes.mjs` sampled all eight routes every 25 cm with clearance for 2× Bevo. These are automated route checks. Medal times still need human playtesting.

## Step 4 · Hide sixty stars across three campuses

Collect the spinning orange stars for a sparkle burst and a short synthesized chord. There are 12 exclusive to 1883, 16 to 1969 and 24 to Today. Eight shared stars count once even when revisiting another era. At 30 stars, translucent circles on the map hint at the remaining ones. Sound uses the first keyboard or pointer gesture to enable browser audio.

Production build and Chromium pickup, counter and hint-unlock checks passed without errors. `node tools/test-stars.mjs` checked dry paths from spawn at 2× size, caught one enclosed location and passed after moving it.

## Step 5 · Play at campus landmarks

Mint diamonds mark activities. Press E at one to visit the Tower lookout, bring turtles to the surface, conduct fountain jets, dodge a defensive line or shoot a free throw. Other sites have themed timing and memory challenges. These are invented games, with no claims about campus traditions. Playing a scene or winning a challenge earns a stamp. Active missions take priority over activities.

Production build and Step 5 Chromium check passed without errors. The check entered the lookout, turned and left, triggered both water scenes and exercised the sports, timing and memory controls.

## Step 6 · Choose campus map layers

The map has switches for Missions, Landmarks, Place names, Future sites and Collectible hints. Future sites can appear beside current destinations in historical eras. Hints unlock at 30 stars. Search remains available even with names hidden. A selected landmark can pin its activity directly. Future previews cannot start travel.

Production build and Step 6 Chromium checks passed without script, HTTP or console errors. The check exercised all five toggles, disabled and unlocked hints, the activity pin, search with labels hidden, travel availability and a future preview.

## Step 7 · Record discoveries, medals and rewards in the Campus Journal

J opens five progress sections plus Rewards. Discoveries unlock fact cards in their own era. Places, stars, medals, stamps, eras and awards each contribute one point per item to the overall percentage. The 25 achievements unlock Bluebonnet, Live oak and Texas gold blankets at 3, 8 and 15 awards. Players can equip them from Rewards. A suggested nearby goal shows a direction and distance until a mission takes over guidance.

The journal saves locally in this browser. Reset requires confirmation and keeps graphics settings. The current era counts again immediately after reset. The production build and Chromium journal test passed without errors, including opening a sourced card from the journal, navigating all sections, equipping a reward, reading the saved choice and resetting it.

## Step 8 · Frame, save and compare campus photographs

P opens an orbit camera with a paused clock and hidden gameplay HUD. Drag, scroll, or use the arrows. The starting filter follows the era. Save PNG renders the scene and adds a small era and place caption. The latest shot is held in memory. Change eras within nine metres to see an eight-second overlay. Movement or the dismiss button clears it. If the old camera position is inside a building, the chase view remains in use and alignment may differ.

Production build passed. Chromium checked orbit, filters, a real PNG download and a same-location overlay in 1883 without console, script or HTTP errors.

## Step 9 · Welcome explorers with live rides and a quick tour

The landing screen uses the real South Mall and a live Bevo model. Choose a starting ride, preview the controls, read rotating sourced facts and press Play. Quick tour visits Old Main, the 1969 stadium and modern Speedway. It offers three short tips and can be left at any stop. A separate one-time map hint appears on an ordinary first start. Development captures using ?debug can opt in to the intro with &welcome.

Production build and Chromium passed with no console, script or HTTP errors. The test selected a ride, opened controls, cycled facts, started the game with the chosen ride and toggled photo mode from the keyboard.

## Step 10 · Review the adventure and fix playtest issues

[Browse all 35 captures](screenshots/round-a) or open [the viewer](screenshots/round-a/index.html) in the extracted project. The set includes the live introduction, quick tour, passive discovery, reading, ride controls, a complete race, collectible hints, six types of activity, journal sections, cosmetics, a saved PNG and the comparison overlay.

**What changed in review.** The Old Main tour stop was so close to the courier flag that pressing E started the wrong activity. The start flag now sits farther west. The introduction gives Bevo more room, the handlebars clear his eyes and stars keep their face visible. A nearby activity diamond moves out of the way when the player stands on its ring. The journal records even short visits, the next goal responds to a warp or teleport immediately and distant discovery cards clear. Hints now have an outlined question mark.

**What I exercised.** The final production build passed with Vite’s large-chunk warning. Chromium completed the gallery run and targeted corrections without console, HTTP or script errors. The two gallery versions loaded all images and passed keyboard navigation checks. The managed browser blocks local file navigation, so the project viewer ran on localhost and the single-file copy loaded directly as HTML in Chromium. Step 10 used scripted movement for Speedway Dash, which earned gold. The capture script also moved directly to sites and stars to illustrate later rewards. Counts vary between sessions. The other missions have route checks, with human difficulty testing still outstanding.

**What still looks off.** Future-site labels can overlap the current landmark or Bevo. Turn the camera at the stadium to see this with Bellmont Hall. Nearby pickups can crowd the screen with simultaneous notices. Most of the smaller activities share two game mechanics. The campus and all ride speeds are game interpretations. The review used desktop Chromium with software WebGL and does not establish performance on player hardware.

### Top ten next improvements

1. Playtest every bronze, silver and gold threshold with first-time players on different laptops.
2. Add route cues around corners and a recovery option when a rider overshoots a gate.
3. Make the historical transition clearer with a handoff animation for the letter or postcard.
4. Let players switch to a quieter HUD, with grouped toasts and fewer competing labels.
5. Refine Bevo’s leg positions, pedals, riding posture and wheel contact on stairs.
6. Give more landmarks bespoke interactions beyond the timing and pattern games.
7. Expand touchscreen controls for jumps, sprinting, photo zoom and small landscape screens.
8. Add more verified short building stories where the current cards only have directory or map facts.
9. Offer save export and import, with independent slots for a shared computer.
10. Measure initial loading time, memory and frame pacing on integrated GPUs, then split or defer the most expensive assets.

# Phase 3 · Visibility, history and controls

**Phase 3 checkpoint · Step 4 of 4.** The visibility, history and controls round is complete. [View the ten screenshots](screenshots/phase3) and [browse the historical sources](HISTORY_SOURCES.md).

## Step 1 · Landmark sightlines

The [five views](screenshots/corridors) use ordinary leaf rendering at Medium. The Tower is visible from the Union, though FAC still hides part of the base. The Main Mall, Speedway, Gregory entrance and EER trusses read clearly. The same corridor tests cover every authored entrance, including the buildings identified by campus code. The cone widens to 20 m at 60 m. Trees at the edges keep their mapped positions where a narrower crown fits. All three Battle Oaks stay live oaks in all eras.

The pause menu saves foliage density separately from graphics quality. Medium keeps 1,468 of 2,056 supplemental trees in Today, a 28.6% reduction. Low and High change that subset. The graphics preset still controls draw distance and detail. Trunk collision uses the selected set. The foliage shader clears the near field, thins leaf clusters around the sightline and leaves the separate shadow pass intact. A branch very close to Bevo can still show a cut edge.

Production build and Chromium setting changes passed without console errors. `node tools/test-foliage.mjs` checked corridors, protected oaks and Medium density in each era.

## Step 2 · Three Moments in History

[The source index](HISTORY_SOURCES.md) links every timeline entry, preview and short card to its evidence. There are 38 distinct three-moment histories, including UT, Old Main, all authored looks, the Battle Oaks and the Capitol. The 335 additional named buildings have short map cards. Of those, 111 also have a matched UT directory record. Years from that directory are labeled **UT record** when an opening date is unclear. The cards use original wording and load locally.

Click an orange **i** within 120 m, press **E** near an entrance or use the map. The right-hand panel pauses play and releases the camera. Closing it returns to the previous view. The map separates future sites from current destinations. The 1969 stadium entry covers the first artificial turf season. The general UT story is in the top bar.

The production build and Chromium checks passed with no console, script or HTTP errors. The checks covered mouse and keyboard access, outside click, returning to the map, history during all three eras, a future site without travel actions, a short card at Roberts Hall and the Capitol. `node tools/history-sources.mjs` checked landmark coverage and links in the data.

## Step 3 · Bevo size and Help

**Esc → Bevo size** gives 1×, 1.5× and 2×. Each new page starts at 1×. The model, hoof contacts, shadow, dust origins, collision radius, foliage clearance and chase distance scale together. If growing would intersect a wall, the player moves to the nearest clear ground. Fast travel and changing eras keep the chosen size.

**H** or **Help** opens the keyboard controls, including era keys, fast travel and history. Press **H** again or **Esc** to return. Map search accepts a typed H.

The production build passed. `python3 tools/test-controls.py` checked Help, all three sizes, camera distance, clearance when growing next to a wall, fast travel to Gregory and a change to 1969 at 2×. Chromium reported no console, script or HTTP errors.

## Step 4 · Review

The [gallery](screenshots/phase3) includes the Union facing the Tower, Speedway, Main Mall, the EER lawn and Gregory Gym. The five live panels show Old Main in 1883, Texas Memorial Stadium in 1969, the Main Building today, Gregory’s future site in 1883 and the top-bar UT story at night.

**Before and after.** Branches used to cover the central approaches. The Main Mall now frames the clock and portico, the EER trusses and Gregory arches are visible from the lawn and walk, and Speedway has an open center with shade on the edges. In the first panel captures the era selector covered the top of the Tower and the drawer cut off the controls bar. Reading a story now hides those controls and centers the paused scene beside the panel on wide screens. The Gregory preview looks forward to opening day. Future-site signs use the same date labels as their stories.

**Still visible.** From the Union, the Flawn Academic Center hides some of the Tower base. The South Mall statue can line up with the Main Building entrance. Foliage thinning can leave a hard edge when a branch is very close to Bevo. The 1969 stadium view also shows the neighboring Bellmont Hall future-site sign. The 1883 meadow is sparse and the future footprint is faint against the grass.

**Evidence and open questions.** The [source index](HISTORY_SOURCES.md) lists the supporting links, including those for alternate era text. A year in UT Direct’s “UT Building Since” field does not establish when the building first welcomed students. The following distinctions affect the cards.

| Site | What the sources establish and what remains uncertain |
| --- | --- |
| Old Main | The 1883 ceremony took place during construction. The west wing was ready in January 1884. The center followed in 1889 and the east wing in 1899. There is no single date for all three. |
| Battle Hall and Perry-Castañeda Library | Battle opened in 1911 and completion is recorded in 1912. The Handbook gives 1974 for PCL construction. UT records and the collection move support opening in 1977. Both tags say **Opened**. |
| Welch, Painter, Parlin and Homer Rainey | The **UT record** dates are 1930, 1933, 1955 and 1941 respectively. I could not establish exact completion years for these cards. Earlier game dates include 1931 for Welch and 1942 for Rainey. Parlin’s 1968 naming is a separate event. |
| Physics, Math & Astronomy | UT Direct and Wikidata give 1972. The Commons category gives 1974 for the high-rise. The card uses **UT record 1972**. |
| Sid Richardson Hall and Blanton | Richardson’s inventory and construction evidence point to 1970. The Barker collections moved in 1971. Blanton’s 2006 record applies to the gallery building. Neither directory entry establishes an exact completion date. |
| Batts, Benedict and Mezes | UT inventory dates precede the 1953 dedications. Accounts differ on construction years, including 1952 for Benedict. The cards use **Dedicated 1953**. |
| Main Building, Sutton, Gearing, Flawn, Calhoun, Gates Dell, the Student Activity Center and Bass | Earlier records can refer to inventory, groundbreaking or a complex. The stories use the documented campus milestones of 1937, 1918, 1933, 1963, 1968, 2013, 2011 and 1981 respectively. Exact construction finish dates are not separately established. |
| Littlefield Home and the Texas Memorial Museum | The marker and UT directory support 1894 for the home over the earlier game’s 1893. The museum shell predates the 1939 public opening. |
| Battle Oaks | The exact germination years are unknown. The story omits a build date and precise tree ages. |
| [All 335 short cards](HISTORY_SOURCES.md#short-building-cards) | The linked table names every building and its date evidence. 111 have UT inventory dates. The other 224 use map facts only. Cambridge Tower (1965) and Hilton Garden Inn (2021) have OSM start years. I could not independently establish building histories or opening dates for this set. |

The production build passed with Vite’s large-chunk warning. The two Chromium captures completed without console, script or HTTP errors. The panel capture also checked the pause state, story titles, three-entry timelines and the single future-site teaser.

# Landmarks and eras

**Step 5 of 5.** The landmark and era round is complete.

## Step 1 · EER stippling

Reproduced the dots on the west court glazing and across scenery seen through a tree. The blinds and reflections depended on a floating-point seed and tile number interpolated across a triangle. The seed is now constant per face. Removed the screen-space noise used to hide obstructing branches. A world-space cutout clears the line of sight from Bevo to the camera. Leaves still cast alpha-tested shadows and PCF soft filtering stays on. The cut can be visible on a branch close to the camera.

Compared [before](screenshots/shadows/before.jpg) and [after](screenshots/shadows/after.jpg) near the west door and checked [the shaded lawn](screenshots/shadows/lawn.jpg) and south entrance.

Build and Chromium console check passed. Next is the Commons photo inventory for twelve buildings and Old Main.

## Step 2 · Reference photographs

Saved [37 Commons reference files](reference/photos) with a source page, author or uploader and license for every image in the corresponding sources.md. They are separate from Vite's entry graph and public directory. No reference files appear in dist. No personal photographs were attached for this round.

The [Gearing](reference/photos/gea) roof and [Student Activity Center](reference/photos/sac) are visible in tower panoramas. SAC has no usable street-level close-up, so only its visible massing and roof can be matched. [FAC](reference/photos/fac) has one good exterior at night and one approach view. For [Old Main](reference/photos/old-main) the 1903 photograph and two public-domain postcards show the later completed Gothic building. The 1883 model needs to distinguish this from the west wing that actually stood under construction.

Build and Chromium console check passed. Next is the twelve-building comparison, starting at EER.

## Step 3 · Landmark elevations and entrances

[Twelve studies and five observations per building](screenshots/landmarks/README.md) follow the requested order. Reproduce with `python3 tools/views.py landmarks/after` on port 5173. Both sides use the same camera without instanced foliage so the buildings remain visible. Tree wells and contact shading remain in the studies. The street views approximate the photo directions, with a wider lens at some sites. No reference photograph is a texture.

Built a shared instanced trim system with a generated normal map and distance culling. The second iteration corrected rotated steel and roof trim, glazing response and door panels. The clearest changes are the recessed EER trusses, Gearing court, Union entrance tower and Gregory gable. Some walls still have flat color, the FAC base is darker than the photo and SAC relies on distant evidence. Five public stairways now use the same model for hoof support and landing selection. Ran Low, Medium and High in the production build. All twelve views rendered without console or request failures.

Build and Chromium console check passed. Next are data-driven eras, transitions and period-specific navigation.

## Step 4 · The Founding, Mid-Century and Today

The new [era filter](src/data/eras.js) applies [sourced dates](src/data/dates.js) to the same campus export used by the map, collision, minimap and fast travel. An exact OSM start_date takes precedence. Buildings with unknown dates appear only in Today. Demolished buildings drop out after their last year, including the Erwin Center. Near future sites, faint outlines and up to two labels show names and dates. The next two years of openings are construction sites.

- **1883** uses the measured hill without modern grades. The west wing of Old Main opened in January 1884, so its Gothic windows, brickwork, slate roof and timber scaffolding represent work in progress. The central tower and eastern wing in the [later photos](reference/photos/old-main) came after 1883. Three dirt tracks, fence runs, gas lamps and the distribution of meadow grass are illustrative. The Battle Oaks use approximate locations. No modern streets are backdated to the founding.
- **1969** includes Jester and the limestone core, with cranes at the LBJ Library, Sid Richardson and Burdine. A low, open-ended Texas Memorial Stadium replaces today's decks and end zones. The [historic stadium postcard](https://commons.wikimedia.org/wiki/File:The_University_of_Texas_Memorial_Stadium,_Austin,_Texas_(30265720570).jpg) informs the horseshoe shape. The seating and street network are approximations. Speedway has two lanes and moving instanced sedans. The cars are visual only.
- **Today** retains pedestrian Speedway and DKR. The Tower glows burnt orange after dark in both Tower eras. In 1883, lanterns illuminate the approach to Old Main.

The buttons and **1 / 2 / 3** trigger a roughly two-second ripple, spinning year and moving, fading building groups. First visits build and cache the destination before the animation. Reduced motion shortens the transition. Bevo retains position and heading, follows the changed ground level, and moves to nearby open ground if the new era puts a building around him. Travel selections and waypoints reset.

The production [browser test](tools/test-eras.py) visited Today → 1883 → 1969 → Today → 1969. It exercised the era buttons and keys, fast travel, night toggle, map search, teleportation and the absence of future destinations. Separate checks covered OSM date precedence, a blocked destination and stable coordinates on the South Mall.

Build and Chromium console check passed. Next is the fixed-camera review across the three eras and twelve landmark pairs.

## Step 5 · Visual review

Open the [offline review](screenshots/eras/index.html) from a local copy, or browse [1883](screenshots/eras/1883), [1969](screenshots/eras/1969), [Today](screenshots/eras/today) and [the twelve landmark pairs](screenshots/landmarks/README.md). The viewer includes all 43 game images. The four standard views keep the same horizontal camera and target in each era. Height follows the ground. The overhead comparison extends the draw distance. Seven extra views cover the west wing, gas lamps, stadium bowls, LBJ site and Tower at night. The landmark divider uses the original Step 3 pairs with foliage hidden in both images.

**What reads well.** Speedway gives the strongest sense of elapsed time. Looking north from one spot shows a meadow, a double yellow line with sedans, then brick and shade trees. Old Main’s pointed entrance, slate roof and scaffolding make the west wing recognizable against the sky. From above the south end zone, the running track and open end of the 1969 bowl make the later expansion easy to see. The EER trusses, Union tower and Gearing entrance change the buildings’ silhouettes and shadow lines. The South Mall stays recognizable between the two Tower eras.

**What still looks artificial.** The early aerial views show repeating grass and evenly scattered crowns. The wheel tracks on the founding approach are too straight and clean. The 1969 view leaves conspicuous gaps beyond the core because we lack dates for much of the export. Some roads end in empty fields. The stadium is harder to read behind a tree from San Jacinto than from above. At street level the brick on Gregory and the dark glazing on PCL and FAC still look flat. SAC lacks a close reference. The paired studies also leave visible tree wells and contact shadows where foliage is hidden.

### Next ten improvements, in priority order

1. Source a 1969 campus plan and add dated, documented buildings missing around the mall, Jester and stadium, including demolished predecessors.
2. Trace historical street and path endpoints from period plans so the mid-century roads connect to real destinations.
3. Break up the grass tiling using slope, drainage and patches of exposed soil on the hill.
4. Use archival landscape views to place oak groves, clearings and denser growth along Waller Creek.
5. Vary the dirt-track edges and rut depths, especially at the junction in front of Old Main.
6. Check the 1883 construction state against west-wing elevations and early photographs before refining the scaffolding and roof.
7. Source a 1969 stadium seating plan and west elevation for the gates, track and stands facing San Jacinto.
8. Add relief, coursing and deeper window reveals to Gregory’s brick gable and PCL’s piers.
9. Obtain a street-level SAC reference and a daylight FAC entrance view before refining their ground floors.
10. Profile cold era changes, graphics memory and frame times on integrated laptop graphics before optimizing the cached scenes.

Reproduce the three-era set with `python3 tools/views.py eras` against Vite on port 5173. Append a view such as `1883/old-main` to capture only that image. Chromium reported no console, request or script errors for the game captures. All images decoded in both the repository viewer and the self-contained export. Checked the divider, era and landmark controls and narrow-screen layout. Software rendering here does not establish laptop frame rates. Vite still warns about the large application chunk.

Build and Chromium console check passed. The landmark and era round is complete. History panels, NPCs and sound remain for later phases.

# Playtest fixes

**Fix round · Step 6 of 6 complete.** All ten views are in [screenshots/fix-round](screenshots/fix-round).

## Fix 0 · Reference study

Sparse-cloned [Georgia Tech Simulator at fe01823](https://github.com/saahilshah178/georgiatech_simulator/tree/fe01823) under `reference/georgiatech_simulator`. This ignored directory sits outside the Vite entry graph. The MIT-licensed implementation informed these choices. No code, artwork or campus data was imported.

- `tools/build_campus.py` smooths street profiles and blends their widths into a centimetre elevation grid. `terrain.js` interpolates on the same triangle diagonal as the mesh. Use a shared elevation query, grade both road edges, and resample plazas around grade changes.
- `world/buildings.js` tracks ground along each wall. `facade/features.js` sizes stoops and steps from the floor height and adds porticos and setback volumes. Keep UT floors horizontal and expose a foundation against the downhill edge.
- `facade/spec.js` layers a type, stable variation and named overrides. Make per-wall articulation and tower tops independent from the shared window shader.
- `vegetation.js` tests planting against building and hardscape masks and supplies grates for mapped trees. `landmarks/furniture.js` reserves space before placement. Test entire planting beds and keep door approaches free.

Production build and Chromium console check passed. Next is real 3DEP elevation and grading.

## Fix 1 · Real terrain

Downloaded the [USGS 3DEP bare-earth DEM](https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer) for 30.274° to 30.2925° N, 97.7455° to 97.7265° W. The 380 × 370 GeoTIFF covers the exact rectangle at 4.81 × 5.54 m spacing. The **lowest elevation was 143.45 m and the highest was 186.31 m**. All 140,600 samples were valid. After a 3 × 3 binomial filter the range is 143.46–186.26 m. `tools/relief.py` checks the georeferencing and bakes centimetres into [the local heightmap](data/relief.json). No runtime elevation service is needed.

Replaced the synthetic grid. Ground, roads, buildings and Bevo use the same surface. Roads get a smoothed profile, cross grading and a second pass that eases sharp approaches to bridges and building pads. The 3DEP crest south of the Tower sits about 10.3 m above Littlefield. The South and West Mall flights, cheek walls, landings and intervening lawn follow these survey levels. Smaller plazas have flat landings. Exact stair counts, grading around venues and the extra creek cut are modeled. Outside the downloaded extent the ground extends the nearest edge. Vite flags the bundle size because of the embedded grid.

Production build and Chromium console check passed. Next is the building height audit, foundations, entrances and skyline.

## Fix 2 · Building bases, elevations and skyline

[The height audit](data/default-heights.csv) lists all 354 footprints without height or above-ground level tags, including IDs, net area, location, assigned metres and rationale. The converter uses building use, footprint size, stable variation and a few named exceptions. There are 91 distinct estimates. Tagged heights and special venue dimensions remain intact. These are modeling estimates, not a new building survey.

Raised floors now meet the upper side of each ordinary footprint. Foundation caps, courses, piers and vents articulate exposed lower storeys. Entry flights have landings, rails and smooth support under Bevo. Some steep sites have a lower street entrance. Flat roofs use an inset test for upper wings, screened mechanical rooms and stair cores. Varied brickwork and tower palettes, projecting balconies and caps distinguish the West Campus buildings. Inspected the FAC north walkway beside Hogg, the south entry and the view toward Guadalupe. The entrance nameplate sits beyond the projecting fins.

Production build and Chromium console check passed. Next is tree wells and hardscape clearance.

## Fix 3 · Planting and paving

Mapped trees keep their coordinates. Those touching paved surfaces now get slope-aligned soil pockets, slotted grates and limestone coping. Generated trees and shrubs use the same spatial index for mapped surfaces, sidewalk widths, building rings, entry and mall steps, door approaches, furniture and water. Hedges sit in edged beds with flower clusters. Additional planting avoids the view corridors around the Tower, Union, FAC and stadium.

Reviewed the West Mall tree wells and FAC walkway in Chromium. A placement audit on the map layers found no generated centers inside their exclusion margins. Canopies can still overhang a walk, and the underlying map may place a real trunk close to other features.

Production build and Chromium console check passed. Next is the 24-minute clock and time controls.

## Fix 4 · Clock and pause menu

Default daylight now advances one game hour per real minute of active play, independent of the physics time cap. Esc exposes a minute-resolution slider with a lighting preview. Paused freezes the sky clock while exploring. Slow takes 96 minutes per day and Fast takes four. The controls reference folds away to keep graphics settings accessible.

A simulated 60 seconds advanced 10 am to 11 am and 1,440 seconds completed a full day. Checked all four presets in the production UI, moved the slider to 6:52 am and verified that N switches immediately to 10 pm and back to 10 am even with a stopped clock.

Production build and Chromium console check passed. Next is fast travel from the map, pause menu and T.

## Fix 5 · Fast travel

Choose a landmark or search result on the M map to set a waypoint or teleport. Bare ground still sets a waypoint directly. T opens the same 21 destinations available on the pause menu. Arrivals favor clear ground facing the entrance, leave space for the camera and reset movement, jumping and navigation during a short fade.

The destination search found landing candidates for all named places. Tested the FAC waypoint, teleported to Perry-Castañeda Library from search and to DKR from the T menu, and checked the arrival view and location label.

Production build and Chromium console check passed. Next is the ten-view review and push.

## Fix 6 · Review and comparison

Compared the [seven previous views](screenshots/final) with [ten updated captures](screenshots/fix-round). Run `python3 tools/views.py fix-round` with Vite on port 5173 to reproduce them. The [comparison viewer](screenshots/index.html) opens on this pair of releases and keeps the earlier comparisons available.

- The clearest change is on Guadalupe. The Union used to meet the lawn with a narrow strip of stone. Its downhill face now exposes a vented foundation. The tree in the sidewalk has a stone well. [Looking west from the Union](screenshots/fix-round/09-union-guadalupe.jpg), the nearest tower has balconies and a different color and roofline from its neighbors. Its windows still repeat across several floors.
- [The FAC path](screenshots/fix-round/08-fac-walkway.jpg) has windows and a side door opposite Hogg, with planting beds along the wall and clear pavement. The Main Building entrance now has a broader level landing. The change in elevation is subtle from the starting lawn. [The wide view](screenshots/fix-round/10-terrain.jpg) shows the change in grade from the twin stairways at Littlefield Fountain up the long lawn toward the Tower. The Capitol base now fades with the haze beyond the ground draw distance.
- Speedway retains its paving and the Tower retains its night lighting. DKR's bowl is visible in the overview. The mapped oaks partly obscure its lettering from San Jacinto.

Chromium reported no console, request or script errors across the ten captures. Tested the viewer controls and all seven image pairs over localhost because the managed browser blocks direct file URLs. Software rendering verifies appearance here. Laptop performance remains unmeasured for this update. The new South Mall view draws about 470,000 triangles compared with 321,000 previously.

Production build and Chromium console check passed. All ten views are in [screenshots/fix-round](screenshots/fix-round).

# Visual quality pass

**Checkpoint 10 of 10.** Visual pass complete. The first follow-up is a hardware-accelerated laptop benchmark.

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

## Step 4 · Landmarks and reference evidence

The [Austin 3D Photogrammetry survey](https://github.com/seanhlewis/utimagery) uses UT drone photographs. Inspected three views of each reconstruction. On the Tower I matched the three narrow window strips, broad stone shoulders, gold clock beneath the shallow pediment, narrower belfry, stepped crown and low red wings. The roof reaches roughly 94 m. The four clock dials, colonnade, south inscription, column detailing, stair edges and orange uplight are modeled separately. The stadium survey shows silver terraces, a raked upper deck, TEXAS at the north and LONGHORNS at the south. The updated bowl includes physical risers, aisles, the west press structure and a gated Bellmont frontage. Seat counts and the current video board dimensions are estimates. The street view shows the outside of the bowl.

Direct photo searches for the remaining landmarks were restricted. Used the user's description, existing art and mapped outlines where verification failed. The Union has a projecting arched gallery, Battle projecting timber brackets, Gregory a raised clerestory and low hip (the roof section is conjectural), and PCL deep horizontal shading and an east apron. Littlefield uses a tapering prow, tiered pools, bronze figures, horses and moving spray. The unverified small details are stylized. Turtle Pond has pads and rocks with the existing turtles. LBJ gained a graded platform, projecting top and fountain. GDC, EER, Blanton and Moody gained glazing frames, a glass spine, arcade springing and timber soffit details respectively.

#### Stadium and east campus references

The supplied OpenStreetMap export provides the following dimensions and locations. Links point to the corresponding map features. The workspace refused connections to search engines, Wikimedia and university, athletics and museum websites, including on retry. I used available photos for visual reference only.

- [DKR](https://www.openstreetmap.org/relation/1639372) has a mapped 63 m height and an inner field ring. [Red McCombs Red Zone](https://www.openstreetmap.org/way/126030913) closes the north, [Bellmont](https://www.openstreetmap.org/way/126030906) is ten levels on the west, and [SEZ](https://www.openstreetmap.org/way/1419045023) closes the south. I inspected the partial [drone survey](https://github.com/seanhlewis/utimagery#3d-models). It shows a pronounced overhanging upper deck, silver-grey empty bleachers interrupted by tunnel openings, broad white sidelines, a midfield Longhorn and opposing orange TEXAS and LONGHORNS end zones. Its Big XII marks date the scan. The south board facing north is inherited from Phase 1. Current board size and end-zone graphics remain unverified.
- [LBJ](https://www.openstreetmap.org/way/172662523) is a ten-storey rectangle about 59 × 36 m. Match the requested pale travertine slab and recessed top strip. The [water basin](https://www.openstreetmap.org/way/1134338535) is across the pedestrian plaza to the south-southwest. [Turtle Pond](https://www.openstreetmap.org/way/130309565) has an irregular 39 × 30 m envelope. Use its actual shoreline for rocks and pads. Jet arrangement and plant placements are illustrative.
- [Gates Dell](https://www.openstreetmap.org/way/126569521) is six storeys, 26 m tall. A [GDC atrium photo](https://github.com/copperstick6/Cache-me-in-GDC/blob/HEAD/frontend/src/cs.jpg) shows white vertical framing, large glazed panels and warm horizontal slats. Use these through the center glazing. [EER](https://www.openstreetmap.org/way/516282867) has eight storeys with staggered wings and narrow recesses. The precise glazing layout is unverified.
- [Moody](https://www.openstreetmap.org/way/953200132) has a faceted, approximately 154 m wide outline marked approximate by the mapper. [Blanton](https://www.openstreetmap.org/relation/20972967) has a five-level museum footprint and mapped [sun shelters](https://www.openstreetmap.org/way/1528925710) clustered west of the building. Retain the arena's projecting canopy and the museum plaza's flared petal forms. Finishes are estimates.

Build passed. All seven `after-step4/` views passed the Chromium check with no console, script or request errors. Next is Step 5, correct Speedway and furnish streets and parking.

## Step 5 · Streets and Speedway

Replaced the narrow asphalt strip with an 11.3 m pedestrian mall. This is an estimate from opposing lawn edges (OSM ways 1562430820–22 give 11.3–11.5 m), seating (1556511216–17 give 10.7–11.1 m) and the plaza near view 03. Ways 126307538 and 127009032 specify paving stones. Used warm running-bond pavers with transverse granite bands, overriding legacy asphalt on three pedestrian links. Speedway's service and vehicle links keep their own widths. The HUD map and planting clearances use the same dimension.

Added worn asphalt, grates and covers, curb gaps with tactile crossing approaches, variation and shortcuts on the grass, planter walls, lamps, bins, racks with bicycles, scooters, intersection signs and parked cars aligned with marked bays. Fixtures are representative, not a surveyed inventory. Ramp positions use mapped crossings and intersection gaps.

Build passed. All seven `after-step5/` views passed the Chromium check with no console, script or request errors. Next is Step 6, tree diversity, planting and sightlines.

## Step 6 · Live oaks and understory

Five seeded near and medium oak forms vary the fork, trunk lean, spread and sweep of low branches. They share a lighter distant form. Layered crowns use bent normals, leaf clusters, tint and wind. Mapped trees stay at their coordinates. Supplemental planting leaves openings to Bellmont, the Union and South Mall. Elms and flowering myrtles remain intermixed. Added hedge runs outside academic walls, breaking for doors and paths, and instanced grasses and blossoms in the planters. All seven views show the intended subject, though some mapped trees still screen individual bays.

Build passed. All seven `after-step6/` views passed the Chromium check with no console, script or request errors. Next is Step 7, sky, light and atmospheric depth.

## Step 7 · Sun, sky and night lighting

Enabled ACES filmic mapping at 0.94 exposure with sRGB output and native multisample antialiasing. Replaced the stacked cloud ellipses with a tileable six-octave density field shaded toward the sun. Dusk warms the haze and casts long shadows. The soft shadow camera follows the player's elevation and covers a 168 m square around Bevo. Distant canopies keep contact shadows. At night the clock, irregular room lights and lamp pools contrast with the orange shaft. Kept the effect local to emissive materials and light sprites to avoid full-screen post-processing costs.

Build passed. All seven `after-step7/` views passed the Chromium check with no console, script or request errors. Next is Step 8, chase camera and ground effects.

## Step 8 · Camera and motion

The camera now lags steering slightly, pulls back at rest, rises during a gallop and tests the arm against a spatial index of trees as well as buildings and the heightfield. Near branches fade with the arm. Adjusted near and far planes to 0.17 and 2,350 m. The existing gait already drives a subtle head bob. Short-lived dust motes now start behind the hooves on mapped lawns and loose ground. Fixed-camera screenshots intentionally omit player effects.

In the South Mall view the renderer submitted 761,298 triangles. The four terrain layers accounted for 425,836, including 262,638 in the landscape overlay. This is the priority for optimization.

Build passed. All seven `after-step8/` views passed the Chromium check with no console, script or request errors. Next is Step 9, quality choices, level of detail and a measured report.

## Step 9 · Performance and graphics settings

Press Esc to choose Low, Medium or High. The first launch measures frame rate after warmup. Below 35 fps it selects Low, at 58 fps and above it selects High, otherwise Medium. Local storage remembers the setting. Each tier varies resolution, geometry range, tree detail, shadow map size and update rate. Additional scaling responds to frame time within the preset.

Adaptive terrain subdivision, distance limits on shadows and detail, and smaller instance uploads cut the South Mall render from 152 calls and 761,298 triangles to 107 calls and 375,210 triangles. Checked all three menu choices and stored values in Chromium, including a short movement sample that activated the dust particles. Synthetic intervals of 23, 52 and 60 fps exercised the three automatic choices.

### Medium performance sample

| View | Draw calls | Triangles | Mean frame time (ms) |
| --- | ---: | ---: | ---: |
| South Mall | 107 | 375,210 | 1196.8 |
| Main entrance | 97 | 352,446 | 2179.8 |
| Speedway | 100 | 348,946 | 1820.4 |
| Texas Union | 99 | 344,593 | 1183.6 |
| DKR from San Jacinto | 85 | 286,838 | 2022.3 |
| Campus overview | 427 | 838,005 | 1978.6 |
| Tower at night | 109 | 375,270 | 1195.8 |

These are 1080 × 675 **SwiftShader software rendering** measurements in headless Chromium using WebGL 2 on the cloud CPU. Each time is the mean of two additional frames per stationary view after capture, including a synchronous one-pixel readback to wait for rendering. The samples exclude loading, initial shader compilation and player movement. They far exceed the 16.7 ms budget here. The 60 fps goal requires testing on integrated graphics with hardware acceleration. Chrome and Edge were unavailable for separate tests.

See [raw measurements](screenshots/after-step9/frames.json). Use `python3 tools/views.py bench 2` for a new sample in a separate folder.

Build passed. All seven `after-step9/` views passed the Chromium check with no console, script or request errors. Next is Step 10, final visual review, documentation and the two final screenshot sets.

## Step 10 · Final review

[Compare all stages](screenshots/index.html) in a browser after extracting the project. The slider uses the [original baseline](screenshots/before/) and one of the ten checkpoints or [final views](screenshots/final/). The final views were captured in a second, separate run. Four [additional views](screenshots/details/) show the bowl, fountain, creek and pond. Reproduce them with `python3 tools/views.py details`. The baseline was left intact.

### What holds up

- [Speedway](screenshots/final/03-speedway.jpg) has the strongest change. The paving, stone bands, planting and furniture establish a wide pedestrian street. The 11.3 m estimate is based on the map evidence in Step 5.
- At the [Main Building](screenshots/final/02-main.jpg), the coursing continues across the inscription band. The column fluting, recessed transoms and darker lower stone survive the close-up. The entrance plaque now fits between the central columns. The [night view](screenshots/final/07-night.jpg) keeps the orange Tower dominant over the pools of light below.
- From [San Jacinto](screenshots/final/05-stadium.jpg), open concourses, gates and the curved upper structure distinguish the stadium from the original office frontage. The [extra aerial view](screenshots/details/08-bowl.jpg) shows the two raked decks, stepped rows, aisles, press box, field and south video board. The field uses the game's own steer emblem.
- The South Mall terraces, broad oaks, shaded creek and fountain give the ground a sense of scale. Restricted projecting galleries to the Union, narrowed crowns at the west stadium gates without moving mapped trees and added slab edges and rails at creek crossings. Changing graphics quality keeps the paused image visible until play resumes.

### Where the illusion breaks

Bellmont's pale structural surfaces are too clean. Mapped trees still obscure part of the gate from the street. The bowl has regular tunnel spacing and a simplified southern section. The Union repeats window groups, glass reflects an approximation of the sky, and the simplified wings and roofs are easy to spot from above. The bronze figures and horses read better at a distance than at the water's edge. The branches show straight segments against the sky. Water has moving texture and spray but little convincing depth. Slopes and some facades remain inferred from limited reference material. The fixed views cannot establish clearance everywhere on campus.

### Final performance and validation

The final pass groups creek geometry into short sections for distance and frustum culling. In the seven-view harness the overview now includes distant venue shells and tree crowns outside the normal chase camera's view. This raises its triangle count. The other six views all submit fewer triangles than in Step 9. The same CPU rendering limits and timing method apply. [Raw final readings](screenshots/after-step10/frames.json) were taken during the Step 10 run.

| View | Draw calls | Triangles | Mean frame time (ms) |
| --- | ---: | ---: | ---: |
| South Mall | 106 | 321,494 | 1076.1 |
| Main entrance | 96 | 303,070 | 1301.7 |
| Speedway | 99 | 304,030 | 1534.8 |
| Texas Union | 98 | 299,677 | 1011.9 |
| DKR from San Jacinto | 86 | 254,162 | 1832.8 |
| Campus overview | 419 | 1,152,273 | 1991.1 |
| Tower at night | 108 | 321,554 | 1045.0 |

The separate seven final views and four supplemental views passed the same browser checks. A production run served from `dist/` selected Low on SwiftShader and resumed at High after a menu change without browser errors. The comparison viewer passed at 1,200 and 400 CSS pixels over local HTTP. The managed browser blocks local file URLs.

### Next ten improvements, in priority order

1. Profile a continuous South Mall to Speedway run in hardware-accelerated Chrome and Edge on integrated graphics. Record median and 95th percentile frame times against 16.7 ms, then adjust the costliest passes.
2. Replace the approximate grid with a bare-earth lidar survey. Regrade the stadium site, Waller crossings, plaza transitions and slopes at door thresholds.
3. Obtain current south and west stadium photos. Match the gate bays, shade, underside of the upper stand, scoreboards and south seating breaks individually.
4. Match the Union, Battle, Gregory, PCL, LBJ and modern wings to current street elevations. Correct the repeated bays and uncertain roof sections first.
5. Build a connected roof model with hips, valleys, ridges and shadows that follow each irregular wing. Match rooftop plant to aerial evidence.
6. Improve the oak silhouettes with tapered branch junctions, smaller twig groups, translucent leaves and smoother changes between detail levels.
7. Capture local reflection probes for glazed facades and vary room depth, blinds and lighting according to use. The Main Building and Gates Dell would benefit most.
8. Replace the simplified Littlefield horses, prow and bronze figures with a sculpted mesh. Add water reflections, shallow edges and ripples at the spray impacts.
9. Refine the creek banks, bridge supports, worn lawn edges and path junctions. Check the remaining seams on steep slopes from walking height.
10. Tune contact shadows at brackets and porticos and fade distant cast shadows more gradually, with a higher-quality setting for hardware that has the frame budget.

Build passed. All seven `after-step10/` views passed the Chromium check with no console, script or request errors. Visual pass complete. The first follow-up is a hardware-accelerated laptop benchmark.
