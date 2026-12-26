#!/usr/bin/env python3
# Builds public/data/dubai.json from the free Overture Maps release (OpenStreetMap and others, ODbL).
# pip install pyarrow shapely; python3 tools/map.py. Keeps the download in a cache file beside the system temp folder.
# The Burj Khalifa is left out on purpose until its owner's approval question is settled (see DESIGN.md).
import concurrent.futures as cf, json, math, os, pickle, sys, tempfile
import pyarrow.compute as pc, pyarrow.fs as fs, pyarrow.parquet as pq
from shapely import wkb
from shapely.geometry import LineString, Point
from shapely.ops import substring

RELEASE = '2026-12-16.0'
BOX = (55.258, 25.188, 55.292, 25.232)
ORIGIN = (55.2752, 25.2120)
BURJ = (55.2742, 25.1972)
# The south-west carriageway from the Trade Centre end, and the carriageway coming the other way.
ROUTE_FROM, ROUTE_TO = (55.2851, 25.2261), (55.2662, 25.1988)

def fetch():
    cache = os.path.join(tempfile.gettempdir(), f'right-of-way-{RELEASE}.pkl')
    if os.path.exists(cache):
        return pickle.load(open(cache, 'rb'))
    ca = os.environ.get('AWS_CA_BUNDLE') or os.path.expanduser('~/.ccr/ca-bundle.crt')
    more = {'proxy_options': os.environ['HTTPS_PROXY']} if os.environ.get('HTTPS_PROXY') else {}
    if os.path.exists(ca):
        more['tls_ca_file_path'] = ca
    s3 = fs.S3FileSystem(anonymous=True, region='us-west-2', **more)
    x0, y0, x1, y1 = BOX

    def scan(theme, kind, cols):
        base = f'overturemaps-us-west-2/release/{RELEASE}/theme={theme}/type={kind}'
        def one(path):
            f = pq.ParquetFile(path, filesystem=s3)
            md = f.metadata
            at = {md.schema.column(i).path: i for i in range(md.num_columns)}
            out = []
            for g in range(md.num_row_groups):
                st = lambda n: md.row_group(g).column(at['bbox.' + n]).statistics
                if st('xmin').min > x1 or st('xmax').max < x0 or st('ymin').min > y1 or st('ymax').max < y0:
                    continue
                t = f.read_row_group(g, columns=[c for c in cols if c in f.schema_arrow.names] + ['bbox'])
                b = t['bbox'].combine_chunks()
                keep = pc.and_(pc.and_(pc.less_equal(b.field('xmin'), x1), pc.greater_equal(b.field('xmax'), x0)),
                               pc.and_(pc.less_equal(b.field('ymin'), y1), pc.greater_equal(b.field('ymax'), y0)))
                out += t.filter(keep).to_pylist()
            return out
        files = [i.path for i in s3.get_file_info(fs.FileSelector(base))]
        with cf.ThreadPoolExecutor(16) as ex:
            return [row for rows in ex.map(one, files) for row in rows]

    data = {'building': scan('buildings', 'building', ['geometry', 'height', 'num_floors', 'has_parts']),
            'part': scan('buildings', 'building_part', ['geometry', 'height', 'num_floors', 'min_height']),
            'road': scan('transportation', 'segment', ['geometry', 'class', 'subtype', 'names', 'road_flags', 'rail_flags'])}
    pickle.dump(data, open(cache, 'wb'))
    return data

K = 111320 * math.cos(math.radians(ORIGIN[1]))
def metres(c):  # x east, z south
    return ((c[0] - ORIGIN[0]) * K, (ORIGIN[1] - c[1]) * 111320)

def dm(pts):  # decimetres keep the file small
    return [v for p in pts for v in (round(p[0] * 10), round(p[1] * 10))]

def line(r):
    return LineString([metres(c) for c in wkb.loads(r['geometry']).coords])

