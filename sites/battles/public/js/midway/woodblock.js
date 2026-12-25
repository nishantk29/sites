// The printing programs: a Japanese colour woodblock landscape of the 1920s to 1940s, seen from inside the sheet. Each surface is
// a flat ink; one indigo block printed over it makes the shade, with an edge as crisp as a cut; sky and water are wiped from deep
// to pale. The scene is laid down first (engine/studio.js); the last program goes round every shape with the key line.
import { BONE, skeleton } from '../engine/bones.js';
import { HEAD, NOISE, OUT } from '../engine/brush.js';
import { MAT, TOOL } from './crew.js';
import { POSES } from './drill.js';
import { STUFF as S } from './stuff.js';

export { INK_V } from '../engine/brush.js';
export const HULLS = 6, LAMPS = 4;
const is = (kind) => `stuff == ${S[kind]}`;

const DAY = `
uniform vec3 uSun, uZen, uMid, uHor, uDeep, uSea, uFar, uFoam, uSunCol, uShade, uLight; uniform vec4 uLamp[${LAMPS}]; uniform float uIn, uNight, uClear;
vec3 skyAt(vec3 d) { // wiped from the top: the brush leaves level streaks
  float h = clamp(d.y, 0.0, 1.0), near = 0.5 + 0.5 * dot(normalize(d.xz + 1e-4), normalize(uSun.xz)), low = 1.0 - smoothstep(0.0, 0.5, uSun.y);
  vec3 hor = mix(uHor, mix(uHor, uMid, 0.45), (1.0 - near) * low); return mix(mix(hor, uMid, smoothstep(0.0, 0.20, h)), uZen, smoothstep(0.10, 0.60, h));
}
vec3 haze(vec3 c, float far) { return mix(c, mix(uFar, uHor, 0.35), smoothstep(uClear, uClear * 6.0, far) * 0.72 * (1.0 - uIn)); }
// The colour of the light, and what lamps and fires add to it.
vec3 lit(vec3 c, vec3 p, vec3 n) {
  vec3 o = c * mix(uLight, vec3(0.50, 0.52, 0.60), uIn);
  for (int i = 0; i < ${LAMPS}; i++) { if (uLamp[i].w <= 0.0) continue; vec3 d = uLamp[i].xyz - p; float r = length(d), k = uLamp[i].w / (1.0 + r * r / (uLamp[i].w * uLamp[i].w * 30.0)) * (0.35 + 0.65 * smoothstep(-0.25, 0.5, dot(n, d / r))); k = max(0.0, min(k, 1.6) - 0.05) * 5.0; o += c * vec3(1.15, 0.62, 0.26) * (floor(k) + smoothstep(0.1, 0.9, fract(k))) / 5.0; }
  return o;
}
`;
const HANGA = `
// One flat ink, the shade block over it, and where the sun strikes square on, a paler impression.
vec3 hanga(vec3 c, float l, float h) {
  vec3 sh = c * mix(vec3(1.0), uShade * 1.22, 0.86); float e = l + (h - 0.5) * 0.16;
  c = mix(sh, c, smoothstep(0.02, 0.09, e)); c = mix(c, c * vec3(0.80, 0.83, 0.92), smoothstep(-0.38, -0.46, e) * 0.75); return mix(c, c * 1.05 + 0.035, smoothstep(0.62, 0.68, e));
}
float mark(float d, float w) { float f = max(w, fwidth(d) * 0.75); return 1.0 - smoothstep(-f, f, d); }
float seam(float x, float w) { float f = fwidth(x); return smoothstep(w + f, w * 0.4, abs(fract(x) - 0.5) * -1.0 + 0.5) * (1.0 - smoothstep(0.15, 0.5, f)); } // a line at every whole number, gone before it can shimmer
`;

