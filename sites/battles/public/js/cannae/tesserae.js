// The painting programs: a picture laid in small stones, the way the best Roman floors were (the Alexander Mosaic from Pompeii,
// about 100 BC). Every surface is cut into stones along its own courses: down a limb, round a helmet, in rows across the sky. A
// stone has one colour, taken where its middle is, and its neighbours are a little lighter, darker or warmer. The stones keep
// their size in the picture, so far things are laid in fewer of them. Sky, river and helmets are glass, which glints. The scene is
// laid down first (engine/studio.js); the last program grouts the ground, bends its courses round every figure and sets a dark
// row of stones along each outline.
import { HORSE, skeleton } from '../engine/bones.js';
import { HEAD, NOISE, OUT } from '../engine/brush.js';
import { MAT, SLOTS, TOOL } from './crew.js';
import { POSES } from './drill.js';
import { STUFF as S } from './stuff.js';

export { INK_V } from '../engine/brush.js';
const is = (...kinds) => `(${kinds.map((k) => `stuff == ${S[k]}`).join(' || ')})`;

const DAY = `
uniform vec3 uSun, uKey, uAmb, uZen, uMid, uHor, uFar; uniform float uClock, uClear, uDust;
const vec3 GOLD = vec3(1.0, 0.76, 0.34), CONTOUR = vec3(0.075, 0.045, 0.050), MORTAR = vec3(0.150, 0.110, 0.095);
vec3 skyAt(float h) { return mix(mix(uHor, uMid, smoothstep(0.0, 0.20, h)), uZen, smoothstep(0.12, 0.62, h)); }
vec3 haze(vec3 c, float far, float y) { float k = (1.0 - exp(-max(0.0, far - 6.0) / uClear)) * 0.90; k = max(k, uDust * smoothstep(5.0, 60.0, far) * exp(-max(y, 0.0) * 0.22)); return mix(c, uFar, k); }
// ---- Stones ----
uniform float uDot, uStone; // how much of the world one point of the screen covers at a distance of one, and how many points a stone is wide
struct Cut { vec2 off; float gap; vec3 own; };
// q: where this spot is in its courses, which run along y; s: how wide a stone is there.
Cut cutAt(vec2 q, float s, float seed) {
  vec2 g = q / s, jx = dFdx(g), jy = dFdy(g); g += (vec2(noise(g * 0.45 + seed), noise(g * 0.45 + seed + 19.0)) - 0.5) * 0.8; // no hand lays a straight row
  float row = floor(g.x); g.y = g.y * 0.86 + hash(vec2(row, seed)) * 3.0; vec2 id = vec2(row, floor(g.y)), f = fract(g) - 0.5; Cut c; c.own = vec3(hash(id + seed), hash(id + seed + 7.7), hash(id + seed + 31.3));
  float e = min(0.5 - abs(f.x), (0.5 - abs(f.y)) * 1.15) + (c.own.z - 0.5) * 0.035, a = clamp((length(jx) + length(jy)) * 0.55, 0.001, 0.5); c.gap = (1.0 - smoothstep(0.055 - a * 0.5, 0.055 + a, e)) * (1.0 - smoothstep(0.32, 0.62, a));
  vec2 d = vec2(-f.x, -f.y / 0.86); float det = jx.x * jy.y - jy.x * jx.y; c.off = abs(det) < 1e-7 ? vec2(0.0) : vec2(d.x * jy.y - d.y * jy.x, d.y * jx.x - d.x * jx.y) / det; float l = length(c.off), most = 1.1 / max(0.02, min(length(jx), length(jy))); if (l > min(most, 26.0)) c.off *= 0.0; return c;
}
#define MID(v, c) (v + dFdx(v) * c.off.x + dFdy(v) * c.off.y)
// Light falls on a stone in one of five tones; between two of them the setter mixes both.
vec3 laid(vec3 c, vec3 n, vec3 own, float shine, vec3 toEye) {
  float sun = clamp(dot(n, uSun) * 1.12 + 0.10, 0.0, 1.0), v = sun * 4.0 + (own.x - 0.5) * 0.85, t = clamp(floor(v + 0.5) / 4.0, 0.0, 1.0); c *= 0.86 + 0.28 * own.y; c = mix(c, c.gbr, (own.z - 0.5) * 0.10);
  vec3 dark = c * (uAmb * (0.80 + 0.35 * n.y)) + vec3(0.030, 0.016, 0.036), o = mix(dark, c * (uAmb * 0.55 + uKey), t); vec3 m = normalize(n + (own - 0.5) * 0.35); float g = pow(max(0.0, dot(reflect(-toEye, m), uSun)), 14.0); return o + uKey * vec3(1.0, 0.93, 0.74) * g * shine;
}
float mark(float d, float w) { float f = max(w, fwidth(d) * 0.75); return 1.0 - smoothstep(-f, f, d); }
`;

