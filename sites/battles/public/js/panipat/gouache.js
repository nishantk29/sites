// The painting programs: a page of Akbar's painters, about 1590, seen from inside the picture. Flat opaque colour, modelled only
// by a darker tone laid along the edges and fine strokes over it; patterned coats, gold leaf, pale ground sown with flowers. The
// scene is laid down first (engine/brush.js says how); the last program goes round every shape with a fine dark line.
import { BONE, HORSE, skeleton } from '../engine/bones.js';
import { FOLIAGE, HEAD, NOISE, OUT } from '../engine/brush.js';
import { ELEPHANT } from './elephant.js';
import { PATTERN, SLOTS, TOOL } from './figures.js';
import { POSES } from './moves.js';
import { MAT } from './near.js';
import { STUFF } from './country.js';
import { BAND, CLOUDS } from './backdrop.js';

export { INK_V } from '../engine/brush.js';
const f3 = (v) => v.toFixed(4);

// The day goes from sunrise to noon and stops there. uSun is the way to the sun, uMorn how much of the early morning is left.
const DAY = `
uniform vec3 uSun; uniform float uMorn;
vec3 skyAt(vec3 d) {
  float h = clamp(d.y, 0.0, 1.0), near = 0.5 + 0.5 * dot(normalize(d.xz + 1e-4), normalize(uSun.xz));
  vec3 low = mix(vec3(0.95, 0.90, 0.72), mix(vec3(0.95, 0.74, 0.62), vec3(0.98, 0.79, 0.38), near), uMorn), mid = mix(vec3(0.42, 0.72, 0.80), mix(vec3(0.55, 0.68, 0.76), vec3(0.95, 0.80, 0.56), near * near), uMorn), top = mix(vec3(0.07, 0.27, 0.60), vec3(0.17, 0.33, 0.62), uMorn);
  return mix(mix(low, mid, smoothstep(0.01, 0.20, h)), top, smoothstep(0.14, 0.62, h));
}
vec3 haze(vec3 c, float far, float high) { return mix(c, skyAt(vec3(0.0, 0.03, 1.0)), smoothstep(40.0, 330.0, far) * mix(0.72, 0.10, smoothstep(10.0, 80.0, high))); }
vec3 daylight(vec3 c) { return c * mix(vec3(1.0), vec3(1.0, 0.90, 0.80), uMorn * 0.8); }
`;
// How the colour is laid: one flat tone, a darker one along the edge that turns away, a little white where the sun falls. `h` is the
// stroke, `rim` how far the surface turns from the eye.
const GOUACHE = `
vec3 gouache(vec3 c, float l, float rim, float h) {
  float grey = dot(c, vec3(0.3, 0.55, 0.15)); vec3 deep = c * mix(vec3(0.50, 0.36, 0.44), vec3(0.76, 0.70, 0.76), smoothstep(0.15, 0.85, grey));
  float edge = smoothstep(0.42, 0.95, rim + (h - 0.5) * 0.34) * 0.62, shade = smoothstep(0.12, -0.62, l + (h - 0.5) * 0.30) * 0.58;
  c = mix(c, deep, max(edge, shade)); return mix(c, mix(c, vec3(1.0, 0.98, 0.90), 0.40), smoothstep(0.45, 0.98, l + (h - 0.5) * 0.24) * 0.62);
}
vec3 leafed(vec3 n, vec3 toEye, vec3 p) { // gold leaf, burnished: brown in its shade, white where it throws the sun back
  n = normalize(n + (vec3(noise(p.xz * 14.0 + p.y), noise(p.zy * 14.0 + 4.0), noise(p.xy * 14.0 + 8.0)) - 0.5) * 0.24);
  vec3 r = reflect(-toEye, n); float s = dot(r, uSun), up = r.y * 0.5 + 0.5;
  vec3 c = mix(vec3(0.55, 0.32, 0.08), vec3(0.96, 0.72, 0.24), smoothstep(0.10, 0.66, up)); c = mix(c, vec3(1.0, 0.89, 0.50), smoothstep(0.30, 0.80, s) * 0.85); return mix(c, vec3(1.0, 0.99, 0.88), smoothstep(0.84, 0.96, s));
}
vec3 silvered(vec3 base, vec3 n, vec3 toEye, float h) { // steel is laid in silver: pale, with one dark line where it turns
  vec3 r = reflect(-toEye, n); float y = r.y + (h - 0.5) * 0.12; vec3 c = mix(vec3(0.44, 0.48, 0.56), vec3(0.86, 0.90, 0.93), smoothstep(-0.55, 0.65, y));
  c = mix(c, vec3(0.20, 0.23, 0.31), exp(-pow((y + 0.10) * 6.0, 2.0)) * 0.62); c = mix(c, c * base * 1.6, 0.45); return mix(c, vec3(1.0, 1.0, 0.97), smoothstep(0.78, 0.93, dot(r, uSun) + (h - 0.5) * 0.08) * 0.9);
}
`;
const MARK = `
float mark(float d, float w) { float f = max(w, fwidth(d) * 0.75); return 1.0 - smoothstep(-f, f, d); }
`;

