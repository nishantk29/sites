// The painting programs: Paris about 1410, seen from inside the picture. Egg colours modelled from a deep tone to a pale one with
// fine strokes, blue skies paling to the horizon, burnished gold, polished steel. The scene is laid down first (colour, and beside
// it which way each surface faces and how strongly to outline it); the last program goes round the shapes with brown ink.
import { HORSE, skeleton } from '../engine/bones.js';
import { SLOTS, TOOL } from './figures.js';
import { POSES } from './moves.js';
import { MAT } from './near.js';
import { STUFF } from './country.js';

const HEAD = `#version 300 es
precision highp float;
precision highp sampler2D;
`;
const NOISE = `
float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { return noise(p) * 0.55 + noise(p * 2.03 + 7.1) * 0.29 + noise(p * 4.1 + 3.7) * 0.16; }
`;
// The day: rain clouds going off in the morning, a clear cold noon, a gold evening. uSun is the way to the sun, uRain and uDusk how
// much there is of each, uSunny how strongly the sun itself shines.
const DAY = `
uniform vec3 uSun; uniform float uRain, uDusk, uSunny;
vec3 skyAt(vec3 d) {
  float h = clamp(d.y, 0.0, 1.0);
  vec3 low = mix(vec3(0.90, 0.92, 0.88), vec3(0.72, 0.77, 0.79), uRain), mid = mix(vec3(0.45, 0.65, 0.87), vec3(0.47, 0.57, 0.68), uRain), top = mix(vec3(0.09, 0.19, 0.56), vec3(0.17, 0.26, 0.47), uRain);
  float near = 0.5 + 0.5 * dot(normalize(d.xz + 1e-4), normalize(uSun.xz)); // the evening is brightest over the sun
  low = mix(low, mix(vec3(0.93, 0.70, 0.55), vec3(1.0, 0.80, 0.42), near), uDusk); mid = mix(mid, mix(vec3(0.55, 0.50, 0.68), vec3(0.88, 0.62, 0.50), near), uDusk * 0.9); top = mix(top, vec3(0.15, 0.17, 0.44), uDusk);
  return mix(mix(low, mid, smoothstep(0.0, 0.17, h)), top, smoothstep(0.10, 0.58, h));
}
// Far things turn the colour of the sky, but not for a reader looking down from above, who sees the field as a map.
vec3 haze(vec3 c, float far, float high) { return mix(c, skyAt(vec3(0.0, 0.02, -1.0)), smoothstep(45.0, 420.0, far) * mix(0.86, 0.12, smoothstep(12.0, 90.0, high))); }
vec3 daylight(vec3 c) { return c * mix(mix(vec3(1.0), vec3(0.80, 0.84, 0.91), uRain), vec3(0.98, 0.84, 0.72), uDusk); }
`;
// How egg colour is modelled: a deep tone, the colour, and a pale one, laid side by side in strokes (h is the stroke).
const TEMPERA = `
vec3 tempera(vec3 c, float l, float h) {
  float grey = dot(c, vec3(0.3, 0.55, 0.15)), rich = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b)), tone = l * mix(0.55, 1.0, uSunny) + (h - 0.5) * 0.36;
  vec3 deep = c * mix(vec3(0.42, 0.34, 0.46), vec3(0.70, 0.66, 0.72), smoothstep(0.2, 0.8, grey)), pale = mix(c, mix(vec3(1.0, 0.95, 0.84), vec3(1.0, 0.86, 0.62), uDusk), mix(0.46, 0.24, smoothstep(0.15, 0.5, rich))) * 1.04;
  c = mix(deep, c, smoothstep(-0.42, 0.24, tone)); return mix(c, pale, smoothstep(0.44, 0.95, tone));
}
vec3 leafed(vec3 n, vec3 toEye, vec3 p) { // burnished gold: brown in its shade, then a white fire where it throws the light back
  n = normalize(n + (vec3(noise(p.xz * 9.0 + p.y), noise(p.zy * 9.0 + 4.0), noise(p.xy * 9.0 + 8.0)) - 0.5) * 0.22);
  vec3 r = reflect(-toEye, n); float s = dot(r, uSun), up = r.y * 0.5 + 0.5;
  vec3 c = mix(vec3(0.42, 0.22, 0.05), vec3(0.93, 0.66, 0.20), smoothstep(0.18, 0.78, up)); c = mix(c, vec3(1.0, 0.86, 0.45), smoothstep(0.35, 0.80, s) * 0.8); return mix(c, vec3(1.0, 0.98, 0.84), smoothstep(0.86, 0.96, s) * (0.4 + 0.6 * uSunny));
}
vec3 polished(vec3 base, vec3 n, vec3 toEye, float h) { // steel shows the sky above, the field below, and the dark line of the woods between
  vec3 r = reflect(-toEye, n); float y = r.y + (h - 0.5) * 0.10;
  vec3 c = y > 0.0 ? mix(vec3(0.90, 0.93, 0.92), mix(skyAt(vec3(0.0, 0.30, -1.0)), vec3(0.42, 0.47, 0.55), 0.50), smoothstep(0.04, 0.75, y)) : mix(vec3(0.34, 0.28, 0.25), vec3(0.56, 0.47, 0.38), smoothstep(-0.05, -0.85, y));
  c = mix(c, vec3(0.13, 0.15, 0.21), exp(-pow((y + 0.06) * 6.5, 2.0)) * 0.72);
  c = mix(c, c * base * 1.7, 0.55); c = mix(c, vec3(0.99, 0.98, 0.93), smoothstep(0.80, 0.93, dot(r, uSun) + (h - 0.5) * 0.06) * (0.25 + 0.75 * uSunny)); return c;
}
`;
const OUT = `layout(location=0) out vec4 oColour; layout(location=1) out vec4 oForm;
`;