// ---- The sky and the plain are one sheet, laid in level rows ----
export const SKY_V = `${HEAD}
layout(location=0) in vec2 aAt; uniform vec3 uRayX, uRayY, uRayZ; out vec3 vRay;
void main() { vRay = uRayZ + uRayX * aAt.x + uRayY * aAt.y; gl_Position = vec4(aAt, 1.0, 1.0); }`;
export const SKY_F = `${HEAD}${NOISE}${DAY}
in vec3 vRay; uniform vec3 uEye; uniform vec4 uRiver; uniform vec4 uWorn[3]; uniform vec3 uDisc; uniform vec4 uRise; uniform float uCloud, uHill, uGreen, uCast; ${OUT}
float ridge(float turn, float k, float s) { return 0.020 + 0.030 * k + (0.040 + 0.035 * k) * noise(vec2(turn * (2.2 + 1.4 * k) + s, s)) + 0.016 * noise(vec2(turn * 8.0 + s, 2.0)); }
// The sheet meets itself due south. What is drawn from noise is eased there into what lies past the join, so no edge shows.
float past(float turn) { return turn - sign(turn) * 6.2831853; }
float joined(float turn) { return 0.5 * smoothstep(2.2, 3.1415926, abs(turn)); }
vec3 heavens(float turn, float up, vec3 own) {
  float over = past(turn), join = joined(turn);
  vec3 c = skyAt(max(up, 0.0) * 1.15); c *= 0.90 + 0.20 * own.y; c = mix(c, c.brg, (own.z - 0.5) * 0.08); c += vec3(0.10, 0.12, 0.12) * step(0.93, own.x);
  float s = acos(clamp(dot(vec3(sin(turn) * cos(up), sin(up), -cos(turn) * cos(up)), uDisc), -1.0, 1.0)), T0 = atan(uDisc.x, -uDisc.z), ray = abs(fract(atan(up - asin(uDisc.y), turn - T0) * 2.2282 + 0.25) - 0.5) * 2.0; c += uKey * vec3(0.75, 0.55, 0.28) * (0.42 * exp(-s * 2.6)); vec3 gold = mix(vec3(1.0, 0.74, 0.30), vec3(1.0, 0.90, 0.58), own.x);
  // Clouds in long banks, white on top and rose or grey beneath.
  vec2 q = vec2(turn * 2.6 + uCast * 5.3 + uClock * 0.004, up * 9.0 + uCast); float body = fbm(q + vec2(0.0, 3.0)) + 0.10 * noise(q * 5.0), under = fbm(q + vec2(0.05, 3.35)); if (join > 0.0) { vec2 o = q + vec2((over - turn) * 2.6, 0.0); body = mix(body, fbm(o + vec2(0.0, 3.0)) + 0.10 * noise(o * 5.0), join); under = mix(under, fbm(o + vec2(0.05, 3.35)), join); } float k = smoothstep(0.60 - 0.13 * uCloud, 0.66 - 0.13 * uCloud, body + (own.x - 0.5) * 0.05) * smoothstep(0.035, 0.12, up) * step(0.01, uCloud); vec3 white = mix(vec3(0.98, 0.93, 0.84), uKey, 0.35) * (0.88 + 0.16 * own.y), low = mix(uHor, uMid, 0.45) * (0.80 + 0.2 * own.y); c = mix(c, mix(white, low, smoothstep(0.46, 0.60, under)), k * 0.94); if (s < 0.036) c = mix(vec3(1.0, 0.90, 0.60), vec3(1.0, 0.98, 0.86), own.x); else if (s < 0.044) c = mix(c, vec3(0.86, 0.40, 0.16), 0.75); else if (s < 0.104 && ray < 0.50 * (1.0 - (s - 0.044) / 0.060)) c = gold;
  // Three ranges of hills, green and scrubby near by, blue and then violet behind, each with a dark row along its top.
  if (uHill > 0.0) for (int i = 2; i >= 0; i--) { float d = float(i) * 0.5, y = ridge(turn + d * 2.0 + uCast, d, 5.0 + d * 11.0) * uHill; if (join > 0.0) y = mix(y, ridge(over + d * 2.0 + uCast, d, 5.0 + d * 11.0) * uHill, join); if (up < y) { vec3 h = i == 0 ? mix(vec3(0.47, 0.50, 0.22), vec3(0.70, 0.58, 0.30), smoothstep(0.4, 0.62, noise(vec2(turn * 26.0, up * 60.0)))) : i == 1 ? vec3(0.30, 0.44, 0.44) : vec3(0.36, 0.38, 0.62); h = mix(h, h * 1.35 + 0.04, smoothstep(0.45, 0.75, noise(vec2(turn * 14.0 + up * 30.0, up * 22.0 + d * 7.0)))); if (i == 0) h = mix(h, vec3(0.17, 0.30, 0.15), step(0.60, noise(vec2(turn * 70.0, up * 110.0))) * 0.85); h = mix(h, h * 0.55, step(y - up, uDot * uStone * 1.5)); h *= 0.84 + 0.30 * own.y; c = mix(h * (0.62 + 0.52 * uKey), uFar, 0.10 + 0.17 * d + 0.55 * uDust); c = mix(c, uFar, smoothstep(y, 0.0, up) * (0.18 + 0.2 * d)); } }
  return c;
}
vec3 plain(vec2 at, float far, vec3 own, out float glass) {
  float close = 1.0 - smoothstep(20.0, 90.0, far); glass = 0.0;
  vec3 straw = vec3(0.90, 0.66, 0.27), earth = vec3(0.70, 0.43, 0.21), pale = vec3(0.97, 0.82, 0.50), green = vec3(0.42, 0.48, 0.17);
  // Stubble after the harvest: strips of it, rows in the strips, bare earth between, and grass where the scythe did not go.
  vec2 w = at + 3.0 * (vec2(noise(at * 0.05), noise(at * 0.05 + 9.0)) - 0.5); float strip = noise(vec2(w.x * 0.030 + 3.0, w.y * 0.13)), rows = sin(w.y * 4.2 + 1.5 * noise(at * 0.4)) * close, patch_ = noise(at * 0.10 + 5.0) * 0.65 + noise(at * 0.42) * 0.35;
  vec3 c = mix(straw, pale, smoothstep(0.42, 0.62, strip)); c = mix(c, earth, smoothstep(0.52, 0.70, patch_ + 0.10 * rows)); c = mix(c, c * vec3(0.80, 0.72, 0.62), step(0.45, rows + (own.x - 0.5)) * 0.6); c = mix(c, green * (0.8 + 0.5 * own.x), smoothstep(0.64 - 0.10 * uGreen, 0.70 - 0.08 * uGreen, noise(at * 0.23 + 21.0) * 0.8 + 0.2 * noise(at * 1.7)) * 0.85);
  // Where men have fought or marched the ground is trodden to dust, and some stones are gone.
  for (int i = 0; i < 3; i++) { vec4 u = uWorn[i]; if (u.w <= 0.0) continue; float k = smoothstep(u.z, u.z * 0.45, length(at - u.xy) * (0.80 + 0.4 * noise(at * 0.5))) * u.w; c = mix(c, vec3(0.74, 0.50, 0.29) * (0.78 + 0.34 * noise(at * 1.3)), k * 0.85); if (own.x < k * 0.018 * close) c = vec3(0.30, 0.21, 0.16); }
  c *= 0.84 + 0.30 * own.y; c = mix(c, c.grb, (own.z - 0.5) * 0.10);
  // The river: uRiver is a point on its bank's line (x), how the line leans (y), its width (z), and 1 where there is one (w).
  if (uRiver.w > 0.5) { float bank = uRiver.x + uRiver.y * at.y + 2.2 * sin(at.y * 0.05) + 0.8 * sin(at.y * 0.21 + 1.0), d = bank - at.x; if (d > 0.0 && d < uRiver.z) { float shore = min(d, uRiver.z - d), wave = sin((at.y + 0.6 * d) * 0.9 - uClock * 1.3 + 3.0 * noise(at * 0.22)) + 0.6 * sin(d * 1.9 + at.y * 0.35 + uClock * 0.7); glass = 1.0; c = mix(vec3(0.02, 0.30, 0.42), vec3(0.05, 0.50, 0.58), own.x); c = mix(c, vec3(0.02, 0.18, 0.34), smoothstep(0.2, 0.9, noise(at * 0.12 + uClock * 0.05))); c = mix(c, vec3(0.86, 0.94, 0.90), step(1.18, wave + 0.45 * own.y)); c = mix(c, vec3(0.62, 0.86, 0.80), smoothstep(0.55, 0.25, shore) * 0.9); } else if (d < 0.0 && d > -3.5) c = mix(c, vec3(0.55, 0.60, 0.22) * (0.7 + 0.6 * own.x), smoothstep(-3.5, -0.8, d) * step(0.35, noise(at * 0.9))); }
  return c;
}
void main() {
  // One course is one step of the eye up or down; each has as many stones as fit round the horizon there.
  vec3 d = normalize(vRay); float turn = atan(d.x, -d.z), up = asin(clamp(d.y, -1.0, 1.0)), s = uDot * uStone * 1.35, wander = smoothstep(0.02, 0.22, up), y = up / s + wander * (0.055 / s * sin(turn * 5.0 + uCast * 2.0 + 1.6 * sin(up * 7.0 + turn * 2.0)) + 0.06 / s * (mix(noise(vec2(turn * 3.4, up * 5.0)), noise(vec2(past(turn) * 3.4, up * 5.0)), joined(turn)) - 0.5)) + 0.7 * (noise(vec2(turn / s * 0.07, up / s * 0.2)) - 0.5), row = floor(y), around = max(6.0, floor(cos(up) / s)), x = turn * around * 0.92 + hash(vec2(row, 3.0)) * 7.0 + 0.5 * (noise(vec2(turn / s * 0.4, row)) - 0.5);
  vec2 id = vec2(floor(x), row), f = vec2(fract(x), fract(y)) - 0.5; vec3 own = vec3(hash(id), hash(id + 17.0), hash(id + 41.0)); vec2 jx = vec2(dFdx(turn) * around * 0.92, dFdx(y)), jy = vec2(dFdy(turn) * around * 0.92, dFdy(y)); if (abs(jx.x) > 3.0) jx = vec2(0.1, 0.0);
  float det = jx.x * jy.y - jy.x * jx.y; vec2 off = abs(det) < 1e-7 ? vec2(0.0) : vec2(-f.x * jy.y + f.y * jy.x, -f.y * jx.x + f.x * jx.y) / det; off = clamp(off, -15.0, 15.0); float a = clamp((length(jx) + length(jy)) * 0.55, 0.001, 0.5), e = min(0.5 - abs(f.x), 0.5 - abs(f.y)) + (own.z - 0.5) * 0.04, gap = 1.0 - smoothstep(0.05 - a * 0.5, 0.05 + a, e);
  vec3 r = normalize(vRay + dFdx(vRay) * off.x + dFdy(vRay) * off.y), c; float T = atan(r.x, -r.z), U = asin(clamp(r.y, -1.0, 1.0)), glint = 0.0;
  if (U >= 0.0004) { c = heavens(T, U, own); glint = 0.35; }
  else {
    // A low rise underfoot is the same ground, higher up, as far as its edge: uRise is where it stands, how wide and how high.
    float far = min(uEye.y / -r.y, 3000.0), glass, edge = 0.0; if (uRise.w > 0.0) { float near = (uEye.y - uRise.w) / -r.y, d_ = uRise.z - length(uEye.xz + r.xz * near - uRise.xy); if (d_ > 0.0) { far = near; edge = 1.0 - smoothstep(0.1, 0.9, d_); } } c = plain(uEye.xz + r.xz * far, far, own, glass); c = mix(c, vec3(0.34, 0.36, 0.13), edge * 0.8); c *= uAmb * 0.62 + uKey * (0.62 + 0.38 * uSun.y); if (glass > 0.5) glint = 1.0; c = haze(c, far, 0.0); c = mix(c, uFar, smoothstep(-0.03, -0.0004, r.y) * 0.65); }
  // Glass catches the light for a moment as the eye goes by.
  c += uKey * vec3(0.9, 0.85, 0.7) * glint * smoothstep(0.975, 1.0, sin(own.x * 400.0 + uClock * (0.4 + own.y) + dot(uEye, vec3(0.7, 0.3, 0.9)))) * step(0.55, own.z) * 0.55;
  oColour = vec4(c, 1.0); oForm = vec4(off / 32.0 + 0.5, gap, 0.0);
}`;

