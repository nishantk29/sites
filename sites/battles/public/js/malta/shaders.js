// The drawing programs. The scene is drawn twice over: first as plain solids (colour, and beside it which way each
// surface faces and how strongly to outline it), then the "wall" pass turns that into paint on old plaster.

export const HEAD = `#version 300 es
precision highp float;
precision highp sampler2D;
`;
export const NOISE = `
float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { return noise(p) * 0.55 + noise(p * 2.03 + 7.1) * 0.29 + noise(p * 4.1 + 3.7) * 0.16; }
`;
// Cut stone, close to: courses of blocks with a darker joint, some blocks more worn than others.
export const STONEWORK = `
vec3 ashlar(vec3 c, vec3 p, vec3 n) {
  float along = dot(p.xz, normalize(vec2(-n.z, n.x) + 1e-4)), row = p.y * 3.6, id = floor(row);
  float x = along * 1.9 + hash(vec2(id, 5.0)) * 7.0, one = hash(vec2(floor(x), id)), fine = 1.0 - smoothstep(0.10, 0.45, fwidth(row));
  vec2 f = abs(vec2(fract(x), fract(row)) - 0.5); float joint = max(smoothstep(0.445, 0.49, f.x), smoothstep(0.39, 0.47, f.y));
  c *= 1.0 + (one - 0.5) * 0.22 * fine;
  return mix(c, c * vec3(0.52, 0.42, 0.36), joint * 0.55 * fine * step(abs(n.y), 0.7) * (0.5 + noise(p.xz * 3.0 + p.y)));
}
`;
// Night turns the pigments towards blue-green; fires and guns light what is near them.
export const LIGHT = `
uniform float uNight;
uniform vec4 uFire[10]; uniform int uFires;
vec3 lit(vec3 c, vec3 p) {
  float l = dot(c, vec3(0.3, 0.55, 0.15));
  vec3 dark = mix(vec3(l), c, 0.35) * vec3(0.27, 0.40, 0.47) + vec3(0.02, 0.035, 0.05);
  vec3 o = mix(c, dark, uNight);
  for (int i = 0; i < uFires; i++) {
    vec3 d = p - vec3(uFire[i].x, 1.0, uFire[i].y);
    float k = uFire[i].z * exp(-dot(d, d) / (uFire[i].w * uFire[i].w));
    o += (c * vec3(1.15, 0.62, 0.25) + vec3(0.10, 0.03, 0.0)) * k * mix(0.05, 1.0, uNight);
  }
  return o;
}
`;

export const LAND_V = `${HEAD}
layout(location=0) in vec2 aAt;
uniform mat4 uView; uniform sampler2D uGround; uniform vec2 uEdge;
out vec3 vP;
void main() {
  float g = texture(uGround, (aAt + uEdge) / (2.0 * uEdge)).r;
  float y = g <= 0.0 ? 0.0 : 0.3 * min(1.0, g / 1.5) + g * 0.085;
  vec2 far = abs(aAt) - vec2(88.0, 84.0);
  y *= 1.0 - smoothstep(0.0, 12.0, max(far.x, far.y)); // the bare plaster past the edge is flat
  vP = vec3(aAt.x, y, aAt.y);
  gl_Position = uView * vec4(vP, 1.0);
}`;