// ---- The sky, the sun and the blue country beyond ----
export const SKY_V = `${HEAD}
layout(location=0) in vec2 aAt; uniform vec3 uRayX, uRayY, uRayZ; out vec3 vRay;
void main() { vRay = uRayZ + uRayX * aAt.x + uRayY * aAt.y; gl_Position = vec4(aAt, 1.0, 1.0); }`;
export const SKY_F = `${HEAD}${NOISE}${DAY}
in vec3 vRay; uniform float uClock; ${OUT}
float turn;
float puff(vec2 q) { return abs(noise(q) * 2.0 - 1.0); } // round heads with a crease between them
float bank(vec2 q) { return noise(q * vec2(0.5, 0.9) + 3.0) * 0.80 + noise(q * 1.3 + 11.0) * 0.18 + puff(q * 2.1 + 5.0) * 0.17 + puff(q * 4.7) * 0.10 + puff(q * 10.0 + 3.0) * 0.045; }
float heap(vec2 q) { float k = smoothstep(2.3, 3.1416, turn), f = bank(q); return k > 0.0 ? mix(f, bank(q - vec2(21.3628, 0.0)), k) : f; } // no seam where the turn ends
float ridge(float a, float base, float tall, float n) { return base + tall * (noise(vec2(a * n, base * 90.0)) * 0.7 + noise(vec2(a * n * 2.7, 4.0)) * 0.3); }
void main() {
  vec3 d = normalize(vRay); float up = max(d.y, 0.0), px = fwidth(d.y); turn = atan(d.x, -d.z);
  vec3 c = skyAt(d);
  // Long level strokes of the brush.
  float stroke = noise(vec2(turn * 9.0 + up * 5.0, up * 120.0)), fine = noise(vec2(turn * 30.0, up * 330.0));
  c *= 0.965 + 0.045 * stroke + 0.03 * fine;
  // The sun is a disc of gold leaf with drawn rays.
  float off = acos(clamp(dot(d, uSun), -1.0, 1.0)); vec3 side = normalize(cross(uSun, vec3(0, 1, 0))), over = cross(side, uSun); float spoke = atan(dot(d, over), dot(d, side)) / 6.2831853 * 40.0;
  c = mix(c, vec3(1.0, 0.90, 0.60), exp(-off * 5.0) * (0.30 + 0.35 * uDusk) * uSunny);
  float ray = abs(fract(spoke) - 0.5), reach = mod(floor(spoke), 2.0) < 0.5 ? 0.34 : 0.20;
  c = mix(c, vec3(0.98, 0.80, 0.36), (1.0 - smoothstep(0.05, 0.05 + 0.02 / max(off, 0.02) * 0.4, ray)) * smoothstep(reach, reach * 0.4, off) * smoothstep(0.050, 0.060, off) * 0.75 * uSunny);
  // Clouds: soft bodies with a bright drawn edge, many and grey after the rain, few and thin later.
  vec2 q = vec2(turn * 3.4 + uClock * 0.005, up * 8.0 + 0.5); q.y += (noise(vec2(q.x * 1.9, 4.0)) - 0.5) * 0.5;
  float want = mix(mix(0.86, 0.58, uRain), 0.72, uDusk * 0.8) + 0.08 * smoothstep(0.35, 0.8, up) + 0.22 * smoothstep(0.04, 0.0, up), f = heap(q), e0 = fwidth(f) + 0.002, body = smoothstep(want - e0, want + e0, f), deep = clamp((f - want) * 3.0, 0.0, 1.0);
  float lift = heap(q) - heap(q + vec2(0.16 * sin(turn), 0.17));
  vec3 lit = mix(vec3(0.99, 0.98, 0.94), vec3(1.0, 0.80, 0.55), uDusk), shade = mix(mix(vec3(0.66, 0.76, 0.89), vec3(0.45, 0.51, 0.60), uRain), vec3(0.60, 0.42, 0.53), uDusk);
  vec3 cloud = mix(shade, lit, smoothstep(-0.07, 0.09, lift - deep * mix(0.03, 0.10, uRain) + (stroke - 0.5) * 0.04 + (fine - 0.5) * 0.03));
  c = mix(c, cloud, body * 0.94); c = mix(c, lit, smoothstep(0.016, 0.0, abs(f - want - 0.012)) * 0.75); // the drawn edge
  if (uSunny > 0.4) c = mix(c, vec3(0.99, 0.80, 0.36), (1.0 - smoothstep(0.042, 0.045, off)) * 0.95), c = mix(c, vec3(1.0, 0.95, 0.72), (1.0 - smoothstep(0.0, 0.036, length(vec2(off, 0.0)) + 0.02 * dot(d, over))) * 0.8);
  // Hills beyond hills, bluer the further off, with church towers, and trees on the nearest.
  float a = turn, e = max(px, 0.0008);
  vec3 far1 = mix(vec3(0.60, 0.74, 0.88), vec3(0.72, 0.58, 0.64), uDusk), far2 = mix(vec3(0.42, 0.60, 0.74), vec3(0.55, 0.45, 0.56), uDusk), far3 = mix(vec3(0.40, 0.55, 0.48), vec3(0.42, 0.38, 0.40), uDusk);
  float y1 = ridge(a, 0.034, 0.034, 5.0), y2 = ridge(a, 0.018, 0.030, 7.0), y3 = ridge(a, 0.006, 0.018, 11.0) + 0.0035 * noise(vec2(a * 260.0, 1.0));
  c = mix(c, mix(far1, vec3(0.93, 0.95, 0.92), smoothstep(y1, 0.0, d.y) * 0.45), smoothstep(y1 + e, y1 - e, d.y));
  vec2 w = vec2(a * 3.0, 0.0); float id = floor(w.x), at = (fract(w.x) - 0.5 + (hash(vec2(id, 3.0)) - 0.5) * 0.5) / 3.0, foot = ridge(a - at, 0.018, 0.030, 7.0) - 0.002;
  if (hash(vec2(id, 9.0)) > 0.35) { float x = abs(at), y = d.y - foot; float tower = max(x - 0.0042, y - 0.017), spire = max(x - 0.0055 * (1.0 - (y - 0.017) / 0.017), 0.017 - y), nave = max(abs(at - 0.012) - 0.010, y - 0.008 + max(0.0, abs(at - 0.012) - 0.004) * 0.5); c = mix(c, vec3(0.93, 0.90, 0.83), smoothstep(e, -e, min(tower, nave)) * 0.9); c = mix(c, vec3(0.30, 0.42, 0.68), smoothstep(e, -e, spire) * 0.9); }
  c = mix(c, mix(far2, vec3(0.80, 0.88, 0.84), smoothstep(y2, 0.0, d.y) * 0.45), smoothstep(y2 + e, y2 - e, d.y));
  c = mix(c, far3 * (0.9 + 0.25 * noise(vec2(a * 300.0, d.y * 400.0))), smoothstep(y3 + e, y3 - e, d.y));
  oColour = vec4(c, 1.0); oForm = vec4(0.5, 0.5, 0.0, 0.0);
}`;

