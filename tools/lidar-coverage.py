"""Size UT's 3DEP window from metadata only. Never GET a point tile.

Run manually with Python 3.10+ from any directory. No third-party packages.
"""
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
import json
from math import asinh, ceil, cos, floor, radians, tan
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from xml.etree import ElementTree

BUCKET = 'https://usgs-lidar-public.s3.us-west-2.amazonaws.com/'
PROJECT = 'USGS_LPC_TX_Central_B1_2017_LAS_2019/'
DATA = PROJECT + 'ept-data/'
OSM = Path(__file__).resolve().parents[1] / 'data' / 'ut_campus.geojson'
ZONES = [
    'PMA', 'CBA GSB UTC', 'MAI BTL', 'BAT MEZ PAR BEN HRH CAL',
    'GDC WEL', 'UNB FAC HMA GOL', 'GRE WCP PCL', 'EER ECJ', 'STD', 'PAC LBJ',
]


def read(path, limit=1_000_000):
    if not (path.endswith('.json') or path.startswith('?list-type=2&')):
        raise ValueError('Only JSON metadata and bucket listings are permitted')
    with urlopen(BUCKET + path, timeout=25) as res:
        content = res.read(limit + 1)
    if len(content) > limit:
        raise ValueError('Oversize metadata response')
    return content


def project(lon, lat):
    return 6378137 * radians(lon), 6378137 * asinh(tan(radians(lat)))


CAMPUS = (*project(-97.7455, 30.274), *project(-97.7265, 30.2925))


def windows():
    yield 'Full campus', CAMPUS
    footprints = {}
    with OSM.open(encoding='utf-8') as file:
        for f in json.load(file)['features']:
            tags = f['properties']
            if 'building' in tags and 'ref' in tags and f['geometry']['type'] == 'Polygon':
                footprints[tags['ref']] = f['geometry']['coordinates'][0]
    # Allow 20 ground meters on all sides for paths and foundation samples.
    margin = 20 / cos(radians(30.2861))
    for group in ZONES:
        xs, ys = zip(*(project(*p) for ref in group.split() for p in footprints[ref]))
        region = min(xs)-margin, min(ys)-margin, max(xs)+margin, max(ys)+margin
        if any(a < b for a, b in zip(region[:2], CAMPUS[:2])) or any(
                a > b for a, b in zip(region[2:], CAMPUS[2:])):
            raise ValueError(f'{group} crosses the lookup window')
        yield group, region


def cell(key, bounds):
    level, i, j, _ = map(int, key.split('-'))
    x, y, _, east, _, _ = bounds
    width = (east - x) / 2**level
    return x + i*width, y + j*width, x + (i+1)*width, y + (j+1)*width


def intersects(a, b):
    return a[0] < b[2] and a[2] > b[0] and a[1] < b[3] and a[3] > b[1]


def coverage(keys, window, bounds, level):
    """Count horizontal cells once, even where there are several Z slices."""
    x, y, _, east, _, _ = bounds
    width = (east - x) / 2**level
    left, south, right, north = window
    columns = ceil((right - x)/width) - floor((left - x)/width)
    rows = ceil((north - y)/width) - floor((south - y)/width)
    cells = {tuple(k.split('-')[1:3]) for k in keys if k.startswith(f'{level}-')}
    return f'{len(cells)}/{columns*rows}'


def hierarchy(bounds):
    pending = ['0-0-0-0']
    nodes = {}
    while pending:
        key = pending.pop()
        tree = json.loads(read(PROJECT + 'ept-hierarchy/' + key + '.json'))
        # Ancestors contain samples omitted from finer nodes. Keep every
        # intersecting depth and Z slice. A -1 links to a child index.
        for name, count in tree.items():
            if not intersects(cell(name, bounds), CAMPUS):
                continue
            if count == -1:
                pending.append(name)
            elif count > 0:
                nodes[name] = count
    return nodes


def sizes(group):
    prefix, keys = group
    if len(keys) == 1:
        key = keys[0]
        with urlopen(Request(BUCKET + DATA + key + '.laz', method='HEAD'), timeout=25) as res:
            return {key: int(res.headers['Content-Length'])}
    query = urlencode({'list-type': 2, 'prefix': DATA + prefix, 'max-keys': 64})
    result = ElementTree.fromstring(read('?' + query, 32768))
    if result.findtext('{*}IsTruncated') != 'false':
        raise ValueError('Incomplete size listing for ' + prefix)
    lengths = {e.findtext('{*}Key'): int(e.findtext('{*}Size'))
               for e in result.findall('{*}Contents')}
    return {key: lengths[DATA + key + '.laz'] for key in keys}


def main():
    metadata = json.loads(read(PROJECT + 'ept.json', 32768))
    if metadata['srs']['horizontal'] != '3857' or metadata['dataType'] != 'laszip':
        raise ValueError('Check project coordinates and encoding')
    bounds = metadata['bounds']
    counts = hierarchy(bounds)
    groups = defaultdict(list)
    for key in counts:
        level, x, y, _ = key.split('-')
        # One S3 size listing per group of adjacent rows, with individual
        # HEADs for the sparse upper levels.
        prefix = f'{level}-{x}-{y[:-1]}' if int(level) >= 8 else key
        groups[prefix].append(key)
    with ThreadPoolExecutor(max_workers=4) as pool:
        lengths = {k: n for group in pool.map(sizes, groups.items()) for k, n in group.items()}
    print('Window                   Tiles  Points in whole tiles       LAZ bytes   Level 10   Level 11')
    for label, window in windows():
        keys = [k for k in counts if intersects(cell(k, bounds), window)]
        n = sum(counts[k] for k in keys)
        size = sum(lengths[k] for k in keys)
        grid = [coverage(keys, window, bounds, level) for level in (10, 11)]
        print(f'{label:24} {len(keys):5} {n:22,} {size:15,} {grid[0]:>10} {grid[1]:>10}')


if __name__ == '__main__':
    main()