// ---- The sky, with the painters' curled clouds, and the rocks and trees along the horizon (backdrop.js) ----
export const SKY_V = `${HEAD}
layout(location=0) in vec2 aAt; uniform vec3 uRayX, uRayY, uRayZ; out vec3 vRay;
void main() { vRay = uRayZ + uRayX * aAt.x + uRayY * aAt.y; gl_Position = vec4(aAt, 1.0, 1.0); }`;
export const SKY_F = `${HEAD}${NOISE}${DAY}
in vec3 vRay; uniform float uClock; uniform sampler2D uClouds, uBand; ${OUT}
void main() {
  vec3 d = normalize(vRay); float turn = atan(d.x, -d.z), up = asin(clamp(d.y, -1.0, 1.0)), px = fwidth(d.y) + 1e-5; vec3 c = skyAt(d);
  // Thin level strokes; low in the east the sky is gold.
  float near = 0.5 + 0.5 * dot(normalize(d.xz + 1e-4), normalize(uSun.xz)); c *= 0.975 + 0.05 * noise(vec2(turn * 11.0 + up * 6.0, up * 150.0));
  float leaf = uMorn * smoothstep(0.34, 0.02, up) * smoothstep(0.45, 0.95, near); c = mix(c, vec3(0.99, 0.80, 0.36) * (0.96 + 0.08 * noise(vec2(turn * 40.0, up * 60.0))), leaf * 0.85);
  // The sun: a gold disc with a drawn edge.
  float off = acos(clamp(dot(d, uSun), -1.0, 1.0)); c = mix(c, vec3(1.0, 0.95, 0.74), exp(-off * 6.0) * 0.55);
  c = mix(c, vec3(0.80, 0.46, 0.12), smoothstep(px, -px, abs(off - 0.060) - 0.0016)); c = mix(c, mix(vec3(1.0, 0.93, 0.62), vec3(1.0, 0.86, 0.42), uMorn), smoothstep(px, -px, off - 0.059));
  float k = ${f3(CLOUDS.wide * CLOUDS.times / (Math.PI * 2))}, lod = log2(max(1.0, px * k)); vec2 q = vec2((turn + uClock * 0.0011) / 6.2831853 * ${f3(CLOUDS.times)}, 1.0 - (up - 0.10) * k / ${f3(CLOUDS.tall)});
  float edge = exp2(lod) / ${f3(CLOUDS.tall)}; if (q.y > edge && q.y < 1.0 - edge) { vec4 cloud = textureLod(uClouds, q, lod); vec3 tint = mix(cloud.rgb, cloud.rgb * mix(vec3(0.96, 0.84, 0.86), vec3(1.0, 0.90, 0.72), near), uMorn); c = mix(c, tint, cloud.a); }
  k = ${f3(BAND.wide * BAND.times / (Math.PI * 2))}; lod = log2(max(1.0, px * k)); q = vec2(turn / 6.2831853 * ${f3(BAND.times)}, 1.0 - (up + ${f3(BAND.under)}) * k / ${f3(BAND.tall)});
  edge = exp2(lod) / ${f3(BAND.tall)}; if (q.y > edge && q.y < 1.0) { vec4 rock = textureLod(uBand, q, lod); c = mix(c, mix(rock.rgb, skyAt(vec3(d.x, 0.03, d.z)), 0.16 + 0.16 * uMorn) * mix(vec3(1.0), vec3(1.0, 0.92, 0.84), uMorn), rock.a); }
  oColour = vec4(c, 1.0); oForm = vec4(0.5, 0.5, 0.0, 0.0);
}`;

// ---- The plain ----
export const LAND_V = `${HEAD}
layout(location=0) in vec2 aAt; uniform mat4 uView; out vec3 vP;
void main() { vP = vec3(aAt.x, 0.0, aAt.y); gl_Position = uView * vec4(vP, 1.0); }`;
const TROD = `
uniform sampler2D uTrod; uniform vec4 uBox; uniform float uT, uLong;
float troddenAt(vec2 p, float n) { // the map holds when feet first came to a place and how many
  vec2 q = (p - uBox.xy) / (uBox.zw - uBox.xy) + (vec2(noise(p * 0.55), noise(p * 0.55 + 7.0)) - 0.5) * 0.02;
  if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) return 0.0;
  vec2 tr = textureLod(uTrod, q, 0.0).rg; return smoothstep(-0.5, 3.0, uT - tr.r * uLong + (n - 0.5) * 2.4) * smoothstep(0.06, 0.5, tr.g + (n - 0.5) * 0.4);
}
`;
// The pale ground colours: mint, straw and rose, one running into the next.
const GROUND = `
vec3 groundAt(vec2 p) { float a = fbm(p * 0.045 + 3.0), b = fbm(p * 0.07 + 21.0); vec3 c = mix(vec3(0.66, 0.79, 0.55), vec3(0.80, 0.83, 0.56), smoothstep(0.38, 0.62, a)); return mix(c, vec3(0.90, 0.80, 0.60), smoothstep(0.54, 0.72, b) * 0.8); }
`;
export const LAND_F = `${HEAD}${NOISE}${DAY}${TROD}${GROUND}${MARK}
in vec3 vP; uniform sampler2D uNames; uniform vec4 uNamed, uDitch; uniform vec3 uEye; uniform float uLetters; uniform vec3 uFacing; ${OUT}
float line_(vec2 p, vec2 a, vec2 b) { vec2 d = b - a, q = p - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0.0, 1.0)); }
void main() {
  vec2 p = vP.xz; float far = distance(vP, uEye), px = max(length(dFdx(p)), length(dFdy(p))), close = 1.0 - smoothstep(0.02, 0.08, px), mid = 1.0 - smoothstep(0.10, 0.45, px), n = noise(p * 1.7) * 0.6 + noise(p * 4.9) * 0.4;
  vec3 c = groundAt(p);
  // Tufts laid flat, as the painter dots them, for the ground too far off for the standing plants.
  vec2 g = p / 1.5; vec2 id = floor(g), f = fract(g) - 0.5 - (vec2(hash(id + 2.0), hash(id + 9.0)) - 0.5) * 0.6; float s = hash(id + 31.0); c = mix(c, vec3(0.38, 0.55, 0.30), smoothstep(0.17, 0.09, length(f * vec2(1.0, 1.5))) * step(0.45, s) * 0.45 * (1.0 - smoothstep(0.35, 1.1, px)) * smoothstep(20.0, 34.0, far));
  c = mix(c, c * vec3(0.90, 0.93, 0.86), smoothstep(0.35, 0.75, noise(p * vec2(2.2, 5.0))) * 0.5 * mid);
  // Fields out beyond the battle: ruled plots, stubble and green wheat, with low banks between.
  float out_ = max(smoothstep(74.0, 80.0, abs(p.x) + (n - 0.5) * 3.0), smoothstep(76.0, 82.0, abs(p.y) + (n - 0.5) * 3.0));
  if (out_ > 0.0) { vec2 q = vec2(p.x + p.y * 0.18, p.y - p.x * 0.14) / vec2(34.0, 22.0); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 i = floor(q), e = abs(fract(q) - 0.5); float k = hash(i); vec3 plot = k < 0.3 ? vec3(0.62, 0.77, 0.45) : k < 0.55 ? vec3(0.93, 0.81, 0.48) : k < 0.8 ? vec3(0.88, 0.70, 0.55) : vec3(0.48, 0.68, 0.46);
    plot *= 1.0 - 0.13 * step(0.0, sin((k > 0.5 ? p.x : p.y) * 2.2)) * (1.0 - smoothstep(0.3, 1.2, px)); plot = mix(plot, vec3(0.32, 0.46, 0.26), smoothstep(0.468, 0.484, max(e.x + (n - 0.5) * 0.01, e.y))); c = mix(c, plot, out_); }
  // The road from the town's gate to Delhi.
  float road = abs(p.x + 58.0 + 3.0 * sin(p.y * 0.06)), onRoad = smoothstep(1.7, 1.3, road + (n - 0.5) * 0.4) * step(-19.0, p.y); c = mix(c, mix(vec3(0.93, 0.83, 0.64), vec3(0.80, 0.66, 0.46), smoothstep(0.4, 0.1, abs(road - 0.7)) * 0.7), onRoad); c = mix(c, vec3(0.52, 0.40, 0.28), smoothstep(0.16, 0.06, abs(road - 1.5)) * step(-19.0, p.y) * 0.5 * mid);
  // Where men and horses have been, the grass is gone: rose-coloured dust, printed with hooves.
  float k = troddenAt(p, n) * (1.0 - out_); vec3 dust = mix(vec3(0.91, 0.75, 0.55), vec3(0.83, 0.64, 0.47), smoothstep(0.35, 0.7, noise(p * 0.6 + 5.0))); vec2 h = p * 1.7; id = floor(h); f = fract(h) - 0.5 - (vec2(hash(id), hash(id + 5.0)) - 0.5) * 0.5; float a = hash(id + 3.0) * 6.28; f = mat2(cos(a), sin(a), -sin(a), cos(a)) * f;
  dust = mix(dust, dust * vec3(0.68, 0.58, 0.56), max(smoothstep(0.06, 0.03, abs(length(f) - 0.14)) * step(-0.05, f.y) * close, smoothstep(0.62, 0.8, noise(p * 7.0)) * 0.4 * mid)); c = mix(c, dust, k * 0.92);
  // The ditch on Babur's left: a dark cut with a pale bank of thrown earth.
  float d = min(line_(p, vec2(uDitch.x, uDitch.z), vec2(uDitch.y, uDitch.z)), line_(p, vec2(uDitch.y, uDitch.z), vec2(uDitch.y, uDitch.w))) + (n - 0.5) * 0.5; c = mix(c, vec3(0.94, 0.82, 0.62), smoothstep(3.0, 2.0, d)); c = mix(c, mix(vec3(0.30, 0.19, 0.14), vec3(0.58, 0.40, 0.27), smoothstep(0.2, 1.3, d)), smoothstep(1.45, 1.25, d));
  c = daylight(c); c = mix(c, vec3(0.62, 0.13, 0.09), texture(uNames, (uFacing.xy + (p - uFacing.xy) * uFacing.z - uNamed.xy) / (uNamed.zw - uNamed.xy)).r * uLetters);
  oColour = vec4(haze(c, far, uEye.y), 1.0); oForm = vec4(0.5, 0.5, 0.0, 0.0);
}`;