// ---- The field ----
export const EDGE = `
float woodEdge(float z, float s) { return 45.0 - 0.1 * (z + 30.0) + 2.2 * sin(z / 9.0 + s * 2.0) + 1.2 * sin(z / 3.7 + s); }
`;
export const LAND_V = `${HEAD}
layout(location=0) in vec2 aAt; uniform mat4 uView; out vec3 vP;
void main() { vP = vec3(aAt.x, 0.0, aAt.y); gl_Position = uView * vec4(vP, 1.0); }`;
// How trodden a place is at this moment: the map holds when feet first came there and how many.
const TROD = `
uniform sampler2D uTrod; uniform vec4 uBox; uniform float uT, uLong;
float troddenAt(vec2 p, float n) {
  vec2 q = (p - uBox.xy) / (uBox.zw - uBox.xy) + (vec2(noise(p * 0.45), noise(p * 0.45 + 7.0)) - 0.5) * vec2(0.03, 0.045);
  if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) return 0.0;
  vec2 tr = textureLod(uTrod, q, 0.0).rg; return smoothstep(-0.5, 3.5, uT - tr.r * uLong + (n - 0.5) * 3.0) * smoothstep(0.08, 0.55, tr.g + (n - 0.5) * 0.45);
}
`;
const PLOUGH = 1.5; // how far apart the furrows are
export const LAND_F = `${HEAD}${NOISE}${DAY}${EDGE}${TROD}
in vec3 vP; uniform sampler2D uWater, uMud, uNames; uniform vec4 uNamed; uniform vec3 uEye; uniform float uClock, uLetters; ${OUT}
void main() {
  vec2 p = vP.xz; float far = distance(vP, uEye), px = max(length(dFdx(p)), length(dFdy(p))), close = 1.0 - smoothstep(0.02, 0.09, px), mid = 1.0 - smoothstep(0.12, 0.5, px);
  vec3 toEye = normalize(uEye - vP); float n = noise(p * 1.3) * 0.6 + noise(p * 3.7) * 0.4, broad = fbm(p * 0.09);
  vec2 q = (p - uBox.xy) / (uBox.zw - uBox.xy); float inBox = step(0.0, q.x) * step(0.0, q.y) * step(q.x, 1.0) * step(q.y, 1.0);
  float water = texture(uWater, q + (vec2(noise(p * 2.3), noise(p * 2.3 + 9.0)) - 0.5) * vec2(0.0022, 0.004)).r * inBox, name = texture(uNames, (p - uNamed.xy) / (uNamed.zw - uNamed.xy)).r;
  vec3 churn = mix(texture(uMud, p / 15.0).rgb, texture(uMud, p.yx / 15.0 * 0.61 + 0.37).rgb, smoothstep(0.35, 0.65, noise(p * 0.17)));
  float s = p.x < 0.0 ? 0.0 : 1.0, edge = woodEdge(clamp(p.y, -92.0, 80.0), s) - abs(p.x) + (n - 0.5) * 2.4, reach = smoothstep(-96.0, -90.0, p.y) * smoothstep(84.0, 78.0, p.y);
  // The sown field: long furrows running from army to army, green shoots coming on their backs, dark with rain.
  float sway = p.x + 0.5 * sin(p.y * 0.05 + 1.0) + 0.10 * sin(p.y * 0.7 + p.x), row = sway / ${PLOUGH.toFixed(1)}, wave = cos(row * 6.2831853), slope = sin(row * 6.2831853);
  float wet = 0.35 + 0.65 * uRain, sowing = smoothstep(-0.25, 0.6, wave + (n - 0.5) * 1.1);
  vec3 soil = mix(vec3(0.55, 0.39, 0.25), vec3(0.42, 0.28, 0.19), wet * 0.8 + (broad - 0.5) * 0.7), shoot = mix(vec3(0.44, 0.55, 0.22), vec3(0.60, 0.66, 0.30), noise(p * vec2(2.0, 0.6)));
  float light = slope * uSun.x * 0.9 + 0.10; vec3 c = mix(soil, soil * vec3(0.55, 0.47, 0.50), smoothstep(0.05, -0.7, light) * (0.35 + 0.65 * mid) * 0.85); c = mix(c, soil * 1.22 + 0.03, smoothstep(0.1, 0.8, light) * 0.6 * mid);
  c = mix(c, c * vec3(0.6, 0.52, 0.55), smoothstep(-0.55, -0.98, wave) * 0.7 * mid);
  float blades = mix(0.62, smoothstep(0.42, 0.72, noise(vec2(p.x * 11.0 + p.y * 1.7, p.y * 3.0)) * 0.6 + noise(vec2(p.x * 27.0, p.y * 7.0)) * 0.4), close);
  c = mix(c, shoot * mix(1.0, 0.82, uRain), sowing * blades * (0.50 + 0.30 * smoothstep(0.35, 0.7, broad)) * mix(1.0, 0.7, mid));
  // Behind the English, and beyond the French: grass and stubble in strips.
  vec2 lot = vec2(floor((p.x + p.y * 0.06 + 7.0) / 17.0), step(0.0, p.y)); float kind = hash(lot + 4.0), away = max(smoothstep(35.0, 38.5, p.y + (n - 0.5) * 3.0), smoothstep(-54.0, -58.0, p.y + (n - 0.5) * 3.0));
  vec3 grass = mix(vec3(0.33, 0.45, 0.20), vec3(0.56, 0.62, 0.30), noise(p * vec2(3.0, 1.2)) * 0.6 + broad * 0.4), stubble = mix(vec3(0.70, 0.58, 0.30), vec3(0.52, 0.42, 0.22), step(0.0, sin(p.x * 9.0)) * mid * 0.5 + n * 0.4);
  vec3 strip = kind < 0.5 ? grass : stubble; strip = mix(strip, strip * mix(vec3(0.68, 0.72, 0.62), vec3(1.18, 1.14, 1.0), smoothstep(0.3, 0.7, noise(vec2(p.x * 13.0 + p.y * 3.0, p.y * 4.0)))), close * 0.55 + mid * 0.2);
  c = mix(c, strip, away);
  // Out past the woods: a chequer of fields and hedges, all the way to the hills.
  float out_ = max(max(smoothstep(-92.0, -98.0, p.y), smoothstep(80.0, 86.0, p.y)), smoothstep(74.0, 78.0, abs(p.x) + (n - 0.5) * 3.0));
  if (out_ > 0.0) { vec2 g = vec2(p.x + p.y * 0.23, p.y - p.x * 0.17) / vec2(62.0, 38.0); g.x += 0.5 * mod(floor(g.y), 2.0); vec2 id = floor(g), f = abs(fract(g) - 0.5); float k = hash(id); vec3 plot = k < 0.3 ? vec3(0.44, 0.56, 0.27) : k < 0.55 ? vec3(0.74, 0.65, 0.36) : k < 0.8 ? vec3(0.55, 0.44, 0.29) : vec3(0.35, 0.49, 0.29);
    plot *= 0.90 + 0.2 * step(0.0, sin((k > 0.5 ? p.x : p.y) * 1.6)) * (1.0 - smoothstep(0.4, 1.6, px)); plot = mix(plot, vec3(0.20, 0.32, 0.20), smoothstep(0.468, 0.482, max(f.x + (n - 0.5) * 0.01, f.y))); c = mix(c, plot, out_); }
  // Under the trees: fallen leaves.
  float wood = smoothstep(0.6, -1.2, edge) * reach * (1.0 - out_), leaf = noise(p * 5.0), dab = noise(p * 9.0 + 3.0);
  c = mix(c, mix(mix(vec3(0.36, 0.25, 0.15), vec3(0.62, 0.37, 0.15), leaf), vec3(0.83, 0.60, 0.22), smoothstep(0.66, 0.74, dab) * (0.3 + 0.7 * mid)) * 0.86, wood);
  c = mix(c, mix(grass, vec3(0.70, 0.45, 0.18), smoothstep(0.62, 0.72, dab) * 0.7), smoothstep(2.6, 0.6, edge) * (1.0 - wood) * reach * (1.0 - out_) * 0.85);
  // The road to Calais: two ruts and a grass crown.
  float road = p.x - (40.0 - 0.13 * (p.y + 30.0) + sin(p.y / 14.0) * 2.4), rut = abs(abs(road) - 0.75);
  float onRoad = smoothstep(1.9, 1.4, abs(road) + (n - 0.5) * 0.5) * (1.0 - out_); c = mix(c, mix(vec3(0.72, 0.60, 0.42), vec3(0.50, 0.38, 0.26), smoothstep(0.35, 0.1, rut) * 0.8 + (n - 0.5) * 0.5) * mix(1.0, 0.78, uRain), onRoad * 0.92);
  // Mud, where men and horses have been. It keeps the shine of the sky.
  float k = troddenAt(p, n) * inBox * (1.0 - wood), gleam = 0.0;
  vec3 mud = churn * mix(1.0, 0.72, smoothstep(0.35, 0.75, noise(p * 0.7 + 3.0))) * vec3(0.98, 0.93, 0.92); float lump = noise(p * 6.0) * 0.6 + noise(p * 15.0) * 0.4;
  mud = mix(mud, mud * mix(vec3(0.58, 0.50, 0.50), vec3(1.30, 1.24, 1.16), smoothstep(0.28, 0.70, lump)), 0.75 * close);
  c = mix(c, mud, k * 0.95); c = mix(c, vec3(0.22, 0.14, 0.10), k * (1.0 - k) * 0.6); gleam = max(k * smoothstep(0.52, 0.70, noise(p * 2.1 + 11.0) * 0.7 + lump * 0.3) * 0.5, wet * 0.12);
  // Standing water down the furrows and in the prints shows the sky upside down.
  water += step(0.12, water) * k * 0.34 + 0.05 * uRain; float pool = smoothstep(0.52, 0.60, water) * (1.0 - away) * (1.0 - wood), rim = pool * (1.0 - smoothstep(0.60, 0.72, water));
  vec3 bob = normalize(vec3((noise(p * 3.0 + uClock * 0.5) - 0.5) * 0.10, 1.0, (noise(p * 3.0 - uClock * 0.4 + 5.0) - 0.5) * 0.10)), back = reflect(-toEye, bob); back.y = abs(back.y);
  vec3 mirror = skyAt(normalize(back)); float fire = smoothstep(0.90, 0.985, dot(normalize(back), uSun)) * uSunny; mirror = mix(mirror, vec3(1.0, 0.93, 0.70), fire); float graze = pow(1.0 - max(toEye.y, 0.0), 3.0);
  c = daylight(c); c = mix(c, mirror * 0.92, max(pool * (0.55 + 0.40 * graze), gleam * graze * 0.85)); c = mix(c, vec3(0.20, 0.13, 0.10), rim * 0.5);
  // The long shadow of the woods.
  vec2 up = p + uSun.xz / max(uSun.y, 0.3) * 8.0; float shade = smoothstep(1.5, -2.0, woodEdge(clamp(up.y, -92.0, 80.0), up.x < 0.0 ? 0.0 : 1.0) - abs(up.x) + (fbm(up * 0.5) - 0.5) * 9.0) * reach;
  c = mix(c, c * vec3(0.60, 0.62, 0.74), shade * (0.35 + 0.65 * uSunny) * (1.0 - out_) * (1.0 - pool * 0.7));
  c = mix(c, vec3(0.99, 0.94, 0.80), name * uLetters * 0.95);
  c = haze(c, far, uEye.y);
  oColour = vec4(c, 1.0); oForm = vec4(0.5, 0.5, 0.0, 0.0);
}`;

