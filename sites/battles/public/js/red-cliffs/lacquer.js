// The painting programs: a night picture in lacquer, the great craft of the Han. The ground is black. Shapes are laid on it in a
// few flat tones of indigo, ochre and vermilion, brighter only where a lantern, a fire or the moon reaches them, and drawn round
// with a fine gold line. Still water is the bare black lacquer, so it mirrors whatever stands above it. Round every flame the
// painter has sprinkled gold dust. The scene is laid down first (engine/studio.js); the last program mirrors, sprinkles and lines.
import { HORSE, skeleton } from '../engine/bones.js';
import { HEAD, NOISE, OUT } from '../engine/brush.js';
import { MAT, TOOL } from './crew.js';
import { POSES } from './drill.js';
import { STUFF as S } from './stuff.js';

export { INK_V } from '../engine/brush.js';
export const HULLS = 6, LAMPS = 8;
const is = (...kinds) => `(${kinds.map((k) => `stuff == ${S[k]}`).join(' || ')})`;

const NIGHT = `
uniform vec3 uSun, uKey, uAmb, uZen, uMid, uHor, uFar, uMoon, uMoonCol; uniform vec4 uLamp[${LAMPS}], uBlaze; uniform float uClock, uClear, uMist, uDay;
const vec3 GOLD = vec3(1.0, 0.76, 0.34), CINNABAR = vec3(0.86, 0.20, 0.08), BLACK = vec3(0.020, 0.013, 0.014);
vec3 skyAt(vec3 d) { // uBlaze: which way a great fire lies (x, z), how strong, how wide
  float h = clamp(d.y, 0.0, 1.0); vec3 c = mix(mix(uHor, uMid, smoothstep(0.0, 0.16, h)), uZen, smoothstep(0.08, 0.55, h));
  float k = 0.5 + 0.5 * dot(normalize(d.xz + 1e-4), normalize(uBlaze.xy + 1e-4)); return c + vec3(0.62, 0.17, 0.045) * uBlaze.z * pow(k, uBlaze.w) * exp(-h * 6.0);
}
vec3 haze(vec3 c, float far, float y) { float k = smoothstep(uClear, uClear * 6.0, far) * 0.88; k = max(k, uMist * smoothstep(8.0, 70.0, far) * exp(-max(y, 0.0) * 0.16)); return mix(c, uFar, k); }
// How much lamplight and firelight falls here. Flames are never still.
float warmth(vec3 p, vec3 n) {
  float s = 0.0;
  for (int i = 0; i < ${LAMPS}; i++) { float w = uLamp[i].w; if (w <= 0.0) continue; vec3 d = uLamp[i].xyz - p; float r = length(d); w *= 0.94 + 0.05 * sin(uClock * (6.3 + float(i)) + float(i) * 2.1) + 0.03 * sin(uClock * 13.7 + float(i)); s += 1.15 / (1.0 + 4.0 * r * r / (w * w)) * (0.24 + 0.76 * smoothstep(-0.35, 0.65, dot(n, d / max(r, 0.01)))) * smoothstep(w * 3.2, w * 1.1, r); }
  return s;
}
float tier(float x, float k, float h) { float v = x * k + (h - 0.5) * 0.55; return max(0.0, (floor(v) + smoothstep(0.28, 0.72, fract(v))) / k); }
vec3 lacquer(vec3 c, vec3 p, vec3 n, float h) {
  float key = tier(clamp(dot(n, uSun) * 1.1 + 0.06, 0.0, 1.0), 3.0, h), fire = tier(min(warmth(p, n), 1.6), 4.0, h);
  return c * (uAmb * (0.72 + 0.28 * n.y) + uKey * key) + (c * vec3(1.34, 0.88, 0.52) + vec3(0.050, 0.024, 0.004)) * fire + BLACK;
}
float mark(float d, float w) { float f = max(w, fwidth(d) * 0.75); return 1.0 - smoothstep(-f, f, d); }
float seam(float x, float w) { float f = fwidth(x); return smoothstep(w + f, w * 0.4, abs(fract(x) - 0.5) * -1.0 + 0.5) * (1.0 - smoothstep(0.15, 0.5, f)); } // a line at every whole number, gone before it can shimmer
`;

