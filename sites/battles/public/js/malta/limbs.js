// How a painted man moves. Every figure is one mesh whose parts know which limb they are; this program bends them at the
// hip, knee, shoulder and elbow to suit what the man is doing, so one drawing can march, load, climb, haul or lie dead.
import { HEAD, LIGHT, NOISE, STONEWORK } from './shaders.js';

// What a figure is doing. The numbers are read by the drawing program below.
export const DO = { stand: 0, march: 1, charge: 2, fight: 3, aim: 4, load: 5, climb: 6, haul: 7, dead: 8, carry: 9, throw: 10, thrust: 11, sit: 12, cheer: 13, dig: 14 };
// The parts a mesh may use for `move`. Four-legged beasts have their own legs, each swinging about its aux height.
export const LIMB = { body: 0, thighL: 1, shinL: 2, thighR: 3, shinR: 4, armL: 5, foreL: 6, armR: 7, foreR: 8, head: 9, weapon: 10, skirt: 11, flag: 12, load: 13, legA: 14, legB: 15, neck: 16, up: 17, face: 18 }; // up, face: a rider, painted where he would stand on foot
export const SEAT = [0.35, 0.03]; // how far up and back a rider sits from where he would stand
export const HIP = 0.47, KNEE = 0.245, SHOULDER = 0.77, ELBOW = 0.6, HAND = 0.44, WIDE = 0.13;