// Young wheat and clods of earth close about the reader, so that the ground near the eye is not a floor.
export const TUFT_V = `${HEAD}${NOISE}${EDGE}${TROD}
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN;
uniform mat4 uView; uniform vec3 uEye, uAhead; uniform float uClock, uRain; uniform int uAcross, uClod; out vec3 vP; out vec3 vN; out vec3 vC; out vec2 vR;
void main() {
  float gap = uClod > 0 ? 0.95 : 0.52; vec2 cell = vec2(float(gl_InstanceID % uAcross), float(gl_InstanceID / uAcross)) - float(uAcross) * 0.5 + floor((uEye.xz + uAhead.xz * float(uAcross) * gap * 0.46) / gap);
  vec2 h = vec2(hash(cell + 1.0), hash(cell + 17.0)), at = (cell + h) * gap; float n = noise(at * 1.3) * 0.6 + noise(at * 3.7) * 0.4, k = troddenAt(at, n);
  float open = step(1.0, woodEdge(clamp(at.y, -92.0, 80.0), at.x < 0.0 ? 0.0 : 1.0) - abs(at.x)), far = distance(at, uEye.xz), fade = 1.0 - smoothstep(float(uAcross) * gap * 0.62, float(uAcross) * gap * 0.92, far), field = step(at.y, 36.0) * step(-56.0, at.y);
  vec3 p = aP, soil = mix(vec3(0.44, 0.30, 0.20), vec3(0.34, 0.23, 0.16), uRain); float size, a = h.x * 6.28, l = hash(cell + 41.0);
  if (uClod > 0) { size = (0.10 + 0.26 * l * l) * mix(0.55, 1.0, k) * step(0.35, hash(cell + 77.0)); p = p * size + vec3(0.0, size * 0.10, 0.0); vC = soil * (0.85 + 0.4 * h.y); }
  else {
    if (field > 0.5) at.x = (floor(at.x / ${PLOUGH.toFixed(1)}) + (h.x - 0.5) * 0.52) * ${PLOUGH.toFixed(1)} - 0.5 * sin(at.y * 0.05 + 1.0);
    size = (0.34 + 0.30 * l) * mix(1.25, 1.0, field) * (1.0 - smoothstep(0.15, 0.55, k)); p = p * size; p.x += p.y * p.y * (0.25 * sin(uClock * 1.3 + at.x * 0.7 + at.y * 0.4) + 0.2); vC = mix(vec3(0.38, 0.50, 0.19), vec3(0.62, 0.68, 0.30), l) * mix(1.0, 0.85, uRain);
  }
  p *= open * fade; p.xz = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.xz; vN = aN; vN.xz = mat2(cos(a), sin(a), -sin(a), cos(a)) * vN.xz; vR = vec2(aP.y, uClod > 0 ? 1.0 : 0.0);
  vP = vec3(at.x, 0.0, at.y) + p; gl_Position = open * fade * size > 0.02 ? uView * vec4(vP, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
}`;
export const TUFT_F = `${HEAD}${NOISE}${DAY}${TEMPERA}
in vec3 vP; in vec3 vN; in vec3 vC; in vec2 vR; uniform vec3 uEye; ${OUT}
void main() {
  vec3 n = normalize(vN); if (dot(n, uEye - vP) < 0.0) n = -n; float h = noise(vP.xz * 14.0 + vP.y * 22.0);
  vec3 c = vR.y > 0.5 ? tempera(vC, dot(n, uSun) * 0.9, h) : vC * mix(0.55, 1.25, clamp(vR.x, 0.0, 1.0)) * (0.9 + 0.2 * h);
  oColour = vec4(haze(daylight(c), distance(vP, uEye), uEye.y), 1.0); oForm = vec4(n.xz * 0.5 + 0.5, vR.y * 0.35, vR.y);
}`;

