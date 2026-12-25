"""The things on the light box. `python3 objects.py` writes public/art/<name>.webp; add names to draw only those."""
import sys
from pathlib import Path
import numpy as np
from film import Film, box, capsule, cylinder, egg, turn

OUT = Path(__file__).parent.parent / 'public' / 'art'
SKIN, PLASTIC, PAPER, GLASS, STEEL, BRASS = 0.16, 0.42, 0.3, 0.9, 3.2, 3.6


def ring(cx, cy, r, n=72, a0=0, a1=360):
    t = np.radians(np.linspace(a0, a1, n)); return [(cx + r * np.cos(k), cy + r * np.sin(k)) for k in t]


def coin(f, x, y, z, r, rot=None, mu=2.4):
    f.solid(cylinder(r, 0.075, 0.02), mu, (x, y, z), rot)
    f.pipe(r, r * 0.9, 0.1, mu, (x, y, z), rot)


def pills():
    f = Film(20, 13, 54, turn(12, -16, -62))
    # the bottle: a hollow cylinder, with a neck, and a ribbed cap
    f.hollow(cylinder(3.0, 5.0, 0.35), cylinder(2.82, 4.85, 0.3), 1.25, (0, -1, 0))
    f.pipe(2.55, 2.38, 0.8, 1.25, (0, 4.6, 0))
    f.hollow(cylinder(3.02, 0.95, 0.2), cylinder(2.8, 0.85, 0.1), 1.5, (0, 5.0, 0), None, (0, 4.85, 0))
    f.pipe(2.5, 2.36, 0.55, 1.2, (0, 5.2, 0))
    for k in range(44):
        a = 2 * np.pi * k / 44; f.solid(box(0.07, 0.8, 0.09, 0.03), 1.8, (3.05 * np.cos(a), 5.0, 3.05 * np.sin(a)), turn(0, -np.degrees(a), 0))
    f.pipe(3.05, 3.01, 2.6, 2.4, (0, -1.4, 0))  # the label
    rng = np.random.default_rng(11); put = []
    for _ in range(6000):
        if len(put) == 34: break
        r, a, y = 2.05 * np.sqrt(rng.random()), rng.random() * 6.28, -5.1 + 5.9 * rng.random() ** 1.15
        p = np.array([r * np.cos(a), y, r * np.sin(a)])
        if all(np.linalg.norm(p - q) > 1.02 for q in put): put.append(p)
    for i, p in enumerate(put):
        rot = turn(rng.uniform(-80, 80), rng.uniform(0, 180), rng.uniform(-90, 90))
        if i % 3:  # a capsule: a thin shell full of beads
            f.hollow(capsule(0.62, 0.4), capsule(0.62, 0.35), 1.5, p, rot); f.solid(capsule(0.5, 0.33), 0.5, p, rot)
            f.pipe(0.43, 0.4, 0.34, 1.5, p + rot @ np.array([0, 0.3, 0]), rot)
        else: f.solid(cylinder(0.55, 0.2, 0.12), 1.5, p, rot)
    return f, 0.95


