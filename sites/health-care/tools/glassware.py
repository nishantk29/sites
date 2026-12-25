"""The glass at the foot of every page: laboratory glass on a shelf, as an X-ray sees it. Run `python3 glassware.py`.
Every vessel is a profile turned about its own axis, seen from a little above. The picture has two halves, both in grey:
above, how much glass each ray crosses; below, how much room there is inside, which glass.js fills with stain up to a level."""
from pathlib import Path
import json
import numpy as np
from PIL import Image

F = np.float32
WIDE, HIGH, S = 96, 20, 32  # centimetres, and pixels to a centimetre
FLOOR, LOOK = -8.6, np.radians(9)
OUT = Path(__file__).parent.parent / 'public/art/glassware.webp'


def turned(x, outer, inner):
    """Length of glass and of room along each ray. Profiles are [height above the shelf, radius], bottom to top."""
    oy, orr = np.array(outer, F).T; iy, ir = np.array(inner, F).T
    r = orr.max() + 0.3
    x0, x1 = int((x - r + WIDE / 2) * S), int((x + r + WIDE / 2) * S)
    X = ((np.arange(x0, x1, dtype=F) + 0.5) / S - WIDE / 2 - x)[None, :]
    Y = (HIGH / 2 - (np.arange(HIGH * S, dtype=F) + 0.5) / S - FLOOR)[:, None]
    glass, room = np.zeros((HIGH * S, x1 - x0), F), np.zeros((HIGH * S, x1 - x0), F)
    dz = 0.035
    for z in np.arange(-r, r, dz, dtype=F):
        y, d = Y / np.cos(LOOK) + z * np.tan(LOOK), np.sqrt(X * X + z * z)
        a = np.clip((np.interp(y, oy, orr, -1, -1) - d) / 0.045 + 0.5, 0, 1)
        b = np.clip((np.interp(y, iy, ir, -1, -1) - d) / 0.045 + 0.5, 0, 1)
        glass += np.maximum(a - b, 0); room += b
    return x0, x1, glass * dz / np.cos(LOOK), room * dz / np.cos(LOOK)


def arc(r, cy, a0, a1, n=24):
    """Part of a ball: heights and radii from one angle to another, measured from straight down."""
    return [[cy - r * np.cos(np.radians(a)), r * np.sin(np.radians(a))] for a in np.linspace(a0, a1, n)]


def straight(r, h, wall=0.16, floor=0.3, lip=0.22):
    return [[0, r - 0.25], [0.25, r], [h - 0.35, r], [h - 0.1, r + lip], [h, r + lip * 0.6]], [[floor, r - wall - 0.2], [floor + 0.2, r - wall], [h - 0.3, r - wall], [h, r - wall + lip * 0.4]]


def cone(r, h, neck, wall=0.16):
    s = h - 3.6
    return [[0, r - 0.35], [0.35, r], [0.8, r - 0.05], [s, neck + 0.12], [s + 0.6, neck], [h - 0.4, neck], [h - 0.12, neck + 0.32], [h, neck + 0.2]], [[0.28, r - 0.5], [0.6, r - wall - 0.03], [0.9, r - wall - 0.1], [s, neck - wall + 0.1], [s + 0.6, neck - wall], [h, neck - wall]]


def ball(r, h, neck, wall=0.16, low=0.35):
    """A round flask that stands on a small flat."""
    top = 180 - np.degrees(np.arcsin(neck / r)) ; cy = r - low
    return [[0, r * 0.35], *arc(r, cy, 24, top), [h - 0.4, neck], [h - 0.12, neck + 0.3], [h, neck + 0.2]], [*arc(r - wall, cy, 22, 180 - np.degrees(np.arcsin((neck - wall) / (r - wall)))), [h, neck - wall]]