// Grass and flowers standing about the reader, each a small painting that turns to face him (backdrop.js).
export const PLANT_V = `${HEAD}${NOISE}${TROD}
layout(location=0) in vec2 aAt; uniform mat4 uView; uniform vec3 uEye, uAhead; uniform vec4 uDitch; uniform float uClock, uKinds; uniform int uAcross; out vec2 vUv; out vec3 vP; out float vTone;
void main() {
  float gap = 0.62; vec2 cell = vec2(float(gl_InstanceID % uAcross), float(gl_InstanceID / uAcross)) - float(uAcross) * 0.5 + floor((uEye.xz + uAhead.xz * float(uAcross) * gap * 0.46) / gap);
  vec2 at = (cell + vec2(hash(cell + 1.0), hash(cell + 17.0))) * gap; float n = noise(at * 1.7) * 0.6 + noise(at * 4.9) * 0.4, k = troddenAt(at, n), l = hash(cell + 41.0), far = distance(at, uEye.xz), bloom = smoothstep(0.45, 0.62, noise(at * 0.35 + 8.0));
  float fade = 1.0 - smoothstep(float(uAcross) * gap * 0.55, float(uAcross) * gap * 0.92, far), size = (0.30 + 0.34 * l) * fade * (1.0 - smoothstep(0.12, 0.5, k)) * step(0.44, hash(cell + 77.0)) * smoothstep(1.6, 3.0, far) * step(at.x + 58.0 > 0.0 ? 2.0 : 3.6, abs(at.x + 58.0) + step(at.y, -19.0) * 9.0) * (1.0 - step(uDitch.x - 2.0, at.x) * step(abs(at.y - uDitch.z), 2.2));
  float kind = l < 0.30 + 0.35 * bloom ? 3.0 + floor(hash(cell + 5.0) * (uKinds - 3.0)) : floor(hash(cell + 5.0) * 3.0); vec3 away = uEye - vec3(at.x, 0.0, at.y); vec2 side = normalize(vec2(away.z, -away.x));
  float bend = aAt.y * aAt.y * 0.10 * sin(uClock * 1.2 + at.x * 0.6 + at.y * 0.3); vP = vec3(at.x, 0.0, at.y) + vec3(side.x, 0.0, side.y) * ((aAt.x - 0.5) * size * 1.0 + bend * size) + vec3(0.0, aAt.y * size * 1.25 - 0.02, 0.0);
  vUv = vec2((kind + (hash(cell + 3.0) < 0.5 ? aAt.x : 1.0 - aAt.x) * 0.98 + 0.01) / uKinds, 1.0 - aAt.y); vTone = 0.92 + 0.16 * hash(cell + 13.0); gl_Position = size > 0.03 ? uView * vec4(vP, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
}`;
export const PLANT_F = `${HEAD}${NOISE}${DAY}
in vec2 vUv; in vec3 vP; in float vTone; uniform sampler2D uPlants; uniform vec3 uEye; ${OUT}
void main() { vec4 c = texture(uPlants, vUv, -0.6); if (c.a < 0.45) discard; oColour = vec4(haze(daylight(c.rgb / max(c.a, 0.01) * vTone), distance(vP, uEye), uEye.y), 1.0); oForm = vec4(0.5, 0.5, 0.0, 0.0); }`;