// ---- The sky and the sea are one sheet ----
export const SKY_V = `${HEAD}
layout(location=0) in vec2 aAt; uniform vec3 uRayX, uRayY, uRayZ; out vec3 vRay;
void main() { vRay = uRayZ + uRayX * aAt.x + uRayY * aAt.y; gl_Position = vec4(aAt, 1.0, 1.0); }`;
export const SKY_F = `${HEAD}${NOISE}${DAY}
in vec3 vRay; uniform vec3 uEye; uniform vec2 uWay; uniform float uClock, uCloud, uShoal; uniform sampler2D uClouds; uniform vec4 uHull[${HULLS}], uTrail[${HULLS}]; ${OUT}
vec3 heavens(vec3 d, float px) {
  float turn = atan(d.x, -d.z), up = asin(clamp(d.y, -1.0, 1.0)); vec3 c = skyAt(d); c *= 0.985 + 0.03 * noise(vec2(turn * 7.0 + up * 4.0, up * 120.0));
  if (uNight > 0.0) { vec2 g = vec2(turn * 26.0, up * 30.0), id = floor(g), f = fract(g) - 0.5 - (vec2(hash(id + 3.0), hash(id + 8.0)) - 0.5) * 0.7; float s = hash(id + 21.0); c = mix(c, vec3(0.95, 0.95, 0.86), smoothstep(0.055 * s + px * 14.0, 0.02 * s, length(f)) * step(0.62, s) * uNight * smoothstep(0.03, 0.22, up)); }
  float off = acos(clamp(dot(d, uSun), -1.0, 1.0)), low = 1.0 - smoothstep(0.25, 0.7, uSun.y); c = mix(c, uSunCol, exp(-off * 5.0) * 0.40 * (1.0 - uNight * 0.8)); c = mix(c, mix(uSunCol, vec3(1.0, 0.97, 0.88), 0.35), smoothstep(px, -px, off - mix(0.030, 0.045, low)));
  // The long roll of summer cloud, cut in tiers, carried round the horizon.
  float q = (up + 0.004) / 0.30; if (q > 0.0 && q < 0.995 && uCloud > 0.0) { vec4 k = textureLod(uClouds, vec2((turn + uClock * 0.0007) / 6.2831853 * 2.0, 1.0 - q), max(0.0, log2(px * 5500.0 / 6.2831853 * 1.3))); float near = 0.5 + 0.5 * dot(normalize(d.xz + 1e-4), normalize(uSun.xz));
    vec3 pale = mix(mix(uHor, vec3(1.0, 0.99, 0.95), 0.62), uLight, 0.35), dusk = mix(uMid, mix(uShade, uHor, 0.35), 0.40); vec3 cl = mix(dusk, pale, k.r / max(k.a, 0.01) * mix(0.75, 1.05, near)); cl = mix(cl, mix(uHor, uFar, 0.3), (1.0 - smoothstep(0.0, 0.28, q)) * 0.75); c = mix(c, cl, k.a * uCloud); c = mix(c, mix(uZen, uShade, 0.4), k.g * 0.42 * uCloud * smoothstep(0.03, 0.2, q)); }
  return c;
}
// Waves: rows of cut crests. Each size of row is drawn only at the distance that suits it, so the sea is as fine far off as near.
vec3 rowsAt(vec2 p, float size) { // how much crest, how much of the dark behind it, and the slow light and dark of the swell
  p /= size; p += (vec2(noise(p * 0.55 + 3.0), noise(p * 0.55 + 9.0)) - 0.5) * 1.5; float y = p.y * 1.0 + 0.35 * sin(p.x * 0.8 + 2.0 * noise(p * 0.3)), r = floor(y), f = fract(y), x = p.x * 0.42 + hash(vec2(r, 4.0)) * 9.0, id = floor(x), g = fract(x) - 0.5, s = hash(vec2(id, r) + 11.0);
  float bow = f - 0.28 - 0.9 * g * g - 0.10 * s, w = 0.090 * (1.0 - smoothstep(0.22, 0.46, abs(g))) * step(0.30, s), a = fwidth(y) * 0.8;
  return vec3(smoothstep(w + a, w - a, abs(bow)) * step(0.001, w), smoothstep(0.0, 0.05, bow) * (1.0 - smoothstep(0.10, 0.50, bow)) * (1.0 - smoothstep(0.30, 0.5, abs(g))), noise(p * vec2(0.35, 0.8)));
}
void main() {
  vec3 d = normalize(vRay); float px = fwidth(d.y) + 1e-5; vec3 c;
  if (d.y >= -0.0006) c = heavens(d, px);
  else {
    float s = uEye.y / -d.y, near = 0.5 + 0.5 * dot(normalize(d.xz + 1e-4), normalize(uSun.xz)); vec2 at = uEye.xz + d.xz * s, p = at + uWay * uClock;
    float far = smoothstep(60.0, 2600.0, s); c = mix(mix(uDeep, uSea, smoothstep(-0.05, 0.75, noise(p * 0.006 + 3.0) * 0.55 + 0.45 * smoothstep(20.0, 700.0, s))), uFar, pow(far, 0.8));
    if (uShoal > 0.0) { // coral: the lagoon is pale green inside its ring of surf
      float r = length(at - vec2(0.0, -40.0)) + 60.0 * (noise(at * 0.006) - 0.5), in_ = smoothstep(900.0, 760.0, r) * uShoal; c = mix(c, mix(vec3(0.20, 0.66, 0.68), vec3(0.62, 0.88, 0.78), smoothstep(0.35, 0.75, noise(at * 0.011 + 6.0))) * uLight, in_ * 0.94); }
    // Two sizes of wave at once, one giving way to the next.
    float e = log2(max(s, 7.0) * mix(1.0, 0.45, smoothstep(0.02, 0.5, -d.y)) / 7.0), k = floor(e), u = smoothstep(0.25, 0.75, e - k), size = 0.62; vec2 drift = vec2(0.13, 0.31) * uClock; mat2 wind = mat2(0.96, 0.28, -0.28, 0.96);
    vec3 a = rowsAt(wind * p + drift, size * exp2(k)), b = rowsAt(wind * p + drift, size * exp2(k + 1.0)), w = mix(a, b, u); float calm = 1.0 - smoothstep(900.0 + uEye.y * 2.0, 2600.0 + uEye.y * 6.0, s);
    c = mix(c, c * mix(vec3(0.74, 0.80, 0.90), uShade * 1.3, 0.35), w.y * 0.55 * calm); c = mix(c, mix(c, uFar, 0.45), smoothstep(0.62, 0.70, w.z) * 0.34 * calm); c = mix(c, mix(uFoam, c, 0.32), w.x * 0.80 * calm);
    // The road of light under a low sun, in level strokes.
    float road = pow(near, mix(900.0, 90.0, smoothstep(0.0, 0.9, uSun.y))) * (1.0 - smoothstep(0.45, 0.9, uSun.y)), dash = noise(vec2(p.x * 0.05 + p.y * 0.05, 0.0) + vec2(dot(p, vec2(d.z, -d.x)) * 0.02, dot(p, d.xz)) * (0.9 / exp2(k)) * vec2(3.0, 3.0)); c = mix(c, uSunCol, smoothstep(0.78 - road * 0.62, 0.84 - road * 0.62, dash) * road * 0.92);
    c = mix(c, mix(uFar, uHor, 0.5), smoothstep(-0.018, -0.0004, d.y) * 0.75);
    // White water round every hull and the wake it leaves. uHull: place, half its length, half its beam. uTrail: heading, how fast, glare on the water, spare.
    for (int i = 0; i < ${HULLS}; i++) { vec4 h = uHull[i]; if (h.z <= 0.0) continue; vec4 t = uTrail[i]; vec2 q = at - h.xy; q = vec2(q.x * t.x + q.y * t.y, -q.x * t.y + q.y * t.x); // x to starboard, y towards the stern
      if (abs(q.x) > h.w * 9.0 + 30.0 || q.y < -h.z - 40.0 || q.y > h.z * 7.0) continue; float along = clamp(q.y / h.z, -1.0, 1.0), wide = h.w * sqrt(max(0.0, 1.0 - pow(max(0.0, -along), 2.6))), out_ = abs(q.x) - wide, n = noise(vec2(q.x * 0.35, q.y * 0.10 + uClock * 1.6 * t.z)) * 0.6 + noise(vec2(q.x * 1.1, q.y * 0.33 + uClock * 4.0 * t.z)) * 0.4, v = t.z;
      float back = q.y + h.z, side = smoothstep(3.0 + back * 0.045, 0.0, out_ - n * 2.4) * step(-h.z - 2.0, q.y) * step(q.y, h.z); float arm = abs(abs(q.x) - h.w * 0.6 - back * 0.20), bow = smoothstep(1.6 + back * 0.03, 0.0, arm - n * 1.8) * step(0.0, back) * exp(-back / (h.z * 1.6)); float astern = smoothstep(h.w * (0.95 + 0.0016 * (q.y - h.z)), 0.0, abs(q.x) - (n - 0.4) * 5.0) * smoothstep(h.z - 4.0, h.z + 6.0, q.y) * exp(-(q.y - h.z) / (h.z * 3.2));
      float shade = smoothstep(26.0, 0.0, abs(q.x) - wide) * step(abs(q.y), h.z + 4.0); c = mix(c, c * uShade * 1.25, shade * 0.42 * (1.0 - v * 0.3)); float white = max(max(side, bow) * smoothstep(0.30, 0.42, n), astern * smoothstep(0.36, 0.50, n)) * min(1.0, v * 1.2); c = mix(c, uFoam, white * 0.94);
      if (t.w > 0.0) { float g = exp(-length(q / vec2(h.z * 0.8, h.z * 1.2)) * 1.4); c = mix(c, vec3(1.0, 0.52, 0.20), smoothstep(0.62 - g * 0.40, 0.70 - g * 0.40, dash) * g * t.w); } }
  }
  oColour = vec4(c, 1.0); oForm = vec4(0.5, 0.5, 0.0, 0.0);
}`;