def tube(r, h, up, wall=0.12):
    return [[y + up, v] for y, v in [*arc(r, r, 2, 90, 14), [h - 0.2, r], [h, r + 0.16]]], [[y + up, v] for y, v in [*arc(r - wall, r, 2, 90, 14), [h, r - wall]]]


def dish(r, up):
    return [[up, r - 0.1], [up + 0.12, r], [up + 1.35, r]], [[up + 0.16, r - 0.2], [up + 0.3, r - 0.13], [up + 1.35, r - 0.13]]


# What stands where: its middle, its profiles, how full, and which stain.
SHELF = [
    (-42.5, straight(1.7, 16.2), 9.6, 'blue'), (-34.2, straight(4.3, 10.2), 5.2, 'green'), (-23.4, ball(4.5, 15.6, 1.35), 4.6, 'violet'),
    (-12.4, dish(4.4, 0), 0.75, 'amber'), (-12.4, dish(4.4, 1.55), 2.3, 'violet'), (-12.4, dish(4.4, 3.1), 3.85, 'blue'),
    (-1.0, cone(5.3, 14.2, 1.55), 5.0, 'violet'),
    (7.2, tube(1.05, 12.6, 0.5), 7.6, 'blue'), (10.2, tube(1.05, 12.6, 0.5), 5.4, 'green'), (13.2, tube(1.05, 12.6, 0.5), 8.6, 'amber'), (16.2, tube(1.05, 12.6, 0.5), 4.4, 'violet'),
    (25.4, ball(3.9, 17.0, 0.85), 5.9, 'amber'), (34.2, straight(3.5, 8.0), 3.6, 'blue'), (42.6, cone(3.9, 10.6, 1.25), 3.8, 'green'),
]


def main():
    glass, room, levels = np.zeros((HIGH * S, WIDE * S), F), np.zeros((HIGH * S, WIDE * S), F), []
    for x, (outer, inner), level, stain in SHELF:
        x0, x1, g, v = turned(x, outer, inner); glass[:, x0:x1] += g; room[:, x0:x1] = np.maximum(room[:, x0:x1], v)
        r = float(np.interp(level, *np.array(inner).T)); wide = max(p[1] for p in outer)
        low = inner[0][0]
        levels.append([round(x, 2), round(wide + 0.1, 2), round(level, 2), round(r, 2), round(low, 2), stain])
    # The measures printed on the tall one, the beaker and the cone, and the rack that holds the tubes.
    X = (np.arange(WIDE * S) + 0.5) / S - WIDE / 2; Y = HIGH / 2 - (np.arange(HIGH * S) + 0.5) / S - FLOOR
    def bar(a, b, low, high, mu): glass[np.ix_((Y > low) & (Y < high), (X > a) & (X < b))] += mu
    for k in range(13): bar(-42.4, -41.9 if k % 5 else -41.4, 2.0 + k, 2.07 + k, 0.8)
    for k in range(6): bar(-33.4, -32.6 if k % 2 else -32.0, 2.0 + k * 1.1, 2.08 + k * 1.1, 0.7)
    for k in range(4): bar(-0.6, 0.6 if k % 2 else 0.1, 2.4 + k * 1.2, 2.48 + k * 1.2, 0.7)
    for h in (3.4, 9.6): bar(5.0, 18.4, h, h + 0.42, 0.42)
    for x in (5.0, 18.0): bar(x, x + 0.4, 0, 11.0, 0.42)
    bar(-WIDE, WIDE, -0.62, -0.14, 0.6); bar(-WIDE, WIDE, -0.2, -0.14, 0.7); bar(-WIDE, WIDE, -0.62, -0.56, 0.7)  # the shelf itself
    sheet = np.vstack([1 - np.exp(-glass * 0.92), np.clip(room / 10.4, 0, 1) ** 0.5])
    Image.fromarray((sheet * 255).round().astype(np.uint8), 'L').convert('RGB').save(OUT, quality=72, method=6)
    print(OUT.stat().st_size, json.dumps(levels))


if __name__ == '__main__': main()