// ---- Carts, guns, tents, trees, the town, flags, smoke (country.js) ----
export const FLAG = { low: 3.5, tall: 1.5, wide: 2.3 };
export const PROP_V = `${HEAD}
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aC; layout(location=3) in float aS;
layout(location=4) in vec4 iAt; layout(location=5) in vec4 iHow; layout(location=6) in vec4 iTint;
uniform mat4 uView; uniform float uClock, uFlat; uniform vec3 uSun; out vec3 vP; out vec3 vN; out vec3 vC; out vec3 vR; flat out vec3 vS;
void main() {
  // iAt: place and size. iHow: turn, lean, phase, height. iTint: a colour for cloth and leaves, and one spare number.
  vec3 p = aP, n = aN; vS = vec3(aS, iHow.z, iTint.a); vC = aS == ${STUFF.leaf}.0 || aS == ${STUFF.dyed}.0 || aS == ${STUFF.flag}.0 || aS == ${STUFF.smoke}.0 ? iTint.rgb : aC; vR = aP;
  if (aS == ${STUFF.leaf}.0) p.x += sin(uClock * 0.9 + iHow.z * 7.0) * 0.010 * p.y;
  if (aS == ${STUFF.wing}.0) { float b = sin(uClock * 5.0 + iHow.z * 20.0) * smoothstep(0.2, 0.8, sin(uClock * 0.6 + iHow.z * 9.0)); p.y += abs(p.x) * (0.18 + b * 0.5); n = normalize(vec3(-sign(p.x) * (0.2 + b * 0.4), 1.0, 0.0)); }
  if (aS == ${STUFF.smoke}.0) { float a = iHow.z, own = 0.5 + 0.5 * sin(aC.r * 97.0 + a * 5.0); p += n * (0.05 * sin(a * 9.0 + p.x * 3.0) + 0.03 * sin(uClock * 0.7 + p.y * 4.0)) ;  float less = smoothstep(own * 0.45, 0.55 + own * 0.45, iTint.a); p = less > 0.8 ? vec3(0.0) : p - n * aC.r * less; } // a cloud goes ball by ball, each shrinking to nothing
  float lean = iHow.y, heading = iHow.x;
  if (aS == ${STUFF.flag}.0) { // a long pennon on the wind
    float u = p.x, a = u * 6.6 - uClock * 3.0 + iHow.z * 9.0, w = smoothstep(0.02, 0.6, u); vR = vec3(u, p.y, 0.0);
    p = vec3(0.04 + u * ${f3(FLAG.wide)}, ${f3(FLAG.low)} + mix(p.y, 0.5, u * 0.92) * ${f3(FLAG.tall)} - u * u * 0.22 + 0.08 * w * sin(a * 0.7), (0.24 * sin(a + p.y * 0.8) + 0.08 * sin(a * 2.1 + 1.0)) * w); n = normalize(vec3(-cos(a + p.y * 0.8) * 0.8 * w, 0.1, 1.0));
    float c = cos(-heading), s = sin(-heading); p.xz = mat2(c, -s, s, c) * p.xz; n.xz = mat2(c, -s, s, c) * n.xz; // the pole leans with its bearer, the cloth goes with the wind
  }
  p.y *= iHow.w; float cl = cos(lean), sl = sin(lean); p.yz = mat2(cl, sl, -sl, cl) * p.yz; n.yz = mat2(cl, sl, -sl, cl) * n.yz;
  float c = cos(heading), s = sin(heading); p.xz = mat2(c, -s, s, c) * p.xz; n.xz = mat2(c, -s, s, c) * n.xz; vP = iAt.xyz + p * iAt.w; vN = n;
  if (uFlat > 0.5) { vP.xz -= uSun.xz / max(uSun.y, 0.36) * max(vP.y, 0.0); vP.y = 0.02; }
  gl_Position = uView * vec4(vP, 1.0);
}`;
const SHADOW = `oColour = vec4(0.20, 0.22, 0.30, mix(0.30, 0.24, uMorn)); oForm = vec4(0.0); return;`;
export const PROP_F = `${HEAD}${NOISE}${DAY}${GOUACHE}${FOLIAGE}${MARK}
in vec3 vP; in vec3 vN; in vec3 vC; in vec3 vR; flat in vec3 vS; uniform vec3 uEye; uniform float uFlat, uWeight; ${OUT}
void main() {
  if (uFlat > 0.5) { ${SHADOW} }
  vec3 n = normalize(vN), away = uEye - vP, toEye = normalize(away); if (dot(n, toEye) < 0.0) n = -n;
  int stuff = int(vS.x + 0.5); float far = length(away), l = dot(n, uSun), rim = 1.0 - abs(dot(n, toEye)), weight = uWeight, fine = 1.0 - smoothstep(0.02, 0.12, fwidth(vP.y) + fwidth(vP.x));
  vec3 c = vC; float along = dot(vP.xz, normalize(vec2(-n.z, n.x) + 1e-4)), h = noise(vec2(along * 9.0, vP.y * 9.0 + along * 6.0)); bool gilt = false;
  if (stuff == ${STUFF.leaf}) { // every leaf drawn: light ones on a dark ground
    float up = n.y * 0.55 + l * 0.55; vec3 m = abs(n); vec2 g = (m.y > max(m.x, m.z) ? vP.xz : m.x > m.z ? vP.zy : vP.xy) * 2.9; float near = 1.0 - smoothstep(0.12, 0.30, fwidth(g.x) + fwidth(g.y)), b = noise(vP.xy * 4.5 + vP.z * 3.0); vec3 one = vec3(0.0);
    if (near > 0.0) { one = foliage(g + vS.y * 5.0); vec3 under = foliage(g * 0.83 + 7.7 + vS.y * 3.0); if (one.x < 0.5 && under.x > 0.5) one = vec3(under.x, under.y * 0.5, under.z); }
    if (rim > 0.60 && mix(b, one.x > 0.5 ? 0.0 : 1.0, near) > 0.30 + (1.0 - rim) * 1.1) discard;
    vec3 far_ = mix(c * 0.62, mix(c, vec3(0.86, 0.86, 0.44), 0.35), smoothstep(0.35, 0.65, b + up * 0.22 - 0.05)), leafy = mix(c * vec3(0.70, 0.80, 0.78), mix(c, vec3(0.88, 0.88, 0.42), 0.50), clamp(one.y * 0.8 + up * 0.35, 0.0, 1.0)) * (one.z > 0.0 ? 1.08 : 0.94);
    c = mix(far_, mix(c * vec3(0.30, 0.38, 0.42), leafy, one.x), near); weight *= 0.7;
  } else if (stuff == ${STUFF.gold}) { c = leafed(n, toEye, vP); gilt = true; }
  else if (stuff == ${STUFF.bronze}) { c = mix(leafed(n, toEye, vP), vec3(0.42, 0.30, 0.17), 0.45); gilt = true; }
  else if (stuff == ${STUFF.smoke}) { // powder smoke and dust as the painters drew them: solid clouds, curled inside
    if (vS.z > 0.98) discard;
    c = mix(c * vec3(0.80, 0.77, 0.83), c, smoothstep(-0.70, 0.55, n.y + l * 0.5)); vec2 q = vec2(dot(vR.xz, vec2(0.8, 0.6)), vR.y) * 3.4; vec2 id = floor(q), f = fract(q) - 0.5; float r = length(f), a = atan(f.y, f.x), curl = abs(fract(r * 3.0 - a / 6.2831853 + hash(id)) - 0.5); c = mix(c, c * vec3(0.78, 0.70, 0.78), smoothstep(0.11, 0.04, curl) * smoothstep(0.48, 0.36, r) * step(0.35, hash(id + 5.0)) * 0.8);
    c = gouache(c, l * 0.35, rim, 0.5); weight *= 0.7;
  } else {
    if (stuff == ${STUFF.brick}) { float row = vP.y * 2.6, id = floor(row), x = along * 1.3 + 0.5 * mod(id, 2.0); vec2 f = abs(vec2(fract(x), fract(row)) - 0.5); c *= 0.95 + 0.12 * hash(vec2(floor(x), id)); c = mix(c, c * vec3(0.70, 0.56, 0.54), max(smoothstep(0.45, 0.49, f.x), smoothstep(0.41, 0.47, f.y)) * 0.55 * fine * step(abs(n.y), 0.7)); }
    if (stuff == ${STUFF.tile}) { vec2 q = vec2(along * 1.8 + vP.y * 1.8, along * 1.8 - vP.y * 1.8), f = abs(fract(q) - 0.5); c = mix(c, vec3(0.97, 0.90, 0.72), smoothstep(0.10, 0.06, abs(f.x + f.y - 0.36)) * 0.8 * fine); }
    if (stuff == ${STUFF.wood}) { c *= 0.84 + 0.30 * noise(vec2(vR.x * 30.0 + vR.z * 26.0, vR.y * 4.0)); c = mix(c, c * 0.62, smoothstep(0.62, 0.70, noise(vec2(vR.x * 9.0 + vR.z * 50.0, vR.y * 2.0))) * 0.5 * fine); }
    if (stuff == ${STUFF.rope}) c = mix(c * 0.66, c, smoothstep(0.1, 0.35, abs(fract((vP.x + vP.y * 0.8) * 6.0) - 0.5)));
    if (stuff == ${STUFF.dyed}) { // tents and awnings: panels of a second colour, a trellis border
      float panel = fract(vR.z * 1.3 + vR.x * 1.3 + 0.25); vec3 pale = mix(c, vec3(0.98, 0.93, 0.80), 0.86); c = mix(c, pale, step(0.5, panel)); c = mix(c, vec3(0.92, 0.70, 0.26), smoothstep(0.02, 0.0, abs(abs(panel - 0.5) - 0.25) - 0.23) * 0.0); }
    if (stuff == ${STUFF.flag}) { float e = min(vR.y, 1.0 - vR.y); c = mix(c, mix(vec3(0.98, 0.92, 0.76), c, 0.15), smoothstep(0.20, 0.17, e)); vec2 q = vec2(vR.x * 5.0, vR.y - 0.5); q.x = fract(q.x) - 0.5; c = mix(c, vec3(0.95, 0.74, 0.28), mark(length(q * vec2(0.2, 1.0) * 2.2) - 0.16, 0.01)); }
    if (stuff == ${STUFF.wing}) c = mix(c, c * 0.6, step(0.5, fract(abs(vR.x) * 7.0)) * step(0.45, abs(vR.x)) * 0.6);
    if (stuff == ${STUFF.oxen}) { c = mix(c, c * vec3(0.82, 0.78, 0.80), smoothstep(0.5, 0.7, noise(vR.yz * 5.0))* 0.4); }
    if (stuff == ${STUFF.dark}) weight *= 0.4;
    if (stuff == ${STUFF.flag}) h = 0.5;
    c = gouache(c, l, rim, h);
  }
  c = gilt ? c * mix(vec3(1.0), vec3(1.0, 0.90, 0.80), uMorn) : daylight(c); oColour = vec4(haze(c, far, uEye.y), 1.0); oForm = vec4(n.xz * 0.5 + 0.5, weight, 1.0);
}`;

