// The skeleton of the battles seen from among the men. A figure is a handful of drawn poses (each battle's moves.js); this
// program finds where every joint is between two of them, bends knees and elbows to reach, and carries each part of the carved
// body (engine/anatomy.js) along with its own bone. A man on foot, a beast and the man on its back share it. Body axes: x to the
// figure's left hand, y up, z the way it faces; a man is 100 tall.
export const FIGURE = 28; // numbers for each figure, in the order of the attributes i0 to i6 below
// Which bone a part hangs on. L and R are the figure's own left and right. Limbs run down their bone: y is how far along it is.
export const BONE = { hip: 0, chest: 1, head: 2, thighL: 3, thighR: 4, shinL: 5, shinR: 6, armL: 7, armR: 8, foreL: 9, foreR: 10, tool: 11, bow: 12, footL: 13, footR: 14, skirt: 15, string: 16, arrow: 17,
  body: 20, neck: 21, poll: 22, legA: 23, legB: 24, legC: 25, legD: 26, lowA: 27, lowB: 28, lowC: 29, lowD: 30, tail: 31, rein: 32, trapper: 33, trunk: 40, ear: 41, drape: 42 };
// Where the neck leaves a horse's body and where its head joins the neck, for anatomy.js to carve from; and where a rider's feet are.
export const HORSE = { neck: [0, 85, 36], poll: [0, 37.5, 27.5], hip: 62, front: 33, hind: -40, wide: 9.8, seat: 95, sits: 'hipY = 95.0; fL = vec3(20, 50, 15);' };
const LONGBOW = { tip: 50, set: 6, bend: 9 }; // half its length, how far its tips stand back, and how much further when it is drawn
export const vec = (v) => `vec3(${v.map((q) => q.toFixed(2)).join()})`;

const any = (what, list) => (list.length ? list.map((n) => `${what} == ${n}.0`).join(' || ') : 'false');
/**
 * The program text. `poses`: how many poses there are. `hold`: the tools a man may take in both hands. `busy`: the ones he works
 * with while his bow waits in the left. `drawn`: the number that means a bow with an arrow on it. `shield`: his left hand holds a
 * shield instead, which stands upright, turns outwards as he takes it to his side (or rides) and lies flat over a raised arm. `mount`: what he rides, or
 * nothing: { sits, glsl }, where he sits and has his left foot, and the functions rock() for the whole animal and beast() for its
 * parts; and, if it has them, `along`, which moves a rider forward or back, and `fallen`, how far the beast shifts as it goes over.
 */