// ---- Trees, buildings, carts, stakes, banners, crows (country.js) ----
export const FLAG = { low: 4.9, tall: 2.5, wide: 2.7 };
export const PROP_V = `${HEAD}
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aC; layout(location=3) in float aS;
layout(location=4) in vec4 iAt; layout(location=5) in vec4 iHow; layout(location=6) in vec4 iTint;
uniform mat4 uView; uniform float uClock, uFlat; uniform vec3 uSun;
out vec3 vP; out vec3 vN; out vec3 vC; out vec3 vR; flat out vec3 vS;
void main() {
  // iAt: place and size. iHow: turn, lean, phase, height. iTint: a colour for leaves, and one spare number (which banner; how far a crow flies).
  vec3 p = aP, n = aN; vS = vec3(aS, iHow.z, iTint.a); vC = aC; vR = aP;
  if (aS == ${STUFF.leaf}.0) { vC = iTint.rgb; p.x += sin(uClock * 0.9 + iHow.z * 7.0) * 0.012 * p.y; }
  if (aS == ${STUFF.wing}.0) { float fly = iTint.a, b = sin(uClock * 9.0 + iHow.z * 20.0); if (fly > 0.02) { p.y += abs(p.x) * b * 0.75; n = normalize(vec3(-sign(p.x) * b * 0.6, 1.0, 0.0)); } else { p = vec3(p.x * 0.24, p.y + 0.02 - abs(p.x) * 0.05, p.z + abs(p.x) * 0.55); } }
  float lean = iHow.y, heading = iHow.x;
  if (aS == ${STUFF.flag}.0) { // cloth on the wind: it fills, sags and snaps, more the further from its pole
    float u = p.x, a = u * 6.2 - uClock * 3.3 + iHow.z * 9.0, w = smoothstep(0.02, 0.6, u);
    vR = vec3(u, p.y, 0.0); p = vec3(0.05 + u * ${FLAG.wide.toFixed(2)} * 0.94, ${FLAG.low.toFixed(2)} + p.y * ${FLAG.tall.toFixed(2)} - u * u * 0.30 + 0.10 * w * sin(a * 0.7 + p.y), (0.30 * sin(a + p.y * 0.8) + 0.10 * sin(a * 2.1 + 1.0)) * w); n = normalize(vec3(-cos(a + p.y * 0.8) * 0.85 * w, 0.1, 1.0));
    // The pole leans with its bearer, the cloth goes with the wind: undo the turn that both share.
    float c = cos(-heading), s = sin(-heading); p.xz = mat2(c, -s, s, c) * p.xz; n.xz = mat2(c, -s, s, c) * n.xz;
  }
  p.y *= iHow.w; float cl = cos(lean), sl = sin(lean); p.yz = mat2(cl, sl, -sl, cl) * p.yz; n.yz = mat2(cl, sl, -sl, cl) * n.yz;
  float c = cos(heading), s = sin(heading); p.xz = mat2(c, -s, s, c) * p.xz; n.xz = mat2(c, -s, s, c) * n.xz;
  vP = iAt.xyz + p * iAt.w; vN = n;
  if (uFlat > 0.5) { vP.xz -= uSun.xz / max(uSun.y, 0.30) * max(vP.y, 0.0); vP.y = 0.03; }
  gl_Position = uView * vec4(vP, 1.0);
}`;
// One layer of painted leaves, each a pointed oval lying its own way: how much of a leaf is here, which leaf, and which side of its rib.
const FOLIAGE = `
vec3 foliage(vec2 q) {
  vec2 g = floor(q - 0.5); vec3 best = vec3(0.0); float top = -1.0;
  for (int k = 0; k < 4; k++) {
    vec2 id = g + vec2(k & 1, k >> 1); float r = hash(id * 1.7 + 0.3), s = hash(id + 4.1); vec2 v = q - id - 0.5 - (vec2(s, fract(r * 7.3)) - 0.5) * 0.45; float t = r * 6.28; v = mat2(cos(t), -sin(t), sin(t), cos(t)) * v;
    float e = 1.0 - v.y * v.y / 0.46, d = abs(v.x) - 0.40 * max(e, 0.0), f = fwidth(q.x) + fwidth(q.y);
    if (d < 0.0 && e > 0.0 && s > top) { top = s; best = vec3(smoothstep(0.0, 0.04 + f * 0.5, -d), s, sign(v.x)); }
  }
  return best;
}`;
export const PROP_F = `${HEAD}${NOISE}${DAY}${TEMPERA}${FOLIAGE}
in vec3 vP; in vec3 vN; in vec3 vC; in vec3 vR; flat in vec3 vS; uniform vec3 uEye; uniform float uFlat, uWeight, uBanners; uniform sampler2D uArms; ${OUT}
void main() {
  if (uFlat > 0.5) { oColour = vec4(0.13, 0.10, 0.17, 0.20 + 0.32 * uSunny); oForm = vec4(0.0); return; }
  vec3 n = normalize(vN), away = uEye - vP, toEye = normalize(away); if (dot(n, toEye) < 0.0) n = -n;
  int stuff = int(vS.x + 0.5); float far = length(away), l = dot(n, uSun), weight = uWeight, fine = 1.0 - smoothstep(0.03, 0.16, fwidth(vP.y) + fwidth(vP.x));
  vec3 c = vC; float along = dot(vP.xz, normalize(vec2(-n.z, n.x) + 1e-4)), h = noise(vec2(along * 7.0, vP.y * 7.0 + along * 5.0));
  if (stuff == ${STUFF.leaf}) { // leaves in dabs: dark ones underneath, bright ones on top, and gaps at the edge
    vec2 q = vec2(atan(vR.x, vR.z) * 5.0, vR.y * 13.0) + vS.y * 9.0; float a = noise(q * 3.0) * 0.6 + noise(q * 7.0) * 0.4, rim = abs(dot(n, toEye)), up = n.y * 0.45 + l * 0.65;
    vec3 m = abs(n); vec2 g = (m.y > max(m.x, m.z) ? vP.xz : m.x > m.z ? vP.zy : vP.xy) * 2.6; float near = 1.0 - smoothstep(0.10, 0.24, fwidth(g.x) + fwidth(g.y)); vec3 one = vec3(0.0);
    if (near > 0.0) { one = foliage(g + vS.y * 5.0); vec3 under = foliage(g * 0.83 + 7.7 + vS.y * 3.0); if (one.x < 0.5 && under.x > 0.5) one = vec3(under.x, under.y * 0.5, under.z); }
    if (rim < 0.42 && mix(a, one.x > 0.5 ? 0.0 : 1.0, near) > 0.30 + rim * 1.1) discard;
    float b = noise(vP.xy * 5.5 + vP.z * 3.0) * 0.55 + noise(vP.zy * 11.0 + vP.x * 7.0) * 0.45; c *= 0.86 + 0.3 * noise(vP.xz * 0.7);
    vec3 dabs = tempera(c, up + (b - 0.5) * 1.5, a), gilt = mix(vec3(0.95, 0.76, 0.32), vec3(1.0, 0.70, 0.30), uDusk); dabs = mix(dabs, gilt, smoothstep(0.66, 0.74, b) * smoothstep(0.0, 0.6, up) * 0.75 * (0.35 + 0.65 * uSunny));
    if (near > 0.0) { float bright = smoothstep(0.0, 0.7, up); vec3 leafy = tempera(c * mix(vec3(0.80, 0.86, 0.80), vec3(1.20, 1.10, 0.92), one.y), up + (one.y - 0.45) * 1.1 + one.z * 0.22, a); leafy = mix(leafy, gilt, step(0.80, one.y) * bright * 0.6 * (0.35 + 0.65 * uSunny)); dabs = mix(dabs, mix(c * vec3(0.30, 0.28, 0.34), leafy, one.x), near); }
    c = mix(dabs, dabs * vec3(0.45, 0.42, 0.52), smoothstep(0.60, 0.44, vR.y) * 0.6); weight *= 0.7;
  } else if (stuff == ${STUFF.gold}) c = leafed(n, toEye, vP);
  else if (stuff == ${STUFF.flag}) {
    vec2 uv = vec2((vS.z + clamp(vR.x, 0.01, 0.99)) / uBanners, 1.0 - clamp(vR.y, 0.01, 0.99)); vec4 dye = texture(uArms, uv); c = dye.rgb; float gilt = smoothstep(0.30, 0.45, c.r - c.b) * smoothstep(0.45, 0.60, c.g);
    float thread = noise(vec2(vR.x * 150.0, vR.y * 40.0)); c = tempera(c, l * 1.1 + 0.05, thread); c = mix(c, c * 0.55, smoothstep(0.022, 0.012, min(min(vR.y, 1.0 - vR.y), 1.0 - vR.x))); c = mix(c, leafed(normalize(n + vec3(0.0, 0.25, 0.0)), toEye, vP * 0.7), gilt * 0.55);
  } else {
    if (stuff == ${STUFF.stone}) { float row = vP.y * 1.5, id = floor(row), x = along * 0.8 + hash(vec2(id, 5.0)) * 7.0; vec2 f = abs(vec2(fract(x), fract(row)) - 0.5); c *= 1.0 + (hash(vec2(floor(x), id)) - 0.5) * 0.18; c = mix(c, c * vec3(0.62, 0.54, 0.54), max(smoothstep(0.45, 0.49, f.x), smoothstep(0.42, 0.48, f.y)) * 0.6 * fine * step(abs(n.y), 0.7)); }
    if (stuff == ${STUFF.wall}) c *= 0.95 + 0.10 * noise(vP.xy * 2.0 + vP.z);
    if (stuff == ${STUFF.tile}) { float row = vP.y * 3.4, id = floor(row); vec2 f = vec2(fract(along * 2.6 + 0.5 * mod(id, 2.0)), fract(row)); c *= 0.86 + 0.26 * hash(vec2(floor(along * 2.6 + 0.5 * mod(id, 2.0)), id)); c = mix(c, c * 0.55, smoothstep(0.24, 0.06, f.y) * 0.7 * fine); }
    if (stuff == ${STUFF.thatch}) c *= mix(1.0, 0.72 + 0.5 * noise(vec2(along * 13.0, vP.y * 1.6)), 0.4 + 0.6 * fine);
    if (stuff == ${STUFF.wood}) c *= 0.80 + 0.36 * noise(vec2(vR.x * 30.0 + vR.z * 26.0, vR.y * 3.0));
    if (stuff == ${STUFF.canvas}) c *= 1.0 - 0.18 * smoothstep(0.6, 0.8, noise(vec2(vR.x * 6.0, vR.y * 1.4)));
    if (stuff == ${STUFF.wing} || stuff == ${STUFF.plain}) c = mix(c, vec3(0.30, 0.36, 0.52), smoothstep(0.5, 0.9, l + h * 0.4) * 0.5);
    if (stuff == ${STUFF.dark}) weight *= 0.5; c = tempera(c, l, h);
    if (stuff == ${STUFF.wood} || stuff == ${STUFF.wall}) c = mix(c, vec3(0.30, 0.21, 0.14), smoothstep(0.9, 0.0, vP.y + h * 0.4) * 0.45);
  }
  c = stuff == ${STUFF.gold} ? c * mix(vec3(1.0), vec3(1.0, 0.86, 0.70), uDusk) : daylight(c);
  oColour = vec4(haze(c, far, uEye.y), 1.0); oForm = vec4(n.xz * 0.5 + 0.5, weight, 1.0);
}`;