// ---- Men, horses and elephants ----
const BONES = { poses: POSES.length, hold: [TOOL.spear, TOOL.matchlock, TOOL.linstock, TOOL.ramrod], busy: [], drawn: TOOL.drawn, bow: { tip: 36, set: 6, bend: 10 } };
export const manV = (mount) => `${HEAD}${skeleton(BONES, mount)}
uniform mat4 uView; uniform float uFlat; uniform vec3 uSun; uniform sampler2D uDye;
out vec3 vP; out vec3 vN; out vec3 vRaw; flat out vec4 vDye; flat out vec4 vWho; flat out vec4 vMore; flat out vec4 vEdge;
void main() {
  int bone = int(aM.z + 0.5), look = int(i4.x + 0.5); vec3 p = aP, n = aN; stand(bone, p, n);
  vP = i0.xyz + p * i0.w; vN = n; vRaw = aP;
  if (uFlat > 0.5) { vP.xz -= uSun.xz / max(uSun.y, 0.36) * max(vP.y, 0.0); vP.y = 0.02; }
  vDye = texelFetch(uDye, ivec2(int(aM.x + 0.5), look), 0); vEdge = texelFetch(uDye, ivec2(${SLOTS.indexOf('edge')}, look), 0); float drawn = floor(texelFetch(uDye, ivec2(${SLOTS.length}, look), 0).r * 255.0 + 0.5);
  vWho = vec4(aM.y, i3.w, float(bone), drawn); vMore = vec4(i4.z, i4.w, i5.x, i5.y); gl_Position = uView * vec4(vP, 1.0);
}`;
export const RIGS = [null, HORSE, ELEPHANT];
const PICTURES = `
vec3 faceAt(vec3 skin, vec3 p, float luck) { // in head-heights, the face towards -z: long eyes, arched brows, a moustache, and on most a beard
  float x = abs(p.x), y = p.y, front = 1.0 - smoothstep(-0.03, 0.0, p.z), cut = fract(luck * 9.3); vec3 hair = mix(vec3(0.13, 0.09, 0.10), vec3(0.72, 0.68, 0.64), step(0.90, fract(luck * 5.7))) * (0.85 + 0.4 * noise(vec2(atan(p.x, p.z) * 24.0, y * 60.0))), c = skin * mix(0.94, 1.07, fract(luck * 3.1));
  c = mix(c, c * vec3(1.10, 0.80, 0.72), front * (1.0 - smoothstep(0.004, 0.026, length(vec2(x - 0.036, (y - 0.902) * 1.1)))) * 0.5);
  float chin = y - (0.893 + 0.55 * max(0.0, x - 0.036)); if (cut < 0.62) c = mix(c, hair, (1.0 - smoothstep(0.0, 0.02, p.z)) * mark(max(chin + 0.004 * (noise(vec2(x * 420.0, y * 160.0)) - 0.5), 0.0052 - length(vec2(x * 0.36, y - 0.8850))), 0.0030) * 0.92);
  c = mix(c, hair, front * mark(max(abs(y - 0.8935 + 0.30 * x) - 0.0036 + 0.05 * x, x - 0.030), 0.0006) * step(cut, 0.92));
  float tip = 0.9240 + 0.09 * (x - 0.024), eye = length(vec2((x - 0.0250) / 0.0150, (y - tip) / (0.0058 - 0.09 * max(0.0, x - 0.026)))) - 1.0;
  c = mix(c, c * vec3(0.80, 0.68, 0.66), front * mark(length(vec2((x - 0.025) / 0.021, (y - tip - 0.001) / 0.0112)) * 0.01 - 0.01, 0.0006) * 0.6); c = mix(c, vec3(0.99, 0.97, 0.92), front * mark(eye * 0.0056, 0.0004)); c = mix(c, vec3(0.07, 0.05, 0.06), front * mark(max(length(vec2(x - 0.0235, y - 0.9242)) - 0.0052, eye * 0.0056), 0.0004));
  c = mix(c, vec3(0.10, 0.06, 0.07), front * mark(abs(eye * 0.0056) - 0.0011, 0.0004)); c = mix(c, hair * 0.8, front * mark(max(abs(y - 0.9400 - 0.004 * cos((x - 0.022) * 130.0)) - 0.0017, abs(x - 0.0245) - 0.0170), 0.0005));
  return mix(c, vec3(0.72, 0.27, 0.24), front * mark(max(abs(y - 0.8842) - 0.0020, x - 0.0115), 0.0005) * 0.9);
}
float bloom(vec2 q) { float r = length(q), a = atan(q.y, q.x); return r - (0.150 + 0.060 * cos(a * 5.0)); }
vec2 rows(vec2 q) { float r = floor(q.y); return fract(vec2(q.x + 0.5 * mod(r, 2.0), q.y)) - 0.5; }
float pattern(int kind, vec2 q) { // below nought where the gold goes
  if (kind == ${PATTERN.sprigs}) { vec2 f = rows(q); return min(bloom(f - vec2(0.0, 0.14)), max(abs(f.x + 0.06 * sin(f.y * 9.0)) - 0.022, abs(f.y + 0.16) - 0.16)); }
  if (kind == ${PATTERN.stripes}) return abs(fract(q.x * 1.7) - 0.5) - 0.12;
  if (kind == ${PATTERN.trellis}) { vec2 f = rows(q); return min(abs(abs(f.x) + abs(f.y) - 0.5) - 0.035, bloom(f * 1.5) * 0.8); }
  if (kind == ${PATTERN.clouds}) { vec2 f = rows(q * 0.9); float a = atan(f.y, f.x), r = length(f); return max(abs(fract(r * 4.6 - a / 6.2831853) - 0.5) * 0.24 - 0.045, r - 0.36); }
  if (kind == ${PATTERN.dots}) { vec2 f = rows(q * 0.95); return min(length(f - vec2(0.0, 0.13)), min(length(f - vec2(0.15, -0.11)), length(f + vec2(0.15, 0.11)))) - 0.085; }
  return 1.0;
}
`;
const M = Object.fromEntries(Object.entries(MAT).map(([k, v]) => [k, `kind == ${v}`]));
export const MAN_F = `${HEAD}${NOISE}${DAY}${GOUACHE}${MARK}${PICTURES}
in vec3 vP; in vec3 vN; in vec3 vRaw; flat in vec4 vDye; flat in vec4 vWho; flat in vec4 vMore; flat in vec4 vEdge; // who: matter, seed, bone, pattern. more: dust, dead and dulled, light, shown
uniform vec3 uEye; uniform float uFlat, uWeight; ${OUT}
void main() {
  if (vMore.w < 0.98 && hash(floor(gl_FragCoord.xy * 0.5)) > vMore.w) discard;
  if (uFlat > 0.5) { ${SHADOW} }
  vec3 n = normalize(vN), away = uEye - vP, toEye = normalize(away), r = vRaw, c = vDye.rgb * vMore.z; if (dot(n, toEye) < 0.0) n = -n;
  int kind = int(vWho.x + 0.5), bone = int(vWho.z + 0.5), drawn = int(vWho.w + 0.5); float luck = vWho.y, l = dot(n, uSun), far = length(away), weight = uWeight, around = atan(r.x, r.z), rim = 1.0 - abs(dot(n, toEye)), near = 1.0 - smoothstep(18.0, 50.0, far), own = 0.0, gold = 0.0;
  float h = mix(0.5, noise(vec2(around * 8.0 + luck * 9.0, r.y * 0.8 + around * 9.0)), near); vec3 leaf = vec3(0.95, 0.73, 0.28);
  if (${M.face}) { vec3 q = vec3(r.x * 0.01, r.y * 0.01 + 0.82, -r.z * 0.01); c = gouache(faceAt(c, q, luck), l * 0.6 + 0.20, rim * 0.9, h); }
  else if (${M.gold}) { c = leafed(n, toEye, vP); own = 1.0; }
  else if (${M.steel}) { c = silvered(c, n, toEye, h); own = 1.0; }
  else if (${M.mail}) { vec2 q = vec2(around * 13.0, r.y * 1.15); q.x += 0.5 * mod(floor(q.y), 2.0); float ring = abs(length(fract(q) - 0.5) - 0.32), k = 1.0 - smoothstep(0.3, 1.2, fwidth(q.y)); c = silvered(c * 0.85, n, toEye, h) * 0.86; c = mix(c, mix(c * 0.45, c * 1.3, smoothstep(0.20, 0.05, ring)), k * 0.8); own = 1.0; weight *= 0.7; }
  else {
    float wide = bone == ${15} ? 15.0 : bone == 1 || bone == 0 ? 11.0 : 5.5;
    if (${M.coat} || ${M.trap}) { vec2 q = ${M.trap} ? vec2(r.z, r.y) / 13.0 : vec2(around * wide, r.y) / 8.6; float d = pattern(${M.trap} ? (drawn + 2) % 5 + 1 : drawn, q), f = fwidth(q.x) + fwidth(q.y); gold = (1.0 - smoothstep(-0.02, 0.02 + f * 0.6, d)) * (1.0 - smoothstep(0.35, 0.9, f)); gold = mix(gold, 0.16, smoothstep(0.35, 0.9, f)); if (drawn == ${PATTERN.stripes} && !(${M.trap})) { c = mix(c, mix(c, vec3(0.99, 0.94, 0.82), 0.72), gold); gold = 0.0; } }
    if (${M.lamellar}) { // plates laced in rows, each row edged with gold
      vec2 q = bone == 33 ? vec2(r.z * 0.34, r.y * 0.17) : bone == 21 ? vec2(around * 4.0, r.y * 0.17) : vec2(around * wide * 0.36, r.y * 0.24); float row = floor(q.y), k = 1.0 - smoothstep(0.35, 1.1, fwidth(q.x) + fwidth(q.y)); vec2 f = fract(vec2(q.x + 0.5 * mod(row, 2.0), q.y)); c = mix(c, mix(c, vec3(1.0, 0.96, 0.86), 0.55), step(0.5, fract(row * 0.5)) * 0.45); gold = smoothstep(0.24, 0.16, f.y) * k * 0.95; c = mix(c, c * vec3(0.52, 0.42, 0.46), smoothstep(0.10, 0.04, min(f.x, 1.0 - f.x)) * step(0.2, f.y) * k); weight *= 0.8; }
    if (${M.shield}) { vec2 q = bone == 9 ? r.zy - vec2(0.0, 12.0) : r.xy - vec2(2.0, 17.0); float d = length(q), a = atan(q.y, q.x); gold = max(mark(abs(d - 10.5) - 0.5, 0.05), mark(abs(d - 8.2 - 1.8 * cos(a * 8.0)) - 0.35, 0.05) * step(5.0, d)); c = mix(c, c * 0.62, smoothstep(12.0, 13.0, d) * 0.6); }
    if (${M.turban}) { float d = abs(fract(r.y * 0.55 + around * 0.8 + 0.25 * sin(around * 3.0)) - 0.5), k = 1.0 - smoothstep(0.2, 0.8, fwidth(r.y * 0.55)); c = mix(c, c * vec3(0.70, 0.64, 0.70), smoothstep(0.13, 0.03, d) * k * 0.75); c = mix(c, leaf, smoothstep(0.03, 0.01, abs(d - 0.40)) * k * step(0.55, luck) * 0.8); }
    if (${M.hide}) { float pale = smoothstep(0.55, 0.72, dot(c, vec3(0.3, 0.55, 0.15))); c *= 0.94 + 0.12 * noise(vec2(r.z * 0.10 + luck * 40.0, r.y * 0.12)); c = mix(c, c * vec3(0.70, 0.74, 0.82), pale * smoothstep(0.48, 0.58, noise(r.zy * 0.24 + r.x * 0.12 + luck * 9.0)) * 0.55 * step(fract(luck * 7.0), 0.6)); h = noise(vec2(r.z * 0.3 + luck * 9.0, (r.y - r.z * 0.25) * 0.8 + r.x * 0.3)); }
    else if (${M.elephant}) { // wrinkles drawn across the trunk and legs, and in folds over the body
      bool leg = bone >= 23 && bone <= 30; float f = noise(vec2(r.z * 0.085 + luck * 7.0, r.y * 0.075 + r.x * 0.04)), some = smoothstep(0.42, 0.60, noise(vec2(r.z * 0.06 + 9.0, r.y * 0.07 + luck * 5.0)));
      float line = bone == 40 ? smoothstep(0.40, 0.48, abs(fract(r.y * 0.19 + 0.05 * sin(around * 2.0)) - 0.5)) : leg ? smoothstep(0.42, 0.49, abs(fract(r.y * 0.11 + 0.12 * sin(around * 2.0 + luck * 9.0)) - 0.5)) * smoothstep(0.25, 0.55, noise(vec2(around * 1.6 + luck * 9.0, r.y * 0.11))) : bone == 41 ? 0.0 : (1.0 - smoothstep(0.010, 0.030, abs(f - 0.5))) * some;
      c = mix(c, c * vec3(0.66, 0.62, 0.70), line * (0.35 + 0.65 * near) * 0.7); vec3 rose = vec3(0.93, 0.66, 0.60); // the rose of ears and trunk, freckled grey
      vec2 q = bone == 41 ? r.zy * 0.30 : vec2(around * 3.2, r.y * 0.26), id = floor(q), e = fract(q) - 0.5 - (vec2(hash(id + 2.0), hash(id + 7.0)) - 0.5) * 0.5; float where = bone == 41 ? smoothstep(14.0, 44.0, length(vec2(r.y - 10.0, r.z - 8.0))) : bone == 40 ? smoothstep(0.35, 0.95, cos(around)) * 0.85 : 0.0, dot_ = smoothstep(0.30, 0.18, length(e) + 0.34 * where - 0.05);
      c = mix(c, mix(rose, c, dot_ * 0.75), where * 0.72); h = noise(vec2(r.z * 0.12, r.y * 0.2 + r.x * 0.1)); }
    else if (${M.wood}) c *= 0.88 + 0.24 * noise(vec2(r.x * 2.0 + r.z * 2.0, r.y * 0.18 + luck * 30.0));
    else if (${M.hair}) c *= bone == ${BONE.head} ? 0.78 + 0.45 * noise(vec2(around * 16.0, r.y * 0.5)) : 0.80 + 0.26 * noise(vec2(r.x * 1.3 + r.z * 0.9, r.y * 0.10));
    else if (${M.cloth} || ${M.coat} || ${M.trap}) { // folds, drawn as lines in a darker tone of the same colour
      float f = noise(vec2(around * 2.2 + luck * 30.0, r.y * 0.13 + around * 1.3)), fold = 1.0 - smoothstep(0.0, 0.045, abs(f - 0.5)), where = smoothstep(0.35, 0.65, noise(vec2(around * 5.0, r.y * 0.09 + luck * 50.0))); c = mix(c, c * vec3(0.62, 0.52, 0.60), fold * where * 0.62 * (0.4 + 0.6 * near)); }
    c = gouache(c, l, rim, h); c = mix(c, leafed(n, toEye, vP), gold * 0.9);
  }
  // Dust on hooves and boots; the fallen lose their colour.
  float dirt = smoothstep(0.05, -0.30, vP.y - vMore.x * 1.6 + (noise(vP.xz * 6.0 + vP.y * 5.0) - 0.5) * 0.9) * step(0.01, vMore.x); c = mix(c, vec3(0.86, 0.70, 0.52) * (0.8 + 0.3 * max(l, 0.0)), dirt * 0.7);
  c = mix(c, vec3(dot(c, vec3(0.33, 0.5, 0.17))) * vec3(0.86, 0.84, 0.84) + 0.10, vMore.y * 0.55);
  c = own > 0.5 ? c * mix(vec3(1.0), vec3(1.0, 0.90, 0.80), uMorn) : daylight(c); oColour = vec4(haze(c, far, uEye.y), 1.0); oForm = vec4(n.xz * 0.5 + 0.5, weight, 1.0);
}`;