def wallet():
    f = Film(24, 17, 52, turn(0, 0, -9))
    for z, s in ((0.5, 1), (-0.5, 1), (0.2, 0.97), (-0.2, 0.97)): f.solid(box(9.6 * s, 6.1 * s, 0.1, 0.09), 0.36, (0, 0, z))
    f.hollow(box(9.7, 6.2, 0.62, 0.55), box(9.5, 6.0, 0.6, 0.5), 0.5)
    for k in range(64):  # stitches
        for y in (-5.75, 5.75): f.solid(capsule(0.09, 0.035), 5, (-9.1 + k * 0.2889, y, 0.62), turn(0, 0, 78))
    for k in range(39):
        for x in (-9.25, 9.25): f.solid(capsule(0.09, 0.035), 5, (x, -5.5 + k * 0.2889, 0.62), turn(0, 0, 12))
    # notes, standing a little out of the top
    f.solid(box(8.4, 4.2, 0.03), 2.4, (-0.2, 2.9, -0.35)); f.solid(box(8.4, 4.2, 0.03), 2.0, (0.3, 2.5, -0.38), turn(0, 0, 1.6))
    f.pipe(1.7, 1.55, 0.03, 7, (-0.2, 2.9, -0.35), turn(90))
    # cards: a plastic sheet, a chip, a magnetic strip, raised numbers
    for i, (x, y, a) in enumerate(((-3.6, -1.9, 0), (-3.3, -0.4, 0.8), (-3.7, 1.0, -0.6))):
        c, r = np.array([x, y, 0.1 + 0.1 * i]), turn(0, 0, a)
        f.hollow(box(4.28, 2.7, 0.045, 0.02), box(4.2, 2.62, 0.05), 8, c, r); f.solid(box(4.28, 2.7, 0.045, 0.02), 4.4, c, r)
    c = np.array([-3.7, 1.0, 0.35])
    f.solid(box(0.6, 0.48, 0.06, 0.05), 7, c + [-2.9, 0.35, 0])
    for k in (-0.2, 0.2): f.solid(box(0.6, 0.02, 0.08), 9, c + [-2.9, 0.35 + k, 0])
    for k in range(16): f.solid(box(0.12, 0.17, 0.05, 0.03), 9, c + [-3.5 + k * 0.4 + (k // 4) * 0.22, -0.75, 0])
    for k in range(11): f.solid(box(0.09, 0.11, 0.04, 0.03), 8, c + [-3.5 + k * 0.29, -1.75, 0])
    # the coin pocket
    f.hollow(box(3.6, 3.1, 0.34, 0.3), box(3.5, 3.0, 0.3, 0.25), 0.8, (5.0, -1.9, 0.2))
    for x, y, r, rx, ry in ((3.6, -3.3, 1.21, 6, 4), (5.6, -3.55, 0.95, 4, -9), (4.7, -1.7, 1.06, -5, 12), (6.9, -2.9, 1.21, 14, 3), (6.6, -0.9, 0.9, -8, 8)):
        coin(f, x, y, 0.25, r, turn(90 + rx, 0, 0) @ turn(0, 0, ry), 4.2)
    f.pipe(0.55, 0.2, 0.2, 5, (5.0, 1.55, 0.6), turn(90)); f.pipe(0.85, 0.7, 0.08, 7, (5.0, 1.55, 0.6), turn(90))
    # a door key
    f.pipe(0.95, 0.6, 0.1, 5, (2.6, 4.0, 0.2), turn(90)); f.solid(box(1.9, 0.27, 0.1), 5, (5.3, 4.0, 0.2))
    for k, h in enumerate((0.3, 0.16, 0.34, 0.2, 0.3)): f.solid(box(0.16, h, 0.1), 5, (4.9 + k * 0.42, 3.75 - h / 2, 0.2))
    return f, 0.62


def stethoscope():
    f = Film(24, 26, 40)
    head, fork = (-5.2, -8.2, 0), (2.2, 1.0, 0)
    f.tube([(-4.0, -7.0, 0.3), (-1.4, -6.6, 0.6), (3.6, -9.4, 0.4), (7.6, -6.6, 0), (6.0, -2.4, -0.4), fork], 0.52, 1.0, 0.24)
    for s in (-1, 1):
        f.tube([fork, (2.2 + s * 0.8, 2.4, 0), (2.2 + s * 3.2, 5.4, 0), (2.2 + s * 3.7, 7.6, 0)], 0.46, 1.0, 0.22)
        f.tube([(2.2 + s * 3.6, 6.4, 0), (2.2 + s * 3.75, 8.6, 0), (2.2 + s * 3.0, 11.0, 0.2), (2.2 + s * 1.7, 12.0, 0.5)], 0.27, 5, 0.15)
        f.solid(egg(0.62, 0.45, 0.45), 1.2, (2.2 + s * 1.35, 12.1, 0.55), turn(0, 0, s * -24)); f.solid(cylinder(0.16, 0.3), 6, (2.2 + s * 1.6, 12.05, 0.5), turn(0, 0, 70 * s))
    f.tube([(2.2 - 2.9, 5.0, 0), (2.2, 3.9, 0.3), (2.2 + 2.9, 5.0, 0)], 0.09, 7)  # the spring
    f.solid(egg(0.95, 0.9, 0.62), 0.9, fork)
    f.solid(cylinder(0.2, 0.9), 5, (-4.35, -7.35, 0.2), turn(0, 0, -47))
    r = turn(78, 14, 0)  # the chest piece, tipped towards us
    f.solid(cylinder(2.25, 0.34, 0.12), 1.6, head, r); f.pipe(2.35, 1.95, 0.5, 2.4, head, r)
    f.solid(cylinder(0.62, 0.75, 0.1), 3, head, r); c = np.array(head) + r @ np.array([0, 1.15, 0])
    f.solid(cylinder(1.35, 0.3, 0.1, 1.55), 1.9, c, r); f.pipe(1.65, 1.35, 0.32, 2.2, c, r)
    return f, 0.62


def ambulance():
    f = Film(64, 32, 21)
    body = [(-29, -8.5), (-29, 10.4), (-28, 11.6), (9.0, 11.6), (10.2, 10.8), (10.4, 7.4), (13.0, 7.0), (18.6, 0.8), (26.4, -1.2), (28.4, -2.8), (28.9, -8.5)]
    wells = [ring(-17.5, -9.3, 5.4), ring(18.8, -9.3, 5.4)]
    f.skin([body], 0.06, 20, 0.3, wells)
    f.plate([[(-28.4, 8.8), (9.6, 8.8), (9.6, 11.2), (-28.4, 11.2)]], 0.05, 3)
    window = [(11.4, 1.4), (11.4, 5.9), (12.8, 5.9), (17.4, 1.4)]
    f.plate([window], -0.06, 5); f.skin([window], 0.25, 4, 0.16)
    f.skin([[(1.6, -8), (1.6, 6.6), (9.6, 6.6), (9.6, -8)]], 0.12, 4, 0.14); f.skin([[(10.9, -8), (10.9, 6.6), (18.4, 0.4), (18.4, -3.6), (14.6, -8)]], 0.12, 4, 0.14)
    f.skin([[(3, 1.4), (3, 5.4), (8.4, 5.4), (8.4, 1.4)]], 0.2, 4, 0.14)
    for a, b in ((-29, -23.2), (-11.8, 13.2)): f.solid(box((b - a) / 2, 0.5, 6, 0.2), 0.12, ((a + b) / 2, -8.6, 0))
    f.solid(box(27, 0.45, 1.2), 0.5, (0, -9.5, 0))  # the frame rail
    f.tube([(16, -9.8, 2), (4, -10.4, 2), (-6, -10.2, 2), (-26, -9.8, 2)], 0.5, 1.2, 0.38); f.solid(egg(4, 1, 2.2), 0.3, (-4, -10.4, 2))
    for x in (-17.5, 18.8):
        for z in (-8, 8):
            f.pipe(4.5, 2.9, 1.4, 0.13, (x, -9.3, z), turn(90)); f.pipe(4.4, 4.15, 1.2, 0.5, (x, -9.3, z), turn(90))
            f.pipe(2.95, 2.55, 1.0, 0.9, (x, -9.3, z), turn(90)); f.solid(cylinder(0.95, 0.7), 0.8, (x, -9.3, z), turn(90))
            for k in range(6):
                a = np.radians(60 * k + (8 if z > 0 else 0)); f.solid(box(0.34, 1.1, 0.4, 0.1), 1.0, (x + 1.8 * np.cos(a), -9.3 + 1.8 * np.sin(a), z), turn(0, 0, np.degrees(a) - 90))
        f.tube([(x, -9.3, -7), (x, -9.3, 7)], 0.5, 0.25, smooth=False)
    # engine, seats, wheel
    f.solid(box(3.0, 2.0, 3, 0.4), 0.2, (22.6, -4.6, 0)); f.solid(box(2.4, 0.7, 2.4, 0.2), 0.3, (22.6, -2.1, 0))
    for k in range(4): f.solid(cylinder(0.5, 1.7), 0.55, (20.6 + k * 1.33, -4.3, 0))
    for r, y in ((1.2, -5.4), (0.8, -3.1)): f.pipe(r, r * 0.6, 0.5, 1.2, (26.2, y, 0), turn(0, 0, 90) @ turn(0, 0, 0))
    for x in (12.6,): f.solid(box(2.0, 0.7, 3, 0.4), 0.16, (x, -4.8, 0)); f.solid(box(0.7, 3.2, 3, 0.4), 0.16, (x - 2.1, -1.4, 0), turn(0, 0, 10)); f.solid(box(0.45, 0.8, 1.4, 0.3), 0.3, (x - 2.7, 2.6, 0), turn(0, 0, 10))
    f.tube([(17.6, -2.6, 0), (15.9, -0.6, 0)], 0.16, 2, smooth=False); f.solid(cylinder(1.9, 0.12, 0.1), 0.8, (15.8, -0.5, 0), turn(0, 0, 40))
    # inside: the stretcher with its folding legs, cupboards, oxygen, a drip
    f.solid(box(9.4, 0.55, 3, 0.4), 0.16, (-13.6, -1.1, 0)); f.solid(box(3.2, 0.5, 3, 0.4), 0.2, (-21.4, 0.8, 0), turn(0, 0, -32)); f.solid(egg(1.7, 0.7, 2.4), 0.12, (-22.6, 2.1, 0), turn(0, 0, -30))
    for z in (-2, 2):
        f.tube([(-24, -2.0, z), (-4.2, -2.0, z)], 0.22, 1.6, 0.12, False); f.tube([(-21, -2.0, z), (-9.5, -7.2, z)], 0.2, 1.6, 0.1, False); f.tube([(-7, -2.0, z), (-18.5, -7.2, z)], 0.2, 1.6, 0.1, False); f.tube([(-22, -7.2, z), (-6, -7.2, z)], 0.2, 1.6, 0.1, False)
        for x in (-21.4, -6.6): f.pipe(0.62, 0.25, 0.3, 1.4, (x, -7.5, z), turn(90))
    for x0, x1, y0, y1 in ((-27.8, -20.4, 4.8, 8.6), (-20.2, -12.8, 4.8, 8.6), (-12.6, -5.2, 4.8, 8.6)): f.skin([[(x0, y0), (x0, y1), (x1, y1), (x1, y0)]], 0.12, 3.4, 0.12)
    rng = np.random.default_rng(4)
    for x in np.arange(-27, -6, 1.5):
        h = rng.uniform(0.6, 1.3); f.hollow(cylinder(0.5, h, 0.15), cylinder(0.4, h - 0.1), 0.6, (x, 4.95 + h, 0))
    f.hollow(cylinder(1.15, 4.4, 1.1), cylinder(0.85, 4.1, 0.8), 0.8, (-2.4, -2.9, 0)); f.solid(cylinder(0.35, 0.7), 1.8, (-2.4, 2.0, 0)); f.solid(box(0.8, 0.22, 0.3), 1.8, (-2.4, 2.6, 0))
    f.tube([(-9.6, 8.6, 0), (-9.6, 4.4, 0)], 0.1, 2, smooth=False); f.solid(egg(0.95, 1.35, 0.4), 0.7, (-9.6, 3.2, 0)); f.tube([(-9.6, 2.0, 0), (-9.9, 0.8, 0.4), (-12, 0.2, 0.6), (-14, -0.4, 0.6)], 0.07, 2.2)
    # the lights on the roof
    f.hollow(box(4.6, 0.9, 5, 0.5), box(4.4, 0.7, 4.9, 0.4), 0.2, (3.6, 12.6, 0))
    for x in (0.6, 3.6, 6.6): f.solid(cylinder(0.55, 0.6, 0.2), 0.9, (x, 12.5, 0)); f.hollow(egg(1.1, 0.75, 1.1), egg(0.95, 0.6, 0.95), 0.9, (x, 12.5, 0))
    f.solid(egg(0.5, 1.1, 1.4), 0.5, (28.2, -3.9, 5)); f.solid(box(0.35, 0.8, 5, 0.2), 0.3, (29.1, -8.0, 0)); f.solid(box(0.35, 0.8, 5, 0.2), 0.3, (-29.2, -8.6, 0))
    return f, 1.0


def bill():
    f = Film(25, 18, 50, turn(0, 0, 7))
    f.solid(box(10.6, 7.0, 0.05), 1.1); f.solid(box(10.6, 7.0, 0.05), 1.1, (0, 0, -0.4))
    f.plate([[(-10.6, 7.0), (0, -0.9), (10.6, 7.0)]], 1.6, 0.1); f.plate([[(-10.6, -7.0), (-1.4, 0.4), (1.4, 0.4), (10.6, -7.0)]], 1.2, 0.1)
    for a, b in (((-10.6, 7.0), (0, -0.9)), ((0, -0.9), (10.6, 7.0)), ((-10.6, -7.0), (-1.4, 0.4)), ((1.4, 0.4), (10.6, -7.0))): f.tube([(*a, 0), (*b, 0)], 0.05, 5, smooth=False)
    # the letter inside, folded in three, a little crooked; its print shows from every fold
    r = turn(0, 0, -2.4)
    for z in (-0.1, 0, 0.1): f.solid(box(9.3, 5.4, 0.04), 1.5, (0.2, -0.5, z), r)
    put = lambda x, y: r @ np.array([x, y, 0]) + np.array([0.2, -0.5, 0])
    rng = np.random.default_rng(8)
    for k, y in enumerate((3.9, 2.9, 1.9, 0.9, -0.1, -1.1)):
        w = rng.uniform(1.8, 3.4)
        x = -8.3
        for _ in range(3 if k % 2 else 2):
            f.solid(box(w / 2, 0.16, 0.05, 0.04), 9, put(x + w / 2, y), r); x += w + 0.4; w = rng.uniform(0.9, 2.2)
        for c in (3.2, 5.6, 8.0):
            v = rng.uniform(0.9, 1.5); f.solid(box(v / 2, 0.16, 0.05, 0.04), 9 if c < 7 else 14, put(c - v / 2 + 0.3, y), r)
    f.solid(box(8.6, 0.05, 0.05), 12, put(0, -2.0), r); f.solid(box(1.5, 0.34, 0.05, 0.04), 16, put(6.8, -3.1), r); f.solid(box(1.2, 0.22, 0.05, 0.04), 12, put(2.4, -3.1), r)
    # a paper clip
    x, y = -6.6, 6.0
    bow = lambda cx, cy, r, a0, a1: [(cx + r * np.cos(a), cy + r * np.sin(a)) for a in np.radians(np.linspace(a0, a1, 9))]
    clip = [(x - 0.8, y - 2.4), *bow(x, y + 1.1, 0.8, 180, 0), *bow(x + 0.12, y - 3.6, 0.68, 0, -180), *bow(x - 0.06, y + 0.5, 0.5, 180, 0), (x + 0.44, y - 2.2)]
    f.tube([(a, b, 0.3) for a, b in clip], 0.105, 9, smooth=False)
    for cx, cy, q, rx, ry in ((7.6, -5.0, 1.21, 9, 5), (9.3, -6.6, 1.06, -7, 12), (5.7, -6.7, 0.95, 4, -6)): coin(f, cx, cy, 0.8, q, turn(90 + rx, 0, 0) @ turn(0, 0, ry), 3.4)
    return f, 0.6


def hospital():
    f = Film(60, 46, 20)
    def wall(x0, y0, x1, y1, mu=1.0): f.solid(box((x1 - x0) / 2, (y1 - y0) / 2, 0.5), mu, ((x0 + x1) / 2, (y0 + y1) / 2, 0))
    f.plate([[(-26, -19), (-26, 9), (-10, 9), (-10, 19), (12, 19), (12, 3), (27, 3), (27, -19)]], 0.16, 1)
    floors = [(-26, 27, -19), (-26, 27, -11.7), (-26, 27, -4.4), (-26, 27, 2.6), (-26, 12, 9), (-10, 12, 14), (-10, 12, 19)]
    for a, b, y in floors: wall(a, y - 0.32, b, y + 0.32, 1.7)
    for x, y0, y1 in ((-26, -19, 9), (27, -19, 2.6), (12, -19, 19), (-10, -19, 19), (-18, -11.7, 9), (4.6, -19, 19), (8.6, -19, 19), (19.4, -19, 2.6), (-3, -11.7, 14)): wall(x - 0.22, y0, x + 0.22, y1, 1.5)
    wall(-31, -20.4, 31, -19.2, 0.8)
    def bed(x, y, flip=1, person=True):
        f.solid(box(2.3, 0.3, 0.6, 0.2), 0.8, (x, y + 1.55, 0)); f.solid(box(1.0, 0.26, 0.6, 0.2), 0.8, (x - 2.5 * flip, y + 2.1, 0), turn(0, 0, -34 * flip)); f.solid(box(0.12, 0.95, 0.5), 1.8, (x + 2.4 * flip, y + 1.6, 0))
        for s in (-1.7, 1.7): f.solid(box(0.09, 0.6, 0.4), 1.8, (x + s, y + 0.75, 0)); f.pipe(0.24, 0.1, 0.3, 2, (x + s, y + 0.25, 0), turn(90))
        if person: f.solid(egg(0.55, 0.62, 0.5), 1.5, (x - 2.75 * flip, y + 3.05, 0)); f.solid(capsule(1.0, 0.42), 0.9, (x - 1.2 * flip, y + 2.3, 0), turn(0, 0, 70 * flip)); f.solid(capsule(1.0, 0.28), 1.2, (x + 0.9 * flip, y + 2.15, 0), turn(0, 0, 90))
        f.tube([(x - 4.0 * flip, y + 0.3, 0), (x - 4.0 * flip, y + 5.0, 0)], 0.08, 4, smooth=False); f.solid(egg(0.34, 0.55, 0.3), 1.4, (x - 4.0 * flip, y + 4.5, 0))
    def person(x, y, lean=0):
        r = turn(0, 0, lean); p = lambda a, b: np.array([x, y, 0]) + r @ np.array([a, b, 0])
        f.solid(egg(0.55, 0.66, 0.5), 1.5, p(0, 4.35)); f.solid(capsule(0.75, 0.52), 0.8, p(0, 2.85), r); f.solid(capsule(0.7, 0.07), 4, p(0, 2.9), r)
        for s in (-1, 1): f.solid(capsule(0.8, 0.22), 1.2, p(s * 0.26, 1.05), r); f.solid(capsule(0.7, 0.16), 1.2, p(s * 0.68, 2.8), r @ turn(0, 0, s * 12))
    for x, y, s in ((-22, 2.9, 1), (-14, 2.9, 1), (-22, -4.1, 1), (0.8, 2.9, 1), (0.8, 9.3, 1), (-6.4, 9.3, 1), (15.6, -4.1, -1), (23.2, -4.1, -1)): bed(x, y, s)
    person(-12.6, -4.1); person(-16.2, -4.1); person(2.4, -11.4); person(-24, -18.7); person(22.6, -18.7, 3); person(25, -18.7); person(-6.6, 3); person(-1.4, -4.1); person(8, 14.3)
    # the operating room: a table and its lamp. The scanner: a ring with a bed through it
    bed(-1.0, -11.4, 1); f.tube([(-0.6, -4.8, 0), (-0.6, -6.2, 0)], 0.12, 3, smooth=False); f.solid(egg(1.5, 0.45, 1), 1.3, (-0.6, -6.5, 0))
    f.pipe(2.9, 1.5, 0.5, 1.1, (-14.2, -8.3, 0), turn(90)); f.pipe(2.9, 2.6, 0.5, 1.6, (-14.2, -8.3, 0), turn(90)); f.solid(box(3.8, 0.2, 0.5, 0.1), 1.3, (-16.2 + 2.6, -9.1, 0)); f.solid(box(2.2, 0.35, 0.5), 1.0, (-14.2, -11.1, 0))
    # lift, stairs, front doors, a helipad and a mast
    f.skin([[(5.1, -3.9), (5.1, 1.5), (8.1, 1.5), (8.1, -3.9)]], 1.2, 1, 0.2); person(6.6, -4.0); f.tube([(6.6, 1.5, 0), (6.6, 18.5, 0)], 0.06, 5, smooth=False); f.pipe(0.7, 0.4, 0.3, 2, (6.6, 18.0, 0), turn(90))
    for fl, y in enumerate((-19, -11.7, -4.4)):
        for k in range(9): wall(12.6 + k * 0.72, y + 0.5 + k * 0.72, 13.32 + k * 0.72, y + 0.72 + k * 0.72, 2.2)
    f.skin([[(-9, -18.6), (-9, -13.4), (-6, -13.4), (-6, -18.6)], [(-5.8, -18.6), (-5.8, -13.4), (-2.8, -13.4), (-2.8, -18.6)]], 1.2, 1, 0.16)
    f.solid(box(4.4, 0.25, 1), 1.2, (-19, 9.9, 0)); [wall(x, 9, x + 0.2, 9.8, 2) for x in (-22, -16.2)]
    f.solid(egg(2.4, 1.15, 1), 0.7, (-19.6, 11.9, 0)); f.solid(egg(1.1, 0.7, 1), -0.3, (-20.7, 12.1, 0)); f.solid(box(2.6, 0.16, 0.3, 0.1), 1.6, (-15.4, 12.3, 0)); f.solid(box(0.14, 0.9, 0.2), 2, (-13, 12.9, 0), turn(0, 0, 24)); f.solid(box(4.6, 0.09, 0.3), 2.4, (-19.4, 13.5, 0)); f.solid(box(0.12, 0.4, 0.2), 3, (-19.4, 13.2, 0)); f.solid(box(2.2, 0.09, 0.3), 2.6, (-19.6, 10.35, 0))
    f.tube([(0, 19, 0), (0, 22.4, 0)], 0.1, 4, smooth=False)
    # waiting-room chairs, a desk
    for x in (-22, -20, -18): f.solid(box(0.75, 0.14, 0.5), 1.6, (x, -17.0, 0)); f.solid(box(0.12, 0.9, 0.5), 1.6, (x - 0.7, -16.1, 0)); f.solid(box(0.08, 0.85, 0.4), 2, (x, -18.0, 0))
    f.solid(box(2.2, 1.1, 0.6, 0.1), 0.8, (0.8, -17.6, 0)); f.solid(box(0.7, 0.5, 0.1), 2.0, (1.0, -15.9, 0)); person(2.2, -18.7)
    return f, 0.75


def microscope():
    f = Film(22, 28, 38, turn(4, 22, -5))
    f.hollow(box(5.6, 0.9, 4.0, 0.5), box(5.2, 0.6, 3.6, 0.3), 0.7, (0, -11.6, 0)); f.solid(box(4.6, 0.25, 3.2), 0.4, (0, -12.2, 0))
    f.solid(box(1.3, 6.2, 1.5, 0.5), 0.32, (4.0, -4.6, 0)); f.solid(box(1.3, 3.0, 1.5, 0.5), 0.32, (3.0, 3.8, 0), turn(0, 0, 24)); f.solid(cylinder(0.3, 5.6), 1.4, (4.2, -5, 0)); f.solid(box(2.6, 1.2, 1.4, 0.5), 0.3, (0.2, 5.6, 0))
    for y, r in ((-5.8, 1.6), (-5.8, 1.0)):
        for z in (-2.2, 2.2): f.solid(cylinder(r, 0.45, 0.1), 0.8, (4.0, y, z), turn(90)); f.pipe(r, r * 0.86, 0.45, 1.4, (4.0, y, z), turn(90))
    f.solid(cylinder(0.25, 2.6), 1.5, (4.0, -5.8, 0), turn(90))
    f.solid(box(4.2, 0.28, 3.0, 0.1), 0.9, (-1.4, -4.4, 0)); f.solid(box(2.4, 0.06, 0.8), 3, (-2.0, -4.05, 0.4)); f.solid(box(0.7, 0.05, 0.7), 4, (-2.0, -3.95, 0.4))
    for x in (-3.6, -0.4): f.solid(box(0.5, 0.06, 0.16), 5, (x, -3.9, 0.6))
    f.pipe(1.3, 1.1, 0.8, 1.2, (-2.0, -6.0, 0)); f.solid(egg(1.05, 0.4, 1.05), 1.2, (-2.0, -5.7, 0)); f.hollow(egg(1.5, 1.2, 1.5), egg(1.35, 1.05, 1.35), 0.9, (-2.0, -9.6, 0)); f.solid(cylinder(0.3, 0.6), 2, (-2.0, -9.6, 0))
    tilt = turn(0, 0, 0)
    f.solid(cylinder(1.75, 0.45, 0.15), 1.0, (-2.0, 2.2, 0))
    for dx, dz, l, lean in ((0, 0.3, 2.1, 0), (-1.6, -0.6, 1.5, -26), (1.6, -0.6, 1.2, 26)):
        r = turn(0, 0, lean); c = np.array([-2.0 + dx * 0.55, 1.9, dz]); g = lambda k: c + r @ np.array([0, -k, 0])
        f.hollow(cylinder(0.72, l / 2 + 0.2, 0.1), cylinder(0.55, l / 2, 0.1), 1.7, g(l / 2 + 0.3), r); f.pipe(0.45, 0.28, 0.35, 2.4, g(l + 0.7), r); f.solid(egg(0.42, 0.2, 0.42), 2.4, g(l + 0.2), r); f.solid(egg(0.5, 0.2, 0.5), 2.0, g(0.9), r)
    f.hollow(cylinder(1.25, 3.6, 0.1), cylinder(1.08, 3.5), 0.9, (-2.0, 6.2, 0)); f.solid(box(1.9, 1.3, 1.5, 0.3), 0.35, (-1.6, 4.0, 0))
    f.hollow(cylinder(1.0, 1.7, 0.1), cylinder(0.85, 1.6), 1.2, (-2.0, 10.4, 0)); f.pipe(1.3, 1.0, 0.35, 1.5, (-2.0, 12.0, 0))
    for y, t in ((12.0, 0.32), (9.3, 0.36), (7.0, 0.24)): f.solid(egg(0.9, t, 0.9), 2.0, (-2.0, y, 0))
    return f, 0.62


def padlock():
    f = Film(24, 25, 40, turn(6, 20, -11))
    f.hollow(box(5.4, 4.7, 1.7, 0.7), box(4.9, 4.2, 1.35, 0.5), 0.75, (0, -4, 0)); f.solid(box(5.0, 4.3, 0.25), 0.28, (0, -4, 1.0))
    f.tube([(-3.4, -1.6, 0), (-3.4, 4.6, 0), (-2.4, 7.4, 0), (0, 8.6, 0), (2.4, 7.4, 0), (3.4, 4.6, 0), (3.4, 0.4, 0)], 0.85, 1.05)
    f.solid(box(1.2, 0.35, 0.6, 0.1), 1.2, (-2.4, -1.4, 0)); f.solid(box(1.0, 0.35, 0.6, 0.1), 1.2, (2.4, -0.4, 0))
    # the lock's barrel lies across: five pins on five springs, and the key that lifts them
    side = turn(0, 0, 90)
    f.pipe(1.25, 0.9, 3.4, 0.75, (0, -5.2, 0), side); f.solid(box(3.4, 0.9, 0.5, 0.1), 0.35, (0, -3.3, 0))
    for k, h in enumerate((0.9, 0.5, 1.05, 0.65, 0.8)):
        x = -2.4 + k * 1.2; f.solid(cylinder(0.27, h / 2 + 0.35), 2.0, (x, -4.9 + h / 2, 0)); f.solid(cylinder(0.27, 0.35), 2.4, (x, -4.05 + h / 2 + 0.3, 0))
        t = np.linspace(0, 5 * 2 * np.pi, 46); f.tube([(x + 0.25 * np.cos(q), -3.5 + h / 2 + 0.3 + (0.9 - h / 3) * q / t[-1], 0.25 * np.sin(q)) for q in t], 0.055, 6, smooth=False)
    f.solid(box(4.2, 0.32, 0.13), 2.6, (1.6, -5.55, 0))
    for k, h in enumerate((0.42, 0.12, 0.5, 0.2, 0.34)): f.solid(box(0.42, h, 0.13), 2.6, (-2.4 + k * 1.2, -5.2 + h / 2, 0))
    f.pipe(1.75, 0.75, 0.16, 2.6, (7.4, -5.5, 0), turn(90)); f.tube([(8.6 + 1.5 * np.cos(q), -6.4 + 1.5 * np.sin(q), 0.5 * np.sin(q)) for q in np.linspace(0, 6.4, 30)], 0.1, 6)
    for x, y in ((-4.2, -7.5), (4.2, -7.5), (-4.2, -0.6), (4.2, -0.6)): f.solid(cylinder(0.35, 1.5), 0.9, (x, y, 0), turn(90))
    return f, 0.62


def piggybank():
    f = Film(30, 22, 33, turn(4, -14, 0))
    f.hollow(egg(9.6, 7.0, 6.8), egg(9.25, 6.65, 6.45), 0.95)
    f.hollow(cylinder(2.5, 1.2, 0.4), cylinder(2.2, 0.95, 0.2), 0.9, (9.9, -0.4, 0), turn(0, 0, 90))
    for z in (-0.9, 0.9): f.solid(egg(0.5, 0.65, 0.4), -0.5, (10.9, -0.2, z))
    for z in (-3.6, 3.6):
        for x in (-4.8, 4.8): f.hollow(egg(1.75, 2.6, 1.6), egg(1.45, 2.3, 1.3), 0.8, (x, -6.0, z * 0.7)); f.hollow(cylinder(1.35, 0.7, 0.25), cylinder(1.05, 0.5, 0.2), 1.0, (x, -7.9, z * 0.7))
        f.hollow(egg(1.5, 2.3, 0.7), egg(1.25, 2.0, 0.45), 1.0, (5.6, 6.0, z * 0.8), turn(0, 0, -24)); f.solid(egg(0.32, 0.4, 0.3), 2.4, (8.1, 2.3, z * 0.72))
    f.tube([(-9.3, 1.2, 0), (-10.6, 2.0, 0.6), (-11.2, 1.0, 0), (-10.4, 0.6, -0.6), (-10.9, 2.4, 0), (-12.2, 3.0, 0)], 0.32, 1.5)
    f.solid(box(1.9, 0.3, 0.28), -0.5, (-0.4, 6.8, 0)); f.pipe(1.5, 1.2, 0.3, 1.0, (0, -6.7, 0))
    rng = np.random.default_rng(21); heap = []
    for _ in range(9000):
        if len(heap) == 74: break
        r = rng.choice([1.21, 1.06, 0.95, 0.9]); x, z = rng.uniform(-7.4, 7.4), rng.uniform(-4.6, 4.6); y = rng.uniform(-6.2, -0.6 - 0.05 * x * x * 0.4)
        if (x / 8.2) ** 2 + (y / 5.7) ** 2 + (z / 5.4) ** 2 > 1: continue
        if all((x - a) ** 2 + (y - b) ** 2 * 5 + (z - c) ** 2 > 1.5 for a, b, c, _ in heap): heap.append((x, y, z, r))
    for x, y, z, r in heap: coin(f, x, y, z, r, turn(rng.normal(14, 34), 0, rng.normal(0, 30)), 1.1)
    coin(f, -0.4, 8.0, 0, 1.4, turn(90, 0, 0) @ turn(0, 20, 0), 3.2)
    return f, 0.62


def glasses():
    f = Film(30, 15, 36, turn(24, -26, -5))
    for s in (-1, 1):
        f.tube([(s * 4.6 + 3.6 * np.cos(q) * (1 + 0.05 * np.cos(2 * q)), 2.9 * np.sin(q), 0) for q in np.linspace(0, 2 * np.pi, 44)], 0.24, 1.9, smooth=False)
        f.solid(egg(3.5, 2.8, 0.42), 0.55, (s * 4.6, 0, 0)); f.solid(egg(0.28, 0.6, 0.18), 1.6, (s * 1.25, -0.9, -0.6), turn(0, 0, s * 16)); f.tube([(s * 1.7, -0.2, -0.1), (s * 1.3, -0.4, -0.5), (s * 1.25, -0.9, -0.6)], 0.06, 7)
        f.tube([(s * 8.1, 0.9, 0), (s * 8.9, 1.0, -0.4), (s * 8.95, 0.9, -5), (s * 8.7, 0.6, -10), (s * 8.3, -1.2, -12.6), (s * 8.0, -3.0, -13.6)], 0.22, 0.9); f.tube([(s * 8.9, 1.0, -0.6), (s * 8.95, 0.9, -5), (s * 8.7, 0.6, -10), (s * 8.3, -1.0, -12.4)], 0.07, 6)
        f.solid(cylinder(0.17, 0.42), 6, (s * 8.75, 1.0, -0.4)); f.solid(capsule(0.12, 0.13), 6, (s * 8.2, 0.9, 0.2), turn(90))
    f.tube([(-1.15, 0.7, 0), (0, 1.25, 0.1), (1.15, 0.7, 0)], 0.2, 2.6)
    return f, 0.8


THINGS = {k: v for k, v in globals().items() if callable(v) and getattr(v, '__module__', '') == __name__ and k not in ('ring', 'coin')}

if __name__ == '__main__':
    out = Path(sys.argv[sys.argv.index('--out') + 1]) if '--out' in sys.argv else OUT
    names = [a for a in sys.argv[1:] if a in THINGS] or list(THINGS)
    for name in names:
        film, gain = THINGS[name]()
        im = film.save(out / f'{name}.webp', gain)
        print(name, im.size, (out / f'{name}.webp').stat().st_size)
