# 3DEP lidar for the UT campus

**The public 2017 Central Texas point cloud covers the campus.** The best small trial is PMA and its immediate surroundings. The data could distinguish its lower wing from its tall core, the largest campus discrepancy in the [skyline review](skyline-review.md). The McCombs teaching buildings are the next priority.

## Access and survey vintage

- The [USGS catalog query for the campus box](https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/query?geometry=-97.7455,30.274,-97.7265,30.2925&geometryType=esriGeometryEnvelope&inSR=4326&spatialRel=esriSpatialRelIntersects&where=Category%3D1+AND+LowPS%3D1&outFields=Name,title,StartDate,EndDate,VerticalDatum&returnGeometry=false&f=pjson) identifies the corresponding bare-earth project as `TX_Central_B1_2017`. The two 1 m products list January 28 through March 22, 2017. Those dates describe the project. The exact flight over each building is unknown.
- The [AWS registry](https://github.com/awslabs/open-data-registry/blob/main/datasets/usgs-lidar.yaml) identifies the public EPT bucket in Oregon. Its actual project key is [USGS_LPC_TX_Central_B1_2017_LAS_2019](https://usgs-lidar-public.s3.us-west-2.amazonaws.com/USGS_LPC_TX_Central_B1_2017_LAS_2019/ept.json). Use 2017 as the survey vintage despite the 2019 suffix.
- **Only `usgs-lidar-public.s3.us-west-2.amazonaws.com` is required for the point data.** Anonymous metadata, size listings and a LAZ object HEAD succeeded on this host. The [global endpoint](https://usgs-lidar-public.s3.amazonaws.com/USGS_LPC_TX_Central_B1_2017_LAS_2019/ept.json) at `usgs-lidar-public.s3.amazonaws.com` returned identical project metadata. It is optional. The separate USGS catalog lookup uses `elevation.nationalmap.gov`. No AWS key, paid source bucket or access through the game is needed.

## What the download would cost in bytes

The [project index](https://usgs-lidar-public.s3.us-west-2.amazonaws.com/USGS_LPC_TX_Central_B1_2017_LAS_2019/ept-hierarchy/0-0-0-0.json) and nine child indexes identify **564 LAZ objects totaling 144,697,570 bytes (138.0 MiB)** at full resolution for the box from 30.274, −97.7455 to 30.2925, −97.7265. This is 30,466,980 records **before clipping**. An octree stores some samples at coarser levels in tiles extending well outside the box. Sizes include those tiles and exclude index files and network overhead. No point tile was downloaded.

Each smaller window encloses the corresponding [mapped footprints](../data/ut_campus.geojson) plus about 20 m on each side for adjacent ground, paths and entrances. Windows share tiles, so their sizes overlap. Footprints © OpenStreetMap contributors.

| Campus area | UT codes | LAZ objects | Compressed bytes | Level 11 cells present |
| --- | --- | ---: | ---: | ---: |
| Physics, Math & Astronomy | PMA | 18 | 4,468,418 | 4/4 |
| McCombs and University Teaching Center | CBA, GSB, UTC | 34 | 8,259,029 | 12/12 |
| Main, Tower and Battle Hall | MAI, BTL | 25 | 6,888,679 | 9/9 |
| South Mall flanking halls | BAT, MEZ, PAR, BEN, HRH, CAL | 31 | 8,211,110 | 8/8 |
| Speedway at Gates Dell and Welch | GDC, WEL | 32 | 8,667,606 | 12/12 |
| Union, Flawn and West Mall | UNB, FAC, HMA, GOL | 28 | 6,983,938 | 12/12 |
| Gregory Gym, student center and library | GRE, WCP, PCL | 41 | 10,174,650 | 16/16 |
| Engineering and surrounding lawn | EER, ECJ | 23 | 5,624,318 | 6/6 |
| Memorial Stadium | STD | 30 | 7,263,294 | 12/12 |
| Performing Arts Center and LBJ Library | PAC, LBJ | 31 | 7,431,445 | 12/12 |

The full box has 110/110 horizontal cells at level 10 and 395/399 at level 11. Four cells in the southeast lack level 11 nodes. All ten study windows have every intersecting level 11 cell. These cells are about 101 m wide on the ground. An indexed cell only confirms that it contains some points. Cloud density, tree occlusion and roof returns still need checking.

## Processing here

Run `python3 tools/lidar-coverage.py` for the metadata report. It reads the export, projects the bounds into [EPT Web Mercator coordinates](https://github.com/hobuinc/usgs-lidar), walks the intersecting hierarchy across all depths and vertical slices, and reads sizes from S3 listings or HEAD requests. It requires only Python’s standard library. It is separate from the Vite build.

The environment had 32 GiB of memory and about 60 GiB of free disk. A temporary Python 3.12 install of [laspy 2.7.0](https://pypi.org/project/laspy/2.7.0/) and [lazrs 0.8.0](https://pypi.org/project/lazrs/0.8.0/) compressed and decoded 8,192 synthetic LAS 1.4 points in eight chunks, preserving all coordinates and classifications. That demonstrates local codec support. Processing a real campus tile remains untested. These packages are outside the project.

For a future PMA trial, clip one tile at a time to the footprint and surrounding ground. Measure roof clusters above nearby ground on each side of the slope, excluding trees and small equipment. Compare the lower wing and core separately against photos. Cross-check the vertical reference before using the existing DEM. A 2017 scan may show construction or superseded rooflines, especially at EER, Welch and the stadium. Keep later additions and historical era models separate. No runtime heights were changed in this check.