// ---- The sky and the river are one sheet ----
export const SKY_V = `${HEAD}
layout(location=0) in vec2 aAt; uniform vec3 uRayX, uRayY, uRayZ; out vec3 vRay;
void main() { vRay = uRayZ + uRayX * aAt.x + uRayY * aAt.y; gl_Position = vec4(aAt, 1.0, 1.0); }`;
export const SKY_F = `${HEAD}${NOISE}${NIGHT}
in vec3 vRay; uniform vec3 uEye; uniform vec2 uWay; uniform float uCloud, uHill; uniform sampler2D uClouds; uniform vec4 uHull[${HULLS}], uTrail[${HULLS}]; ${OUT}
float ridge(float turn, float k, float s) { return 0.030 + 0.040 * k + (0.050 + 0.030 * k) * noise(vec2(turn * (2.6 + 1.4 * k) + s, s)) + 0.020 * noise(vec2(turn * 9.0 + s, 2.0)) + 0.006 * noise(vec2(turn * 40.0, s)); }
vec3 heavens(vec3 d, float px) {
  float turn = atan(d.x, -d.z), up = asin(clamp(d.y, -1.0, 1.0)); vec3 c = skyAt(d);
  // Stars are flakes of silver leaf.
  if (uDay < 1.0) { vec2 g = vec2(turn * 30.0, up * 34.0), id = floor(g), f = fract(g) - 0.5 - (vec2(hash(id + 3.0), hash(id + 8.0)) - 0.5) * 0.7; float s = hash(id + 21.0); c = mix(c, vec3(0.90, 0.86, 0.74) * (0.75 + 0.25 * sin(uClock * 1.5 + s * 60.0)), smoothstep(0.050 * s + px * 14.0, 0.015 * s, abs(f.x) + abs(f.y)) * step(0.60, s) * (1.0 - uDay) * smoothstep(0.03, 0.20, up) * (1.0 - min(1.0, uBlaze.z * 0.6))); }
  // The moon: a round of silver leaf, crazed the way old leaf is.
  float off = acos(clamp(dot(d, uMoon), -1.0, 1.0)); c += uMoonCol * (0.20 * exp(-off * 7.0) + 0.10 * exp(-off * 2.2)) * (1.0 - uDay * 0.6);
  if (off < 0.09) { vec3 a = normalize(cross(uMoon, vec3(0.0, 1.0, 0.0))), b = cross(a, uMoon); vec2 q = vec2(dot(d, a), dot(d, b)) / 0.062; float r = length(q), crack = 1.0; vec2 k = q * 3.2; vec2 id = floor(k); float d1 = 9.0, d2 = 9.0; for (int j = 0; j < 9; j++) { vec2 o = id + vec2(j % 3 - 1, j / 3 - 1), v = o + vec2(hash(o + 2.0), hash(o + 9.0)) - k; float l = length(v); if (l < d1) { d2 = d1; d1 = l; } else d2 = min(d2, l); }
    crack = smoothstep(0.02, 0.06, d2 - d1); vec3 leaf = uMoonCol * (0.90 + 0.14 * hash(id + 5.0)) * mix(0.72, 1.0, crack) * (0.95 - 0.16 * smoothstep(0.45, 0.62, noise(q * 1.6 + 4.0))); c = mix(c, leaf, smoothstep(1.0 + px * 16.0, 1.0 - px * 16.0, r)); }
  // Cloud scrolls, painted as the Han lacquerers painted breath and mist.
  float q = (up + 0.01) / 0.33; if (q > 0.0 && q < 0.995 && uCloud > 0.0) { vec4 k = textureLod(uClouds, vec2((turn + uClock * 0.0030) / 6.2831853 * 3.0, 1.0 - q), max(0.0, log2(px * 4096.0 / 6.2831853 * 2.4) - 0.5)); float near = exp(-off * 1.6), lit = pow(0.5 + 0.5 * dot(normalize(d.xz + 1e-4), normalize(uBlaze.xy + 1e-4)), 3.0) * min(1.0, uBlaze.z) * exp(-max(up, 0.0) * 3.0);
    vec3 body = mix(uMid * 1.5 + 0.012, mix(vec3(0.20, 0.17, 0.20), vec3(0.42, 0.13, 0.06), lit), clamp(near + lit, 0.0, 1.0) * 0.75), line = mix(mix(vec3(0.34, 0.20, 0.10), uMoonCol * 0.95, near), vec3(1.0, 0.50, 0.18), lit); body = mix(body, mix(uHor, uFar, 0.5) * 1.06, uDay); line = mix(line, mix(uHor, vec3(1.0), 0.35), uDay); c = mix(c, body, k.g * 0.80 * uCloud); c = mix(c, line, k.r * (0.42 + 0.58 * clamp(near * 1.5 + lit, 0.0, 1.0)) * uCloud); }
  // Hills, one behind another, each with a thread of gold along its back.
  if (uHill > 0.0) for (int i = 2; i >= 0; i--) { float k = float(i) * 0.5, y = ridge(turn + k * 2.0, k, 3.0 + k * 11.0) * uHill, a = fwidth(up) * 1.2; vec3 hill = mix(mix(BLACK, uFar, 0.30 + 0.45 * k), uFar, uDay * 0.6) * (0.85 + 0.30 * smoothstep(0.0, y, up)); c = mix(c, hill, smoothstep(a, -a, up - y)); c = mix(c, mix(vec3(0.46, 0.30, 0.13), uMoonCol * 0.8, exp(-off * 2.0)) * (1.0 - 0.30 * k), smoothstep(a * 1.3 + 0.0007, 0.0, abs(up - y)) * (0.75 - 0.6 * uDay) * smoothstep(0.35, 0.60, noise(vec2(turn * 30.0, k * 9.0)))); }
  return c;
}
vec2 rowsAt(vec2 p, float size) { // the painter's waves: rows of drawn crests, and the slow light and dark of the swell
  p /= size; p += (vec2(noise(p * 0.55 + 3.0), noise(p * 0.55 + 9.0)) - 0.5) * 1.5; float y = p.y + 0.35 * sin(p.x * 0.8 + 2.0 * noise(p * 0.3)), r = floor(y), f = fract(y), x = p.x * 0.36 + hash(vec2(r, 4.0)) * 9.0, id = floor(x), g = fract(x) - 0.5, s = hash(vec2(id, r) + 11.0);
  float bow = f - 0.28 - 0.9 * g * g - 0.10 * s, w = 0.060 * (1.0 - smoothstep(0.22, 0.46, abs(g))) * step(0.38, s), a = fwidth(y) * 0.8; return vec2(smoothstep(w + a, w - a, abs(bow)) * step(0.001, w), noise(p * vec2(0.35, 0.8)));
}
void main() {
  vec3 d = normalize(vRay); float px = fwidth(d.y) + 1e-5; vec3 c; float wet = 0.0;
  if (d.y >= -0.0006) c = heavens(d, px);
  else {
    float s = uEye.y / -d.y; vec2 at = uEye.xz + d.xz * s, p = at + uWay * uClock; vec3 there = vec3(at.x, 0.0, at.y); wet = 1.0;
    c = mix(BLACK * 0.7, uFar * 0.35, smoothstep(40.0, 900.0, s)) + uZen * 0.10; float w = min(warmth(there, vec3(0.0, 1.0, 0.0)), 1.2), e = log2(max(s, 7.0) * mix(1.0, 0.45, smoothstep(0.02, 0.5, -d.y)) / 7.0), k = floor(e), u = smoothstep(0.25, 0.75, e - k); mat2 wind = mat2(0.96, 0.28, -0.28, 0.96); vec2 drift = vec2(0.10, 0.26) * uClock;
    vec2 a = rowsAt(wind * p + drift, 0.62 * exp2(k)), b = rowsAt(wind * p + drift, 0.62 * exp2(k + 1.0)), v = mix(a, b, u); float calm = 1.0 - smoothstep(260.0, 900.0, s);
    c += (vec3(0.23, 0.13, 0.05) * (0.16 + 1.5 * w) + uMoonCol * 0.07) * v.x * calm;
    // The road of moonlight: flakes of silver leaf, close-set under the moon.
    float near = max(0.0, dot(normalize(d.xz + 1e-4), normalize(uMoon.xz + 1e-4))), road = (pow(near, 190.0) + 0.30 * pow(near, 14.0)) * (1.0 - uDay), row = floor(dot(p, normalize(d.xz + 1e-4)) * 3.2 / exp2(k)), dash = noise(vec2(dot(p, vec2(d.z, -d.x)) * 0.55 / exp2(k) + hash(vec2(row, 5.0)) * 40.0, row * 3.7)) * 0.8 + 0.2 * hash(vec2(row, 9.0)); c = mix(c, uMoonCol * (0.34 + 0.42 * hash(vec2(row, 2.0)) * near), smoothstep(0.96 - road * 0.52, 1.0 - road * 0.52, dash) * min(1.0, road * 1.6) * 0.85);
    // Hulls: dark water close under them, and the drawn lines of the bow wave and the wake. uHull: place, half its length, half its beam. uTrail: heading, how fast.
    for (int i = 0; i < ${HULLS}; i++) { vec4 h = uHull[i]; if (h.z <= 0.0) continue; vec4 t = uTrail[i]; vec2 q = at - h.xy; q = vec2(q.x * t.x + q.y * t.y, -q.x * t.y + q.y * t.x); if (abs(q.x) > h.w * 8.0 + 9.0 || q.y < -h.z - 4.0 || q.y > h.z * 7.0) continue;
      float n = noise(vec2(q.x * 1.6, q.y * 0.5 - uClock * 2.4 * t.z)), back = q.y + h.z, arm = abs(q.x) - h.w * 0.7 - back * 0.26, lines = smoothstep(0.30, 0.10, abs(fract(arm * 0.9 + n * 0.35) - 0.5)) * smoothstep(0.6, -1.2, arm) * smoothstep(-3.6 - back * 0.03, -0.6, arm) * step(0.0, back) * exp(-back / (h.z * 2.0)), astern = smoothstep(0.62, 0.76, noise(vec2(q.x * 1.1, q.y * 0.28 - uClock * 2.0 * t.z))) * smoothstep(h.w * 1.3, h.w * 0.3, abs(q.x)) * smoothstep(h.z - 1.0, h.z + 1.0, q.y) * exp(-(q.y - h.z) / (h.z * 2.2)); c += (vec3(0.55, 0.38, 0.18) * (0.18 + 1.1 * w) + uMoonCol * 0.20) * max(lines, astern) * min(1.0, t.z); }
    c = haze(c, s, 0.0); c = mix(c, mix(uFar, uHor, 0.5), smoothstep(-0.016, -0.0004, d.y) * 0.8);
  }
  oColour = vec4(c, 1.0); oForm = vec4(0.5, 0.5, 0.0, wet * 0.5);
}`;