// ---- Trees, tents, shields on the ground, dust, far ranks: whatever does not breathe ----
export const PROP_V = `${HEAD}${NOISE}
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aC; layout(location=3) in float aS;
layout(location=4) in vec4 iAt; layout(location=5) in vec4 iHow; layout(location=6) in vec4 iTint;
uniform mat4 uView; uniform float uClock, uFlat, uDot, uStone; uniform vec3 uSun, uEye; uniform vec2 uWind; out vec3 vP; out vec3 vN; out vec3 vC; out vec3 vR; out vec3 vRN; flat out vec4 vS; flat out float vCut;
void main() {
  // iAt: place and size. iHow: heading, lean, roll, height. iTint: a colour, and one spare number (how old a puff of dust is).
  vec3 p = aP, n = aN; int stuff = int(aS + 0.5); float spare = iTint.a, own = fract(iAt.x * 0.137 + iAt.z * 0.071 + iHow.x); bool tinted = distance(aC, vec3(0.502)) < 0.01; vC = ${is('dust')} ? iTint.rgb : tinted ? iTint.rgb : aC; vR = aP * vec3(1.0, iHow.w, 1.0) * iAt.w; vRN = aN;
  if (${is('dust')}) { float r = aC.r; p += n * (0.24 * (noise(p.xy * 1.6 + p.z * 1.3 + own * 40.0) - 0.45) + 0.03 * sin(uClock * 0.8 + p.y * 4.0 + own * 20.0)); float less = smoothstep(r * 0.45, 0.55 + r * 0.45, spare); p = less > 0.85 ? vec3(0.0) : p - n * r * 0.6 * less; }
  if (${is('leaf', 'reed')}) p.xz += uWind * (0.05 + 0.04 * sin(uClock * 1.7 + own * 20.0 + p.y)) * p.y * p.y / max(iAt.w * 3.0, 3.0);
  if (${is('bird')}) { float b = sin(uClock * 6.0 + own * 30.0) * smoothstep(0.1, 0.8, sin(uClock * 0.5 + own * 9.0)); p.y += abs(p.x) * (0.10 + b * 0.42); n = normalize(vec3(-sign(p.x) * b * 0.5, 1.0, 0.0)); }
  if (${is('crowd')}) p.x += 0.05 * sin(uClock * 1.1 + own * 30.0 + floor(aP.x * 1.4)) * p.y;
  p.y *= iHow.w; vec3 q = p * iAt.w; float c = cos(iHow.z), s = sin(iHow.z); q.xy = mat2(c, s, -s, c) * q.xy; n.xy = mat2(c, s, -s, c) * n.xy; c = cos(iHow.y); s = sin(iHow.y); q.yz = mat2(c, s, -s, c) * q.yz; n.yz = mat2(c, s, -s, c) * n.yz; c = cos(iHow.x); s = sin(iHow.x); q.xz = mat2(c, s, -s, c) * q.xz; n.xz = mat2(c, s, -s, c) * n.xz;
  if (${is('cloth')}) { float a = aP.x * 3.0 - uClock * 5.0 + own * 9.0; q += n * 0.10 * sin(a) * smoothstep(0.0, 0.5, abs(aP.x)) * iAt.w; }
  vP = iAt.xyz + q; vN = n; vS = vec4(aS, iHow.z, spare, own); float far = distance(uEye, iAt.xyz); vCut = pow(1.35, floor(log(max(far, 0.6) * uDot * uStone * (${is('dust')} ? 1.15 : 1.0)) / 0.3001 + own));
  if (uFlat > 0.5) { vP.xz -= uSun.xz / max(uSun.y, 0.20) * max(vP.y, 0.0); vP.y = 0.03; }
  gl_Position = uView * vec4(vP, 1.0);
}`;
const SHADOW = 'oColour = vec4(0.115, 0.070, 0.105, 0.60); oForm = vec4(0.0); return;';
// The rows of a thing's stones: along its longest way, seen from the side it faces.
const FACES = `vec2 courses(vec3 r, vec3 n) { vec3 a = abs(n); return a.y > max(a.x, a.z) * 1.15 ? r.xz : a.x > a.z ? r.zy : r.xy; }`;
export const PROP_F = `${HEAD}${NOISE}${DAY}${FACES}
in vec3 vP; in vec3 vN; in vec3 vC; in vec3 vR; in vec3 vRN; flat in vec4 vS; flat in float vCut; uniform vec3 uEye; uniform float uFlat, uWeight; ${OUT}
void main() {
  int stuff = int(vS.x + 0.5); if (uFlat > 0.5) { if (${is('dust')} && hash(floor(gl_FragCoord.xy / 3.0)) > 0.55 - 0.5 * vS.z) discard; ${SHADOW} }
  if (${is('dust')} && vS.z > 0.98) discard; Cut k = cutAt(courses(vR, vRN).yx, vCut, floor(vS.w * 63.0)); vec3 P = MID(vP, k), N = MID(vN, k), r = MID(vR, k), c = vC; vec3 n = normalize(N), away = uEye - P, toEye = normalize(away); if (dot(n, toEye) < 0.0) n = -n; float far = length(away), shine = 0.0, id = fract(float(stuff) * 0.137 + vS.w + dot(vC, vec3(0.31, 0.17, 0.53)));
  if (${is('leaf')}) { c *= 0.66 + 0.75 * k.own.x; c = mix(c, vec3(0.62, 0.66, 0.24), step(0.80, k.own.y) * 0.7); c = mix(c, c * 0.45, step(0.80, k.own.z)); }
  else if (${is('bark', 'wood')}) c *= 0.74 + 0.5 * k.own.x;
  else if (${is('bronze', 'gold')}) { shine = 0.9; c = mix(c, c * vec3(0.55, 0.42, 0.34), step(0.6, noise(r.xy * 9.0) + 0.2 * k.own.x - 0.1)); }
  else if (${is('iron')}) shine = 0.6;
  else if (${is('canvas')}) { float a = abs(fract(vR.x * 0.55 + 0.5) - 0.5); c = mix(c, c * 0.62, step(a, 0.06)); c *= 0.86 + 0.24 * noise(r.zy * 0.8); }
  else if (${is('earth')}) { float a = noise(P.xz * 0.11) * 0.6 + noise(P.xz * 0.37 + 5.0) * 0.4; c = mix(c, vec3(0.40, 0.44, 0.20), smoothstep(0.46, 0.54, a) * 0.85); c = mix(c, vec3(0.80, 0.66, 0.36), step(0.72, a + 0.12 * k.own.y) * 0.8); }
  else if (${is('stone', 'wall')}) { c *= 0.76 + 0.40 * noise(r.xy * 1.6 + r.z); if (${is('wall')}) c = mix(c, c * 0.6, step(0.5, fract(r.y * 0.35)) * 0.35); }
  else if (${is('shield')}) { shine = 0.10; c *= 0.9 + 0.2 * k.own.y; }
  else if (${is('dust')}) { float curl = noise(r.xy * 1.9 + vS.w * 30.0) * 0.6 + noise(r.zy * 4.0 + vS.w * 9.0) * 0.4, thick = smoothstep(0.18, 0.70, dot(n, toEye)) * (1.05 - vS.z) * (0.45 + 0.9 * curl) * (0.25 + 0.75 * smoothstep(3.0, 13.0, far)); if (k.own.x > thick) discard; c *= 0.80 + 0.34 * k.own.y; }
  if (${is('dust')}) { c *= uAmb * 0.75 + uKey * (0.38 + 0.36 * floor(clamp(dot(n, uSun) + 0.5, 0.0, 1.0) * 3.0 + k.own.z) / 3.0); c = mix(c, MORTAR * 2.0, k.gap * 0.55); oColour = vec4(haze(c, far, P.y), 1.0); oForm = vec4(0.5, 0.5, 0.0, 0.25); return; }
  c = laid(c, n, k.own, shine, toEye); c = mix(c, mix(CONTOUR, c, 0.30), k.gap * 0.80); if (${is('earth', 'wall')}) far *= 0.12; // the citadel is far off and still has to be read
  oColour = vec4(haze(c, far, P.y), 1.0); oForm = vec4(k.gap, id, uWeight, 1.0);
}`;