export const LAND_F = `${HEAD}${NOISE}${LIGHT}
in vec3 vP;
uniform sampler2D uGround, uPaint, uNames; uniform vec2 uEdge, uPainted; uniform float uClock, uLetters;
layout(location=0) out vec4 oColour; layout(location=1) out vec4 oForm;
// The sea: smalt and green earth in long flat strokes, with short curved crests that drift slowly.
vec3 sea(vec2 p, float shore) {
  float deep = smoothstep(0.0, 13.0, shore);
  float broad = fbm(vec2(p.x * 0.05 + p.y * 0.03, p.y * 0.16));
  vec3 c = mix(vec3(0.47, 0.60, 0.56), vec3(0.24, 0.41, 0.49), deep * 0.75 + broad * 0.35);
  float streak = noise(vec2(p.x * 0.42 + p.y * 0.1, p.y * 2.3));
  c = mix(c, mix(vec3(0.17, 0.31, 0.39), vec3(0.58, 0.69, 0.64), streak), 0.34);
  float row = p.y * 1.25 + noise(vec2(p.x * 0.35, floor(p.y * 0.5))) * 0.9;
  float id = floor(row), along = p.x * 0.62 + hash(vec2(id, 3.0)) * 17.0 + uClock * (0.16 + 0.12 * hash(vec2(id, 9.0)));
  float cell = floor(along), f = fract(along) - 0.5;
  float here = step(0.42, hash(vec2(cell, id)));
  float curve = fract(row) - 0.42 - f * f * 1.4;
  float crest = here * smoothstep(0.11, 0.03, abs(curve)) * smoothstep(0.5, 0.25, abs(f));
  float under = here * smoothstep(0.13, 0.03, abs(curve - 0.17)) * smoothstep(0.42, 0.2, abs(f));
  c = mix(c, vec3(0.80, 0.84, 0.74), crest * 0.62);
  c = mix(c, vec3(0.12, 0.25, 0.33), under * 0.5);
  // Strokes that follow the shore, and the foam at its foot.
  if (shore > 4.2) return c;
  float ring = abs(fract(shore * 0.72 - uClock * 0.13 + noise(p * 0.7) * 0.5) - 0.5);
  c = mix(c, vec3(0.82, 0.86, 0.76), smoothstep(0.13, 0.03, ring) * smoothstep(4.2, 0.4, shore) * smoothstep(0.35, 0.6, noise(p * 1.3 + 4.0)) * 0.7);
  c = mix(c, vec3(0.90, 0.88, 0.76), smoothstep(0.42, 0.12, shore + noise(p * 2.1) * 0.2 + sin(uClock * 0.9 + p.x * 0.5 + p.y * 0.7) * 0.09));
  return c;
}

void main() {
  vec2 p = vP.xz;
  vec3 lie = texture(uGround, (p + uEdge) / (2.0 * uEdge)).rgb; // height, and how it slopes east and south
  float g = lie.x, wet = step(g, 0.0);
  vec2 uv = (p + uPainted) / (2.0 * uPainted), wide = fwidth(p);
  // How far past the edge of the finished work this is. Each part below is worked out only where it can be seen.
  // The land stops at the edge of the finished work; the sea runs on to the north and east until it is lost in haze. North of the
  // edge it is all sea: the heights stop there, and the last of them would go on for ever as a bar of land.
  if (p.y < -76.0 && p.y < -81.0 + (fbm(p * 0.16) - 0.5) * 9.0) { g = min(g, min(-0.5, (p.y + 78.0) * 0.6)); wet = 1.0; }
  vec2 q = abs(p) - vec2(86.0, 82.0);
  float edge = wet > 0.5 ? max(max(p.x - 190.0, -p.y - 170.0), max(-p.x - 86.0, p.y - 82.0)) : max(q.x, q.y);
  if (edge > -8.0 && edge < 8.0) edge += (fbm(p * 0.16) - 0.5) * 9.0 + (noise(vec2(p.x * 0.4, p.y * 2.6)) - 0.5) * 3.4;
  float bare = smoothstep(-0.7, 0.9, edge);
  vec2 slope = lie.yz;
  vec3 c = vec3(0.0);
  // Mipmapped pictures are read outside the branches, where the hardware can still tell how far away they are.
  vec3 land = texture(uPaint, uv).rgb;
  float name = texture(uNames, uv).r;
  if (bare < 1.0) {
  if (wet > 0.5) { c = sea(p, -g); c = mix(c, vec3(0.80, 0.80, 0.70), smoothstep(95.0, 185.0, max(p.x, -p.y)) * 0.9); }
  else {
  // Fine hatching with the tip of the brush, so the paint holds up close to.
  float shade = clamp((-slope.x * 0.75 + slope.y * 0.3) * 0.45, 0.0, 1.0);
  vec2 lean = p + (vec2(noise(p * 0.22), noise(p * 0.22 + 8.0)) - 0.5) * 5.0; // the strokes bend, as an arm does
  float hatch = smoothstep(0.52, 0.9, noise(vec2(dot(lean, vec2(0.8, -0.6)) * 5.6, dot(lean, vec2(0.6, 0.8)) * 1.3)));
  land = mix(land, land * vec3(0.62, 0.52, 0.46), hatch * (0.12 + 0.3 * shade));
  land *= 0.93 + 0.14 * noise(p * 5.0);
  // Close to, the brush gets smaller: short strokes, loose stones with a shadow under each, dry tufts on the green.
  float near = 1.0 - smoothstep(0.05, 0.13, wide.x + wide.y);
  if (near > 0.01) {
    float stroke = noise(vec2(dot(lean, vec2(0.9, -0.44)) * 13.0, dot(lean, vec2(0.44, 0.9)) * 3.1)), lump = noise(p * 2.3 + 17.0);
    land = mix(land, land * mix(vec3(0.74, 0.65, 0.56), vec3(1.13, 1.12, 1.07), smoothstep(0.25, 0.75, stroke)), near * 0.55);
    vec2 k = p * 1.7, cell = floor(k); float luck = hash(cell + 3.0); vec2 o = (fract(k) - 0.5 - (vec2(hash(cell), hash(cell + 9.0)) - 0.5) * 0.55) * vec2(1.0, 1.5);
    float size = 0.05 + 0.13 * hash(cell + 21.0), r = length(o) + (lump - 0.5) * 0.07;
    if (luck > 0.62) { land = mix(land, vec3(0.42, 0.30, 0.21), smoothstep(0.04, 0.0, length(o - vec2(0.05, 0.045)) - size) * 0.6 * near); land = mix(land, mix(vec3(0.72, 0.58, 0.41), vec3(0.95, 0.88, 0.72), smoothstep(0.08, -0.12, o.x + o.y)), smoothstep(0.03, 0.0, r - size) * near); }
    float green = smoothstep(0.02, 0.09, land.g - land.r * 0.93), tuft = smoothstep(0.62, 0.78, noise(vec2(p.x * 9.0 + p.y * 1.5, p.y * 2.2)));
    land = mix(land, vec3(0.33, 0.36, 0.20), tuft * (0.15 + green * 0.5) * near);
  }
  land = mix(land, vec3(0.36, 0.25, 0.18), smoothstep(0.55, 0.0, g) * 0.55); // the dark foot of the rocks
  c = land;
  }
  name *= uLetters * step(abs(p.x), uPainted.x) * step(abs(p.y), uPainted.y);
  c = mix(c, wet > 0.5 ? vec3(0.95, 0.91, 0.78) : vec3(0.30, 0.17, 0.12), name * (wet > 0.5 ? 0.85 : 0.78));

  c = lit(c, vP);
  }

  // Past the edge of the finished work: bare plaster with the red chalk underdrawing and the squaring lines.
  if (bare > 0.0) {
  vec3 plaster = vec3(0.885, 0.835, 0.725) * mix(0.95 + 0.08 * fbm(p * 0.35), 1.0, smoothstep(20.0, 30.0, edge));
  vec2 w = wide;
  vec2 sq = abs(fract(p / 20.0) - 0.5) * 20.0;
  float lines = max(smoothstep(0.10 + w.x, 0.05, 10.0 - sq.x), smoothstep(0.10 + w.y, 0.05, 10.0 - sq.y)) * 0.35;
  float coast = smoothstep(0.28, 0.08, abs(g + 0.1) / max(0.6, length(slope)) * 0.7);
  float hill = smoothstep(0.16, 0.03, abs(fract(g / 11.0) - 0.5) * 11.0 / max(0.5, length(slope)) * 0.6) * step(3.0, g) * 0.55;
  float chalk = max(max(lines, coast * 0.95), hill) * (0.45 + 0.7 * noise(p * 1.7)) * smoothstep(28.0, 6.0, edge);
  plaster = mix(plaster, vec3(0.62, 0.27, 0.18), clamp(chalk, 0.0, 0.85));
  c = mix(c, plaster * mix(1.0, 0.62, uNight * 0.6), bare);
  }
  oColour = vec4(c, 1.0 - bare);
  vec3 n = normalize(vec3(-slope.x * 0.12, 1.0, -slope.y * 0.12));
  oForm = vec4(n.xz * 0.5 + 0.5, wet > 0.5 || bare > 0.5 ? 0.0 : 0.25, 0.0);
}`;