// ---- Arrows: thin shafts that turn to the reader and never get thinner than a hair ----
export const ARROW_V = `${HEAD}
layout(location=0) in vec4 a; layout(location=1) in vec4 b; layout(location=2) in vec4 k; // [from, launch] [to, flight] [stays, seed, whose, spare]
uniform mat4 uView; uniform vec3 uEye; uniform float uT, uDot; out vec3 vC; out vec3 vP;
vec3 path(float u) { float d = length(b.xz - a.xz); return mix(a.xyz, b.xyz, u) + vec3(0, 4.0 * (0.5 + d * 0.13) * u * (1.0 - u), 0); }
void main() {
  gl_Position = vec4(2, 2, 2, 1); float age = uT - a.w; if (age < 0.0) return; float u = age / b.w; if (u > 1.0 && (k.x < 0.5 || age > b.w + 26.0)) return; u = min(u, 1.0);
  vec3 p = path(u), d = normalize(path(u + 0.015) - path(u - 0.015)); float len = 0.95; if (u >= 1.0) { d = normalize(vec3(d.x * 0.8 + (k.y - 0.5) * 0.5, -1.0, d.z * 0.8)); p -= d * (len - 0.24); }
  int part = gl_VertexID / 6, i = gl_VertexID % 6; vec2 e = vec2(i == 1 || i == 4 || i == 5, i == 2 || i == 3 || i == 5);
  float y0 = part == 0 ? 0.0 : part == 1 ? len : 0.03, y1 = part == 0 ? len : part == 1 ? len + 0.10 : 0.26; vec3 at = p + d * mix(y0, y1, e.y), side = normalize(cross(d, uEye - at)); float far = distance(uEye, at);
  float r = part == 0 ? 0.010 : part == 1 ? 0.026 * (1.0 - e.y) : 0.040 * (1.0 - e.y * 0.55); r = max(r, uDot * far * (part == 1 ? 0.55 * (1.0 - e.y) : part == 2 ? 0.75 : 0.42));
  vC = part == 0 ? vec3(0.42, 0.24, 0.14) : part == 1 ? vec3(0.30, 0.33, 0.42) : k.z > 0.5 ? vec3(0.98, 0.94, 0.86) : vec3(0.85, 0.24, 0.12); vP = at + side * r * (e.x * 2.0 - 1.0); gl_Position = uView * vec4(vP, 1.0);
}`;
export const ARROW_F = `${HEAD}${NOISE}${DAY}
in vec3 vC; in vec3 vP; uniform vec3 uEye; ${OUT}
void main() { oColour = vec4(haze(daylight(vC), distance(vP, uEye) * 0.6, uEye.y), 1.0); oForm = vec4(0.5, 0.5, 0.15, 0.0); }`;