// ---- Ships, the camp, the cliff, fire and smoke: whatever does not breathe ----
export const PROP_V = `${HEAD}${NOISE}
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aC; layout(location=3) in float aS;
layout(location=4) in vec4 iAt; layout(location=5) in vec4 iHow; layout(location=6) in vec4 iTint;
uniform mat4 uView; uniform float uClock, uFlat, uFloor; uniform vec3 uSun, uEye; uniform vec2 uWind; out vec3 vP; out vec3 vN; out vec3 vC; out vec3 vR; out float vUp; flat out vec4 vS; flat out float iSize;
void main() {
  // iAt: place and size. iHow: heading, how far the bow is up, roll, height. iTint: the colour of its side, and one spare number (how far a thing has burned, how full a sail is, how old a puff is; 2 or more: the ship underfoot).
  vec3 p = aP, n = aN; int stuff = int(aS + 0.5); float spare = iTint.a, own = fract(iAt.x * 0.137 + iAt.z * 0.071 + iHow.x);
  vC = ${is('dyed', 'banner', 'sail', 'smoke')} ? iTint.rgb * (${is('dyed', 'sail')} ? aC.r * 2.0 : 1.0) : aC; vR = aP;
  if (${is('smoke')}) { float r = aC.r; p += n * (0.22 * (noise(p.xy * 1.6 + p.z * 1.3 + own * 40.0) - 0.45) + 0.035 * sin(uClock * 0.8 + p.y * 4.0 + own * 20.0)); float less = smoothstep(r * 0.45, 0.55 + r * 0.45, spare); p = less > 0.85 ? vec3(0.0) : p - n * r * 0.6 * less; }
  if (${is('fire')}) vR = vec3(aP.x / 1.24, aP.y / 1.5, 0.0);
  if (${is('spray')}) { float a = spare, up = sin(min(a * 1.9, 1.0) * 1.5708) * (1.0 - 0.75 * smoothstep(0.50, 1.0, a)), gone = smoothstep(aC.r * 0.5 + 0.36, aC.r * 0.4 + 0.62, a); p.y = p.y * up - gone * 0.10; p.xz *= 0.62 + a * 0.70; if (gone > 0.97) p = vec3(0.0); }
  if (${is('sail')}) { float b = sin(clamp(p.x + 0.5, 0.0, 1.0) * 3.14159) * (0.35 + 0.65 * sin(clamp(p.y, 0.0, 1.0) * 2.6)); p.z -= b * 0.26 * min(spare, 1.0) + 0.012 * sin(uClock * 2.0 + p.y * 9.0 + own * 9.0) * b; n = normalize(vec3(-cos(clamp(p.x + 0.5, 0.0, 1.0) * 3.14159) * 0.7 * spare, 0.05, -1.0)); }
  if (${is('bird')}) { float b = sin(uClock * 7.0 + own * 30.0) * smoothstep(0.1, 0.8, sin(uClock * 0.5 + own * 9.0)); p.y += abs(p.x) * (0.10 + b * 0.42); n = normalize(vec3(-sign(p.x) * b * 0.5, 1.0, 0.0)); }
  if (${is('leaf')}) p.xz += uWind * (0.06 + 0.05 * sin(uClock * 1.7 + own * 20.0 + p.y)) * p.y * p.y;
  if (${is('mist')}) p.x += 0.10 * sin(uClock * 0.10 + own * 30.0);
  if (${is('reed')}) p += n * 0.02 * sin(uClock * 3.0 + p.x * 30.0) * step(1.9, -p.y);
  if (${is('cover')}) { float to = mix(-6.0, 6.0, iTint.r); if (p.z > to) { p.y += 0.12 * sin(p.z * 9.0) * min(1.0, p.z - to) + 0.05; p.z = to + 0.05 * (p.z - to) + 0.10 * sin(p.z * 5.0); } } // the cloth as it is drawn along the ship
  p.y *= iHow.w; vec3 q = p * iAt.w; float c = cos(iHow.z), s = sin(iHow.z); q.xy = mat2(c, s, -s, c) * q.xy; n.xy = mat2(c, s, -s, c) * n.xy; c = cos(iHow.y); s = sin(iHow.y); q.yz = mat2(c, s, -s, c) * q.yz; n.yz = mat2(c, s, -s, c) * n.yz;
  c = cos(iHow.x); s = sin(iHow.x);
  if (${is('banner')}) { // cloth on a pole streams down the wind whichever way the ship lies: x runs out along it
    float a = p.x * 3.0 - uClock * 6.0 + own * 9.0, w = smoothstep(0.0, 0.5, p.x); vec2 dir = normalize(uWind + 1e-4), side = vec2(-dir.y, dir.x); float out_ = p.x * (0.80 + 0.20 * length(uWind)), wave = 0.16 * sin(a + p.y) * w; q = vec3(dir.x * out_ + side.x * wave, p.y - p.x * (0.14 + 0.10 * sin(a * 0.5)), dir.y * out_ + side.y * wave) * iAt.w; n = normalize(vec3(side.x, 0.1, side.y) - vec3(dir.x, 0.0, dir.y) * cos(a + p.y) * 0.6 * w); }
  else { q.xz = mat2(c, s, -s, c) * q.xz; n.xz = mat2(c, s, -s, c) * n.xz; }
  if (${is('spark')}) { vec3 to = normalize(uEye - iAt.xyz), side = normalize(cross(to, vec3(0.0, 1.0, 0.0))); q = (side * aP.x + cross(side, to) * aP.y) * iAt.w; }
  if (${is('fire')}) { vec2 to = normalize(uEye.xz - iAt.xz + 1e-4); q = vec3(to.y * aP.x, aP.y * iHow.w, -to.x * aP.x) * iAt.w; q.xz += uWind * aP.y * aP.y * iAt.w * 0.22; } // a flame always shows its broad side
  vP = iAt.xyz + q; vN = n; vS = vec4(aS, iHow.z, spare, own); iSize = iAt.w;
  // Shadows fall on the deck or the ground (uFloor), or else on the river. The ship underfoot throws only what stands above her deck.
  bool mine = spare > 1.5 && !${is('smoke', 'fire', 'spark')}; vUp = mine ? vP.y - uFloor : 1.0; if (uFlat > 0.5) { float y = mine || vP.y > uFloor - 0.6 ? uFloor : 0.0; vP.xz -= uSun.xz / max(uSun.y, 0.34) * max(vP.y - y, 0.0); vP.y = y + 0.03; }
  gl_Position = uView * vec4(vP, 1.0);
}`;
const SHADOW = `if (vP.y > 0.5 && (vP.x < uDeck.x || vP.x > uDeck.y || vP.z < uDeck.z || vP.z > uDeck.w)) discard; oColour = vec4(BLACK * 0.5, 0.62); oForm = vec4(0.0); return;`;
export const PROP_F = `${HEAD}${NOISE}${NIGHT}
in vec3 vP; in vec3 vN; in vec3 vC; in vec3 vR; in float vUp; flat in vec4 vS; flat in float iSize; uniform vec3 uEye; uniform vec4 uDeck; uniform float uFlat, uWeight; ${OUT}
void main() {
  int stuff = int(vS.x + 0.5); if (uFlat > 0.5) { if (vUp < 0.05 || ${is('fire', 'spark', 'lamp', 'mist')}) discard; ${SHADOW} }
  if (vP.y < 0.02 + 0.05 * noise(vP.xz * 1.5 + uClock * 0.6) && !${is('spray')}) discard; // the river closes over what is under it
  vec3 n = normalize(vN), away = uEye - vP, toEye = normalize(away); if (dot(n, toEye) < 0.0 && !${is('smoke')}) n = -n; float far = length(away), rim = 1.0 - abs(dot(n, toEye)), weight = uWeight, close = 1.0 - smoothstep(14.0, 60.0, far), burn = ${is('smoke', 'fire', 'spray', 'sail', 'banner', 'spark', 'mist')} ? 0.0 : clamp(vS.z, 0.0, 1.0) * step(vS.z, 1.5); vec3 c = vC;
  if (${is('spark')}) { float r = length(vR.xy) * 2.0; if (r > 1.0) discard; oColour = vec4(mix(vec3(1.0, 0.36, 0.10), vec3(1.0, 0.86, 0.50), smoothstep(0.8, 0.2, r)), 1.0); oForm = vec4(0.5, 0.5, 0.0, 1.0); return; }
  if (${is('lamp')}) { oColour = vec4(mix(vC, vec3(1.0, 0.93, 0.70), 0.35 + 0.30 * (1.0 - rim)) * (0.94 + 0.06 * sin(uClock * 9.0 + vS.w * 30.0)), 1.0); oForm = vec4(0.5, 0.5, 0.2, 1.0); return; }
  if (${is('mist')}) { float k = noise(vec2(vR.x * 5.0 + vS.w * 30.0, vR.y * 9.0)) * 0.6 + noise(vec2(vR.x * 13.0 - uClock * 0.05, vR.y * 22.0)) * 0.4; float shape = (1.0 - vR.x * vR.x * 4.0) * (1.0 - abs(vR.y) * 2.0); if (k * 0.6 + 0.4 * hash(floor(gl_FragCoord.xy * 0.5)) > shape * 1.25 * vS.z) discard; oColour = vec4(mix(uFar, uHor, 0.4), 1.0); oForm = vec4(0.5, 0.5, 0.0, 1.0); return; }
  if (${is('fire')}) { // drawn as tongues that part, lean and curl: vermilion at the edge, then orange, gold leaf, and white at the heart
    float s = vS.w * 37.0, t = uClock, big = clamp(iSize * 0.42, 0.7, 2.4), slow = 1.0 / sqrt(big); vec2 q = vR.xy; q.x += (noise(vec2(q.y * 1.7 - t * 1.1 * slow, s)) - 0.5) * 0.46 * q.y;
    vec2 at = q * vec2(3.4, 2.3) * big, w = vec2(noise(vec2(at.x + s, at.y - t * 1.8)), noise(vec2(at.x + s + 9.0, at.y - t * 1.8))) - 0.5; q += w * vec2(0.36, 0.20) / sqrt(big) * smoothstep(0.0, 0.40, q.y);
    float lick = noise(vec2(q.x * 7.5 * big + s * 2.0, q.y * 1.5 * big - t * 2.3)) * 0.70 + noise(vec2(q.x * 17.0 * big + s, q.y * 3.2 * big - t * 3.6)) * 0.30, foot = smoothstep(-0.02, 0.16, q.y), body = abs(q.x) / (0.44 * sqrt(max(0.02, 1.0 - q.y * 0.80)) * (0.62 + 0.38 * foot));
    float heat = 0.80 - body * body * 0.78 - q.y * 0.80 + (lick - 0.5) * (0.62 + 1.25 * q.y) - smoothstep(0.80, 1.0, vR.y) - (1.0 - smoothstep(0.0, 0.10, vR.y + 0.10 * (lick - 0.5))) * 0.8, f = fwidth(heat); if (heat < 0.0) discard;
    c = heat > 0.66 ? vec3(1.0, 0.93, 0.68) : heat > 0.40 ? vec3(1.0, 0.75, 0.28) : heat > 0.18 ? vec3(0.95, 0.41, 0.09) : vec3(0.64, 0.11, 0.05); c *= 0.94 + 0.12 * noise(vec2(q.x * 46.0 + s, q.y * 5.0 - t * 4.0));
    float line = max(smoothstep(f * 1.6, f * 0.4, abs(heat - 0.18)), smoothstep(f * 1.6, f * 0.4, abs(heat - 0.012 - f))) * (1.0 - smoothstep(0.03, 0.10, f)); c = mix(c, vec3(1.0, 0.80, 0.42), line * 0.75); oColour = vec4(haze(c, far * 0.35, vP.y), 1.0); oForm = vec4(0.5, 0.5, 0.0, 1.0); return; }
  if (${is('smoke')}) { // rolls of brown lacquer, red underneath where the fire shows on them, with a drawn edge
    if (vS.z > 0.98) discard; vec2 q = vR.xy * 2.5 + vR.z * vec2(1.8, -1.5) + vS.w * 30.0, id = floor(q), o = vec2(0.0); float d1 = 9.0, d2 = 9.0; for (int j = 0; j < 9; j++) { vec2 a = id + vec2(j % 3 - 1, j / 3 - 1), v = a + 0.15 + 0.7 * vec2(hash(a + 2.0), hash(a + 9.0)) - q; float l = length(v); if (l < d1) { d2 = d1; d1 = l; o = v; } else d2 = min(d2, l); }
    float curl = smoothstep(0.02, 0.16, d2 - d1), grain = noise(q * 3.0) - 0.5; vec3 m = normalize(n + vec3(-o.x * n.z, -o.y * 1.3, o.x * n.x) * 0.9); // every roll is made of smaller ones
    float moon = tier(clamp(dot(m, uSun) * 0.7 + 0.2 + grain * 0.25, 0.0, 1.0), 4.0, 0.5), fire = tier(min(1.1, warmth(vP, normalize(m + vec3(0.0, -0.45, 0.0))) * (0.72 + grain * 0.4)), 5.0, 0.5);
    c = (c * (0.16 + uAmb * 0.9 + uKey * moon * 0.8) + vec3(0.56, 0.125, 0.034) * fire * fire * 0.62) * (0.50 + 0.50 * curl) + BLACK; float f = fwidth(d2 - d1); c = mix(c, mix(vec3(0.30, 0.17, 0.07), vec3(0.95, 0.46, 0.14), min(1.0, fire)), smoothstep(f * 1.5, 0.0, d2 - d1) * (1.0 - smoothstep(0.06, 0.20, f)) * 0.55); oColour = vec4(haze(c, far, vP.y), 1.0); oForm = vec4(n.xz * 0.5 + 0.5, weight, 1.0); return; }
  if (${is('spray')}) { float fall = noise(vec2(atan(vR.x, vR.z) * 9.0 + vS.w * 9.0, vR.y * 3.0 + uClock)); if (rim > 0.55 + 0.45 * noise(vec2(atan(vR.x, vR.z) * 30.0, vR.y * 40.0 + uClock * 2.0))) discard; c = mix(vec3(0.42, 0.44, 0.50), vec3(0.85, 0.82, 0.74), fall); }
  else if (${is('planks', 'planksAcross')}) { vec2 q = ${is('planks')} ? vR.xz : vR.zx; float row = floor(q.x * 3.6), butt = q.y * 0.21 + hash(vec2(row, 3.0)) * 7.0; c *= 0.86 + 0.26 * hash(vec2(row, floor(butt))); c *= 0.92 + 0.16 * noise(vec2(q.x * 30.0, q.y * 1.1)) * close + 0.04; c = mix(c, c * 0.28, max(seam(q.x * 3.6, 0.045), seam(butt, 0.008))); weight *= 0.6; }
  else if (${is('hull')}) { float row = vR.y * 2.7 + 0.35 * abs(vR.z) * abs(vR.z) * 0.012; c *= 0.86 + 0.24 * hash(vec2(floor(row), floor(vR.z * 0.23 + hash(vec2(floor(row), 1.0)) * 5.0))); c *= 0.90 + 0.20 * noise(vec2(vR.z * 1.0, vR.y * 26.0)); c = mix(c, c * 0.25, max(seam(row, 0.040), seam(vR.z * 0.23 + hash(vec2(floor(row), 1.0)) * 5.0, 0.006))); c = mix(c, c * 0.5, smoothstep(0.55, 0.10, vR.y)); }
  else if (${is('wood')}) c *= 0.84 + 0.30 * noise(vec2(vR.x * 14.0 + vR.y * 14.0, vR.z * 1.2)) + 0.10 * noise(vec2(vR.x * 3.0, vR.y * 40.0 + vR.z * 40.0));
  else if (${is('hide')}) { vec2 g = vec2(vR.z * 0.62 + floor(vR.y * 0.9 + vR.x * 0.4) * 0.5, vR.y * 0.9 + vR.x * 0.4); c *= 0.78 + 0.42 * hash(floor(g)); float st = max(seam(g.x, 0.030), seam(g.y, 0.030)); c = mix(c, mix(c * 0.3, vec3(0.62, 0.50, 0.30), step(0.55, fract((vR.z + vR.y) * 7.0)) * close), st); c *= 0.88 + 0.24 * noise(vR.zy * 3.0); }
  else if (${is('dyed')}) { // painted boards, with the lozenge pattern of Han silk drawn over them
    float a = abs(vN.y) > 0.8 ? vR.x : vR.z + vR.x; vec2 g = abs(fract(vec2(a * 1.55 + vR.y * 2.3, a * 1.55 - vR.y * 2.3)) - 0.5); float e = min(g.x, g.y), f = fwidth(a * 1.55 + vR.y * 2.3), l = smoothstep(0.030 + f, 0.012, e) + smoothstep(0.030 + f, 0.012, abs(e - 0.14)) * 0.7; c *= 0.86 + 0.20 * noise(vec2(vR.z * 5.0 + vR.x * 5.0, vR.y * 9.0)); c = mix(c, c * 0.35 + GOLD * 0.16, min(l, 1.0) * (1.0 - smoothstep(0.10, 0.40, f)) * 0.75); }
  else if (${is('sail')}) { // mats of split bamboo between battens
    float y = vR.y * 9.0; c *= 0.80 + 0.26 * hash(vec2(floor(y), floor(vR.x * 4.0 + 0.5 * floor(y)))) + 0.10 * step(0.5, fract(vR.x * 60.0 + floor(vR.y * 120.0) * 0.5)) * close; c = mix(c, vec3(0.16, 0.10, 0.06), seam(y, 0.050) * 0.9); c = mix(c, c * 0.45, seam(vR.x * 4.0 + 0.5, 0.012)); }
  else if (${is('banner')}) { float e = min(min(abs(vR.y), abs(vR.y + 1.0)), 9.0); c *= 0.90 + 0.18 * noise(vR.xy * vec2(3.0, 30.0)); c = mix(c, GOLD * 0.72, smoothstep(0.07, 0.05, abs(e - 0.10))); }
  else if (${is('tile')}) { float a = abs(vN.x) > abs(vN.z) ? vR.z : vR.x; c *= 0.72 + 0.50 * abs(sin(a * 12.5)); c = mix(c, c * 0.4, seam(vR.y * 5.5, 0.10)); }
  else if (${is('reed')}) { float a = noise(vec2(dot(vR, vec3(23.0, 3.0, 5.0)), dot(vR, vec3(2.0, 1.0, 1.4)))); c *= 0.62 + 0.80 * a; c = mix(c, c * 0.35, smoothstep(0.30, 0.22, noise(vec2(dot(vR, vec3(11.0, 21.0, 7.0)), vR.z * 0.7)))); }
  else if (${is('cover')}) { float f = noise(vec2(vR.z * 2.2 + vR.x * 0.6, vR.y * 0.8)), fold = 1.0 - smoothstep(0.0, 0.05, abs(f - 0.5)); c = mix(c, c * 0.45, fold * 0.8 * close); c *= 0.90 + 0.16 * noise(vR.zy * vec2(40.0, 3.0)); }
  else if (${is('rope')}) c = mix(c * 0.6, c, step(0.5, fract((vR.x + vR.y + vR.z) * 9.0)));
  else if (${is('iron')}) c = mix(c, c * 1.7, smoothstep(0.80, 0.95, dot(reflect(-toEye, n), uSun)));
  else if (${is('rock')}) { float bed = noise(vec2(vR.y * 0.35 + 0.10 * vR.x, vR.z * 0.03 + 2.0)), crack = noise(vec2((vR.z + vR.x * 0.5) * 0.34, vR.y * 0.050)), chip = noise(vec2((vR.z + vR.x) * 1.7, vR.y * 0.9)); c *= (0.34 + 0.52 * bed) * (0.80 + 0.40 * chip); c = mix(c, c * 0.18, 1.0 - smoothstep(0.004, 0.022, abs(crack - 0.5))); c = mix(c, vec3(0.62, 0.36, 0.13), (1.0 - smoothstep(0.003, 0.008 + fwidth(crack) * 0.6, abs(crack - 0.47))) * 0.45); c = mix(c, vec3(0.62, 0.36, 0.13), seam(vR.y * 0.16 + 0.8 * noise(vR.xz * 0.05) + 0.3 * chip, 0.010) * 0.35 * step(0.45, bed)); c = mix(c, vec3(0.07, 0.11, 0.08), smoothstep(0.55, 0.8, n.y) * 0.8); }
  else if (${is('earth')}) { c *= 0.80 + 0.36 * noise(vR.xz * 0.6) * (0.6 + 0.8 * noise(vR.xz * 3.1)); c = mix(c, c * 0.45, smoothstep(0.62, 0.70, noise(vR.xz * 1.7 + 5.0)) * close * 0.7); c = mix(c, c * 0.5, smoothstep(0.34, 0.10, vP.y)); weight *= 0.4; }
  else if (${is('leaf')}) c *= 0.70 + 0.60 * hash(floor(vR.xz * 5.0 + vS.w * 30.0));
  else if (${is('canvas')}) { float a = atan(vR.x, vR.z), f = abs(fract(a * 1.9099) - 0.5); c = mix(c, c * 0.42, smoothstep(0.05, 0.0, f) * step(0.05, vR.y)); c *= 0.86 + 0.22 * noise(vec2(a * 6.0, vR.y * 3.0)); }
  // What has burned is charred, and glows along the edge of the char.
  if (burn > 0.0) { float e = noise(vR.xz * 1.3 + vR.y * 1.7) * 0.65 + noise(vR.zy * 4.1 + vR.x * 3.0) * 0.35, k = burn * 1.25 - e; c = mix(c, vec3(0.030, 0.022, 0.022), smoothstep(-0.02, 0.05, k)); vec3 o = lacquer(c, vP, n, 0.5) + vec3(1.0, 0.36, 0.07) * (smoothstep(-0.03, 0.02, k) * smoothstep(0.13, 0.03, k)) * (0.75 + 0.25 * sin(uClock * 5.0 + e * 40.0)); oColour = vec4(haze(o, far, vP.y), 1.0); oForm = vec4(n.xz * 0.5 + 0.5, weight, 1.0); return; }
  float h = noise(vec2(dot(vP.xz, normalize(vec2(-n.z, n.x) + 1e-4)) * 2.4, vP.y * 2.4)); c = lacquer(c, vP, n, mix(0.5, h, close)); if (${is('sail')}) c += vC * min(1.0, warmth(vP, -n)) * vec3(0.95, 0.55, 0.28) * 0.55; // lamplight shows through a mat
  oColour = vec4(haze(c, far, vP.y), 1.0); oForm = vec4(n.xz * 0.5 + 0.5, weight, 1.0);
}`;