export const SOLID_V = `${HEAD}${NOISE}
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aC; layout(location=3) in vec3 aM;
layout(location=4) in vec4 iAt; layout(location=5) in vec4 iHow; layout(location=6) in vec4 iA; layout(location=7) in vec4 iB;
uniform mat4 uView; uniform float uClock; uniform float uRuin[7]; uniform vec3 uHit[7]; uniform float uFlat;
out vec3 vP; out vec3 vN; out vec3 vC; out vec2 vInk; out vec4 vStone;
void main() {
  // iAt: place and turn. iHow: size, tilt (a fallen man), phase, stride or oar strength. iA.a: height scale, iB.a: extra.
  vec3 p = aP, n = aN;
  float move = aM.y, aux = aM.z;
  if (move > 9.5) {
    int id = int(move - 9.5); float r = uRuin[id], base = aux, h = p.y - base;
    vec3 hit = uHit[id]; vec2 off = p.xz - hit.xy; // works.js holds the same rule: keep the two alike
    float k = noise(p.xz * 0.9 + 11.0) * 0.55 + noise(p.xz * 2.7) * 0.4 + 0.75 * exp(-dot(off, off) / (hit.z * hit.z));
    p.y = base + h * (1.0 - r * smoothstep(0.25, 1.05, k + r * 0.3 - 0.12) * 0.9);
    p.xz += (vec2(noise(p.xz * 3.1), noise(p.zx * 3.3 + 5.0)) - 0.5) * r * 0.4 * step(0.1, h);
  } else if (move > 7.5) p.y += (sin(uClock * 6.0 + iHow.z) * 0.8 + 0.1) * aux * aux * iHow.w; // a gull's wing
  else if (move > 6.5) { float w = sin(uClock * 2.2 + aux * 9.0 + iHow.z); p.x += w * 0.02 * aux; p.y += 0.004 * w; }
  else if (move > 5.5) p.z += cos(iHow.z) * 0.42 * (p.y - 0.09) * iHow.w * aux; // a rower leans on his oar
  else if (move > 4.5) { float a = uClock * 0.5 + iHow.z; p.xy = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.xy; }
  else if (move > 3.5) { // sail: iB.a is how far it is set
    float row = floor(aux + 0.001), belly = (aux - row) * 2.0, set = iB.a;
    p.y += row / 3.0 * 0.34 * (1.0 - set) * step(0.5, row); p.x += belly * (0.15 + 0.02 * sin(uClock * 1.7 + iHow.z + p.z * 9.0)) * set + 0.004 * row;
  } else if (move > 1.5) { float a = aux * 5.0 - uClock * 2.6 + iHow.z; p.z += sin(a) * 0.12 * aux; p.x += sin(a) * 0.05 * aux * step(aM.x, 2.5) * step(1.5, aM.x); p.y -= aux * aux * 0.06; n.x += cos(a) * 0.5; }
  else if (move > 0.5) { // oars: reach forward out of the water, dip, pull back; shipped when the vessel lies still
    float a = iHow.z, pull = iHow.w; p.z += -cos(a) * 0.075 * aux * pull; p.y += (max(0.0, sin(a)) * 0.075 - 0.012) * aux * pull + 0.05 * aux * (1.0 - pull); p.x *= mix(0.62, 1.0, pull);
  }
  p.y *= iA.a;
  float t = iHow.y, ct = cos(t), st = sin(t);
  p.yz = vec2(ct * p.y - st * p.z, st * p.y + ct * p.z); n.yz = vec2(ct * n.y - st * n.z, st * n.y + ct * n.z);
  float c = cos(iAt.w), s = sin(iAt.w);
  p.xz = vec2(c * p.x - s * p.z, s * p.x + c * p.z); n.xz = vec2(c * n.x - s * n.z, s * n.x + c * n.z);
  vP = p * iHow.x + iAt.xyz; vN = n;
  // The cast shadow: the same shape pressed onto the ground, away from the light.
  if (uFlat > 0.5) { float foot = move > 9.5 ? aux : iAt.y, h = max(0.0, vP.y - foot); vP = vec3(vP.x + h * 0.72, foot + 0.09, vP.z - h * 0.36); }
  vC = aM.x < 0.5 || aM.x > 2.5 ? aC : aM.x < 1.5 ? iA.rgb : iB.rgb;
  vInk = vec2(iHow.x, move > 1.5 && move < 2.5 ? 0.4 : 1.0);
  vStone = vec4(step(2.5, aM.x), move > 6.5 && move < 7.5 ? 1.0 + aux : 0.0, move > 3.5 && move < 4.5 ? 1.0 : 0.0, 0.0);
  gl_Position = uView * vec4(vP, 1.0);
}`;