export const skeleton = ({ poses, hold, busy, drawn, bow = LONGBOW, shield = false }, mount = null) => `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN;
layout(location=2) in vec4 aM;  // dye, what it is made of, which bone, and one spare number
layout(location=3) in vec4 i0;  // place, size
layout(location=4) in vec4 i1;  // heading, fall, roll (rearing for a horse), sunk
layout(location=5) in vec4 i2;  // pose, next pose, how far between, resting pose
layout(location=6) in vec4 i3;  // how much the action shows, stride, how hard it steps, seed
layout(location=7) in vec4 i4;  // look, tool, mud, faded
layout(location=8) in vec4 i5;  // light, shown, head turn, gallop
layout(location=9) in vec4 i6;  // horse's neck, rider up, drop, struck by arrows
uniform vec4 uPose[${poses * 5}]; uniform float uClock;
const float PI = 3.14159265;
vec3 fL, fR, hL, hR, w; float lean, nod, twist, hipY;
mat3 rx(float a) { float c = cos(a), s = sin(a); return mat3(1,0,0, 0,c,s, 0,-s,c); }
mat3 ry(float a) { float c = cos(a), s = sin(a); return mat3(c,0,-s, 0,1,0, s,0,c); }
mat3 rz(float a) { float c = cos(a), s = sin(a); return mat3(c,s,0, -s,c,0, 0,0,1); }
// Two bones of lengths l1 and l2 from a to b: the joint between them, which gives way towards the pole. b is drawn in if it is out of reach.
vec3 joint(vec3 a, inout vec3 b, float l1, float l2, vec3 pole) {
  vec3 d = b - a; float L = max(length(d), 0.01), m = (l1 + l2) * 0.985; if (L > m) { b = a + d * m / L; d = b - a; L = m; }
  float x = (L * L + l1 * l1 - l2 * l2) / (2.0 * L); vec3 u = d / L; pole = normalize(pole - u * dot(pole, u) + 1e-4);
  return a + u * x + pole * sqrt(max(0.0, l1 * l1 - x * x));
}
// A bone from a to b: y runs along it, z towards the pole.
mat3 along(vec3 a, vec3 b, vec3 pole) { vec3 y = normalize(b - a), z = normalize(pole - y * dot(pole, y) + 1e-4); return mat3(cross(y, z), y, z); }
vec4 posed(int k) { int a = int(i2.x) * 5 + k, b = int(i2.y) * 5 + k, c = int(i2.w) * 5 + k; return mix(uPose[c], mix(uPose[a], uPose[b], i2.z), i3.x); }
void pose() {
  vec4 a = posed(0), b = posed(1), c = posed(2), d = posed(3), e = posed(4); lean = a.w; nod = c.w; twist = d.w; hipY = 47.0 - b.w - i6.z;
  w = e.xyz; fL = a.xyz; fR = b.xyz; hL = c.xyz; hR = d.xyz;
${mount ? `  ${mount.sits} fR = fL * vec3(-1, 1, 1); hL.y += hipY - 47.0; hR.y += hipY - 47.0; vec3 o = vec3(0, hipY, 0);` : `
  float st = i3.z, ph = i3.y * 2.0 * PI; vec3 o = vec3(0, 47, 0);
  for (int s = 0; s < 2; s++) { float q = ph + (s == 0 ? 0.0 : PI); vec3 f = vec3(s == 0 ? 7.0 : -7.0, (8.0 + 12.0 * i1.w) * max(0.0, -sin(q)), 17.0 * cos(q)); if (s == 0) fL = mix(fL, f, st); else fR = mix(fR, f, st); }
  hL.z -= 9.0 * cos(ph) * st; hR.z += 4.0 * cos(ph) * st; hipY -= st * (2.0 + 2.4 * cos(2.0 * ph)); twist += 0.12 * st * cos(ph);`}
  hL = vec3(0, hipY, 0) + rx(lean) * (hL - o); hR = vec3(0, hipY, 0) + rx(lean) * (hR - o); w = normalize(rx(lean) * w);
  // Both hands on the shaft, when the left one is meant to be on it.
  if (${any('i4.y', hold)}) { vec3 q = hR + w * clamp(dot(hL - hR, w), -30.0, 40.0); hL = mix(hL, q, 1.0 - smoothstep(9.0, 20.0, distance(q, hL))); }
}
vec3 socket(int s) { return vec3(s == 0 ? 7.0 : -7.0, hipY, 0); }
mat3 trunk() { return rx(lean) * ry(twist); }
vec3 shoulder(int s) { return vec3(0, hipY, 0) + trunk() * vec3(s == 0 ? 14.0 : -14.0, 30, 0); }
vec3 kneePole(int s) { return vec3(s == 0 ? 0.25 : -0.25, 0, 1); }
vec3 elbowPole(int s) { return vec3(s == 0 ? 0.3 : -0.3, -1, -0.3); }
// Turns a place and a facing on the still carving into where they are on the moving man.
void man(int j, float aux, inout vec3 p, inout vec3 n) {
  vec3 o = vec3(0, hipY, 0); mat3 m = mat3(1.0);
  if (j == ${BONE.chest}) m = trunk();
  else if (j == ${BONE.head}) { o += trunk() * vec3(0, 35, 0); m = rx(lean * 0.55 + nod) * ry(twist * 0.4 + i5.z); }
  else if (j >= 3 && j <= 6 || j == ${BONE.footL} || j == ${BONE.footR}) {
    int s = j == ${BONE.footL} ? 0 : j == ${BONE.footR} ? 1 : (j - 3) % 2; vec3 a = socket(s), f = (s == 0 ? fL : fR) + vec3(0, 5, 0), k = joint(a, f, 23.0, 21.0, kneePole(s));
    if (j < 5) { o = a; m = along(a, k, kneePole(s)); } else if (j < 7) { o = k; m = along(k, f, kneePole(s)); }
    else { vec3 d = normalize(k - f); o = f; m = ry(s == 0 ? 0.16 : -0.16) * rx(clamp(atan(d.z, max(d.y, 0.15)) * 0.7, -0.3, 1.3) * step(0.05, abs(d.z))); }
  }
  else if (j >= 7 && j <= 10) {
    int s = (j - 7) % 2; vec3 a = shoulder(s), h = s == 0 ? hL : hR, e = joint(a, h, 21.0, 21.0, elbowPole(s));
    if (j < 9) { o = a; m = along(a, e, elbowPole(s)); } else { o = e; m = along(e, h, elbowPole(s)); }
  }
  else if (j == ${BONE.tool}) { o = hR; vec3 x = normalize(cross(w, vec3(0.001, 0.3, 1))); m = mat3(x, w, cross(x, w)); }
  else if (j == ${BONE.bow} || j == ${BONE.string} || j == ${BONE.arrow}) {
    // The bow stands in the left hand; drawn, its tips come back and its string and arrow run to the right hand.
    float drawn = i4.y == ${drawn}.0 ? 1.0 : 0.0; bool busy = ${any('i4.y', busy)};
${shield ? `    float up = smoothstep(39.0, 59.0, hL.y - hipY); vec3 y = normalize(vec3(0.0, 1.05 - up, 0.05 - up)), aim = normalize(vec3(${mount ? '1.5' : 'clamp((hL.x - 6.0) * 0.055, -0.5, 1.4)'} * (1.0 - up), up, 1.0 - 0.5 * up)),` : `    vec3 y = normalize(busy ? vec3(0.2, 0.95, 0.3) : w), aim = drawn > 0.5 ? normalize(hL - hR + 1e-3) : vec3(0, 0, 1),`} x = normalize(cross(y, aim)); aim = cross(x, y); m = mat3(x, y, aim); o = hL${shield && mount ? ' + vec3(9.0, 2.0, -3.0) * (1.0 - up)' : ''};
    float pull = drawn * clamp(distance(hL, hR) / 48.0, 0.0, 1.0);
    if (j == ${BONE.bow}) { p.z -= pull * ${bow.bend.toFixed(1)} * p.y * p.y / ${(bow.tip * bow.tip).toFixed(1)}; p.y *= 1.0 - 0.07 * pull; }
    if (j == ${BONE.string}) { vec3 tip = o + m * vec3(0, sign(aux) * ${bow.tip.toFixed(1)} * (1.0 - 0.07 * pull), ${(-bow.set).toFixed(1)} - pull * ${bow.bend.toFixed(1)}), nock = drawn > 0.5 ? hR : o + m * vec3(0, 0, ${(-bow.set).toFixed(1)}); o = mix(tip, nock, abs(aux) - 1.0); p.y = 0.0; }
    if (j == ${BONE.arrow}) { o = hR; m = along(hR, hL + vec3(0, 1.5, 0), vec3(0, 1, 0)); p *= drawn; }
  }
  else if (j == ${BONE.skirt}) { // cloth from the belt down goes with whichever leg is out in front, or behind, so no knee comes through
    vec3 f0 = fL + vec3(0, 5, 0), f1 = fR + vec3(0, 5, 0), k0 = joint(socket(0), f0, 23.0, 21.0, kneePole(0)) - socket(0), k1 = joint(socket(1), f1, 23.0, 21.0, kneePole(1)) - socket(1);
    float a = atan(k0.z, -k0.y), b = atan(k1.z, -k1.y), h = mix(b, a, smoothstep(-7.0, 7.0, p.x)); h = p.z > 0.0 ? max(h, -0.05) : min(h, 0.05); h *= min(1.0, aux * 2.2) * 0.94;
    m = rx(-h); p.z += sin(uClock * 1.7 + i3.w * 9.0 + p.x * 0.2) * 0.7 * aux; if (hipY < 30.0) { p.y *= 0.8; }
  }
  p = o + m * p; n = m * n;
${mount ? '' : `  if (j == ${BONE.skirt}) p.y = max(p.y, 1.0);`}
}
${mount ? mount.glsl : ''}
// Place and facing in the world.
void stand(int j, inout vec3 p, inout vec3 n) {
  pose();
${mount ? `  if (j < 20) { man(j, aM.w, p, n); ${mount.along ?? ''} rock(p, n); } else beast(j, aM.w, p, n);
  mat3 m = rz(i1.y); p = m * p + ${vec(mount.fallen ?? [38, 14, 0])} * vec3(-sin(i1.y), abs(sin(i1.y)), 0.0); n = m * n;` : `
  man(j, aM.w, p, n);
  mat3 m = rx(i1.y); p = m * p + vec3(0, 9.0 * abs(sin(i1.y)), -46.0 * sin(i1.y)); n = m * n; m = rz(i1.z); p = m * p; n = m * n;`}
  p.y -= i1.w * 9.0;
  float c = cos(i1.x), s = sin(i1.x); mat3 turn = mat3(-c, 0, -s, 0, 1, 0, s, 0, -c); n = turn * n; p = turn * p;
}
`;