// ---- The people and their horses ----
const BONES = { poses: POSES.length, hold: [TOOL.ji, TOOL.spear, TOOL.crossbow, TOOL.pole], busy: [], drawn: 99 };
export const manV = (mounted) => `${HEAD}${skeleton(BONES, mounted ? HORSE : null)}
uniform mat4 uView; uniform float uFlat, uFloor; uniform vec3 uSun; uniform sampler2D uDye;
out vec3 vP; out vec3 vN; out vec3 vRaw; flat out vec4 vDye; flat out vec4 vWho; flat out vec4 vMore;
void main() {
  int bone = int(aM.z + 0.5), look = int(i4.x + 0.5); vec3 p = aP, n = aN; stand(bone, p, n); vP = i0.xyz + p * i0.w; vN = n; vRaw = aP;
  if (uFlat > 0.5) { float y = i0.y > uFloor - 1.0 ? uFloor : i0.y; vP.xz -= uSun.xz / max(uSun.y, 0.34) * max(vP.y - y, 0.0); vP.y = y + 0.03; }
  vDye = texelFetch(uDye, ivec2(int(aM.x + 0.5), look), 0); vWho = vec4(aM.y, i3.w, float(bone), 0.0); vMore = vec4(i4.z, i4.w, i5.x, i5.y); gl_Position = uView * vec4(vP, 1.0);
}`;
const M = Object.fromEntries(Object.entries(MAT).map(([k, v]) => [k, `kind == ${v}`]));
export const MAN_F = `${HEAD}${NOISE}${NIGHT}
in vec3 vP; in vec3 vN; in vec3 vRaw; flat in vec4 vDye; flat in vec4 vWho; flat in vec4 vMore; uniform vec3 uEye; uniform vec4 uDeck; uniform float uFlat, uWeight; ${OUT}
vec3 faceAt(vec3 skin, vec3 p, float luck) { // in head-heights, the face towards -z: a few strokes of a fine brush
  float x = abs(p.x), y = p.y, front = 1.0 - smoothstep(-0.03, 0.0, p.z); vec3 hair = vec3(0.045, 0.035, 0.04), c = skin * mix(0.92, 1.06, fract(luck * 3.1));
  c = mix(c, c * vec3(1.08, 0.78, 0.70), front * (1.0 - smoothstep(0.006, 0.026, length(vec2(x - 0.036, y - 0.900)))) * 0.5);
  float tip = 0.9235 + 0.06 * (x - 0.024), eye = length(vec2((x - 0.0245) / 0.0135, (y - tip) / 0.0050)) - 1.0; c = mix(c, vec3(0.96, 0.92, 0.84), front * mark(eye * 0.0050, 0.0004)); c = mix(c, hair, front * mark(max(length(vec2(x - 0.0240, y - 0.9236)) - 0.0050, eye * 0.0050), 0.0004)); c = mix(c, hair, front * mark(max(abs(y - tip - 0.0050 + 14.0 * (x - 0.0245) * (x - 0.0245)) - 0.0014, abs(x - 0.0245) - 0.0150), 0.0004));
  c = mix(c, hair, front * mark(max(abs(y - 0.9395 + 6.0 * (x - 0.022) * (x - 0.022)) - 0.0020, abs(x - 0.0245) - 0.0160), 0.0005)); c = mix(c, vec3(0.58, 0.20, 0.16), front * mark(max(abs(y - 0.8835) - 0.0018, x - 0.0125), 0.0005) * 0.85);
  // Moustaches that turn down at the ends, and on some a tuft at the chin.
  if (fract(luck * 7.7) > 0.35) c = mix(c, hair, front * mark(max(abs(y - 0.8905 + 0.30 * max(0.0, x - 0.006)) - 0.0022 * (1.2 - x * 30.0), x - 0.026), 0.0006)); if (fract(luck * 5.3) > 0.55) c = mix(c, hair, front * mark(max(abs(p.x) - 0.0075, y - 0.874), 0.001) * smoothstep(0.845, 0.86, y)); return c;
}
void main() {
  if (vP.y < 0.03 + 0.05 * noise(vP.xz * 1.7)) discard; // in the river, or the mud, up to there
  if (vMore.w < 0.98 && hash(floor(gl_FragCoord.xy * 0.5)) > vMore.w) discard; if (uFlat > 0.5) { ${SHADOW} }
  vec3 n = normalize(vN), away = uEye - vP, toEye = normalize(away), r = vRaw, c = vDye.rgb * vMore.z; if (dot(n, toEye) < 0.0) n = -n;
  int kind = int(vWho.x + 0.5), bone = int(vWho.z + 0.5); float luck = vWho.y, far = length(away), weight = uWeight, around = atan(r.x, r.z), near = 1.0 - smoothstep(12.0, 34.0, far), h = mix(0.5, noise(vec2(around * 3.0 + luck * 9.0, r.y * 0.16)), near);
  if (${M.skin} || ${M.face}) c *= vec3(1.0, 0.94, 0.76);
  if (${M.face}) c = faceAt(c, vec3(r.x * 0.01, r.y * 0.01 + 0.82, -r.z * 0.01), luck);
  else if (${M.flame}) { oColour = vec4(mix(vec3(1.0, 0.42, 0.10), vec3(1.0, 0.90, 0.58), 0.5 + 0.5 * n.y * sin(uClock * 11.0 + r.y)), 1.0); oForm = vec4(0.5, 0.5, 0.0, 1.0); return; }
  else if (${M.cloth}) { float f = noise(vec2(around * 2.0 + luck * 30.0, r.y * 0.12 + around * 1.2)), fold = 1.0 - smoothstep(0.0, 0.035, abs(f - 0.5)), where = smoothstep(0.40, 0.62, noise(vec2(around * 4.0, r.y * 0.09 + luck * 50.0))); c = mix(c, c * 0.40, fold * where * 0.8 * near); }
  else if (${M.plate}) { // small iron or leather plates, laced in rows that overlap upwards
    float row = r.y * 0.42, col = around * 5.2 + floor(row) * 0.5, f = 1.0 - smoothstep(0.15, 0.5, fwidth(row)); vec2 g = vec2(fract(col), fract(row)); float edge = max(smoothstep(0.16, 0.04, min(g.x, 1.0 - g.x)), smoothstep(0.24, 0.06, g.y)); c *= mix(0.80, 0.80 + 0.45 * hash(vec2(floor(col), floor(row)) + luck * 9.0), f); c = mix(c, c * 0.24, edge * f * 0.9); c = mix(c, GOLD * 0.62, smoothstep(0.09, 0.05, length((g - vec2(0.5, 0.72)) * vec2(1.0, 1.0))) * f * near * 0.75); }
  else if (${M.steel}) c = mix(c, vec3(1.0, 0.90, 0.66), smoothstep(0.86, 0.95, dot(reflect(-toEye, n), uSun)) * 0.6);
  else if (${M.reed}) c *= 0.60 + 0.80 * noise(vec2(around * 6.0, r.y * 0.8 + r.x * 0.5));
  else if (${M.hide}) c *= 0.88 + 0.22 * noise(r.zy * 0.12 + luck * 20.0);
  else if (${M.wood}) c *= 0.82 + 0.30 * noise(vec2(around * 3.0, r.y * 0.3));
  c = mix(c, vec3(0.11, 0.085, 0.07), smoothstep(0.55, 0.70, noise(vec2(around * 1.5 + luck * 20.0, r.y * 0.09)) + vMore.x - 0.5) * vMore.x); c = mix(c, vec3(dot(c, vec3(0.33, 0.5, 0.17))) * vec3(0.80, 0.82, 0.90), vMore.y * 0.6);
  c = lacquer(c, vP, n, h); oColour = vec4(haze(c, far, vP.y), 1.0); oForm = vec4(n.xz * 0.5 + 0.5, weight, 1.0);
}`;

