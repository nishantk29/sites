"""An X-ray machine for simple models. Every part is a solid with a density; a ray goes straight through the scene and we add
up how much of each part it crosses. Hollow things are bright at their edges for the same reason they are on real film:
there the ray runs along the wall. Lengths are in centimetres, x to the right, y up, z towards the viewer."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

F = np.float32


def turn(x=0, y=0, z=0):
    """A rotation in degrees: about x, then y, then z."""
    a, b, c = np.radians([x, y, z])
    rx = np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]])
    ry = np.array([[np.cos(b), 0, np.sin(b)], [0, 1, 0], [-np.sin(b), 0, np.cos(b)]])
    rz = np.array([[np.cos(c), -np.sin(c), 0], [np.sin(c), np.cos(c), 0], [0, 0, 1]])
    return (rz @ ry @ rx).astype(F)


# Distance to a convex solid centred on 0. Negative inside.
def box(hx, hy, hz, r=0.0):
    h = np.array([hx - r, hy - r, hz - r], F)
    def d(p):
        q = [np.abs(p[i]) - h[i] for i in range(3)]
        out = np.sqrt(sum(np.maximum(v, 0) ** 2 for v in q))
        return out + np.minimum(np.maximum(q[0], np.maximum(q[1], q[2])), 0) - r
    return d, float(np.linalg.norm([hx, hy, hz]))


def cylinder(radius, half, r=0.0, end=None):
    """Along y. `end` is the radius at the top, for a cone."""
    end = radius if end is None else end
    def d(p):
        rad = radius + (end - radius) * np.clip((p[1] + half) / (2 * half), 0, 1)
        a, b = np.sqrt(p[0] ** 2 + p[2] ** 2) - rad + r, np.abs(p[1]) - half + r
        return np.minimum(np.maximum(a, b), 0) + np.sqrt(np.maximum(a, 0) ** 2 + np.maximum(b, 0) ** 2) - r
    return d, float(np.hypot(max(radius, end), half))


def capsule(half, r):
    """Along y, with round ends."""
    def d(p):
        y = p[1] - np.clip(p[1], -half, half)
        return np.sqrt(p[0] ** 2 + y ** 2 + p[2] ** 2) - r
    return d, half + r


def egg(a, b, c):
    s = min(a, b, c)
    def d(p):
        return (np.sqrt((p[0] / a) ** 2 + (p[1] / b) ** 2 + (p[2] / c) ** 2) - 1) * s
    return d, max(a, b, c)


def spline(points, steps=14):
    """A smooth curve through the points."""
    p = [np.array(q, float) for q in points]
    p = [2 * p[0] - p[1], *p, 2 * p[-1] - p[-2]]
    out = []
    for i in range(1, len(p) - 2):
        for k in range(steps):
            t = k / steps
            out.append(0.5 * (2 * p[i] + (p[i + 1] - p[i - 1]) * t + (2 * p[i - 1] - 5 * p[i] + 4 * p[i + 1] - p[i + 2]) * t ** 2
                              + (3 * p[i] - p[i - 1] - 3 * p[i + 1] + p[i + 2]) * t ** 3))
    return out + [p[-2]]


class Film:
    def __init__(self, width, height, scale, tilt=None, fine=2):
        """`width` x `height` cm, `scale` finished pixels per cm. `tilt` turns the whole scene."""
        self.fine, self.s = fine, scale * fine
        self.w, self.h = int(round(width * scale)) * fine, int(round(height * scale)) * fine
        self.mu = np.zeros((self.h, self.w), F)
        self.tilt = np.eye(3, dtype=F) if tilt is None else tilt
        self.size = (width, height)

    def _patch(self, at, reach):
        cx, cy = at[0] * self.s + self.w / 2, self.h / 2 - at[1] * self.s
        r = reach * self.s + 2
        x0, x1 = max(0, int(cx - r)), min(self.w, int(cx + r) + 1)
        y0, y1 = max(0, int(cy - r)), min(self.h, int(cy + r) + 1)
        return (x0, x1, y0, y1) if x0 < x1 and y0 < y1 else None

    def depth(self, solid, at=(0, 0, 0), rot=None):
        """How far each ray runs inside a convex solid: (patch, lengths)."""
        d, reach = solid
        rot = np.eye(3, dtype=F) if rot is None else rot
        c = self.tilt @ np.array(at, F)
        patch = self._patch(c, reach)
        if not patch: return None
        x0, x1, y0, y1 = patch
        X = ((np.arange(x0, x1, dtype=F) + 0.5 - self.w / 2) / self.s - c[0])[None, :]
        Y = ((self.h / 2 - np.arange(y0, y1, dtype=F) - 0.5) / self.s - c[1])[:, None]
        inv = (self.tilt @ rot).T.astype(F)
        bx, by, bz = (inv[i, 0] * X + inv[i, 1] * Y for i in range(3))
        f = lambda z: d((bx + inv[0, 2] * z, by + inv[1, 2] * z, bz + inv[2, 2] * z))
        lo, hi = np.full(np.broadcast_shapes(X.shape, Y.shape), -reach * 1.01, F), None
        hi = -lo
        a, b = lo.copy(), hi.copy()
        for _ in range(22):  # the deepest point on the ray
            m, n = a + (b - a) * 0.382, a + (b - a) * 0.618
            left = f(m) < f(n)
            b, a = np.where(left, n, b), np.where(left, a, m)
        mid = (a + b) / 2
        hit = f(mid) < 0
        def edge(outside):
            i, o = mid, outside
            for _ in range(15):
                m = (i + o) / 2
                inside = f(m) < 0
                i, o = np.where(inside, m, i), np.where(inside, o, m)
            return i
        return patch, np.where(hit, edge(hi) - edge(lo), 0).astype(F)

    def lay(self, patch, value):
        x0, x1, y0, y1 = patch
        self.mu[y0:y1, x0:x1] += value

    def solid(self, shape, mu, at=(0, 0, 0), rot=None):
        got = self.depth(shape, at, rot)
        if got: self.lay(got[0], got[1] * mu)

    def hollow(self, outer, inner, mu, at=(0, 0, 0), rot=None, inner_at=None):
        self.solid(outer, mu, at, rot)
        self.solid(inner, -mu, at if inner_at is None else inner_at, rot)

    def pipe(self, outer, inner, half, mu, at=(0, 0, 0), rot=None, r=0.0):
        """An open pipe or ring along y. Both cuts have the same length, so the hole is never darker than the air."""
        self.solid(cylinder(outer, half, r), mu, at, rot)
        self.solid(cylinder(inner, half), -mu, at, rot)

    def tube(self, points, r, mu, bore=0.0, smooth=True):
        """A bent tube or wire. Pieces of one tube share their joints, so the thickest wins and they never add up."""
        pts = spline(points) if smooth else [np.array(p, float) for p in points]
        for radius, sign in ((r, 1), (bore, -1)):
            if radius <= 0: continue
            sheet = np.zeros_like(self.mu)
            for a, b in zip(pts, pts[1:]):
                v = b - a; l = np.linalg.norm(v)
                if l < 1e-6: continue
                y = v / l; x = np.cross(y, [0.31, 0.2, 0.93]); x /= np.linalg.norm(x)
                got = self.depth(capsule(l / 2, radius), (a + b) / 2, np.stack([x, y, np.cross(x, y)], 1).astype(F))
                if got:
                    x0, x1, y0, y1 = got[0]
                    np.maximum(sheet[y0:y1, x0:x1], got[1], out=sheet[y0:y1, x0:x1])
            self.mu += sheet * mu * sign

    def mask(self, polygons, holes=()):
        """A flat outline facing us, as coverage 0 to 1."""
        im = Image.new('L', (self.w, self.h), 0); dr = ImageDraw.Draw(im)
        t = self.tilt; px = lambda q: [((t[0, 0] * x + t[0, 1] * y) * self.s + self.w / 2, self.h / 2 - (t[1, 0] * x + t[1, 1] * y) * self.s) for x, y in q]
        for q in polygons: dr.polygon(px(q), fill=255)
        for q in holes: dr.polygon(px(q), fill=0)
        return im

    def plate(self, polygons, mu, thick, holes=(), soft=0.0):
        im = self.mask(polygons, holes)
        if soft: im = im.filter(ImageFilter.GaussianBlur(soft * self.s))
        self.mu += np.asarray(im, F) / 255 * thick * mu

    def skin(self, polygons, mu, thick, wall, holes=()):
        """A hollow body with this outline: two thin faces, and walls that the ray runs along at the edge."""
        im = self.mask(polygons, holes); k = max(1, int(wall * self.s))
        m = np.asarray(im, F) / 255
        inner = np.asarray(im.filter(ImageFilter.GaussianBlur(k)), F) / 255
        rim = m * np.clip((1 - inner) * 2, 0, 1)
        self.mu += (rim * thick + m * wall * 2) * mu

    def save(self, path, gain=1.0, crop=True, quality=60, soft=80):
        mu = np.maximum(self.mu, 0).reshape(self.h // self.fine, self.fine, self.w // self.fine, self.fine).mean((1, 3))
        a = 1 - np.exp(-np.maximum(mu, 0) * gain)
        t = (a ** 1.35)[..., None]
        rgb = np.array([112, 120, 235], F) * (1 - t) + np.array([246, 245, 255], F) * t
        alpha = np.clip(a ** 0.82 * 1.04, 0, 1)
        out = Image.fromarray(np.dstack([rgb, alpha * 255]).round().astype(np.uint8), 'RGBA')
        if crop:
            solid = Image.fromarray((alpha > 0.02).astype(np.uint8) * 255).getbbox()
            pad = 6; out = out.crop((max(0, solid[0] - pad), max(0, solid[1] - pad), min(out.width, solid[2] + pad), min(out.height, solid[3] + pad)))
        out.save(path, quality=quality, alpha_quality=soft, method=6)
        return out