export const SOLID_F = `${HEAD}${NOISE}${LIGHT}${STONEWORK}
in vec3 vP; in vec3 vN; in vec3 vC; in vec2 vInk; in vec4 vStone;
uniform vec3 uEye; uniform float uFlat, uWeight, uClock;
layout(location=0) out vec4 oColour; layout(location=1) out vec4 oForm;
void main() {
  vec3 n = normalize(vN), toEye = normalize(uEye - vP);
  if (dot(n, toEye) < 0.0) n = -n;
  if (vStone.y > 0.5 && noise(vP.xz * 2.6 + vec2(0.0, uClock * 0.6)) < 0.18 + (vStone.y - 1.0) * 0.62) discard; // foam breaks up astern
  if (uFlat > 0.5) { oColour = vec4(vec3(0.24, 0.17, 0.14), (uFlat > 1.5 ? 0.30 : 0.42) * (1.0 - uNight * 0.6)); oForm = vec4(0.0); return; }
  float l = dot(n, normalize(vec3(-0.55, 0.70, 0.42)));
  // Three tones, laid side by side with hatching between them, the way fresco is modelled.
  float h = noise(vec2(dot(vP, vec3(1.0, 0.4, -0.6)) * 9.0, dot(vP, vec3(0.5, 1.0, 0.7)) * 1.6));
  float tone = l + (h - 0.5) * 0.42;
  if (vStone.z > 0.5) tone = max(tone, 0.30 + l * 0.2) + (h - 0.5) * 0.2; // sailcloth lets the light through
  vec3 c = vC;
  if (vStone.x > 0.5) c = ashlar(c, vP, n);
  c = mix(c, mix(c, vec3(1.0, 0.95, 0.82), 0.38), smoothstep(0.52, 0.72, tone));
  c = mix(c, c * vec3(0.66, 0.54, 0.50), smoothstep(0.24, 0.02, tone));
  c = mix(c, c * vec3(0.58, 0.50, 0.52), smoothstep(-0.18, -0.4, tone) * 0.8);
  c *= 0.94 + 0.12 * noise(vP.xz * 6.0 + vP.y * 3.0);
  c = mix(c, vec3(dot(c, vec3(0.33, 0.5, 0.17))) * vec3(1.06, 1.0, 0.9), 0.16); // lime dulls every pigment
  oColour = vec4(lit(c, vP), 1.0);
  oForm = vec4(n.xz * 0.5 + 0.5, uWeight * vInk.y, 1.0);
}`;