// ---- Ships, aircraft, the island, smoke, fire and water: whatever does not breathe ----
export const PROP_V = `${HEAD}${NOISE}
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aC; layout(location=3) in float aS;
layout(location=4) in vec4 iAt; layout(location=5) in vec4 iHow; layout(location=6) in vec4 iTint;
uniform mat4 uView; uniform float uClock, uFlat, uFloor; uniform vec3 uSun, uEye; out vec3 vP; out vec3 vN; out vec3 vC; out vec3 vR; out float vUp; flat out vec4 vS;
void main() {
  // iAt: place and size. iHow: heading, how far the nose is up, roll, and height (or, from 10 up, an aircraft: 10 wheels up, 11 wheels down). iTint: a colour, and one spare number (how fast a propeller turns, how old a splash is).
  vec3 p = aP, n = aN; int stuff = int(aS + 0.5); bool plane = iHow.w > 9.0; float age = iTint.a, own = fract(iAt.x * 0.137 + iAt.z * 0.071 + iHow.x);
  vC = ${is('dyed')} || ${is('smoke')} ? iTint.rgb : aC; vR = aP;
  if (${is('blade')} || ${is('disc')}) { float a = uClock * mix(2.0, 23.0, age) * step(0.01, age) + own * 6.28, c = cos(a), s = sin(a); if (${is('blade')} && age > 0.5 || ${is('disc')} && age <= 0.5) p = vec3(0.0); if (${is('blade')}) p.xy = mat2(c, s, -s, c) * p.xy; p += aN; n = vec3(0.0, 0.0, -1.0); vR = vec3(aP.xy, a); }
  if (${is('gear')} && plane && iHow.w < 10.5) p = vec3(0.0, 0.0, 0.0);
  if (${is('smoke')}) { float r = aC.r; p += n * (0.22 * (noise(p.xy * 1.6 + p.z * 1.3 + own * 40.0) - 0.45) + 0.035 * sin(uClock * 0.8 + p.y * 4.0 + own * 20.0)); float less = smoothstep(r * 0.45, 0.55 + r * 0.45, age); p = less > 0.85 ? vec3(0.0) : p - n * r * 0.6 * less; }
  if (${is('fire')}) { float f = uClock * 7.0 + aC.r * 40.0 + own * 30.0; p.x += (sin(f + p.y * 5.0) * 0.12 + sin(f * 1.7) * 0.06) * p.y; p.z += cos(f * 0.8 + p.y * 4.0) * 0.12 * p.y; p.y *= 0.82 + 0.26 * sin(f * 1.3); }
  if (${is('spray')}) { float a = age, up = sin(min(a * 1.9, 1.0) * 1.5708) * (1.0 - 0.75 * smoothstep(0.50, 1.0, a)), gone = smoothstep(aC.r * 0.5 + 0.36, aC.r * 0.4 + 0.62, a); p.y = p.y * up - gone * 0.10; p.xz *= (0.62 + a * 0.70) * (1.0 + aC.g * p.y * p.y * a * 0.7); p -= n * vec3(1.0, 1.5, 1.0) * aC.b * 0.25 * gone; if (gone > 0.97) p = vec3(0.0); }
  if (${is('bird')}) { float b = sin(uClock * 2.4 + own * 30.0) * smoothstep(0.1, 0.8, sin(uClock * 0.35 + own * 9.0)); p.y += abs(p.x) * (0.10 + b * 0.42); n = normalize(vec3(-sign(p.x) * b * 0.5, 1.0, 0.0)); }
  if (${is('leaf')}) p.x += sin(uClock * 1.3 + own * 20.0) * 0.05 * p.y;
  if (${is('flag')}) { float a = p.x * 3.4 - uClock * 7.0 + own * 9.0, w = smoothstep(0.0, 0.5, p.x); p.z += 0.16 * sin(a + p.y) * w; p.y -= p.x * 0.10; n = normalize(vec3(-cos(a + p.y) * 0.5 * w, 0.1, 1.0)); }
  if (uFlat < -0.5 ? !(${is('glass')} || ${is('disc')}) : ${is('disc')} || ${is('glass')}) p = vec3(0.0);
  if (${is('cloud')}) { p += n * 0.10 * (noise(p.xy * 2.6 + p.z * 2.2 + own * 40.0) - 0.4); p.y = max(p.y, 0.02 + 0.05 * noise(p.xz * 3.0 + own * 9.0)); }
  if (!plane) p.y *= iHow.w; vec3 q = p * iAt.w; float c = cos(iHow.z), s = sin(iHow.z); q.xy = mat2(c, s, -s, c) * q.xy; n.xy = mat2(c, s, -s, c) * n.xy; c = cos(iHow.y); s = sin(iHow.y); q.yz = mat2(c, s, -s, c) * q.yz; n.yz = mat2(c, s, -s, c) * n.yz;
  c = cos(iHow.x); s = sin(iHow.x); q.xz = mat2(c, s, -s, c) * q.xz; n.xz = mat2(c, s, -s, c) * n.xz; vP = iAt.xyz + q; vN = n; vS = vec4(aS, iHow.z, age, own);
  // Shadows fall on the deck or the ground (uFloor), or else on the sea. The ship underfoot (spare number 2) throws only what stands above her deck.
  bool mine = iTint.a > 1.5 && !plane; vUp = mine ? vP.y - uFloor : 1.0; if (uFlat > 0.5) { float y = mine || vP.y > uFloor - 0.6 ? uFloor : 0.0; vP.xz -= uSun.xz / max(uSun.y, 0.30) * max(vP.y - y, 0.0); vP.y = y + 0.03; }
  gl_Position = uView * vec4(vP, 1.0);
}`;
const SHADOW = `if (vP.y > 1.0 && (vP.x < uDeck.x || vP.x > uDeck.y || vP.z < uDeck.z || vP.z > uDeck.w)) discard; oColour = vec4(uShade * 0.42, 0.46); oForm = vec4(0.0); return;`;
export const PROP_F = `${HEAD}${NOISE}${DAY}${HANGA}
in vec3 vP; in vec3 vN; in vec3 vC; in vec3 vR; in float vUp; flat in vec4 vS; uniform vec3 uEye; uniform vec4 uDeck; uniform float uFlat, uWeight, uClock; ${OUT}
void main() {
  int stuff = int(vS.x + 0.5); if (uFlat > 0.5) { if (vUp < 0.05 || ${is('glass')} || ${is('disc')} || ${is('fire')}) discard; ${SHADOW} }
  if (vP.y < 0.10 + 0.5 * noise(vP.xz * 0.5 + uClock * 0.6) * step(uIn, 0.5) && vP.y < 0.7 && !(${is('spray')} || ${is('sand')} || ${is('wake')})) discard; // the sea closes over what is under it
  vec3 n = normalize(vN), away = uEye - vP, toEye = normalize(away); if (dot(n, toEye) < 0.0 && !(${is('smoke')})) n = -n; float far = length(away), l = dot(n, uSun) * (1.0 - uIn) + uIn * (n.y * 0.6 + 0.1), rim = 1.0 - abs(dot(n, toEye)), weight = uWeight, lay = 0.5; vec3 c = vC; bool bright = false;
  if (${is('disc')}) { // a turning propeller: three soft smears of light, washed over whatever is behind
    if (uFlat > -0.5) discard; float r = length(vR.xy), a = atan(vR.y, vR.x) - vR.z * 0.23, t = fract(a / 6.2831853 * 3.0); oColour = vec4(haze(mix(uShade, uFoam, 0.75), far), 0.07 + 0.30 * smoothstep(0.55, 0.0, t) * smoothstep(0.0, 0.03, t) * (0.6 + 0.4 * noise(vec2(r * 7.0, 1.0)))); oForm = vec4(0.0); return; }
  if (${is('glass')}) { if (uFlat > -0.5) discard; float g = fract((vR.y * 0.9 + vR.z * 0.55 + vR.x * 0.4) * 1.1), shine = smoothstep(0.30, 0.22, g) * smoothstep(0.0, 0.05, g) + 0.5 * smoothstep(0.03, 0.0, abs(g - 0.40)); oColour = vec4(haze(mix(mix(uMid, uFoam, 0.35), uFoam, shine), far), mix(0.22, 0.50, shine)); oForm = vec4(0.0); return; } // panes: a pale wash, and a slanting stroke of light
  if (${is('lamp')}) { oColour = vec4(mix(vC, vec3(1.0, 0.96, 0.80), 0.5), 1.0); oForm = vec4(0.5, 0.5, 0.3, 0.0); return; }
  if (${is('streak')}) { oColour = vec4(mix(vC, vec3(1.0, 0.95, 0.80), 0.35), 1.0); oForm = vec4(0.5, 0.5, 0.15, 0.0); return; }
  if (${is('fire')}) { float big = 0.55 / max(0.25, length(vP - uEye) * 0.02), h = vR.y + 0.30 * (noise(vec2(vR.x * 5.0 + vR.z * 4.0 + vS.w * 9.0, vR.y * 3.0 - uClock * 3.0)) - 0.4) + 0.42 * (noise(vec2((vP.x + vP.z) * 1.7, vP.y * 0.8 - uClock * 5.0) * big) - 0.5); if (h > 1.02) discard; c = h < 0.42 ? vec3(1.0, 0.90, 0.52) : h < 0.80 ? vec3(0.99, 0.62, 0.18) : vec3(0.86, 0.25, 0.12); oColour = vec4(c, 1.0); oForm = vec4(n.xz * 0.5 + 0.5, 0.45, 1.0); return; }
  if (${is('smoke')}) { // piled in rounds, dark below, lit along the top; fire shows through where it is young
    if (vS.z > 0.98) discard; vec2 q = vR.xy * 3.0 + vR.z * vec2(2.1, -1.7) + vS.w * 30.0; float top = smoothstep(-0.55, 0.80, n.y * 0.55 + l * 0.65 + (noise(q) - 0.5) * 0.75 + (noise(q * 2.7) - 0.5) * 0.35); vec3 pale = mix(c * 1.5 + 0.10, uHor, 0.22) * uLight; float tier = top * 3.0; c = mix(c * uShade * 1.15, pale, (floor(tier) + smoothstep(0.42, 0.58, fract(tier))) / 3.0);
    for (int i = 0; i < ${LAMPS}; i++) if (uLamp[i].w > 0.0) { vec3 b = uLamp[i].xyz - vP; float r = length(b); c = mix(c, vec3(0.93, 0.40, 0.14), smoothstep(0.0, 0.9, dot(n, b / r) + (noise(q * 1.6) - 0.5) * 0.5) * exp(-r / (uLamp[i].w * 14.0)) * 0.85); }
    oColour = vec4(haze(c, far), 1.0); oForm = vec4(n.xz * 0.5 + 0.5, weight, 1.0); return; }
  if (${is('spray')}) { // thrown water: rounds of white foam, blue on the side away from the sun, with the lines of the falling water cut down them
    float a = atan(vR.x, vR.z), fall = noise(vec2(a * 9.0 + vS.w * 9.0, vR.y * 3.0 + uClock * 1.1)), side = l * 0.6 + n.y * 0.30 + (fall - 0.5) * 0.9; if (rim > 0.55 + 0.45 * noise(vec2(a * 30.0, vR.y * 40.0 + uClock * 2.0))) discard; vec3 shade = mix(uFoam, uSea, 0.40); c = mix(mix(shade, uShade, 0.18), mix(uFoam, vec3(1.0), 0.35), smoothstep(-0.04, 0.06, side)); c = mix(c, shade, smoothstep(0.62, 0.66, fall) * 0.8 * step(0.0, side)); oColour = vec4(haze(c, far), 1.0); oForm = vec4(n.xz * 0.5 + 0.5, 0.30, 1.0); return; }
  float close = 1.0 - smoothstep(30.0, 110.0, far);
  if (${is('deck')} || ${is('planksAcross')}) { // planks with their caulking; every few metres a steel strip to tie an aircraft to
    vec2 q = ${is('deck')} ? vR.xz : vR.zx; float row = floor(q.x * 4.0), butt = q.y * 0.16 + hash(vec2(row, 3.0)) * 7.0; c *= 0.95 + 0.10 * hash(vec2(row, floor(butt))); c = mix(c, c * vec3(0.62, 0.60, 0.68), max(seam(q.x * 4.0, 0.055) * 0.62, seam(butt, 0.010) * 0.5)); c = mix(c, c * vec3(0.70, 0.72, 0.80), seam(q.y * 0.25, 0.018) * 0.55); c = mix(c, c * vec3(0.84, 0.83, 0.86), smoothstep(0.58, 0.66, noise(vR.xz * vec2(0.22, 0.05) + 5.0)) * 0.6); weight *= 0.8; lay = 0.5; }
  else if (${is('hull')}) { c = mix(c, c * vec3(0.80, 0.82, 0.88), max(seam(vR.y * 0.42, 0.02), seam(vR.z * 0.12 + floor(vR.y * 0.42) * 0.5, 0.004)) * 0.55); vec2 q = vec2(vR.z * 0.30, vR.y * 0.42 - 0.35); vec2 f = fract(q) - 0.5; if (abs(n.y) < 0.4 && hash(floor(vec2(vR.z * 0.075, q.y))) > 0.45) c = mix(c, vec3(0.13, 0.15, 0.22), smoothstep(0.07, 0.055, length(f * vec2(1.0, 0.72)) + fwidth(q.x) * 0.3) * (1.0 - smoothstep(0.2, 0.6, fwidth(q.x)))); c = mix(c, vec3(0.44, 0.19, 0.17), step(vR.y, 1.0) * 0.8); c = mix(c, c * vec3(0.80, 0.70, 0.62), smoothstep(0.62, 0.74, noise(vec2(vR.z * 0.8, vR.y * 0.07))) * 0.35); }
  else if (${is('skin')}) { float k = max(seam(vR.z * 0.9, 0.012), seam(abs(vR.x) * 0.72 + 0.1, 0.010) * step(0.5, abs(n.y)) * step(0.7, abs(vR.x))); c = mix(c, c * vec3(0.72, 0.75, 0.82), k * close * 0.75); if (l > 0.55) c = mix(c, vec3(1.0, 0.99, 0.94), smoothstep(0.93, 0.97, dot(reflect(-toEye, n), uSun)) * 0.8); }
  else if (${is('pane')}) { c = mix(uMid, uFoam, step(0.62, fract((vR.y + vR.z * 0.6) * 0.8))); }
  else if (${is('wood')}) c *= 0.88 + 0.24 * noise(vec2(vR.x * 14.0 + vR.y * 14.0, vR.z * 1.2));
  else if (${is('rope')}) c = mix(c * 0.7, c, step(0.5, fract((vR.x + vR.y + vR.z) * 5.0)));
  else if (${is('sand')}) { c = mix(c, c * vec3(0.92, 0.90, 0.86), smoothstep(0.52, 0.60, noise(vR.xz * 0.35)) * 0.8); c = mix(c, c * vec3(0.80, 0.80, 0.84), smoothstep(0.70, 0.78, noise(vR.xz * 2.3)) * close * 0.7); }
  else if (${is('leaf')}) c = mix(c, c * vec3(0.66, 0.74, 0.72), step(0.52, noise(vR.xz * 7.0 + vR.y * 9.0)));
  else if (${is('wake')}) { float q = noise(vP.xz * 1.7 + vec2(0.0, uClock)) * 0.6 + noise(vP.xz * 4.3) * 0.4; if (q < 0.40 + 0.25 * vR.z + 0.5 * smoothstep(0.5, 1.0, abs(vR.x) / (0.010 + 0.024 * vR.z))) discard; oColour = vec4(haze(uFoam, far), 1.0); oForm = vec4(0.5, 0.5, 0.0, 0.0); return; }
  else if (${is('cloud')}) { float u = n.y * 0.75 + l * 0.55 + (noise(vR.xy * 5.0 + vR.z * 4.0 + vS.w * 30.0) - 0.5) * 0.5; c = mix(mix(uMid, uShade, 0.30), mix(uMid, uFoam, 0.62), smoothstep(-0.34, -0.26, u)); c = mix(c, mix(uFoam, vec3(1.0), 0.4), smoothstep(0.14, 0.22, u)); oColour = vec4(haze(c, far * 0.7), 1.0); oForm = vec4(n.xz * 0.5 + 0.5, 0.25, 1.0); return; }
  if (${is('mark')}) weight *= 0.35;
  float h = noise(vec2(dot(vP.xz, normalize(vec2(-n.z, n.x) + 1e-4)) * 2.0, vP.y * 2.0)); c = lit(hanga(c, l, mix(0.5, h, close)), vP, n); oColour = vec4(haze(c, far), 1.0); oForm = vec4(n.xz * 0.5 + 0.5, weight, 1.0);
}`;