export const MAN_V = `${HEAD}${NOISE}
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aC; layout(location=3) in vec3 aM;
layout(location=4) in vec4 iAt; layout(location=5) in vec4 iHow; layout(location=6) in vec4 iA; layout(location=7) in vec4 iB; layout(location=8) in vec4 iWas;
uniform mat4 uView; uniform float uClock, uFlat;
out vec3 vP; out vec3 vN; out vec3 vC; out vec2 vInk; out vec3 vRaw; flat out vec3 vWho; // vRaw: the place on the still figure. vWho: what it is made of (near.js), whose luck, which limb
vec3 bend(vec3 p, float y, float a) { float c = cos(a), s = sin(a), h = p.y - y; return vec3(p.x, y + c * h - s * p.z, s * h + c * p.z); }
vec3 side(vec3 p, vec2 at, float a) { float c = cos(a), s = sin(a); vec2 d = p.xy - at; return vec3(at.x + c * d.x - s * d.y, at.y + s * d.x + c * d.y, p.z); }
// How he holds himself for a job: the bend of every joint, at beat b of it, with g of a stride in his legs.
struct Pose { vec4 legs, arms, rest; float nod; };
Pose holds(int what, float b, float g, float own, float idle) {
  float s = sin(b), c = cos(b);
  float hipL = 0.0, hipR = 0.0, kneeL = 0.0, kneeR = 0.0, shL = 0.12, shR = 0.25, elL = 0.35, elR = 1.0, tool = 0.06, lean = 0.0, up = 0.0, wide = 0.10, nod = 0.0;
  if (what == 0) { hipL = 0.06; hipR = -0.05; shL += idle * 0.05; nod = idle * 0.05; tool = 0.04 + (own - 0.5) * 0.16; }
  // Legs that carry him: the swing is the ground he has covered.
  float swing = what == 2 ? 0.95 : 0.62;
  if (g > 0.01 && what != 6 && what != 8 && what != 12) {
    hipL += s * swing * g; hipR -= s * swing * g;
    kneeL -= (0.12 + max(0.0, c) * (what == 2 ? 1.35 : 0.85)) * g; kneeR -= (0.12 + max(0.0, -c) * (what == 2 ? 1.35 : 0.85)) * g;
    up += abs(c) * (what == 2 ? 0.07 : 0.03) * g; shL -= s * 0.45 * g;
  }
  if (what == 1) { lean = 0.07 * g; tool = 0.10 + (own - 0.5) * 0.2 - s * 0.03; shR = 0.35; elR = 1.25; }
  if (what == 2) { lean = 0.28; shR = 0.55 + s * 0.12; elR = 0.9; tool = 1.05 + (own - 0.5) * 0.6 + c * 0.08; shL = 0.5 - s * 0.6; elL = 1.0; }
  if (what == 3) { // cut and guard
    float cut = pow(0.5 + 0.5 * s, 2.0); hipL = 0.42; hipR = -0.42; kneeL = -0.45; kneeR = -0.18; up = -0.03; lean = 0.10 + 0.22 * (1.0 - cut);
    shR = 0.5 + 2.1 * cut; elR = 0.35 + 0.9 * cut; tool = 1.35 - 1.9 * cut; shL = 0.85 + 0.25 * c; elL = 1.1; nod = 0.1;
  }
  if (what == 4) { hipL = 0.35; hipR = -0.3; kneeL = -0.3; up = -0.015; shR = 0.95; elR = 0.85; tool = 1.53; shL = 1.35; elL = 0.35; lean = 0.03; nod = 0.12; wide = -0.16; }
  if (what == 5) { hipL = 0.1; hipR = -0.12; shR = 0.75; elR = 0.7; tool = 0.03; shL = 1.1 + 0.9 * abs(s); elL = 0.9 - 0.5 * abs(s); nod = 0.25; wide = -0.1; }
  if (what == 6) { hipL = 0.75 + s * 0.6; hipR = 0.75 - s * 0.6; kneeL = -1.1 - s * 0.5; kneeR = -1.1 + s * 0.5; shL = 2.2 - s * 0.6; shR = 2.2 + s * 0.6; elL = 0.5; elR = 0.5; lean = 0.16; tool = 0.5; nod = -0.35; }
  if (what == 7) { lean = 0.62 + 0.10 * s; shL = 1.25 + 0.15 * s; shR = 1.05 + 0.15 * s; elL = 0.35; elR = 0.45; tool = 1.4; wide = 0.02; kneeL -= 0.25; kneeR -= 0.25; up -= 0.03; nod = -0.3; }
  if (what == 8) { hipL = 0.15 + own * 0.7; kneeL = -0.2 - own * 1.1; hipR = -0.1; kneeR = -0.25; shL = 1.2 * own - 0.3; shR = 2.6 - own * 2.0; elL = 0.6; elR = 0.4; wide = 0.75; tool = 2.0; nod = 0.3; }
  if (what == 9) { shL = 2.75; shR = 2.75; elL = 0.45; elR = 0.45; lean = 0.03; wide = 0.18; }
  if (what == 10) { float t = fract(b / 6.2832), k = smoothstep(0.35, 0.55, t) * (1.0 - smoothstep(0.7, 1.0, t)); hipL = 0.4; hipR = -0.35; kneeL = -0.3; lean = -0.25 + 0.6 * k; shR = 3.3 - 2.1 * k; elR = 1.1 - 0.9 * k; shL = 0.9 - 0.6 * k; elL = 0.4; tool = 0.2; }
  if (what == 11) { float k = 0.5 + 0.5 * s; hipL = 0.45 + 0.15 * k; hipR = -0.45; kneeL = -0.45; up = -0.04; lean = 0.12 + 0.2 * k; shR = 0.15 + 0.75 * k; elR = 1.15 - 0.75 * k; shL = 0.95 + 0.35 * k; elL = 0.5; tool = 1.75 + (own - 0.5) * 0.3; wide = -0.05; }
  if (what == 12) { hipL = 1.45; hipR = 1.4; kneeL = -1.5 + 0.2 * own; kneeR = -1.45; up = -0.24; lean = 0.15 + 0.38 * s * g; shL = 1.1 - 0.35 * s * g; shR = shL; elL = 0.45 + 0.5 * s * g; elR = elL; tool = 1.3; nod = idle * 0.06; }
  if (what == 13) { float k = 0.5 + 0.5 * s; shR = 2.7 + 0.35 * k; elR = 0.25; shL = own > 0.5 ? 2.6 + 0.3 * c : 0.2; elL = 0.3; up = max(0.0, s) * 0.07; tool = -0.1 + 0.3 * k; wide = 0.25; nod = -0.15; }
  if (what == 14) { float k = 0.5 + 0.5 * s; hipL = 0.4; hipR = -0.25; kneeL = -0.45; up = -0.03; lean = 0.25 + 0.55 * k; shR = 2.2 - 1.5 * k; shL = shR; elR = 0.5; elL = 0.4; tool = 0.2 + 1.7 * k; wide = -0.05; }
  return Pose(vec4(hipL, hipR, kneeL, kneeR), vec4(shL, shR, elL, elR), vec4(tool, lean, up, wide), nod);
}
void main() {
  // iAt: place, turn. iHow: size, what he does, beat, gait. iA.a: how far fallen. iB.a: his own number, 0 to 1.
  // iWas: what he did before, its beat, and how much of that is still in him (steady.js).
  int what = int(iHow.y + 0.5), m = int(aM.y + 0.5);
  float b = iHow.z, g = iHow.w, own = iB.a, s = sin(b), c = cos(b), idle = sin(uClock * 1.1 + own * 40.0);
  Pose at = holds(what, b, g, own, idle);
  if (iWas.z > 0.0) { Pose old = holds(int(iWas.x + 0.5), iWas.y, g, own, idle); float k = smoothstep(0.0, 1.0, iWas.z); at.legs = mix(at.legs, old.legs, k); at.arms = mix(at.arms, old.arms, k); at.rest = mix(at.rest, old.rest, k); at.nod = mix(at.nod, old.nod, k); }
  float hipL = at.legs.x, hipR = at.legs.y, kneeL = at.legs.z, kneeR = at.legs.w, shL = at.arms.x, shR = at.arms.y, elL = at.arms.z, elR = at.arms.w, tool = at.rest.x, lean = at.rest.y, up = at.rest.z, wide = at.rest.w, nod = at.nod;

  vec3 p = aP, n = aN; float aux = aM.z;
  if (m == 2 || m == 4) { float k = m == 2 ? kneeL : kneeR; p = bend(p, ${KNEE}, k); n = bend(n, 0.0, k); }
  if (m >= 1 && m <= 4) { float h = m <= 2 ? hipL : hipR; p = bend(p, ${HIP}, h); n = bend(n, 0.0, h); }
  if (m == 11) { // a skirt goes out in front with the leg that swings forward and out behind with the one that swings back, so no knee comes through
    float h = p.x < 0.0 ? hipL : hipR; h = (p.z < 0.0 ? max(h, -0.08) : min(h, 0.08)) * 0.96 * min(1.0, aux * 1.7); p = bend(p, ${HIP}, h); p.z += sin(uClock * 2.0 + own * 9.0 + p.x * 8.0) * 0.008 * aux; }
  vec2 sL = vec2(-${WIDE}, ${SHOULDER}), sR = vec2(${WIDE}, ${SHOULDER});
  if (m == 6) { p = bend(p, ${ELBOW}, elL); n = bend(n, 0.0, elL); }
  if (m == 8) { p = bend(p, ${ELBOW}, elR); n = bend(n, 0.0, elR); }
  if (m == 5 || m == 6) { p = bend(p, sL.y, shL); n = bend(n, 0.0, shL); p = side(p, sL, -wide); }
  if (m == 7 || m == 8) { p = bend(p, sR.y, shR); n = bend(n, 0.0, shR); p = side(p, sR, wide); }
  if (m == 10) { // the weapon hangs from the right hand, at an angle of its own
    vec3 hand = bend(vec3(sR.x, ${HAND}, 0.0), ${ELBOW}, elR); hand = side(bend(hand, sR.y, shR), sR, wide);
    p = bend(p, 0.0, -tool) + hand; n = bend(n, 0.0, -tool);
  }
  if (m == 9) { p = bend(p, 0.83, -nod); n = bend(n, 0.0, -nod); }
  if (m == 12) { float a = aux * 5.0 - uClock * 3.0 + own * 20.0; p.z += sin(a) * 0.12 * aux; p.y -= aux * aux * 0.06; n.x += cos(a) * 0.5; }
  if (m == 14 || m == 15) { float a = (m == 14 ? s : -s) * 0.6 * g, h = p.y; p = bend(p, aux, a); p.y += max(0.0, m == 14 ? c : -c) * 0.10 * g * (1.0 - h / aux); }
  if (m == 16) { float a = sin(b * 0.5 + own * 30.0) * 0.05 + idle * 0.05 * (1.0 - g); p = bend(p, aux, a); }
  if ((m == 0 || (m >= 5 && m <= 10) || m == 12 || m == 13 || m >= 17) && lean != 0.0) { p = bend(p, ${HIP}, -lean); n = bend(n, 0.0, -lean); }
  p.y += up;
  // A man who is hit goes over, forwards or back, and lies where he fell.
  if (iA.a != 0.0) { p = bend(p, 0.0, iA.a); n = bend(n, 0.0, iA.a); p.y = max(p.y, 0.0) + 0.05 * abs(sin(iA.a)); }
  float ct = cos(iAt.w), st = sin(iAt.w);
  p.xz = vec2(ct * p.x - st * p.z, st * p.x + ct * p.z); n.xz = vec2(ct * n.x - st * n.z, st * n.x + ct * n.z);
  vP = p * iHow.x + iAt.xyz; vN = n;
  if (uFlat > 0.5) { float h = max(0.0, vP.y - iAt.y); vP = vec3(vP.x + h * 0.72, iAt.y + 0.05, vP.z - h * 0.36); }
  float k = aM.x; vC = k == 1.0 || k == 7.0 || k == 9.0 || k == 12.0 ? iA.rgb : k == 2.0 || k == 8.0 || k == 10.0 || k == 11.0 ? iB.rgb : aC;
  vInk = vec2(iHow.x, m == 12 ? 0.4 : 1.0); vRaw = m < 17 ? aP : aP - vec3(0.0, ${SEAT[0]}, ${SEAT[1]}); vWho = vec3(k, own, m == 17 ? 0.0 : m == 18 ? 9.0 : float(m));
  gl_Position = uView * vec4(vP, 1.0);
}`;