// Smoke, dust, spray and flame: clouds painted as solid curling shapes, thinning by breaking up, never see-through.
export const PUFF_V = `${HEAD}
layout(location=0) in vec2 aAt; layout(location=1) in vec4 iAt; layout(location=2) in vec4 iHow;
uniform mat4 uView; uniform vec3 uRight, uUp;
out vec2 vQ; out vec4 vHow; out vec3 vP;
void main() {
  vP = iAt.xyz + (uRight * aAt.x + uUp * aAt.y) * iAt.w;
  vQ = aAt; vHow = iHow;
  gl_Position = uView * vec4(vP, 1.0);
}`;
export const PUFF_F = `${HEAD}${NOISE}${LIGHT}
in vec2 vQ; in vec4 vHow; in vec3 vP; // vHow: age 0 to 1, seed, kind (0 smoke, 1 dust, 2 spray, 3 flame, 4 dark smoke), 
layout(location=0) out vec4 oColour; layout(location=1) out vec4 oForm;
void main() {
  float r = length(vQ), age = vHow.x, kind = vHow.z;
  vec2 q = vQ * 1.7 + vHow.y * 19.0;
  float lump = noise(q * 1.6) * 0.6 + noise(q * 3.4) * 0.4;
  bool fire = kind > 2.5 && kind < 3.5;
  // A flame is a tongue: broad at the foot, drawn up to a point, pale inside and red at the edge.
  if (fire) r = length(vec2(vQ.x * (1.4 + 2.6 * max(0.0, vQ.y + 0.25)) + (lump - 0.5) * 0.9, vQ.y * 0.82));
  float body = 1.0 - r * 1.12 + (lump - 0.5) * (fire ? 0.35 : 0.75);
  if (body < 0.16 + smoothstep(0.35, 1.0, age) * 0.75) discard;
  float up = dot(vQ, normalize(vec2(-0.6, 0.8))) + (lump - 0.5) * 1.5;
  vec3 hi = vec3(0.95, 0.92, 0.82), mid = vec3(0.78, 0.76, 0.69), lo = vec3(0.52, 0.52, 0.51);
  if (kind > 0.5) { hi = vec3(0.92, 0.85, 0.70); mid = vec3(0.79, 0.68, 0.52); lo = vec3(0.58, 0.46, 0.34); }
  if (kind > 1.5) { hi = vec3(0.95, 0.94, 0.86); mid = vec3(0.80, 0.85, 0.79); lo = vec3(0.50, 0.63, 0.64); }
  if (kind > 2.5) { hi = vec3(1.0, 0.86, 0.48); mid = vec3(0.90, 0.46, 0.18); lo = vec3(0.62, 0.20, 0.11); }
  if (kind > 3.5) { hi = vec3(0.60, 0.54, 0.47); mid = vec3(0.40, 0.35, 0.31); lo = vec3(0.24, 0.20, 0.19); }
  float curl = smoothstep(0.46, 0.5, fract(lump * 3.0 + r * 1.2)) * smoothstep(0.62, 0.52, fract(lump * 3.0 + r * 1.2));
  vec3 c = mix(lo, mid, smoothstep(-0.55, 0.0, up)); c = mix(c, hi, smoothstep(0.0, 0.5, up));
  c = mix(c, lo, curl * 0.35);
  if (fire) { float core = 1.0 - r + (lump - 0.5) * 0.4 - vQ.y * 0.25; c = mix(lo, mid, smoothstep(0.12, 0.3, core)); c = mix(c, hi, smoothstep(0.42, 0.66, core)); }
  oColour = vec4(kind > 2.5 && kind < 3.5 ? c : lit(c, vP), 1.0);
  oForm = vec4(0.5, 0.5, 0.35, 0.6);
}`;