// ---- The last hand: the river mirrors, gold dust is sprinkled round the lights, and the gold line goes round every shape ----
export const INK_F = (steps) => `${HEAD}${NOISE}
in vec2 vUv; out vec4 oColour; uniform sampler2D uColour, uForm, uDepth, uOld; uniform vec2 uPx; uniform float uUnit, uWipe, uClock, uDay, uStill; uniform mat4 uView; uniform vec3 uEye, uRayX, uRayY, uRayZ, uZen, uMid, uHor, uFar; uniform vec4 uGlow[${LAMPS}], uBlaze;
const vec3 GOLD = vec3(1.0, 0.76, 0.34);
float dist(vec2 uv) { float z = texture(uDepth, uv).r * 2.0 - 1.0; return 2.0 * 2.0 * 1200.0 / (1202.0 - z * 1198.0); }
vec3 mirrored(vec2 uv, vec3 base, out float line) { // follow the light down off the water and back up to whatever it shows
  vec3 ray = normalize(uRayZ + uRayX * (uv.x * 2.0 - 1.0) + uRayY * (uv.y * 2.0 - 1.0)); float s = uEye.y / max(-ray.y, 1e-4); vec3 p = uEye + ray * s; line = 0.0; if (s > 900.0) return base;
  float size = max(1.0, s * 0.045); vec2 q = p.xz / size, side = normalize(vec2(-ray.z, ray.x)); float along = dot(q, normalize(ray.xz)), across = dot(q, side), rough = mix(0.030, 0.012, smoothstep(0.02, 0.4, -ray.y)) * (1.0 - 0.75 * uStill);
  vec2 w = vec2(noise(vec2(across * 1.1, along * 3.4 + uClock * 0.9)) - 0.5, noise(vec2(across * 0.8 + 7.0, along * 2.6 - uClock * 1.1)) - 0.5) + 0.5 * vec2(noise(vec2(across * 3.0, along * 8.0 + uClock * 1.7)) - 0.5, noise(vec2(across * 2.0, along * 7.0 + 3.0)) - 0.5);
  vec3 r = normalize(vec3(ray.x + side.x * w.x * rough * 2.2, max(0.012, -ray.y + w.y * rough * 5.0), ray.z + side.y * w.x * rough * 2.2)); float t = 0.35 * (0.8 + 0.5 * hash(floor(gl_FragCoord.xy))), last = 0.0; vec3 got = mix(mix(uHor, uMid, smoothstep(0.0, 0.16, r.y)), uZen, smoothstep(0.08, 0.55, r.y)); got += vec3(0.62, 0.17, 0.045) * uBlaze.z * pow(0.5 + 0.5 * dot(normalize(r.xz), normalize(uBlaze.xy + 1e-4)), uBlaze.w) * exp(-r.y * 6.0); bool hit = false;
  for (int i = 0; i < ${steps}; i++) { vec4 c = uView * vec4(p + r * t, 1.0); if (c.w < 1.0) break; vec2 at = c.xy / c.w * 0.5 + 0.5; if (at.x < 0.0 || at.x > 1.0 || at.y > 1.0 || at.y < 0.0) break; float d = dist(at); if (d < c.w && d > c.w - (t - last) * 1.3 - 1.2) { vec4 f = texture(uForm, at); if (f.w > 0.75) { got = texture(uColour, at).rgb; hit = true; break; } } last = t; t *= ${(620 ** (1 / steps)).toFixed(3)}; }
  if (!hit) { vec4 c = uView * vec4(r, 0.0); vec2 at = c.xy / max(c.w, 1e-4) * 0.5 + 0.5; if (c.w > 0.0 && at.x > 0.0 && at.x < 1.0 && at.y > 0.0 && at.y < 1.0 && texture(uForm, at).w < 0.25) got = texture(uColour, at).rgb; }
  float shine = mix(0.95, 0.55, smoothstep(0.03, 0.55, -ray.y)) * (1.0 - uDay * smoothstep(12.0, 90.0, s)); return base + got * shine * (0.86 + 0.28 * w.y);
}
void main() {
  vec2 s = vUv / uPx / uUnit, uv = vUv; vec3 c = texture(uColour, uv).rgb; vec4 f = texture(uForm, uv); float d = dist(uv), jump = 0.0, bend = 0.0, w = f.z, none; vec2 o = uPx * uUnit * mix(0.85, 0.50, smoothstep(6.0, 90.0, d)); vec3 beside = c; bool wet = f.w > 0.25 && f.w < 0.75;
  if (wet) c = mirrored(uv, c, none);
  for (int i = 0; i < 4; i++) {
    vec2 k = i == 0 ? vec2(o.x, 0.0) : i == 1 ? vec2(-o.x, 0.0) : i == 2 ? vec2(0.0, o.y) : vec2(0.0, -o.y); vec4 g = texture(uForm, uv + k); float e = dist(uv + k);
    float j = smoothstep(0.30, 0.9, (e - d) * 100.0 / d); jump = max(jump, j); w = max(w, g.z * 0.9); bend = max(bend, length(g.xy - f.xy) * step(0.9, f.w) * step(0.9, g.w)); beside = max(beside, texture(uColour, uv + k * 1.6).rgb);
  }
  // Gold on the dark, black on what is bright.
  float line = clamp(max(jump * w * 1.25, smoothstep(0.28, 0.70, bend) * 0.55 * w), 0.0, 1.0) * (0.78 + 0.30 * noise(s * 0.07 + 3.0)) * mix(1.0, 0.45, smoothstep(90.0, 700.0, d)), bright = dot(c, vec3(0.35, 0.5, 0.15)), about = dot(beside, vec3(0.35, 0.5, 0.15)); if (wet) line = 0.0;
  vec3 pen = mix(GOLD * clamp(0.20 + about * 2.3, 0.0, 1.05), vec3(0.055, 0.025, 0.022), smoothstep(0.26, 0.42, bright)); pen = mix(pen, vec3(0.06, 0.05, 0.05), uDay * 0.85); c = mix(c, pen, clamp(line, 0.0, 0.92));
  // Dust of gold about every light: thick near it, thinning out, in front of nothing that stands nearer than the light does.
  vec3 dust = vec3(0.0); float tall = 1.0 / (uPx.y * uUnit);
  for (int i = 0; i < ${LAMPS}; i++) { vec4 g = uGlow[i]; if (g.z <= 0.0) continue; vec2 v = (uv - g.xy) / uPx / uUnit; float r = length(v) / (g.z * tall); if (r > 1.0) continue; float behind = smoothstep(g.w - 1.2, g.w + 0.4, wet ? 1e4 : d), k = pow(1.0 - r, 2.2); vec2 cell = floor(v / 2.3), id = cell + float(i) * 17.0; float grain = hash(id), size = length(fract(v / 2.3) - 0.5); dust += (GOLD * step(1.0 - k * 0.34, grain) * smoothstep(0.55, 0.30, size) * (0.55 + 0.45 * sin(uClock * 2.0 + grain * 90.0)) * 0.75 + vec3(0.50, 0.20, 0.05) * k * k * 0.42) * (0.18 + 0.82 * behind) * (wet ? 0.45 : 1.0); }
  c += dust * (1.0 - 0.7 * uDay) * (1.0 - 0.6 * smoothstep(0.35, 0.9, dot(c, vec3(0.4, 0.5, 0.1))));
  // One picture gives way to the next as lacquer does when it is polished down: through a layer of red.
  if (uWipe < 1.0) { float k = fbm(uv * vec2(7.0, 6.0) + 2.0) * 0.75 + 0.25 * noise(uv * 60.0), e = uWipe * 1.35 - 0.18; vec3 under = vec3(0.52, 0.09, 0.05); c = mix(c, mix(under, texture(uOld, uv).rgb, smoothstep(e, e + 0.10, k)), smoothstep(e - 0.10, e, k)); }
  c = c / (1.0 + max(0.0, max(c.r, max(c.g, c.b)) - 1.0)); oColour = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;