// ---- The last hand: a fine dark line round every shape ----
export const INK_F = `${HEAD}${NOISE}
in vec2 vUv; out vec4 oColour; uniform sampler2D uColour, uForm, uDepth; uniform vec2 uPx; uniform float uUnit;
float dist(vec2 uv) { float z = texture(uDepth, uv).r * 2.0 - 1.0; return 2.0 * 2.0 * 1200.0 / (1202.0 - z * 1198.0); }
void main() {
  vec2 s = vUv / uPx / uUnit, uv = vUv; vec3 c = texture(uColour, uv).rgb; vec2 o = uPx * uUnit * 0.60; vec4 f = texture(uForm, uv); float d = dist(uv), jump = 0.0, bend = 0.0, w = f.z;
  for (int i = 0; i < 4; i++) {
    vec2 k = i == 0 ? vec2(o.x, 0.0) : i == 1 ? vec2(-o.x, 0.0) : i == 2 ? vec2(0.0, o.y) : vec2(0.0, -o.y); vec4 g = texture(uForm, uv + k); float e = dist(uv + k);
    jump = max(jump, smoothstep(0.24, 0.8, (e - d) * 100.0 / d)); w = max(w, g.z * 0.9); bend = max(bend, length(g.xy - f.xy) * step(0.9, f.w) * step(0.9, g.w));
  }
  float line = clamp(max(jump * w * 1.15, smoothstep(0.30, 0.75, bend) * 0.42 * w), 0.0, 1.0) * (0.78 + 0.3 * noise(s * 0.09 + 3.0)) * mix(1.0, 0.30, smoothstep(40.0, 170.0, d));
  c = mix(c, c * vec3(0.20, 0.13, 0.16) + vec3(0.03, 0.015, 0.02), clamp(line, 0.0, 0.92)); float grey = dot(c, vec3(0.3, 0.55, 0.15)); c = mix(vec3(grey), c, 1.10);
  oColour = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;