export const WALL_V = `${HEAD}
layout(location=0) in vec2 aAt; out vec2 vUv;
void main() { vUv = aAt * 0.5 + 0.5; gl_Position = vec4(aAt, 0.0, 1.0); }`;

// The plaster never moves, so it is worked out once for each size of the picture and kept.
export const PLASTER_F = `${HEAD}${NOISE}
in vec2 vUv; out vec4 oOld; uniform vec2 uWall;
void main() {
  vec2 s = vUv * uWall; // the wall itself, in screen points
  float bloom = fbm(s * 0.008 + 2.0);
  float grain = (0.965 + 0.07 * noise(vec2(s.x * 0.03 + s.y * 0.02, s.y * 0.32))) * (0.95 + 0.10 * hash(floor(s * 1.3)));
  float crack = 1.0;
  for (int i = 0; i < 2; i++) {
    vec2 q = s * (i == 0 ? 0.0042 : 0.0075) + vec2(float(i) * 13.0, 5.0);
    q += (vec2(noise(q * 7.0), noise(q * 7.0 + 9.0)) - 0.5) * 0.13;
    vec2 cell = floor(q), fr = fract(q); float a = 9.0, b = 9.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 n = vec2(float(x), float(y)), h = vec2(hash(cell + n), hash(cell + n + 31.7));
      float r = length(n + h - fr); if (r < a) { b = a; a = r; } else b = min(b, r);
    }
    float keep = 0.75 * smoothstep(0.60, 0.80, noise(s * 0.006 + float(i) * 21.0));
    crack = min(crack, 1.0 - keep * smoothstep(0.0075, 0.0, b - a));
  }
  float loss = smoothstep(0.90, 0.915, noise(s * 0.045 + 71.0) * 0.76 + noise(s * 0.2) * 0.24);
  oOld = vec4(0.05 + 0.13 * smoothstep(0.45, 0.8, bloom), (grain - 0.85) / 0.25, crack, loss);
}`;

