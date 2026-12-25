// The stuff everything in this picture is made of: small cut stones. A mesh is a list of corners, 15 numbers each:
// place, facing, colour, [whose colour, limb, aux], [stone across, stone up, shine]. The stones themselves are never in
// the mesh: each corner carries where it lies in the maker's courses, and the drawing program cuts the surface into
// stones along them, so the courses run round an arm, up a spear and in rings on a shield as a mosaic maker lays them.
export const STRIDE = 15, STONE = 0.037;
export const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
export const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
export const ease = (n) => { const u = clamp(n); return u * u * (3 - 2 * u); };
export const chance = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export class Mesh {
  constructor(stone = STONE) { this.v = []; this.stone = stone; this.style([1, 1, 1]); }
  // src: 0 keeps its colour, 1 and 2 take the figure's first and second colour. shine: 0 limestone, 1 glass and gold.
  style(colour, src = 0, limb = 0, aux = 0, shine = 0) { Object.assign(this, { colour, src, limb, aux, shine }); return this; }
  lit(shine) { this.shine = shine; return this; }
  put(p, n, s) { this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], this.colour[0], this.colour[1], this.colour[2], this.src, this.limb, this.aux, s[0], s[1], this.shine); }
  tri(a, b, c, sa, sb, sc, n) { const f = n || unit(cross(sub(b, a), sub(c, a))); this.put(a, f, sa); this.put(b, f, sb); this.put(c, f, sc); return this; }
  // A round body turned about an upright line: profile is [[height, radius], ...] from the foot. Courses run round it.
  turned(x, z, profile, sides = 6, squash = 1) {
    const S = this.stone, most = Math.max(...profile.map((p) => p[1])), round = Math.max(4, Math.round((6.2832 * most * (1 + squash) * 0.5 * 1.25) / S)); // a little narrower than tall, as stones round a curve are cut
    const at = (k, i) => { const [y, r] = profile[k], a = (i / sides) * 6.2832; return [x + Math.sin(a) * r, y, z + Math.cos(a) * r * squash]; };
    const out = (k, i) => { const a = (i / sides) * 6.2832, lo = profile[Math.max(0, k - 1)], hi = profile[Math.min(profile.length - 1, k + 1)], lean = -(hi[1] - lo[1]) / Math.max(0.001, Math.abs(hi[0] - lo[0])); return unit([Math.sin(a), lean, Math.cos(a) / squash]); };
    for (let k = 0; k < profile.length - 1; k++) for (let i = 0; i < sides; i++) {
      const c = [[k, i], [k, i + 1], [k + 1, i + 1], [k + 1, i]].map(([kk, ii]) => [at(kk, ii), out(kk, ii), [(ii / sides) * round, profile[kk][0] / S]]);
      for (const j of [0, 1, 2, 0, 2, 3]) this.put(...c[j]);
    }
    const last = profile.length - 1, [y, r] = profile[last];
    if (r > 0.004) for (let i = 1; i < sides - 1; i++) { const p = [at(last, 0), at(last, i), at(last, i + 1)], s = p.map((q) => [q[0] / S, q[2] / S]); this.tri(p[0], p[1], p[2], s[0], s[1], s[2], [0, 1, 0]); }
    return this;
  }
  // A beam between two points: weapons, poles, legs of beasts. Courses run along it.
  bar(a, b, w, t = w, end = 1) {
    const S = this.stone, d = sub(b, a), l = Math.hypot(...d) || 1, f = unit(d), up = Math.abs(f[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], r = unit(cross(f, up)), u = cross(r, f);
    const c = (p, i, j, k) => p.map((n, m) => n + r[m] * i * w * 0.5 * k + u[m] * j * t * 0.5 * k), A = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => c(a, i, j, 1)), B = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => c(b, i, j, end));
    const girth = [0, w, w + t, 2 * w + t, 2 * (w + t)].map((n) => n / S), long = l / S;
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.tri(A[j], A[i], B[i], [girth[i + 1], 0], [girth[i], 0], [girth[i], long]).tri(A[j], B[i], B[j], [girth[i + 1], 0], [girth[i], long], [girth[i + 1], long]); }
    const cap = (P, flip) => { const s = P.map((_, i) => [[0, 0], [w / S, 0], [w / S, t / S], [0, t / S]][i]); if (flip) this.tri(P[0], P[1], P[2], s[0], s[1], s[2]).tri(P[0], P[2], P[3], s[0], s[2], s[3]); else this.tri(P[3], P[2], P[1], s[3], s[2], s[1]).tri(P[3], P[1], P[0], s[3], s[1], s[0]); };
    cap(A, true); cap(B, false); return this;
  }
  // A flat or bellied plate facing -z (a shield, a tent door, a leaf): rings is [[share of the radius, colour, src, shine], ...]
  // from the middle out, and the courses run in rings round the middle.
  plate(cx, cy, cz, rx, ry, rings, sides = 10, belly = 0.25) {
    const S = this.stone, round = Math.max(6, Math.round((6.2832 * (rx + ry) * 0.5) / S)); let was = 0;
    const at = (k, i) => { const a = (i / sides) * 6.2832; return [cx + Math.sin(a) * rx * k, cy + Math.cos(a) * ry * k, cz - (1 - k * k) * belly * Math.min(rx, ry)]; };
    const out = (k, i) => { const a = (i / sides) * 6.2832; return unit([Math.sin(a) * k * belly * 2, Math.cos(a) * k * belly * 2, -1]); };
    for (const [k, colour, src = 0, shine = 0] of rings) {
      this.colour = colour; this.src = src; this.shine = shine;
      for (let i = 0; i < sides; i++) {
        const c = [[was, i], [was, i + 1], [k, i + 1], [k, i]].map(([kk, ii]) => [at(kk, ii), out(kk, ii), [(ii / sides) * round, (kk * Math.max(rx, ry)) / S]]);
        for (const j of (was ? [0, 1, 2, 0, 2, 3] : [0, 2, 3])) this.put(...c[j]);
      }
      was = k;
    }
    return this;
  }
  // A round beam along any line, swelling and narrowing: path is [[x, y, z, radius], ...]. Bodies and necks of beasts, boughs.
  pipe(path, sides = 6) {
    const S = this.stone, a = path[0], b = path[path.length - 1], f = unit(sub(b, a)), up = Math.abs(f[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], r = unit(cross(f, up)), u = cross(r, f);
    const round = Math.max(3, Math.round((6.2832 * Math.max(...path.map((q) => q[3]))) / S)), far = [0];
    for (let k = 1; k < path.length; k++) far.push(far[k - 1] + Math.hypot(...sub(path[k], path[k - 1])) / S);
    const dir = (i) => { const t = (i / sides) * 6.2832, c = Math.cos(t), s = Math.sin(t); return [r[0] * c + u[0] * s, r[1] * c + u[1] * s, r[2] * c + u[2] * s]; };
    const at = (k, i) => { const d = dir(i), q = path[k]; return [q[0] + d[0] * q[3], q[1] + d[1] * q[3], q[2] + d[2] * q[3]]; };
    for (let k = 0; k < path.length - 1; k++) for (let i = 0; i < sides; i++) {
      const c = [[k, i], [k, i + 1], [k + 1, i + 1], [k + 1, i]].map(([kk, ii]) => [at(kk, ii), dir(ii), [(ii / sides) * round, far[kk]]]);
      for (const j of [0, 1, 2, 0, 2, 3]) this.put(...c[j]);
    }
    for (const [k, n] of [[0, f.map((x) => -x)], [path.length - 1, f]]) if (path[k][3] > 0.012) for (let i = 1; i < sides - 1; i++) { const q = [at(k, 0), at(k, i), at(k, i + 1)]; this.tri(q[0], q[1], q[2], [0, 0], [1, 0], [1, 1], n); }
    return this;
  }
  box(x, y, z, w, h, d) { return this.bar([x, y, z], [x, y + h, z], w, d); }
  get count() { return this.v.length / STRIDE; }
}