// ---- The crews ----
const BONES = { poses: POSES.length, hold: [TOOL.hose, TOOL.flag, TOOL.shell, TOOL.broom], busy: [], drawn: 99 };
export const MAN_V = `${HEAD}${skeleton(BONES)}
uniform mat4 uView; uniform float uFlat, uFloor; uniform vec3 uSun; uniform sampler2D uDye;
out vec3 vP; out vec3 vN; out vec3 vRaw; flat out vec4 vDye; flat out vec4 vWho; flat out vec4 vMore;
void main() {
  int bone = int(aM.z + 0.5), look = int(i4.x + 0.5); vec3 p = aP, n = aN; stand(bone, p, n); vP = i0.xyz + p * i0.w; vN = n; vRaw = aP;
  if (uFlat > 0.5) { float y = i0.y > uFloor - 1.0 ? uFloor : i0.y; vP.xz -= uSun.xz / max(uSun.y, 0.30) * max(vP.y - y, 0.0); vP.y = y + 0.03; }
  vDye = texelFetch(uDye, ivec2(int(aM.x + 0.5), look), 0); vWho = vec4(aM.y, i3.w, float(bone), 0.0); vMore = vec4(i4.z, i4.w, i5.x, i5.y); gl_Position = uView * vec4(vP, 1.0);
}`;
const M = Object.fromEntries(Object.entries(MAT).map(([k, v]) => [k, `kind == ${v}`]));
export const MAN_F = `${HEAD}${NOISE}${DAY}${HANGA}
in vec3 vP; in vec3 vN; in vec3 vRaw; flat in vec4 vDye; flat in vec4 vWho; flat in vec4 vMore; uniform vec3 uEye; uniform vec4 uDeck; uniform float uFlat, uWeight; ${OUT}
vec3 faceAt(vec3 skin, vec3 p, float luck) { // in head-heights, the face towards -z: a few cut lines, as the print artists gave a small figure
  float x = abs(p.x), y = p.y, front = 1.0 - smoothstep(-0.03, 0.0, p.z); vec3 hair = vec3(0.11, 0.09, 0.12), c = skin * mix(0.93, 1.06, fract(luck * 3.1));
  c = mix(c, c * vec3(1.06, 0.80, 0.74), front * (1.0 - smoothstep(0.006, 0.026, length(vec2(x - 0.036, y - 0.900)))) * 0.45);
  float tip = 0.9235 + 0.06 * (x - 0.024), eye = length(vec2((x - 0.0245) / 0.0135, (y - tip) / 0.0052)) - 1.0; c = mix(c, vec3(0.98, 0.96, 0.91), front * mark(eye * 0.0052, 0.0004)); c = mix(c, vec3(0.07, 0.05, 0.07), front * mark(max(length(vec2(x - 0.0240, y - 0.9236)) - 0.0050, eye * 0.0052), 0.0004)); c = mix(c, hair, front * mark(max(abs(y - tip - 0.0050 + 14.0 * (x - 0.0245) * (x - 0.0245)) - 0.0013, abs(x - 0.0245) - 0.0150), 0.0004));
  c = mix(c, hair, front * mark(max(abs(y - 0.9395 + 6.0 * (x - 0.022) * (x - 0.022)) - 0.0019, abs(x - 0.0245) - 0.0160), 0.0005)); return mix(c, vec3(0.62, 0.26, 0.24), front * mark(max(abs(y - 0.8835 - 0.0010 * sin(luck * 60.0)) - 0.0018, x - 0.0125), 0.0005) * 0.85);
}
void main() {
  if (vP.y < 0.06 + 0.10 * noise(vP.xz * 1.7)) discard; // up to the neck in the sea
  if (vMore.w < 0.98 && hash(floor(gl_FragCoord.xy * 0.5)) > vMore.w) discard; if (uFlat > 0.5) { ${SHADOW} }
  vec3 n = normalize(vN), away = uEye - vP, toEye = normalize(away), r = vRaw, c = vDye.rgb * vMore.z; if (dot(n, toEye) < 0.0) n = -n;
  int kind = int(vWho.x + 0.5), bone = int(vWho.z + 0.5); float luck = vWho.y, l = dot(n, uSun) * (1.0 - uIn) + uIn * (n.y * 0.6 + 0.1), far = length(away), weight = uWeight, around = atan(r.x, r.z), near = 1.0 - smoothstep(14.0, 40.0, far), h = mix(0.5, noise(vec2(around * 3.0 + luck * 9.0, r.y * 0.16)), near);
  if (${M.face}) c = faceAt(c, vec3(r.x * 0.01, r.y * 0.01 + 0.82, -r.z * 0.01), luck);
  else if (${M.cloth}) { // folds, cut as short lines that follow the limb
    float f = noise(vec2(around * 2.0 + luck * 30.0, r.y * 0.12 + around * 1.2)), fold = 1.0 - smoothstep(0.0, 0.035, abs(f - 0.5)), where = smoothstep(0.40, 0.62, noise(vec2(around * 4.0, r.y * 0.09 + luck * 50.0))); c = mix(c, c * mix(vec3(0.62), uShade, 0.5), fold * where * 0.75 * near); }
  else if (${M.vest}) { float q = abs(fract(around * 2.4) - 0.5); c = mix(c, c * vec3(0.66, 0.64, 0.70), smoothstep(0.10, 0.03, q) * near * step(abs(n.y), 0.8)); }
  else if (${M.steel}) c = mix(c, vec3(1.0, 0.99, 0.94), smoothstep(0.90, 0.95, dot(reflect(-toEye, n), uSun)) * 0.7);
  c = mix(c, vec3(0.16, 0.15, 0.19), smoothstep(0.55, 0.70, noise(vec2(around * 1.5 + luck * 20.0, r.y * 0.09)) + vMore.x - 0.5) * vMore.x);
  c = mix(c, vec3(dot(c, vec3(0.33, 0.5, 0.17))) * vec3(0.82, 0.84, 0.92), vMore.y * 0.6); c = lit(hanga(c, l * ((${M.face}) ? 0.7 : 1.0) + ((${M.face}) ? 0.12 : 0.0), h), vP, n); oColour = vec4(haze(c, far), 1.0); oForm = vec4(n.xz * 0.5 + 0.5, weight, 1.0);
}`;