// ---- Men and horses ----
const BONES = { poses: POSES.length, hold: [TOOL.spear, TOOL.axe, TOOL.stake, TOOL.mallet], busy: [TOOL.stake, TOOL.mallet], drawn: TOOL.drawn };
export const manV = (mounted) => `${HEAD}${skeleton(BONES, mounted ? HORSE : null)}
uniform mat4 uView; uniform float uFlat; uniform vec3 uSun; uniform sampler2D uDye;
out vec3 vP; out vec3 vN; out vec3 vRaw; flat out vec4 vDye; flat out vec4 vWho; flat out vec4 vMore;
void main() {
  int bone = int(aM.z + 0.5), look = int(i4.x + 0.5); vec3 p = aP, n = aN;
  stand(bone, p, n);
  vP = i0.xyz + p * i0.w; vN = n; vRaw = aP;
  if (uFlat > 0.5) { vP.xz -= uSun.xz / max(uSun.y, 0.30) * max(vP.y, 0.0); vP.y = 0.03; }
  vDye = texelFetch(uDye, ivec2(int(aM.x + 0.5), look), 0); vec4 wear = floor(texelFetch(uDye, ivec2(${SLOTS.length}, look), 0) * 255.0 + 0.5);
  vWho = vec4(aM.y, i3.w, float(bone), wear.y); vMore = vec4(i4.z, i4.w, i5.x, i5.y);
  gl_Position = uView * vec4(vP, 1.0);
}`;
const FACES = `
float mark(float d, float w) { float f = max(w, fwidth(d) * 0.75); return 1.0 - smoothstep(-f, f, d); }
vec3 faceAt(vec3 skin, vec3 p, float luck, vec3 toned) { // in head-heights, the face towards -z; pale, small-featured faces, as the painters of Paris made them
  float x = abs(p.x), y = p.y, front = 1.0 - smoothstep(-0.03, 0.0, p.z), shade = fract(luck * 5.7), cut = fract(luck * 9.3);
  vec3 hair = (shade < 0.4 ? vec3(0.23, 0.14, 0.09) : shade < 0.8 ? vec3(0.44, 0.27, 0.13) : vec3(0.62, 0.56, 0.48)) * (0.78 + 0.5 * noise(vec2(atan(p.x, p.z) * 22.0, y * 60.0)));
  vec3 c = skin * mix(0.96, 1.08, fract(luck * 3.1));
  c = mix(c, vec3(0.86, 0.45, 0.36), front * (1.0 - smoothstep(0.004, 0.024, length(vec2(x - 0.034, (y - 0.903) * 1.1)))) * 0.42); c = mix(c, vec3(0.80, 0.42, 0.33), front * (1.0 - smoothstep(0.0, 0.012, length(vec2(x, (y - 0.904) * 0.9)))) * 0.30);
  float jaw = 0.893 + 0.55 * max(0.0, x - 0.036), chin = y - jaw, lip = max(abs(y - 0.8925 + 0.22 * x) - 0.0034 + 0.06 * x, x - 0.024);
  if (cut < 0.30) c = mix(c, hair, (1.0 - smoothstep(0.0, 0.02, p.z)) * mark(max(chin + 0.004 * (noise(vec2(x * 420.0, y * 160.0)) - 0.5), 0.0052 - length(vec2(x * 0.36, y - 0.8850))), 0.0030) * 0.88);
  if (cut < 0.42) c = mix(c, hair, front * mark(lip, 0.0006)); if (cut >= 0.42) c = mix(c, c * vec3(0.82, 0.80, 0.84), front * smoothstep(0.004, -0.010, chin) * 0.45);
  float eye = length(vec2((x - 0.0235) / 0.0118, (y - 0.9235) / 0.0056)) - 1.0;
  c = mix(c, c * vec3(0.72, 0.64, 0.66), front * mark(length(vec2((x - 0.0235) / 0.018, (y - 0.9245) / 0.0105)) * 0.01 - 0.01, 0.0006) * 0.6);
  c = mix(c, vec3(0.96, 0.94, 0.88), front * mark(eye * 0.0056, 0.0004)); c = mix(c, shade < 0.6 ? vec3(0.20, 0.13, 0.09) : vec3(0.18, 0.28, 0.42), front * mark(max(length(vec2(x - 0.0228, y - 0.9238)) - 0.0050, eye * 0.0056), 0.0004)); c = mix(c, vec3(0.05, 0.04, 0.05), front * mark(max(length(vec2(x - 0.0228, y - 0.9238)) - 0.0024, eye * 0.0056), 0.0003));
  c = mix(c, vec3(0.26, 0.14, 0.10), front * mark(abs(eye * 0.0056) - 0.0009, 0.0004) * smoothstep(0.920, 0.925, y));
  c = mix(c, hair * 0.75, front * mark(max(abs(y - 0.9375 - 0.1 * (x - 0.0235)) - 0.0018, abs(x - 0.024) - 0.0135), 0.0005));
  return mix(c, vec3(0.68, 0.24, 0.22), front * mark(max(abs(y - 0.8845) - 0.0018, x - 0.0125), 0.0005) * 0.85);
}
float petal(vec2 q, float a, vec2 r) { q = mat2(cos(a), -sin(a), sin(a), cos(a)) * q; return (length((q - vec2(0.0, r.y)) / r) - 1.0) * r.x; }
float lily(vec2 q) { // a leaf standing up, one curling over at each side, a band, and a foot below it
  float x = abs(q.x); vec2 v = vec2(x - 0.165, q.y - 0.015); float leaf = petal(q, 0.0, vec2(0.080, 0.185)), curl = max(abs(length(v * vec2(1.0, 0.86)) - 0.108) - 0.050 * smoothstep(0.16, -0.10, v.x), -v.y - 0.045);
  float band = max(x - 0.150, abs(q.y) - 0.030), foot = max(max(x - 0.028 - max(0.0, -q.y - 0.02) * 0.42, -q.y - 0.20), q.y); return min(min(leaf, curl), min(band, foot));
}
float lilies(vec2 q) { float r = floor(q.y); vec2 f = fract(vec2(q.x + 0.5 * mod(r, 2.0), q.y)) - vec2(0.5, 0.42); return lily(f); } // sown all over, row by row
`;
const M = Object.fromEntries(Object.entries(MAT).map(([k, v]) => [k, `kind == ${v}`]));
export const MAN_F = `${HEAD}${NOISE}${DAY}${TEMPERA}${FACES}
in vec3 vP; in vec3 vN; in vec3 vRaw; flat in vec4 vDye; flat in vec4 vWho; flat in vec4 vMore; // who: matter, seed, bone, badge. more: mud, dead and dulled, light, shown
uniform vec3 uEye; uniform float uFlat, uWeight; ${OUT}
void main() {
  if (vMore.w < 0.98 && hash(floor(gl_FragCoord.xy * 0.5)) > vMore.w) discard;
  if (uFlat > 0.5) { oColour = vec4(0.13, 0.10, 0.17, 0.20 + 0.32 * uSunny); oForm = vec4(0.0); return; }
  vec3 n = normalize(vN), away = uEye - vP, toEye = normalize(away), r = vRaw, c = vDye.rgb * vMore.z; if (dot(n, toEye) < 0.0) n = -n;
  int kind = int(vWho.x + 0.5), bone = int(vWho.z + 0.5), badge = int(vWho.w + 0.5); float luck = vWho.y, l = dot(n, uSun), far = length(away), weight = uWeight, own = 0.0;
  bool onChest = bone == 1 || bone == 15; float around = atan(r.x, r.z), near = 1.0 - smoothstep(24.0, 70.0, far);
  // Strokes no wider than the brush: they follow the form, close together in the shade.
  float h = mix(0.5, noise(vec2(around * 7.0 + luck * 9.0, r.y * 0.74 + around * 9.0)), near);
  if (${M.face}) { vec3 q = vec3(r.x * 0.01, r.y * 0.01 + 0.82, -r.z * 0.01); c = tempera(faceAt(c, q, luck, c), l * 0.75 + 0.22, h); }
  else if (${M.gold}) { c = leafed(n, toEye, vP); own = 1.0; }
  else if (${M.steel}) { c = polished(c, n, toEye, h); own = 1.0; }
  else if (${M.mail}) { // rings on rings, catching the light in rows
    vec2 q = vec2(around * 13.0, r.y * 1.15); q.x += 0.5 * mod(floor(q.y), 2.0); float ring = abs(length(fract(q) - 0.5) - 0.32), k = 1.0 - smoothstep(0.3, 1.2, fwidth(q.y)); c = polished(c * 0.78, n, toEye, h) * 0.78; c = mix(c, mix(c * 0.42, c * 1.35, smoothstep(0.20, 0.05, ring)), k * 0.8); own = 1.0; weight *= 0.7; }
  else {
    if (${M.arms} && onChest) { // his coat of arms, painted on the cloth
      vec2 q = vec2(around * 11.0, r.y); float x = abs(r.x), face_ = r.z > 0.0 ? 1.0 : -1.0; vec3 red = vec3(0.74, 0.16, 0.11), blue = vec3(0.13, 0.26, 0.62), leaf = vec3(0.90, 0.66, 0.22); float e = max(fwidth(r.x) + fwidth(r.y), 0.12);
      if (badge == 1) c = mix(c, red, 1.0 - smoothstep(-e, e, min(x - 2.3, abs(r.y - 18.5) - 2.3)));
      if (badge == 3) c = mix(c, red, 1.0 - smoothstep(-e, e, min(max(x - 1.3, abs(r.y - 19.0) - 5.2), max(abs(r.y - 20.0) - 1.3, x - 4.2))));
      if (badge == 2) { float d = lilies(q / 8.6); c = mix(c, leaf, 1.0 - smoothstep(-0.02, 0.03 + fwidth(d) * 0.7, d)); own = -1.0 + step(0.0, d); }
      if (badge == 4) { bool a = (r.x * face_ > 0.0) == (r.y > 15.0); float d = lilies(q / 7.2); vec2 b = vec2(fract((r.x * face_ + 20.0) / 10.0), fract(r.y / 6.0)); float lion = min(max(abs(b.y - 0.52 - 0.08 * sin(b.x * 9.0)) - 0.13, abs(b.x - 0.5) - 0.36), max(abs(fract(b.x * 3.0) - 0.5) - 0.18, abs(b.y - 0.28) - 0.18)); c = a ? mix(blue, leaf, 1.0 - smoothstep(-0.02, 0.03 + fwidth(d) * 0.7, d)) : mix(red, leaf, 1.0 - smoothstep(-0.03, 0.05, lion)); own = (a ? d : lion) < 0.0 ? -1.0 : 0.0; c = mix(c, c * 0.5, 1.0 - smoothstep(0.0, 0.3, min(x, abs(r.y - 15.0)))); }
      if (badge == 0 && luck > 0.5) c = mix(c, mix(c, vec3(0.95, 0.90, 0.80), 0.75), step(0.0, sin(luck > 0.75 ? around * 6.0 : r.y * 0.62)) * 0.8);
    }
    if (${M.trapper}) { vec2 q = vec2(r.z, r.y) / 13.0; bool noble = vDye.b > vDye.r * 1.6; float d = noble ? lilies(q) : luck < 0.5 ? length(fract(vec2(q.x + 0.5 * mod(floor(q.y), 2.0), q.y)) - 0.5) - 0.20 : abs(fract(q.x * 0.7) - 0.5) - 0.17; vec3 mark_ = noble || luck < 0.5 ? vec3(0.90, 0.66, 0.22) : vec3(0.95, 0.90, 0.80); c = mix(c, mark_, 1.0 - smoothstep(-0.02, 0.03 + fwidth(d) * 0.7, d)); own = (noble || luck < 0.5) && d < 0.0 ? -1.0 : 0.0; if (bone == 33) { c = mix(c, vec3(0.90, 0.66, 0.22), step(abs(r.y - 31.5), 1.1)); } }
    if (${M.hide}) { c *= 0.88 + 0.24 * noise(vec2(r.z * 0.10 + luck * 40.0, r.y * 0.12)); float grey = 1.0 - smoothstep(0.05, 0.16, max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b))); c = mix(c, c * 0.72, grey * smoothstep(0.45, 0.62, noise(r.zy * 0.22 + r.x * 0.12 + luck * 9.0)) * 0.8); h = noise(vec2(r.z * 0.3 + luck * 9.0, (r.y - r.z * 0.25) * 0.8 + r.x * 0.3)); if (bone >= 27 && bone <= 30) c = mix(c, vec3(0.16, 0.11, 0.09), smoothstep(6.0, 22.0, r.y) * (1.0 - grey) * 0.7); }
    else if (${M.wood}) c *= 0.84 + 0.30 * noise(vec2(r.x * 2.0 + r.z * 2.0, r.y * 0.18 + luck * 30.0));
    else if (${M.hair}) c *= 0.70 + 0.6 * noise(vec2(around * 16.0, r.y * 0.5));
    else if (!(${M.skin}) && !(${M.leather})) { // the folds
      float f = noise(vec2(around * 2.2 + luck * 30.0, r.y * 0.15 + around * 1.3)), fold = 1.0 - smoothstep(0.0, 0.07, abs(f - 0.5)), where = smoothstep(0.35, 0.65, noise(vec2(around * 5.0, r.y * 0.09 + luck * 50.0)));
      c *= 1.0 - 0.34 * fold * where; c = mix(c, c * 1.18 + 0.03, smoothstep(0.03, 0.09, f - 0.5) * smoothstep(0.17, 0.10, f - 0.5) * where * 0.6);
    }
    if (badge == 3 && ${M.arms}) { float q = abs(fract(r.x * 0.16 + 0.5) - 0.5); c *= 1.0 - 0.30 * smoothstep(0.10, 0.02, q) * near; } // the quilting of a jack
    c = tempera(c, l * 0.92 + 0.10, h);
    // Shell gold: the last lights on rich cloth are drawn in fine gold lines.
    if (${M.arms} && badge != 3) c = mix(c, vec3(0.98, 0.80, 0.42), smoothstep(0.55, 0.9, l) * smoothstep(0.58, 0.70, h) * near * 0.6 * uSunny);
    if (own < -0.5) c = mix(c, leafed(n, toEye, vP), 0.6); own = 0.0;
  }
  c = mix(c, vec3(0.24, 0.13, 0.12), smoothstep(0.70, 0.96, 1.0 - abs(dot(n, toEye))) * 0.36 * (1.0 - own * 0.5)); // the brush goes round the form
  // Mud climbs each man from the feet, and covers those who lie in it.
  float spat = noise(vP.xz * 5.0 + vP.y * 4.0) * 0.6 + noise(vec2(around * 6.0, vP.y * 9.0)) * 0.4, dirt = smoothstep(0.10, -0.25, vP.y - vMore.x * 2.4 + (spat - 0.5) * 1.9) * step(0.01, vMore.x);
  vec3 mud = mix(vec3(0.40, 0.28, 0.19), vec3(0.27, 0.18, 0.13), spat) * (0.80 + 0.45 * max(l, 0.0)); c = mix(c, mud, dirt * 0.90);
  c = mix(c, vec3(dot(c, vec3(0.33, 0.5, 0.17))) * vec3(0.92, 0.88, 0.90), vMore.y * 0.38);
  c = own > 0.5 ? c * mix(vec3(1.0), vec3(1.0, 0.86, 0.72), uDusk) : daylight(c);
  oColour = vec4(haze(c, far, uEye.y), 1.0); oForm = vec4(n.xz * 0.5 + 0.5, weight, 1.0);
}`;

