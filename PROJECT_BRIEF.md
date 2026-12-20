# Project brief: Bevo’s Campus Time Machine
A browser game (Vite + three.js) where you play Bevo, UT Austin’s longhorn mascot, exploring a 1:1 campus built from OpenStreetMap footprints and USGS elevation, across three eras: 1883, 1969 and Today.
Audience: anyone, including people who have never been to Austin. Goal: fun and replayable, not a tour.
Pillars: (1) a time machine through UT’s history; (2) Campus Spirit, a progression loop where missions, discoveries and traditions visibly change the campus; (3) a living campus (students, chatter, sound); (4) accuracy.
Accuracy rules: only verified facts; every fact and NPC claim has sources in src/data (facts.json, npc-lines.json); verified:false content stays hidden unless ?unverified=1; never invent dates or events; if unsure, leave it out.
Content rules: NPC lines are original; PG-13; no slurs; no mocking real people or groups; painful history (e.g., the 1966 Tower tragedy) only as a brief, respectful, verified note, never gameplay.
Tech rules: 60 fps target on an ordinary laptop; Low/Medium/High quality settings must keep working; no console errors; instancing and LOD for repeated objects.
Data: OpenStreetMap (ODbL, credit “© OpenStreetMap contributors”), USGS 3DEP elevation, Georgia Tech Simulator (MIT) used as reference; keep THIRD_PARTY_NOTICES.md up to date.
Legal: this is a fan project, not affiliated with or endorsed by UT Austin. Don’t use UT’s official logos; keep art original.
Conventions: era values "1883" | "1969" | "today"; place slugs and triggers are documented in content-pack README; keep all data in src/data.