// ---- The people and their horses ----
const T = TOOL, BONES = { poses: POSES.length, hold: [T.spear, T.signum, T.crescent, T.carnyx, T.staff], busy: [], drawn: 99, shield: true };
// How far from the bone a stone lies on each part, so that a course goes round it a whole number of times. 0: a flat thing.
const GIRTH = [11, 14, 6.6, 7, 7, 4.6, 4.6, 5.4, 5.4, 3.7, 3.7, 0, 0, 0, 0, 15];
export const manV = (mounted) => `${HEAD}${skeleton(BONES, mounted ? HORSE : null)}
uniform mat4 uView; uniform float uFlat, uDot, uStone; uniform vec3 uSun, uEye; uniform sampler2D uDye;
out vec3 vP; out vec3 vN; out vec3 vRaw; out vec3 vRN; flat out vec4 vDye; flat out vec3 vTrim; flat out vec4 vWho; flat out vec4 vMore; flat out float vCut;
void main() {
  int bone = int(aM.z + 0.5), look = int(i4.x + 0.5); vec3 p = aP, n = aN; stand(bone, p, n); vP = i0.xyz + p * i0.w; vN = n; vRaw = aP; vRN = aN;
  if (uFlat > 0.5) { vP.xz -= uSun.xz / max(uSun.y, 0.20) * max(vP.y - i0.y, 0.0); vP.y = i0.y + 0.03; }
  float far = distance(uEye, i0.xyz + vec3(0.0, 1.0, 0.0)), fine = int(aM.y + 0.5) == ${MAT.face} ? 0.50 : bone > 8 && bone < 12 ? 0.70 : bone == 2 ? 0.85 : 1.0; vCut = pow(1.35, floor(log(max(far, 0.6) * uDot * uStone * fine / i0.w) / 0.3001 + i3.w));
  vDye = texelFetch(uDye, ivec2(int(aM.x + 0.5), look), 0); vTrim = texelFetch(uDye, ivec2(${SLOTS.indexOf('trim')}, look), 0).rgb; vWho = vec4(aM.y, i3.w, float(bone), aM.x); vMore = vec4(i4.z, i4.w, i5.x, i5.y); gl_Position = uView * vec4(vP, 1.0);
}`;
const M = Object.fromEntries(Object.entries(MAT).map(([k, v]) => [k, `kind == ${v}`]));
export const MAN_F = `${HEAD}${NOISE}${DAY}${FACES}
in vec3 vP; in vec3 vN; in vec3 vRaw; in vec3 vRN; flat in vec4 vDye; flat in vec3 vTrim; flat in vec4 vWho; flat in vec4 vMore; flat in float vCut; uniform vec3 uEye; uniform float uFlat, uWeight; ${OUT}
const float GIRTH[16] = float[16](${GIRTH.map((v) => v.toFixed(1)).join()});
// In head-heights, the face towards -z. A mosaic face is built of a few strong stones: brow, eye, the shade beside the nose, lips.
vec3 faceAt(vec3 skin, vec3 p, vec3 q, float luck) {
  float x = abs(p.x), y = p.y, front = 1.0 - smoothstep(-0.036, -0.012, p.z); vec3 dark = vec3(0.075, 0.040, 0.038), c = skin; c = mix(c, c * vec3(1.06, 0.74, 0.62), front * smoothstep(0.026, 0.012, length(vec2(x - 0.037, y - 0.897))) * 0.7);
  c = mix(c, c * vec3(0.60, 0.44, 0.44), front * step(max(abs(x - 0.0150 - 0.12 * (0.935 - y)) - 0.0045, abs(y - 0.9130) - 0.0180), 0.0) * 0.75); c = mix(c, c * vec3(0.62, 0.46, 0.46), front * step(max(abs(y - 0.8720) - 0.0035, x - 0.013), 0.0) * 0.7); c = mix(c, min(vec3(1.0), c * 1.30 + 0.03), front * step(x, 0.0065) * step(0.896, y) * step(y, 0.955)); c = mix(c, c * vec3(0.70, 0.56, 0.58), smoothstep(0.044, 0.060, x) * 0.7);
  // From here on by where the spot itself is: a mosaic worker cut eyes and lips to shape.
  x = abs(q.x); y = q.y; front = step(q.z, -0.030); float lid = 0.9330 - 7.0 * (x - 0.0265) * (x - 0.0265), low = 0.9155 + 5.0 * (x - 0.0265) * (x - 0.0265), in_ = front * mark(max(max(y - lid, low - y), abs(x - 0.0265) - 0.0185), 0.0004), look = 0.0028 * sin(uClock * 0.5 + luck * 50.0) * sign(q.x);
  c = mix(c, vec3(0.96, 0.92, 0.82), in_); c = mix(c, mix(dark, vec3(0.30, 0.17, 0.09), step(0.5, luck)), in_ * mark(length(vec2(x - 0.0258 - look, y - 0.9252)) - 0.0078, 0.0004)); c = mix(c, dark, in_ * mark(length(vec2(x - 0.0258 - look, y - 0.9252)) - 0.0042, 0.0004)); c = mix(c, vec3(1.0), in_ * mark(length(vec2(q.x * sign(q.x) - 0.0282 - look, y - 0.9278)) - 0.0014, 0.0003));
  c = mix(c, dark, front * mark(max(abs(y - lid) - 0.0021, abs(x - 0.0270) - 0.0205), 0.0004)); c = mix(c, dark * 1.6, front * mark(max(abs(y - 0.9475 + 5.0 * (x - 0.024) * (x - 0.024)) - 0.0034, abs(x - 0.0265) - 0.0195), 0.0005)); c = mix(c, vec3(0.60, 0.17, 0.13), front * mark(max(abs(y - 0.8835 - 0.12 * x) - 0.0036 * (1.0 - x * 34.0), x - 0.0185), 0.0005)); c = mix(c, dark, front * mark(max(abs(y - 0.8842 - 0.12 * x) - 0.0009, x - 0.0190), 0.0004)); return c;
}
void main() {
  if (vMore.w < 0.98 && hash(floor(gl_FragCoord.xy * 0.5)) > vMore.w) discard; if (uFlat > 0.5) { ${SHADOW} }
  int kind = int(vWho.x + 0.5), bone = int(vWho.z + 0.5); float luck = vWho.y, R = bone < 16 ? GIRTH[bone] : 0.0; vec2 q = R > 0.0 ? vec2(atan(vRaw.x, vRaw.z) * R, vRaw.y) : bone == 20 || bone == 33 ? vec2(atan(vRaw.x, 74.0 - vRaw.y) * 17.0, vRaw.z) : bone > 22 && bone < 31 ? vec2(atan(vRaw.x, vRaw.z) * 4.0, vRaw.y) : courses(vRaw, vRN); if (R > 0.0 && abs(vRN.y) > 0.86) q = vRaw.xz;
  Cut k = cutAt(q, vCut, floor(luck * 47.0) + float(bone)); vec3 P = MID(vP, k), N = MID(vN, k), r = MID(vRaw, k), c = vDye.rgb * vMore.z; vec3 n = normalize(N), away = uEye - P, toEye = normalize(away); if (dot(n, toEye) < 0.0) n = -n; float far = length(away), shine = 0.0, bed = 0.85, around = atan(r.x, r.z), near = 1.0 - smoothstep(16.0, 44.0, far); int limb = bone > 2 && bone < 7 || bone > 12 && bone < 15 ? 3 + (bone + (bone > 12 ? 0 : 1)) % 2 : bone > 6 && bone < 11 ? 7 + bone % 2 : bone > 22 && bone < 31 ? 23 + (bone - 23) % 4 : bone > 19 && bone < 23 ? 20 : bone; float id = fract(float(limb) * 0.173 + vWho.w * 0.271 + luck * 7.3);
  if (${M.face}) { c = faceAt(c, vec3(r.x * 0.01, r.y * 0.01 + 0.82, -r.z * 0.01), vec3(vRaw.x * 0.01, vRaw.y * 0.01 + 0.82, -vRaw.z * 0.01), luck); bed = 0.42; }
  else if (${M.cloth}) { float f = noise(vec2(around * 2.4 + luck * 30.0, r.y * 0.09 + around * 0.9)); c = mix(c, c * vec3(0.52, 0.44, 0.54), smoothstep(0.52, 0.60, f) * 0.85 * near); c = mix(c, min(vec3(1.0), c * 1.22 + 0.03), smoothstep(0.38, 0.30, f) * 0.8 * near); }
  else if (${M.mail}) { shine = 0.35; c *= mix(1.0, 0.62 + 0.80 * step(0.5, fract(floor(q.x / vCut) * 0.5 + floor(q.y / vCut * 0.86) * 0.5)), 0.65); }
  else if (${M.bronze} || ${M.gold}) { shine = 0.95; float up = dot(n, vec3(0.0, 1.0, 0.0)); c = mix(c, vec3(1.0, 0.86, 0.50), smoothstep(0.10, 0.55, up) * 0.65); c = mix(c, c * vec3(0.46, 0.32, 0.28), smoothstep(0.05, -0.45, up + 0.25 * (k.own.x - 0.5))); }
  else if (${M.steel}) { shine = 0.9; c = mix(c * 1.12, c * 0.62, step(0.0, r.x) * 0.5); }
  else if (${M.check}) { vec2 g = vec2(around * 4.6, r.y * 0.34); float t = step(0.5, fract(g.x * 0.5)) + step(0.5, fract(g.y * 0.5)); c = t < 0.5 ? c : t < 1.5 ? mix(c, vTrim, 0.55) : vTrim; }
  else if (${M.board} || ${M.round}) { // painted boards: a border, and wings or rays on the field
    bool disc_ = ${M.round}; vec2 u = disc_ ? r.xy / 26.0 : r.xy / vec2(18.5, 36.0); float d = length(u), e = disc_ ? d : length(vec2(u.x, sign(u.y) * pow(abs(u.y), 1.12))), a = atan(u.x, u.y); shine = 0.10; if (luck > 0.5 || disc_) { float w = abs(fract(a / 6.2831853 * (disc_ ? 8.0 : 6.0) + 0.5) - 0.5); c = mix(c, vTrim, step(w * d, 0.085 * (1.0 - d) + 0.012) * step(0.24, d) * step(d, 0.80)); } else { vec2 v = vec2(abs(u.x), abs(u.y)); float wing = abs(length(v - vec2(0.62, 0.34)) - 0.34); c = mix(c, vTrim, step(wing, 0.055) * step(v.x, 0.66)); wing = abs(length(v - vec2(0.70, 0.36)) - 0.62); c = mix(c, vTrim, step(wing, 0.040) * step(v.x, 0.50) * step(0.2, v.y)); }
    c = mix(c, vTrim, step(0.845, e) * step(e, 0.935)); }
  else if (${M.feather}) c *= 0.75 + 0.5 * step(0.5, fract(r.y * 0.13 + abs(r.x) * 0.1));
  else if (${M.pelt}) { c *= 0.66 + 0.66 * k.own.x; c = mix(c, c * 0.45, smoothstep(0.55, 0.70, noise(vec2(around * 3.0, r.y * 0.16)))); }
  else if (${M.hair}) c *= 0.70 + 0.60 * noise(vec2(around * 7.0 + luck * 9.0, r.y * 0.22 + r.z * 0.1));
  else if (${M.hide}) { c *= 0.90 + 0.20 * noise(r.zy * 0.09 + luck * 20.0); shine = 0.12; }
  else if (${M.wood}) c *= 0.80 + 0.35 * k.own.x;
  else if (${M.skin}) { bed = 0.50; if (bone == 1 && r.z <= 0.0) { float x = abs(r.x), y = r.y, w = vCut * 0.55, d = min(max(x - w, abs(y - 15.0) - 13.0), max(abs(x - 7.6 - 0.05 * (y - 24.0) * (y - 24.0) * 0.6) - w, abs(y - 23.0) - 5.5)); c = mix(c, c * vec3(0.84, 0.74, 0.72), step(d, 0.0)); c = mix(c, min(vec3(1.0), c * 1.10 + 0.02), step(length(vec2(x - 5.0, (y - 27.0) * 1.2)) - 3.0, 0.0)); }
    else if (bone == 1) { // the muscles of a bare chest, set in darker rows
    float x = abs(r.x), y = r.y, w = vCut * 0.55; float d = min(max(abs(y - 21.0 - 0.045 * (x - 6.5) * (x - 6.5)) - w, abs(x - 6.6) - 5.6), max(x - w, abs(y - 16.5) - 8.5)); for (int i = 0; i < 2; i++) d = min(d, max(abs(y - 16.0 + 4.2 * float(i)) - w * 0.8, x - 5.4)); d = min(d, max(abs(x - 7.4 - 0.02 * (y - 12.0) * (y - 12.0)) - w * 0.8, abs(y - 12.0) - 7.0)); d = min(d, max(abs(y - 30.6 - 0.10 * x) - w * 0.8, abs(x - 5.8) - 4.6)); c = mix(c, c * vec3(0.80, 0.68, 0.66), step(d, 0.0)); c = mix(c, min(vec3(1.0), c * 1.12 + 0.02), step(length(vec2(x - 6.0, (y - 25.4) * 1.3)) - 3.4, 0.0)); } }
  c = mix(c, vec3(0.62, 0.42, 0.26), smoothstep(0.50, 0.75, noise(vec2(around * 1.5 + luck * 20.0, r.y * 0.09)) + vMore.x - 0.5) * vMore.x); c = mix(c, vec3(dot(c, vec3(0.33, 0.5, 0.17))) * vec3(0.92, 0.88, 0.86), vMore.y * 0.75);
  c = laid(c, n, k.own, shine * (1.0 - vMore.y), toEye); c = mix(c, mix(CONTOUR, c, 0.28), k.gap * bed); oColour = vec4(haze(c, far, P.y), 1.0); oForm = vec4(k.gap, id, uWeight, 1.0);
}`;

