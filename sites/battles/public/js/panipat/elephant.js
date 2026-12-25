// The elephant's own skeleton, for engine/bones.js: four pillars that swing slowly, a head that nods, ears that fan, and a trunk
// that hangs, feels about, or is thrown up in alarm. Three men can ride it: one astride the neck and two on the back, chosen by
// the number that says a horse has its rider up. Same axes as a man, who is 100 tall; the beast stands about 172 at the back.
import { BONE as B, vec } from '../engine/bones.js';

export const ELEPHANT = {
  neck: [0, 138, 66], trunk: [0, -12, 46], ear: [23, 10, 8], front: [24, 100, 44], hind: [23, 98, -56], upper: 50, lower: 46, step: 32,
  // The mahout on the neck, a man behind him, another behind that; or a lord sitting in the seat under his canopy.
  sits: 'float seat = i6.y; hipY = seat > 3.5 ? 190.0 : seat > 2.5 ? 186.0 : seat > 1.5 ? 188.0 : 172.0; fL = seat > 3.5 ? vec3(11, hipY - 3.0, 20) : vec3(seat > 1.5 ? 27 : 24, hipY - 34.0, seat > 1.5 ? 12 : 20);',
  along: 'p.z += i6.y > 3.5 ? -10.0 : i6.y > 2.5 ? -40.0 : i6.y > 1.5 ? 2.0 : 58.0;',
  fallen: [60, 30, 0],
};
const E = ELEPHANT;
ELEPHANT.glsl = `
void rock(inout vec3 p, inout vec3 n) { float ph = i3.y * 2.0 * PI, st = i3.z; vec3 o = vec3(0, 20, 0); mat3 m = rz(0.035 * st * sin(ph)) * rx(0.022 * st * sin(ph * 2.0) - i1.z * 0.16); p = m * (p - o) + o; p.y -= i6.z; n = m * n; }
void beast(int j, float aux, inout vec3 p, inout vec3 n) {
  float st = i3.z, ph = i3.y * 2.0 * PI, up = clamp(i6.x, 0.0, 1.0), own = i3.w * 20.0; vec3 none = vec3(0, 1, 0);
  if (j == ${B.body}) { rock(p, n); return; }
  if (j == ${B.drape}) { p.x += sign(p.x) * aux * aux * (2.0 + 3.0 * st * sin(ph + p.z * 0.05)); p.z += aux * aux * 4.0 * st * sin(ph * 2.0 + p.x); rock(p, n); return; }
  if (j == ${B.neck} || j == ${B.trunk} || j == ${B.ear}) {
    mat3 h = ry(i5.z * 0.7 + 0.05 * st * sin(ph)) * rx(0.08 + 0.05 * sin(ph * 2.0) * st - 0.40 * up);
    if (j == ${B.ear}) { float s = aux > 0.5 ? 1.0 : -1.0, fan = 0.30 + 0.22 * sin(uClock * 1.5 + own) + 0.75 * up; vec3 o = vec3(s, 1, 1) * ${vec(E.ear)}; mat3 e = ry(-s * fan * (0.65 + 0.35 * smoothstep(0.0, -40.0, p.z))); p = o + e * (p - o); n = e * n; }
    if (j == ${B.trunk}) { // a curve from the brow to the tip, and the rings of the trunk set square on it
      float feel = sin(uClock * 0.9 + own), u = aux; vec3 a = ${vec(E.trunk)};
      vec3 b = a + mix(vec3(0, -34, 22), vec3(0, 14, 34), up), c = a + mix(vec3(5.0 * feel, -78, 16), vec3(0, 62, 46), up), d = a + mix(vec3(11.0 * feel, -112.0 + 6.0 * sin(uClock * 1.3 + own), 30.0 + 7.0 * feel), vec3(6.0 * feel, 88, 6), up);
      vec3 q = mix(mix(mix(a, b, u), mix(b, c, u), u), mix(mix(b, c, u), mix(c, d, u), u), u), t = normalize(mix(mix(b - a, c - b, u), mix(c - b, d - c, u), u)), x = normalize(vec3(1, 0, 0) - t * t.x), z = cross(x, t);
      n = x * n.x + t * n.y + z * n.z; p = q + x * p.x + z * p.z;
    }
    p = ${vec(E.neck)} + h * p; n = h * n; rock(p, n); return;
  }
  if (j == ${B.tail}) { vec3 a = vec3(0, 128, -86), b = a + vec3(6.0 * sin(uClock * 1.2 + own), -30, -14), c = b + vec3(8.0 * sin(uClock * 1.1 + own), -40, 4); p += mix(mix(a, b, aux), mix(b, c, aux), aux) - vec3(0, p.y, 0); rock(p, n); return; }
  int k = (j - 23) % 4; bool fore = k < 2; float q = ph + (k == 0 ? PI * 0.5 : k == 1 ? PI * 1.5 : k == 2 ? 0.0 : PI);
  vec3 hip = fore ? ${vec(E.front)} : ${vec(E.hind)}; if (k % 2 == 1) hip.x = -hip.x; vec3 f = vec3(hip.x * 0.94, 7, hip.z + 2.0) + st * vec3(0, 11.0 * max(0.0, -sin(q)), ${E.step}.0 * cos(q)); rock(hip, none);
  vec3 pole = vec3(0, 0.1, 1), h = joint(hip, f, ${E.upper}.0, ${E.lower}.0, pole); mat3 m = j < 27 ? along(hip, h, pole) : along(h, f, pole);
  p = (j < 27 ? hip : h) + m * p; n = m * n;
}
`;
