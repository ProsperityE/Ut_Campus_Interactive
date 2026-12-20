# Campus building height audit

Input to Round C1 at revision e270bba. Each footprint in the [campus export](../data/ut_campus.geojson) counts once. When both tags are positive (53 cases), the height wins. A level counts as 3.8 m when there is no direct height. These are **source counts**, before curated overrides, including footprints drawn by custom meshes.

| Scope | OSM height | OSM levels only | Default or special treatment | Total |
| --- | ---: | ---: | ---: | ---: |
| Full export | 698 | 145 | 358 | 1201 |
| Today | 697 | 145 | 358 | 1200 |

The last group includes 354 archetype estimates plus four zero-level records. Three below-grade structures use a 0.35 m lip and one grandstand uses 7 m. Today omits the demolished Frank Erwin Center, which has a height tag. The Tower and the Main Building wings share one mapped polygon. The two levels on that polygon cannot describe the Tower. The earlier renderer already used a separate clock tower mesh.

## 80 priority footprints

This is a visual priority list for the game, based on landmark recognition, the framing of the malls, tower silhouettes and frontage along the six requested corridors. The order is editorial. The corridor column gives the shortest distance from an exterior footprint vertex to a mapped centerline, rounded to metres. It helps locate each building but does not measure visibility through intervening structures. The last column gives the original tag or fallback, independent of the current override table.