// ---- The ground a body of men has covered, as steps ----
// A unit that stands does not walk: its steps are the way it has gone. A man can only take so many steps a second, so a
// unit that crosses in four seconds what took the army a day takes longer strides instead.
const TICK = 0.1, STRIDE = 1.25, QUICK = 2.1;
export function stepTable(poseAt, keys, from, to) {
  const n = Math.ceil((to - from) / TICK) + 1, steps = new Float32Array(n), speed = new Float32Array(n);
  let was = poseAt(keys, from);
  for (let i = 1; i < n; i++) {
    const now = poseAt(keys, from + i * TICK), far = Math.hypot(now.x - was.x, now.z - was.z), v = Math.abs(now.z) > 500 || Math.abs(was.z) > 500 ? 0 : far / TICK;
    speed[i] = v; steps[i] = steps[i - 1] + Math.min(v / STRIDE, QUICK) * TICK * Math.PI * 2; was = now;
  }
  speed[0] = speed[1] || 0;
  return { from, steps, speed };
}
/** Where a unit's stride stands at a moment, and how fast it is going. */
export function stepsAt({ from, steps, speed }, t, out = { beat: 0, speed: 0 }) {
  const u = Math.min(steps.length - 1.001, Math.max(0, (t - from) / TICK)), i = u | 0, f = u - i;
  out.beat = steps[i] + (steps[i + 1] - steps[i]) * f; out.speed = speed[i] + (speed[i + 1] - speed[i]) * f;
  return out;
}
export { LIGHT, STONEWORK };
