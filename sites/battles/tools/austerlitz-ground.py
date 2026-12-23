"""Makes Austerlitz's ground from real elevation data: public/austerlitz/ground.webp and public/js/austerlitz/land.js.

Run: python3 tools/austerlitz-ground.py <cache folder>   (needs numpy, scipy, Pillow)
Source: Terrain Tiles on AWS (Mapzen), here EU-DEM (Copernicus) and SRTM (USGS). One unit is 100 m; x is east, z is south;
0,0 is 49.140 N, 16.775 E. The image holds metres above 170, times 8, as a 12-bit number in red (high byte) and
green (low byte), and which pond a point is in, in blue.
The ponds of 1805 are drained today. Here they are the flat basins that remain, filled to a level that fits the old
dyke, so their shores are approximate. Streams follow the lowest ground between known villages.
"""
import heapq, io, json, math, os, sys, urllib.request
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, label

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = sys.argv[1]
Z, XS, YS = 12, range(2236, 2241), range(1401, 1406)
LAT, LON, HALF, N = 49.140, 16.775, 100, 401
os.makedirs(CACHE, exist_ok=True)


def tile(x, y):
    path = f'{CACHE}/{Z}-{x}-{y}.png'
    if not os.path.exists(path):
        urllib.request.urlretrieve(f'https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{Z}/{x}/{y}.png', path)
    p = np.asarray(Image.open(path).convert('RGB')).astype(np.float64)
    return p[..., 0] * 256 + p[..., 1] + p[..., 2] / 256 - 32768


world = np.concatenate([np.concatenate([tile(x, y) for x in XS], 1) for y in YS], 0)


def sample(u, v):
    lon = LON + u * 100 / (111320 * math.cos(math.radians(LAT)))
    lat = LAT - v * 100 / 111200
    x = ((lon + 180) / 360 * 2 ** Z - XS[0]) * 256 - 0.5
    y = ((1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * 2 ** Z - YS[0]) * 256 - 0.5
    i, j = np.floor(x).astype(int), np.floor(y).astype(int)
    a, b = x - i, y - j
    return (world[j, i] * (1 - a) + world[j, i + 1] * a) * (1 - b) + (world[j + 1, i] * (1 - a) + world[j + 1, i + 1] * a) * b


axis = np.linspace(-HALF, HALF, N)
X, ZZ = np.meshgrid(axis, axis)
h = gaussian_filter(sample(X, ZZ), 1.3)
cell = lambda x, z: (int(round((z + HALF) * 2)), int(round((x + HALF) * 2)))


def segment(ax, az, bx, bz):
    """Distance of every grid point from a line."""
    dx, dz = bx - ax, bz - az
    t = np.clip(((X - ax) * dx + (ZZ - az) * dz) / (dx * dx + dz * dz), 0, 1)
    return np.hypot(X - ax - t * dx, ZZ - az - t * dz)


# The dyke between the two southern ponds, where the last Allied columns got away.
DYKE = (-44.5, 57.2, -33.6, 58.6)
dyke = segment(*DYKE)
ponds = np.zeros_like(h)
for n, level, seed, box in (
    (3, 190.6, (-30, 51), (-48, 38, -3, 63)),     # Satschan
    (2, 188.4, (-45, 66), (-61, 55, -31, 74)),    # Menitz
    (1, 209.6, (-35.5, -2), (-39.5, -10, -31, 9)),   # Kobelnitz
):
    x0, z0, x1, z1 = box
    open_ = (h < level) & (dyke > 0.5) & (np.abs((X * 2 - x0 - x1) / (x1 - x0)) ** 3 + np.abs((ZZ * 2 - z0 - z1) / (z1 - z0)) ** 3 < 1)
    parts, _ = label(open_)
    here = parts[cell(*seed)]
    if not here:
        near = np.where(parts > 0, np.hypot(X - seed[0], ZZ - seed[1]), 1e9)
        here = parts[np.unravel_index(near.argmin(), near.shape)]
    mask = gaussian_filter((parts == here).astype(float), 1.6) > 0.5
    mask &= dyke > 0.5
    ponds[mask] = n
    h[mask] = level - 0.6
    print('pond', n, 'square km', mask.sum() * 0.0025)
h = np.where(dyke < 0.45, np.maximum(h, 191.6), h)


def course(points):
    """The lowest way from point to point: walks the grid, paying for every metre above the valley floor."""
    path = []
    floor = h - gaussian_filter(h, 14)
    cost = 0.15 + np.clip(floor + 12, 0, None) ** 2 * 0.02
    for a, b in zip(points, points[1:]):
        s, e = cell(*a), cell(*b)
        best, back, heap = {s: 0}, {}, [(0, s)]
        while heap:
            d, p = heapq.heappop(heap)
            if p == e:
                break
            if d > best[p]:
                continue
            for dj, di in ((0, 1), (1, 0), (0, -1), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1)):
                q = (p[0] + dj, p[1] + di)
                if not (0 <= q[0] < N and 0 <= q[1] < N):
                    continue
                nd = d + cost[q] * math.hypot(dj, di) + max(0, h[q] - h[p]) * 0.6
                if nd < best.get(q, 1e18):
                    best[q] = nd
                    back[q] = p
                    heapq.heappush(heap, (nd, q))
        leg, p = [], e
        while p != s:
            leg.append(p)
            p = back[p]
        path += [s] + leg[::-1]
    pts = np.array([[axis[i], axis[j]] for j, i in path])
    for _ in range(3):
        pts[1:-1] = (pts[:-2] + 2 * pts[1:-1] + pts[2:]) / 4
    keep = pts[::5].tolist() + [pts[-1].tolist()]
    return [[round(x, 1), round(z, 1)] for x, z in keep]


streams = {
    'goldbach': course([(-46, -76), (-36, -40), (-33, -25), (-28, -13), (-35, 0), (-34.5, 12), (-37, 27), (-42.5, 40), (-47, 47), (-55, 57)]),
    'bosenitz': course([(-10, -78), (-14, -52), (-15, -32), (-20, -19), (-27, -13)]),
    'rausnitz': course([(44, -74), (35, -40), (34, 12)]),
    'littawa': course([(96, -10), (60, -2), (20, 28), (-7, 43)]),
}
v = np.clip(np.round((h - 170) * 8), 0, 65535).astype(int)
img = np.stack([v >> 8, v & 255, (ponds * 80).astype(int)], -1).astype(np.uint8)
Image.fromarray(img).save(f'{HERE}/../public/austerlitz/ground.webp', lossless=True, quality=100, method=6, exact=True)
with open(f'{HERE}/../public/js/austerlitz/land.js', 'w') as f:
    f.write('// Written by tools/austerlitz-ground.py from elevation data; do not edit by hand. Streams as [x, z] points, 100 m to a unit.\n')
    f.write(f'export const DYKE = {json.dumps(DYKE)};\nexport const STREAMS = {{\n')
    for k, pts in streams.items():
        f.write(f'  {k}: {json.dumps(pts)},\n')
    f.write('};\n')
for n, p in dict(pratzeberg=(-9, 13), vinohrady=(6, -11), santon=(-9, -54), puntowitz=(-24, -14), zuran=(-27, -52)).items():
    j, i = cell(*p)
    print(n, round(h[j - 6:j + 7, i - 6:i + 7].max()), 'm')
