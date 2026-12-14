"""Rebuild data/relief.json from USGS 3DEP. Requires Python 3 and Pillow."""

import io
import json
import math
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen

from PIL import Image


SERVICE = "https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer"
WEST, SOUTH, EAST, NORTH = -97.7455, 30.274, -97.7265, 30.2925
TOWER_LAT, TOWER_LON = 30.2861, -97.7394
# Equal angular pixel sizes prevent ImageServer expanding the requested extent.
NX, NZ = 380, 370  # 0.00005° per axis, about 4.81 × 5.54 m here
OUTPUT = Path(__file__).resolve().parents[1] / "data" / "relief.json"


def fetch():
    params = {
        "bbox": f"{WEST},{SOUTH},{EAST},{NORTH}",
        "bboxSR": 4326, "imageSR": 4326, "size": f"{NX},{NZ}",
        "format": "tiff", "pixelType": "F32", "interpolation": "RSP_Bilinear",
        "renderingRule": '{"rasterFunction":"None"}', "f": "image",
    }
    url = SERVICE + "/exportImage?" + urlencode(params, safe=",")
    with urlopen(url, timeout=90) as response:
        content = response.read()
    with Image.open(io.BytesIO(content)) as image:
        if image.format != "TIFF" or image.mode != "F" or image.size != (NX, NZ):
            raise ValueError(f"Expected a single-band floating-point GeoTIFF, got {image}")
        # ModelPixelScaleTag, ModelTiepointTag and GeoKeyDirectoryTag.
        sx, sy, _ = image.tag_v2[33550]
        i, j, _, lon, lat, _ = image.tag_v2[33922]
        directory = image.tag_v2[34735]
        keys = {directory[k]: directory[k+3] for k in range(4, len(directory), 4)}
        if keys.get(2048) != 4326 or keys.get(1025, 1) != 1:
            raise ValueError(f"Expected WGS84 pixel-as-area registration, got {keys}")
        west = lon - i * sx
        north = lat + j * sy
        extent = (west, north - NZ * sy, west + NX * sx, north)
        if any(abs(a-b) > 1e-8 for a,b in zip(extent, (WEST, SOUTH, EAST, NORTH))):
            raise ValueError(f"Unexpected 3DEP export extent {extent}")
        print(f"GeoTIFF {NX} × {NZ}, pixel size {sx}°, {sy}°, extent {extent}")
        values = list(image.get_flattened_data() if hasattr(image, "get_flattened_data") else image.getdata())
        if any(not 50 < v < 400 for v in values):
            raise ValueError("Invalid or missing Austin elevations. Keeping the previous heightmap.")
        return values, west, north, sx, sy, url


def smooth(values):
    """Light 3×3 binomial filter with replicated edges, preserving metre units."""
    def row(j):
        return values[j * NX : (j + 1) * NX]

    horizontal = []
    for j in range(NZ):
        line = row(j)
        line = [line[0], *line, line[-1]]
        horizontal.append([(a + 2*b + c) / 4 for a,b,c in zip(line, line[1:], line[2:])])
    padded = [horizontal[0], *horizontal, horizontal[-1]]
    return [(a + 2*b + c) / 4 for j in range(NZ) for a,b,c in zip(*padded[j:j+3])]


def main():
    values, west, north, sx, sy, source = fetch()
    # Same WGS84 local projection as tools/convert.js. Elevations refer to
    # pixel centres. X increases eastward, Z southward, rows run north to south.
    phi = math.radians(TOWER_LAT)
    e2 = 0.00669437999014
    w = math.sqrt(1 - e2 * math.sin(phi)**2)
    east = math.radians(1) * 6378137 * math.cos(phi) / w
    south = math.radians(1) * 6378137 * (1 - e2) / w**3
    cm = [round(v * 100) for v in smooth(values)]
    grid = {
        "source": "USGS 3DEP bare-earth DEM, elevations in metres",
        "url": source,
        "boundsWgs84": [WEST, SOUTH, EAST, NORTH],
        "rawMin": min(values), "rawMax": max(values),
        "x0": (west + sx/2 - TOWER_LON) * east,
        "z0": (TOWER_LAT - north + sy/2) * south,
        "dx": sx * east, "dz": sy * south, "nx": NX, "nz": NZ,
        "filter": "3x3 binomial, edge replication",
        "cm": cm,
    }
    print({key: value for key, value in grid.items() if key != "cm"})
    print(f"Filtered range {min(cm)/100:.2f} to {max(cm)/100:.2f} m")
    OUTPUT.write_text(json.dumps(grid, separators=(",", ":")) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