// ---- Arrows: thin shafts that turn to the reader and never get thinner than a hair ----
export const ARROW_V = `${HEAD}
layout(location=0) in vec4 a; layout(location=1) in vec4 b; layout(location=2) in vec4 k; // [from, launch] [to, flight] [stays, seed, kept for the end only, spare]
uniform mat4 uView; uniform vec3 uEye; uniform float uT, uDot; out vec3 vC; out vec3 vP;
vec3 path(float u) { float d = length(b.xz - a.xz); return mix(a.xyz, b.xyz, u) + vec3(0, 4.0 * (3.6 + d * 0.17) * u * (1.0 - u), 0); }
void main() {
  gl_Position = vec4(2, 2, 2, 1); float age = uT - a.w; if (age < 0.0 || (k.z > 0.5 && uT < 80.0)) return; float u = age / b.w; if (u > 1.0 && k.x < 0.5) return; u = min(u, 1.0);
  vec3 p = path(u), d = normalize(path(u + 0.015) - path(u - 0.015)); float len = 1.25;
  if (u >= 1.0) { d = normalize(vec3(d.x * 0.8 + (k.y - 0.5) * 0.5, -1.0, d.z * 0.8)); p -= d * (len - 0.32); }
  int part = gl_VertexID / 6, i = gl_VertexID % 6; vec2 e = vec2(i == 1 || i == 4 || i == 5, i == 2 || i == 3 || i == 5); // shaft, head, feathers
  float y0 = part == 0 ? 0.0 : part == 1 ? len : 0.05, y1 = part == 0 ? len : part == 1 ? len + 0.14 : 0.34; vec3 at = p + d * mix(y0, y1, e.y), side = normalize(cross(d, uEye - at)); float far = distance(uEye, at);
  float r = part == 0 ? 0.013 : part == 1 ? 0.034 * (1.0 - e.y) : 0.055 * (1.0 - e.y * 0.55); r = max(r, uDot * far * (part == 1 ? 0.55 * (1.0 - e.y) : part == 2 ? 0.75 : 0.42));
  vC = part == 0 ? vec3(0.86, 0.72, 0.47) : part == 1 ? vec3(0.42, 0.46, 0.54) : vec3(0.97, 0.95, 0.90); vP = at + side * r * (e.x * 2.0 - 1.0); gl_Position = uView * vec4(vP, 1.0);
}`;
export const ARROW_F = `${HEAD}${NOISE}${DAY}
in vec3 vC; in vec3 vP; uniform vec3 uEye; ${OUT}
void main() { oColour = vec4(haze(daylight(vC), distance(vP, uEye) * 0.6, uEye.y), 1.0); oForm = vec4(0.5, 0.5, 0.25, 0.0); }`;