def chain(pieces, start, end):
    """Follow one-way pieces (drawn in the direction of travel) from the piece nearest start towards end."""
    start, end = Point(metres(start)), Point(metres(end))
    way = (end.x - start.x, end.y - start.y)
    whole = [g for g in pieces if (g.coords[-1][0] - g.coords[0][0]) * way[0] + (g.coords[-1][1] - g.coords[0][1]) * way[1] > 0]
    head = min(whole, key=lambda g: g.distance(start))
    pts = list(head.coords)
    for _ in range(60):
        if Point(pts[-1]).distance(end) < 30:
            break
        nxt = min((g for g in whole if Point(g.coords[0]).distance(Point(pts[-1])) < 3), key=lambda g: Point(g.coords[-1]).distance(end), default=None)
        if nxt is None:
            break
        pts += list(nxt.coords)[1:]
    full = LineString(pts)
    a, b = full.project(start), full.project(end)
    assert b - a > 2500, f'route came out too short: {b - a:.0f} m'
    n = int((b - a) // 12)
    return [full.interpolate(a + (b - a) * i / n).coords[0] for i in range(n + 1)]

def smooth(pts, times=3):
    for _ in range(times):
        pts = [pts[0]] + [((a[0] + 2 * b[0] + c[0]) / 4, (a[1] + 2 * b[1] + c[1]) / 4) for a, b, c in zip(pts, pts[1:], pts[2:])] + [pts[-1]]
    return pts

def build(d):
    szr = [line(r) for r in d['road'] if r['subtype'] == 'road' and r['class'] == 'motorway' and r['names'] and 'الشيخ زايد' in r['names']['primary']]
    route = smooth(chain(szr, ROUTE_FROM, ROUTE_TO))
    back = smooth(chain(szr, ROUTE_TO, ROUTE_FROM))
    path, other = LineString(route), LineString(back)
    main = path.union(other)
    burj = Point(metres(BURJ))

    roads = []
    widths = {'motorway': 12, 'trunk': 11, 'primary': 10, 'secondary': 9, 'tertiary': 8, 'residential': 6, 'unclassified': 6, 'service': 4}
    for r in d['road']:
        if r['subtype'] != 'road' or r['class'] not in widths:
            continue
        flags = r['road_flags'] or []
        if any('is_tunnel' in f['values'] for f in flags):
            continue
        g = line(r)
        if g.distance(path) > (260 if r['class'] == 'service' else 600):
            continue
        # The two carriageways we drive on are drawn by the game itself.
        if r['class'] == 'motorway' and all(main.distance(g.interpolate(t, normalized=True)) < 4 for t in (0.1, 0.5, 0.9)):
            continue
        roads.append([widths[r['class']], 1 if any('is_bridge' in f['values'] for f in flags) else 0, dm(g.simplify(1.5).coords)])

    # The metro, only the parts above ground (a line is one long piece with its tunnel stretches marked).
    rail = []
    for r in d['road']:
        if r['subtype'] != 'rail' or r['class'] != 'subway':
            continue
        g = line(r)
        for f in r['rail_flags'] or []:
            if 'is_bridge' in f['values']:
                lo, hi = f.get('between') or (0, 1)
                near = substring(g, lo, hi, normalized=True).intersection(path.buffer(420))
                rail += [dm(x.simplify(1).coords) for x in getattr(near, 'geoms', [near]) if x.length > 80]

    buildings = []
    def add(r, base):
        h = r['height'] or (r['num_floors'] * 3.5 if r['num_floors'] else None)
        shape = wkb.loads(r['geometry'])
        for p in getattr(shape, 'geoms', [shape]):
            if p.geom_type != 'Polygon':
                continue
            ring = [metres(c) for c in p.exterior.coords]
            poly = LineString(ring)
            away = poly.distance(path)
            if poly.distance(burj) < 130 or away > (1600 if h and h > 110 else 420):
                continue
            # A footprint must never stand on the road being driven.
            if poly.distance(main) < 12 and base < 8:
                continue
            if not h and Point(ring[0]).distance(path) > 300:
                continue
            small = list(LineString(ring).simplify(1.2).coords)
            if len(small) >= 4:
                guess = 6 + (len(buildings) * 7 % 5) * 1.6
                buildings.append([round(h or guess), round(base), dm(small[:-1])])
    for r in d['building']:
        if not r['has_parts']:
            add(r, 0)
    for r in d['part']:
        add(r, r['min_height'] or 0)

    return {'release': RELEASE, 'credit': 'Map data © OpenStreetMap contributors, Overture Maps Foundation (ODbL)',
            'route': dm(route), 'back': dm(back), 'roads': roads, 'rail': rail, 'buildings': buildings}

if __name__ == '__main__':
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'data', 'dubai.json')
    result = build(fetch())
    with open(out, 'w') as f:
        json.dump(result, f, ensure_ascii=False, separators=(',', ':'))
    print(len(result['buildings']), 'buildings', len(result['roads']), 'roads', len(result['rail']), 'rail', len(result['route']) // 2, 'route points', os.path.getsize(out) // 1024, 'KB')