// ---- The horse ----
HORSE.glsl = `
// The whole horse, tipped back about its hind quarters when it rears and rocking when it gallops.
void rock(inout vec3 p, inout vec3 n) { float r = i1.z, g = i5.w, ph = i3.y * 2.0 * PI; vec3 o = vec3(0, 14, -40); mat3 m = rx(-r - g * 0.07 * cos(ph)); p.y += g * 3.5 * sin(ph + 1.0) - i6.z; p = m * (p - o) + o; n = m * n; }
void beast(int j, float aux, inout vec3 p, inout vec3 n) {
  float g = i5.w, st = i3.z, ph = i3.y * 2.0 * PI; vec3 none = vec3(0, 1, 0);
  if (j == ${BONE.body}) { rock(p, n); return; }
  if (j == ${BONE.trapper}) { float k = aux * aux; p.x += sign(p.x) * k * (1.5 + 2.0 * g + 1.6 * sin(ph * 2.0 + p.z * 0.09)) * (0.2 + st); p.z += k * (6.0 * sin(ph + p.z * 0.03) * st - 7.0 * g); rock(p, n); return; }
  if (j == ${BONE.neck} || j == ${BONE.poll} || j == ${BONE.rein}) {
    float bow_ = i6.x + g * 0.1 * sin(ph); mat3 m = rx(bow_); vec3 at = p;
    if (j == ${BONE.rein}) { vec3 bit = m * (${vec(HORSE.poll)} + rx(i6.x * 0.35) * vec3(sign(p.x) * 4.5, -21, 25)) + ${vec(HORSE.neck)}, hand = i6.y > 0.5 ? hL : ${vec([0, HORSE.seat, 14])}; at = mix(bit, hand, aux) + vec3(0, p.y - 7.0 * aux * (1.0 - aux) * 4.0, p.z); p = at; rock(p, n); return; }
    if (j == ${BONE.poll}) { mat3 h = ry(i5.z) * rx(i6.x * 0.35); p = ${vec(HORSE.poll)} + h * p; n = h * n; }
    p = ${vec(HORSE.neck)} + m * p; n = m * n; rock(p, n); return;
  }
  if (j == ${BONE.tail}) { // from the dock, out behind and down; streaming at the gallop
    vec3 a = vec3(0, 86, -56), b = a + vec3(5.0 * sin(uClock * 1.3 + i3.w * 20.0) * (1.0 - g), 6.0 + g * 6.0, -14.0 - g * 10.0), c = b + vec3(p.x * 0.2 + 7.0 * sin(uClock * 1.1 + i3.w * 20.0) * (1.0 - g), -48.0 + g * 38.0, -8.0 - g * 32.0);
    p += mix(mix(a, b, aux), mix(b, c, aux), aux) - vec3(0, p.y, 0); rock(p, n); return;
  }
  int k = (j - 23) % 4; bool fore = k < 2; float r = i1.z, q = ph + mix(k == 0 ? 0.0 : k == 1 ? PI : k == 2 ? PI * 0.5 : PI * 1.5, k == 0 ? 2.8 : k == 1 ? 3.6 : k == 2 ? 0.0 : 0.8, g);
  vec3 rest = vec3(k % 2 == 0 ? ${HORSE.wide} : -${HORSE.wide}, 5, fore ? ${HORSE.front}.0 : ${HORSE.hind}.0), f = rest + st * vec3(0, mix(9.0, 20.0, g) * max(0.0, -sin(q)), mix(15.0, 32.0, g) * cos(q));
  vec3 hip = vec3(rest.x, ${HORSE.hip}, rest.z); rock(hip, none);
  float up = smoothstep(0.1, 0.5, r) * (fore ? 1.0 : 0.0), paw = uClock * 7.0 + i3.w * 30.0 + float(k) * 2.0; f = mix(f, hip + vec3(0, -26.0 + 7.0 * sin(paw), 23.0 + 8.0 * sin(paw)), up);
  vec3 pole = vec3(0, 0.2, fore ? 1 : -1), h = joint(hip, f, 30.0, 30.0, pole); mat3 m = j < 27 ? along(hip, h, pole) : along(h, f, pole); if (!fore) { p.xz = -p.xz; n.xz = -n.xz; }
  p = (j < 27 ? hip : h) + m * p; n = m * n;
}
`;