// ---- The last hand: brown ink round the shapes, finer the further off ----
export const INK_V = `${HEAD}
layout(location=0) in vec2 aAt; out vec2 vUv;
void main() { vUv = aAt * 0.5 + 0.5; gl_Position = vec4(aAt, 0.0, 1.0); }`;
export const INK_F = `${HEAD}${NOISE}
in vec2 vUv; out vec4 oColour; uniform sampler2D uColour, uForm, uDepth; uniform vec2 uPx; uniform float uUnit;
float dist(vec2 uv) { float z = texture(uDepth, uv).r * 2.0 - 1.0; return 2.0 * 2.0 * 1200.0 / (1202.0 - z * 1198.0); }
void main() {
  vec2 s = vUv / uPx / uUnit, uv = vUv; vec3 c = texture(uColour, uv).rgb; vec2 o = uPx * uUnit * 0.55; vec4 f = texture(uForm, uv); float d = dist(uv), jump = 0.0, bend = 0.0, w = f.z;
  for (int i = 0; i < 4; i++) {
    vec2 k = i == 0 ? vec2(o.x, 0.0) : i == 1 ? vec2(-o.x, 0.0) : i == 2 ? vec2(0.0, o.y) : vec2(0.0, -o.y); vec4 g = texture(uForm, uv + k); float e = dist(uv + k);
    jump = max(jump, smoothstep(0.30, 1.0, (e - d) * 90.0 / d)); w = max(w, g.z * 0.9); bend = max(bend, length(g.xy - f.xy) * step(0.9, f.w) * step(0.9, g.w));
  }
  float line = clamp(max(jump * w, smoothstep(0.32, 0.8, bend) * 0.30 * w), 0.0, 1.0) * (0.70 + 0.4 * noise(s * 0.09 + 3.0)) * mix(1.0, 0.18, smoothstep(50.0, 200.0, d));
  c = mix(c, c * vec3(0.24, 0.17, 0.18) + vec3(0.03, 0.015, 0.01), clamp(line, 0.0, 0.88));
  // The colour goes on in small level strokes, a little more here and a little less there.
  c *= 0.985 + 0.030 * noise(vec2(s.x * 0.10 + s.y * 0.04, s.y * 0.62)); float grey = dot(c, vec3(0.3, 0.55, 0.15)); c = mix(vec3(grey), c, 1.10);
  oColour = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;