| Rank | Building | UT code | Map feature | Nearest corridor | Input |
| ---: | --- | --- | --- | --- | ---: |
| 1 | Main Building and Tower | MAI | [way/27397894](https://www.openstreetmap.org/way/27397894) | South Mall · 70 m | 2 levels |
| 2 | DKR Memorial Stadium | STD | [relation/1639372](https://www.openstreetmap.org/relation/1639372) | San Jacinto · 16 m | 63 m |
| 3 | Dobie Twenty21 | D21 | [way/42807636](https://www.openstreetmap.org/way/42807636) | Guadalupe · 21 m | 31 levels |
| 4 | Physics, Math, and Astronomy Building | PMA | [way/38625300](https://www.openstreetmap.org/way/38625300) | Speedway · 21 m | 14 levels |
| 5 | Jester West Hall | JCD | [relation/1715386](https://www.openstreetmap.org/relation/1715386) | Speedway · 24 m | 14 levels |
| 6 | Jester East Hall | JCD | [way/124953720](https://www.openstreetmap.org/way/124953720) | Speedway · 106 m | 10 levels |
| 7 | Engineering Education and Research Center | EER | [way/516282867](https://www.openstreetmap.org/way/516282867) | San Jacinto · 43 m | 8 levels |
| 8 | Perry-Castañeda Library | PCL | [way/25795473](https://www.openstreetmap.org/way/25795473) | Speedway · 21 m | 6 levels |
| 9 | Union Building | UNB | [way/38607786](https://www.openstreetmap.org/way/38607786) | Guadalupe · 20 m | 3 levels |
| 10 | Gregory Gymnasium | GRE | [way/31962470](https://www.openstreetmap.org/way/31962470) | Speedway · 41 m | 3 levels |
| 11 | Bill and Melinda Gates Computer Science Complex | GDC | [way/126569521](https://www.openstreetmap.org/way/126569521) | Speedway · 22 m | 26 m |
| 12 | Robert A. Welch Hall | WEL | [relation/227077](https://www.openstreetmap.org/relation/227077) | Speedway · 23 m | 4 levels |
| 13 | Peter T. Flawn Academic Center | FAC | [way/38607784](https://www.openstreetmap.org/way/38607784) | Guadalupe · 74 m | 5 levels |
| 14 | Battle Hall | BTL | [way/126148593](https://www.openstreetmap.org/way/126148593) | South Mall · 50 m | 3 levels |
| 15 | Harry Ransom Center | HRC | [way/172047175](https://www.openstreetmap.org/way/172047175) | Guadalupe · 34 m | 32 m |
| 16 | William C. Powers, Jr. Student Activity Center | WCP | [way/126149680](https://www.openstreetmap.org/way/126149680) | Speedway · 21 m | 6 levels |
| 17 | Lyndon Baines Johnson Presidential Library and Museum | LBJ | [way/172662523](https://www.openstreetmap.org/way/172662523) | Dean Keeton · 196 m | 10 levels |
| 18 | College of Fine Arts Performing Arts Center | PAC | [way/172204434](https://www.openstreetmap.org/way/172204434) | San Jacinto · 190 m | Archetype |
| 19 | Moody Center | MCA | [way/953200132](https://www.openstreetmap.org/way/953200132) | MLK · 175 m | Archetype |
| 20 | Blanton Museum of Art | BMA | [relation/20972967](https://www.openstreetmap.org/relation/20972967) | MLK · 21 m | 5 levels |
| 21 | T. S. Painter Hall | PAI | [way/38607989](https://www.openstreetmap.org/way/38607989) | Speedway · 133 m | 4 levels |
| 22 | McCombs School of Business | CBA | [way/31962360](https://www.openstreetmap.org/way/31962360) | Speedway · 24 m | 5 levels |
| 23 | Graduate School of Business Building | GSB | [way/126148598](https://www.openstreetmap.org/way/126148598) | Speedway · 70 m | 4 levels |
| 24 | Robert B. Rowling Hall | RRH | [way/516283024](https://www.openstreetmap.org/way/516283024) | Guadalupe · 15 m | 10 levels |
| 25 | Hogg Memorial Auditorium | HMA | [way/38607785](https://www.openstreetmap.org/way/38607785) | Guadalupe · 75 m | Archetype |
| 26 | Batts Hall | BAT | [way/150732423](https://www.openstreetmap.org/way/150732423) | South Mall · 13 m | 20 m |
| 27 | Mezes Hall | MEZ | [way/150732421](https://www.openstreetmap.org/way/150732421) | South Mall · 13 m | 20 m |
| 28 | Benedict Hall | BEN | [way/150732424](https://www.openstreetmap.org/way/150732424) | South Mall · 10 m | 20 m |
| 29 | Parlin Hall | PAR | [way/150732422](https://www.openstreetmap.org/way/150732422) | South Mall · 13 m | 20 m |
| 30 | Calhoun Hall | CAL | [way/150732420](https://www.openstreetmap.org/way/150732420) | South Mall · 12 m | 4 levels |
| 31 | Homer Rainey Hall | HRH | [way/150732425](https://www.openstreetmap.org/way/150732425) | South Mall · 10 m | 16 m |
| 32 | Garrison Hall | GAR | [way/42561353](https://www.openstreetmap.org/way/42561353) | South Mall · 49 m | 23 m |
| 33 | Sutton Hall | SUT | [way/656119772](https://www.openstreetmap.org/way/656119772) | Guadalupe · 64 m | 13 m |
| 34 | Jester Center | JES | [way/27397879](https://www.openstreetmap.org/way/27397879) | Speedway · 24 m | Archetype |
| 35 | L. Theo Bellmont Hall | BEL | [way/126030906](https://www.openstreetmap.org/way/126030906) | San Jacinto · 16 m | 10 levels |
| 36 | Waggener Hall | WAG | [way/38607984](https://www.openstreetmap.org/way/38607984) | Speedway · 23 m | 23 m |
| 37 | Goldsmith Hall | GOL | [relation/1711785](https://www.openstreetmap.org/relation/1711785) | Guadalupe · 34 m | Archetype |
| 38 | Mary E. Gearing Hall | GEA | [way/79457849](https://www.openstreetmap.org/way/79457849) | Speedway · 188 m | Archetype |
| 39 | Texas Memorial Museum | TMM | [way/126033682](https://www.openstreetmap.org/way/126033682) | San Jacinto · 100 m | Archetype |
| 40 | Ernest Cockrell, Jr. Hall | ECJ | [way/38625301](https://www.openstreetmap.org/way/38625301) | Dean Keeton · 16 m | Archetype |
| 41 | Chemical and Petroleum Engineering Building | CPE | [way/79457845](https://www.openstreetmap.org/way/79457845) | Speedway · 18 m | Archetype |
| 42 | Engineering Teaching Center II | ETC | [way/126020360](https://www.openstreetmap.org/way/126020360) | Dean Keeton · 20 m | 11 levels |
| 43 | Norman Hackerman Building | NHB | [way/126017780](https://www.openstreetmap.org/way/126017780) | Speedway · 24 m | 8 levels |
| 44 | Gary L. Thomas Energy Engineering Building | GLT | [way/1164983004](https://www.openstreetmap.org/way/1164983004) | Speedway · 56 m | 8 levels |
| 45 | Louise and James Robert Moffett Molecular Biology Building | MBB | [way/126017778](https://www.openstreetmap.org/way/126017778) | Speedway · 20 m | 24 m |
| 46 | Patton Hall | RLP | [relation/4464605](https://www.openstreetmap.org/relation/4464605) | San Jacinto · 107 m | 5 levels |
| 47 | Kinsolving Dormitory | KIN | [relation/1736658](https://www.openstreetmap.org/relation/1736658) | Dean Keeton · 22 m | 25.1 m |
| 48 | San Jacinto Hall | SJH | [way/125100401](https://www.openstreetmap.org/way/125100401) | San Jacinto · 28 m | 6 levels |
| 49 | Almetris Duren Hall | ADH | [way/126017770](https://www.openstreetmap.org/way/126017770) | Guadalupe · 20 m | Archetype |
| 50 | 2400 Nueces | N24 | [way/343256275](https://www.openstreetmap.org/way/343256275) | Guadalupe · 155 m | 16 levels |
| 51 | Jesse H. Jones Communication Center - B | CMB | [way/126017774](https://www.openstreetmap.org/way/126017774) | Guadalupe · 15 m | 33.528 m |
| 52 | Dealey Center for New Media | BMC | [way/126569520](https://www.openstreetmap.org/way/126569520) | Dean Keeton · 12 m | 8 levels |
| 53 | University Teaching Center | UTC | [way/172047490](https://www.openstreetmap.org/way/172047490) | South Mall · 45 m | 3 levels |
| 54 | AT&T Executive Education and Conference Center | ATT | [relation/7478745](https://www.openstreetmap.org/relation/7478745) | MLK · 18 m | 6 levels |
| 55 | The Castilian | — | [way/343262781](https://www.openstreetmap.org/way/343262781) | Guadalupe · 58 m | 22 levels |
| 56 | Rise at West Campus | — | [way/380922421](https://www.openstreetmap.org/way/380922421) | Guadalupe · 213 m | Archetype |
| 57 | Yugo Austin Waterloo | — | [way/1208396284](https://www.openstreetmap.org/way/1208396284) | Guadalupe · 232 m | Archetype |
| 58 | Union on San Antonio | — | [way/380922462](https://www.openstreetmap.org/way/380922462) | Guadalupe · 60 m | Archetype |
| 59 | Union on 24th | — | [way/1208654798](https://www.openstreetmap.org/way/1208654798) | Guadalupe · 311 m | 97.536 m |
| 60 | West Mall Office Building | WMB | [way/38607780](https://www.openstreetmap.org/way/38607780) | South Mall · 84 m | 20 m |
| 61 | O’Donnell Building for Applied Computational Engineering and Sciences | POB | [way/126149671](https://www.openstreetmap.org/way/126149671) | Speedway · 20 m | 5 levels |
| 62 | Larry R. Faulkner Nano Science and Technology Building | FNT | [way/126017775](https://www.openstreetmap.org/way/126017775) | Speedway · 74 m | 8 levels |
| 63 | George I. Sanchez Building | SZB | [way/126134750](https://www.openstreetmap.org/way/126134750) | MLK · 20 m | 4 levels |
| 64 | Jesse H. Jones Communication Center - A | CMA | [way/126017773](https://www.openstreetmap.org/way/126017773) | Dean Keeton · 11 m | 20.1168 m |
| 65 | Biomedical Engineering Building | BME | [way/172047174](https://www.openstreetmap.org/way/172047174) | Dean Keeton · 20 m | 5 levels |
| 66 | Townes Hall | TNH | [way/126033684](https://www.openstreetmap.org/way/126033684) | Dean Keeton · 22 m | Archetype |
| 67 | Recreational Sports Center | RSC | [way/126029360](https://www.openstreetmap.org/way/126029360) | San Jacinto · 30 m | Archetype |
| 68 | Moore-Hill Dormitory | MHD | [way/126149679](https://www.openstreetmap.org/way/126149679) | San Jacinto · 79 m | 4 levels |
| 69 | Etter-Harbin Alumni Center | UTX | [way/126149672](https://www.openstreetmap.org/way/126149672) | San Jacinto · 25 m | Archetype |
| 70 | Brazos Garage | BRG | [way/27397850](https://www.openstreetmap.org/way/27397850) | MLK · 33 m | 6 levels |
| 71 | Neural Molecular Science Building | NMS | [way/172047169](https://www.openstreetmap.org/way/172047169) | Dean Keeton · 17 m | 5 levels |
| 72 | Art Building and Museum | ART | [way/126033672](https://www.openstreetmap.org/way/126033672) | San Jacinto · 15 m | Archetype |
| 73 | Red McCombs Red Zone | RMRZ;NEZ | [way/126030913](https://www.openstreetmap.org/way/126030913) | San Jacinto · 45 m | Archetype |
| 74 | South End Zone | SEZ | [way/1419045023](https://www.openstreetmap.org/way/1419045023) | San Jacinto · 35 m | Archetype |
| 75 | Walter Webb Hall | WWH | [way/126017786](https://www.openstreetmap.org/way/126017786) | Guadalupe · 12 m | 4 levels |
| 76 | The Callaway House Austin | — | [relation/7480535](https://www.openstreetmap.org/relation/7480535) | Guadalupe · 113 m | 62.484 m |
| 77 | Skyloft Austin | — | [relation/16369411](https://www.openstreetmap.org/relation/16369411) | Guadalupe · 156 m | 57.912 m |
| 78 | Moontower | — | [way/380922419](https://www.openstreetmap.org/way/380922419) | Guadalupe · 117 m | 57.3024 m |
| 79 | 21 Rio | — | [way/380922474](https://www.openstreetmap.org/way/380922474) | MLK · 163 m | 73.5 m |
| 80 | Cambridge Tower | — | [way/516187606](https://www.openstreetmap.org/way/516187606) | MLK · 17 m | 55 m |

Run `npm run convert` and `node tools/audit-heights.mjs` to rebuild this inventory. Map geometry and tags © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL.