export const HEAD = `#version 300 es
precision highp float;
`;
export const NOISE = `
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
`;
// Late morning sun through the windows of the room, from behind the reader's left shoulder as he looks north.
export const SUN = [-0.48, 0.52, 0.71];
// One stone: its own shade, its own tilt in the bed, the dark grout round it, and a glint when the sun finds it.
// q is the place in the courses, seed the figure's own number, w how many stones one dot of the screen covers.
export const SET = `
uniform vec3 uSun, uEye;
vec3 setStone(vec3 base, vec2 q, float shine, vec3 n, vec3 at, float seed, float lit, float rough) {
  float w = max(fwidth(q.x), fwidth(q.y)), row = floor(q.y);
  q.x += mod(row, 2.0) * 0.5 + hash(vec2(row, seed)) * 0.3;
  vec2 cell = floor(q), f = fract(q);
  float h = hash(cell + seed * 37.0), h2 = hash(cell * 1.7 + 3.1 + seed * 11.0), h3 = hash(cell.yx + 7.7);
  float far = clamp(w * 1.5 - 0.25, 0.0, 1.0), edge = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y));
  edge += (h3 - 0.5) * 0.05; float stone = mix(smoothstep(0.03, 0.085 + w * 0.7, edge), 0.9, far);
  vec3 col = base * (1.0 - 0.2 * rough + 0.40 * rough * h); col = mix(col, col.gbr, 0.07 * (h2 - 0.5)); col *= 0.96 + 0.08 * h3;
  vec3 tilt = normalize(n + (vec3(h, h2, h3) - 0.5) * (0.42 + 0.3 * shine) * rough * (1.0 - far));
  vec3 see = normalize(uEye - at);
  float sun = dot(tilt, uSun), day = max(0.0, sun * 0.7 + 0.3) * lit, back = 0.34 + 0.16 * tilt.y;
  float glint = pow(max(0.0, dot(reflect(-see, tilt), uSun)), mix(14.0, 70.0, shine)) * mix(0.10 * rough, 1.1, shine) * lit;
  float rim = pow(1.0 - max(0.0, dot(see, n)), 3.0) * 0.10;
  vec3 c = col * (back * vec3(0.86, 0.90, 1.0) + day * vec3(1.12, 1.02, 0.86)) + vec3(1.0, 0.93, 0.74) * glint + col * rim;
  // The edge of each stone is a little rounded: it catches light on the sunny side and falls off on the other.
  vec2 off = (f - 0.5) * 2.0; c *= 1.0 + (1.0 - far) * 0.10 * (off.y - off.x) * smoothstep(0.25, 0.0, edge);
  return mix(mix(col * 0.7, vec3(0.26, 0.2, 0.16), rough * 0.55) * (back + day * 0.62), c, stone);
}
`;