export const WALL_F = `${HEAD}${NOISE}
in vec2 vUv; out vec4 oColour;
uniform sampler2D uColour, uForm, uDepth, uPlaster; uniform vec2 uPx; uniform float uUnit, uNight, uHeat, uClock;
float dist(vec2 uv) { float z = texture(uDepth, uv).r * 2.0 - 1.0; return 2.0 * 2.0 * 1200.0 / (1202.0 - z * 1198.0); }
void main() {
  vec2 s = vUv / uPx / uUnit; // the wall itself, in screen points
  // The hand is not a ruler: everything wavers by about a point.
  vec2 waver = vec2(noise(s * 0.06) + noise(s * 0.21) * 0.6, noise(s * 0.06 + 40.0) + noise(s * 0.21 + 9.0) * 0.6) - 0.8;
  // The August air shakes over hot ground far off.
  if (uHeat > 0.01) waver.x += sin(s.y * 0.42 + uClock * 3.4 + sin(s.x * 0.05 + uClock) * 2.0) * uHeat * smoothstep(34.0, 90.0, dist(vUv));
  vec2 uv = vUv + waver * uPx * uUnit * 1.5;
  vec4 base = texture(uColour, uv);
  vec3 c = base.rgb;
  // Brown brush outlines where one shape stands in front of another.
  vec2 o = uPx * uUnit * 0.62;
  vec4 f = texture(uForm, uv);
  float d = dist(uv), jump = 0.0, bend = 0.0, w = f.z;
  for (int i = 0; i < 4; i++) {
    vec2 k = i == 0 ? vec2(o.x, 0.0) : i == 1 ? vec2(-o.x, 0.0) : i == 2 ? vec2(0.0, o.y) : vec2(0.0, -o.y);
    vec4 g = texture(uForm, uv + k); float e = dist(uv + k);
    jump = max(jump, smoothstep(0.35, 1.1, (e - d) * 90.0 / d)); w = max(w, g.z * 0.9);
    bend = max(bend, length(g.xy - f.xy) * step(0.9, f.w) * step(0.9, g.w));
  }
  float line = clamp(max(jump * w, smoothstep(0.28, 0.7, bend) * 0.42 * w), 0.0, 1.0);
  line *= (0.62 + 0.5 * noise(s * 0.09 + 3.0)) * mix(1.0, 0.45, smoothstep(70.0, 260.0, d)); // lighter lines far off
  c = mix(c, vec3(0.25, 0.14, 0.10) * mix(1.0, 0.5, uNight), clamp(line, 0.0, 0.85));

  // Old plaster: how much lime bloom, grain, crack and loss there is at this spot of the wall.
  vec4 old = texture(uPlaster, vUv);
  c = mix(c, vec3(0.90, 0.85, 0.74) * mix(1.0, 0.45, uNight), old.r);
  c *= 0.85 + 0.25 * old.g;
  c = mix(c * 0.55, c, old.b);
  c = mix(c, vec3(0.87, 0.81, 0.69) * mix(1.0, 0.5, uNight), old.a * 0.8);
  vec2 v = vUv - 0.5;
  c *= 1.0 - dot(v, v) * 0.30;
  oColour = vec4(c, 1.0);
}`;
