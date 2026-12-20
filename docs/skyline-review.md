# Round C1 skyline review

These are four views of Today at 10 a.m. The images below come from the game. Reference links open the original photographs. The cameras follow the same corridors or show the same buildings, with different lenses, dates and distances. This limits the comparison to proportions, relative elevations and silhouettes. The references do not establish meter errors.

With the dev server running on port 5173, use `python3 tools/views.py heights` in a Chromium and Playwright environment. The script uses the normal vegetation and a longer draw distance for the oblique view.

## South Mall, looking north from Littlefield Fountain

![Tower above the South Mall](../screenshots/heights/01-south-mall.jpg)

- [Fountain and Main Building](https://commons.wikimedia.org/wiki/File:The_University_of_Texas_at_Austin_-_Littlefield_Fountain_and_Main_Building.jpg) shows the Tower emerging over Main’s entrance. The shaft is prominent in both. Only slivers of the flanking halls show through the real canopy.
- [August 2019, frame 30](https://commons.wikimedia.org/wiki/File:University_of_Texas_at_Austin_August_2019_30_%28Littlefield_Fountain_and_Main_Building%29.jpg) shows a narrower belfry above a stepped clock surround. The rendered crown retains nearly the full width of the shaft.
- [Fountain and Tower across the pool](https://commons.wikimedia.org/wiki/File:University_of_Texas_at_Austin_Fountain_and_Tower.jpg) shows a low red roof behind the sculpture and a sliver of Main. The game exposes a broad light cornice across the base of the shaft. The amount of facade visible is sensitive to camera height.

## Speedway, looking south between Gates Dell and Welch

![Speedway looking south](../screenshots/heights/02-speedway.jpg)

- [August 2019, frame 20](https://commons.wikimedia.org/wiki/File:University_of_Texas_at_Austin_August_2019_20_%28Speedway_Mall%29.jpg) has a continuous vaulted canopy, a dark paving strip and construction fencing. The game exposes almost the entire Welch wall. The construction fence is temporary.
- [August 2019, frame 22](https://commons.wikimedia.org/wiki/File:University_of_Texas_at_Austin_August_2019_22_%28Speedway_Mall%29.jpg) shows sloping lawns on the right and a layered distant roofline. The game captures the grade and long sightline, but the mid-distance buildings have repetitive red ridges.
- [Gates Dell, frame 21](https://commons.wikimedia.org/wiki/File:University_of_Texas_at_Austin_August_2019_21_%28Gates-Dell_Complex%29.jpg) shows two staggered glazed blocks under thin projecting roof plates. The six-level rhythm reads well in the game. The two caps and recess between them are much harder to pick out.

## The Drag, south along Guadalupe

![Guadalupe with Dobie and the West Campus skyline](../screenshots/heights/03-drag.jpg)

- [Guadalupe storefronts, 2009](https://commons.wikimedia.org/wiki/File:The_drag,_austin,_texas_%283233745166%29.jpg) records varied short parapets, sign bands and canopies. Compare only the foreground shop scale. Many current towers postdate this photo.
- [Dobie at the street corner, 2019](https://commons.wikimedia.org/wiki/File:Austin_August_2019_02_%28Dobie_Center%29.jpg) shows a narrow, dark, vertically ribbed tower rising from the retail base. The first review render continued the full mall footprint to 86 m. The revised model limits that footprint to the podium and recesses the shaft. The angular folds and mechanical screen remain approximations.
- [Union on San Antonio, March 2023](https://commons.wikimedia.org/wiki/File:Union_on_San_Antonio_from_the_Southeast.png) shows a construction stage behind the low storefronts. The contributor reports 29 stories and 332 ft. This supports the layering and provides a secondary height. The photograph cannot confirm the finished roof.
- [Waterloo seen from Guadalupe, March 2023](https://commons.wikimedia.org/wiki/File:Yugo_Austin_Waterloo.png) provides an additional nearby comparison for the high-rise class. The stepped white projecting frame is quite distinct from the generic horizontal tower bands. The contributor reports 30 stories and 321 ft.

## High oblique from the southwest

![Campus with the Tower, Dobie podium and DKR](../screenshots/heights/06-overview.jpg)

- [UT News view from Dobie](https://news.utexas.edu/wp-content/uploads/2023/02/Tower-and-campus-aerials-from-the-roof-of-Dobie-20171780-scaled-1-768x576.jpg) looks into the same core from a lower elevation. Main’s wings are clearly subordinate to the shaft. The game needs more variation in secondary ridges and a clearer distinction between PMA’s tall and short sections.
- [Campus from 21 Rio](https://commons.wikimedia.org/wiki/File:View_of_UT_campus_from_21_Rio.jpg) shows the visual separation of the slender glass and limestone towers, the low Dobie podium and a broad pale Ransom Center. The updated Dobie mass preserves more open sky along Guadalupe. Its horizontal placement over the podium remains approximate.
- [Aerial view from across I-35](https://commons.wikimedia.org/wiki/File:Aerial_view_of_University_of_Texas_at_Austin_Main_Campus.jpg) gives a reverse angle on the stadium, academic core and West Campus. The real roofscape contains more low flat sections among the tile roofs. The game cuts off beyond the mapped area and lacks the distant city context.

The [height notes](heights-sources.md) separate published values from estimates. See [the ranked issues](../PROGRESS.md#step-4--compare-the-skylines) for what would benefit most from roof measurements.
