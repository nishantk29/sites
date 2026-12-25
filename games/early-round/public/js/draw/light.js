// The light, from blue hour (0) to sunrise (1). Each track starts at its own hour and brightens as the race goes on, so
// the last lap never looks like the first. Before half past the moon casts the shadows; after that it is the sun.
import { hex } from './shape.js';
const c = (s, k = 1) => hex(s).map((v) => (v / 255) ** 2.2 * k), mix = (a, b, t) => a + (b - a) * t;
//        when  sun or moon      its strength  sky        from below  distance  night windows clouds haze
const AT = [
  [0, '#A9C4FF', 0.50, '#22366E', '#171A33', '#33487E', 1, 0.10, 0.42, 0.0062],
  [0.28, '#A6BEF2', 0.44, '#2C4684', '#231F3B', '#51609A', 0.85, 0.24, 0.48, 0.0062],
  [0.48, '#C2A7C8', 0.16, '#42619E', '#3A2E48', '#A07FA0', 0.55, 0.46, 0.54, 0.0064],
  [0.62, '#FF9F7C', 0.62, '#4E72AE', '#48374A', '#D99A92', 0.34, 0.50, 0.55, 0.0062],
  [0.82, '#FFA45C', 1.45, '#5580B8', '#4E3D42', '#F0B184', 0.10, 0.24, 0.52, 0.0056],
  [1.05, '#FFBD74', 1.85, '#5A8FCB', '#54463F', '#F6CC98', 0, 0.05, 0.46, 0.0048],
].map(([t, sun, k, sky, low, fog, night, lit, clouds, thick]) => ({ t, sunCol: c(sun, k), sky: c(sky), low: c(low), fog: c(fog), night, lit, clouds, thick }));
export function lightAt(t) {
  let i = 0; while (i < AT.length - 2 && AT[i + 1].t < t) i++; const a = AT[i], b = AT[i + 1], k = Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))), o = {};
  for (const q of ['sunCol', 'sky', 'low', 'fog']) o[q] = a[q].map((v, j) => mix(v, b[q][j], k)); for (const q of ['night', 'lit', 'clouds', 'thick']) o[q] = mix(a[q], b[q], k);
  const day = t > 0.52, round = (day ? 24 : 205) * Math.PI / 180, high = (day ? 9 + Math.max(0, t - 0.55) * 34 : 40) * Math.PI / 180;
  o.sun = [Math.cos(round) * Math.cos(high), Math.sin(high), Math.sin(round) * Math.cos(high)]; o.lamps = Math.max(0, Math.min(1, (0.86 - t) / 0.14)); return o;
}