// ---- The last hand ----
export const INK_F = `${HEAD}${NOISE}
in vec2 vUv; out vec4 oColour; uniform sampler2D uColour, uForm, uDepth, uOld; uniform vec2 uPx; uniform float uUnit, uWipe, uDot, uStone, uTall;
const vec3 CONTOUR = vec3(0.075, 0.045, 0.050), MORTAR = vec3(0.225, 0.165, 0.135);
float dist(vec2 uv) { float z = texture(uDepth, uv).r * 2.0 - 1.0; return 2.0 * 2.0 * 1200.0 / (1202.0 - z * 1198.0); }
float solid(vec2 uv, float lod) { return textureLod(uForm, uv, lod).a; }
void main() {
  vec2 uv = vUv; vec4 f = texture(uForm, uv); vec3 c; float stone = uStone * 1.35 * uUnit; // one stone of the ground, in dots
  if (f.a < 0.5) {
    // The ground is laid in level rows, but round every figure two rows follow its outline, as the old masters set them.
    vec2 mid = uv + (f.xy - 0.5) * 32.0 * uPx, h = uPx * stone * 1.1; float gap = f.z, lod = log2(stone * 2.2), a = solid(uv + vec2(h.x, 0.0), lod), b = solid(uv - vec2(h.x, 0.0), lod), c0 = solid(uv + vec2(0.0, h.y), lod), d0 = solid(uv - vec2(0.0, h.y), lod), k = (a + b + c0 + d0) * 0.17 + solid(uv, lod) * 0.32;
    vec2 g = vec2(a - b, c0 - d0); float steep = length(g), d = (0.5 - k) / max(steep, 0.02) * 2.2;
    if (steep > 0.30 && d < 2.0) { // along a few fixed directions, so that a row stays straight until the outline turns
      float turn = floor(atan(g.y, g.x) / 0.3927 + 0.5) * 0.3927; vec2 n = vec2(cos(turn), sin(turn)), l = vec2(-n.y, n.x), p = uv / uPx; d = max(d, 0.0); float row = floor(d), along = dot(p, l) / stone * 0.86 + row * 0.5; vec2 e = vec2(fract(along), fract(d)) - 0.5; mid = (p - l * e.x * stone / 0.86 + n * e.y * stone) * uPx; gap = 1.0 - smoothstep(0.03, 0.14, min(0.5 - abs(e.x), 0.5 - abs(e.y)));
    }
    vec4 there = texture(uForm, mid); c = there.a < 0.5 ? texture(uColour, mid).rgb : texture(uColour, uv).rgb; c = mix(c, mix(MORTAR, c, 0.36), gap * 0.78);
  } else {
    c = texture(uColour, uv).rgb; float d = dist(uv), line = 0.0; vec2 o = uPx * uUnit * mix(1.9, 0.75, smoothstep(4.0, 46.0, d));
    // Dust (0.25 in the form) is loose stones in the air: nothing is outlined against it.
    for (int i = 0; i < 6; i++) { float a = float(i) * 1.0472 + 0.3; vec2 at = uv + vec2(cos(a), sin(a)) * o; vec4 g = texture(uForm, at); if (g.a < 0.5) { if (abs(g.a - 0.25) > 0.12) line = max(line, 0.95); continue; } float e = dist(at), j = (e - d) / d; line = max(line, smoothstep(0.012, 0.05, j)); if (abs(g.g - f.g) > 0.006 && j > -0.012) line = max(line, 0.62); }
    line *= f.b * mix(1.0, 0.55, smoothstep(30.0, 200.0, d)); c = mix(c, CONTOUR + c * 0.10, line * (1.0 - 0.25 * f.r));
  }
  // One picture gives way to the next as a floor is relaid: its stones are lifted, and the bed shows until the new ones are set.
  if (uWipe < 1.0) { vec2 g = uv / uPx / uUnit / 13.0; g.x += 0.5 * mod(floor(g.y), 2.0); vec2 id = floor(g), at = (id + 0.5) * 13.0 * uUnit * uPx; float w = fbm(at * vec2(4.0, 3.5) + 3.0) * 0.72 + 0.28 * hash(id), e = uWipe * 1.42 - 0.20; vec3 bed = MORTAR * (0.72 + 0.5 * noise(uv * 90.0)); c = w > e + 0.17 ? texture(uOld, uv).rgb : w > e ? bed : c; }
  oColour = vec4(clamp(c / (1.0 + max(0.0, max(c.r, max(c.g, c.b)) - 1.0)), 0.0, 1.0), 1.0);
}`;