// ---- The key block: a dark blue-black line round every shape. A new sheet is laid over the last one from one side ----
export const INK_F = `${HEAD}${NOISE}
in vec2 vUv; out vec4 oColour; uniform sampler2D uColour, uForm, uDepth, uOld; uniform vec2 uPx; uniform float uUnit, uWipe, uDark;
float dist(vec2 uv) { float z = texture(uDepth, uv).r * 2.0 - 1.0; return 2.0 * 2.0 * 1200.0 / (1202.0 - z * 1198.0); }
void main() {
  vec2 s = vUv / uPx / uUnit, uv = vUv; vec3 c = texture(uColour, uv).rgb; vec4 f = texture(uForm, uv); float d = dist(uv), jump = 0.0, bend = 0.0, w = f.z; vec2 o = uPx * uUnit * mix(0.80, 0.50, smoothstep(6.0, 90.0, d));
  for (int i = 0; i < 4; i++) {
    vec2 k = i == 0 ? vec2(o.x, 0.0) : i == 1 ? vec2(-o.x, 0.0) : i == 2 ? vec2(0.0, o.y) : vec2(0.0, -o.y); vec4 g = texture(uForm, uv + k); float e = dist(uv + k);
    jump = max(jump, smoothstep(0.30, 0.9, (e - d) * 100.0 / d)); w = max(w, g.z * 0.9); bend = max(bend, length(g.xy - f.xy) * step(0.9, f.w) * step(0.9, g.w));
  }
  float line = clamp(max(jump * w * 1.2, smoothstep(0.28, 0.70, bend) * 0.55 * w), 0.0, 1.0) * (0.80 + 0.28 * noise(s * 0.07 + 3.0)) * mix(1.0, 0.55, smoothstep(120.0, 900.0, d));
  c = mix(c, c * vec3(0.12, 0.12, 0.20) + vec3(0.03, 0.035, 0.075), clamp(line, 0.0, 0.94)); float grey = dot(c, vec3(0.3, 0.55, 0.15)); c = mix(vec3(grey), c, 1.08);
  if (uWipe < 1.0) { float edge = uWipe * 1.5 - 0.25, at = uv.x * 0.86 + (1.0 - uv.y) * 0.14 + (noise(vec2(uv.y * 90.0, 2.0)) - 0.5) * 0.05 + (noise(uv * vec2(6.0, 200.0)) - 0.5) * 0.04; c = mix(texture(uOld, uv).rgb, c, smoothstep(edge + 0.10, edge - 0.10, at)); }
  oColour = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;
