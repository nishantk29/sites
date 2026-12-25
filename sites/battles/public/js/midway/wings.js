// The aircraft of 4 June 1942 at their true size, in metres, nose towards -z: each is lofted from its own outline, so that the
// Zero's long glass, the Val's spatted wheels, the bent-up outer wing of the Dauntless and the stubby Wildcat can be told apart.
// Every one is carved twice, close to and far off. woodblock.js paints them; scene.js says where each one is.
import { carver } from '../engine/chisel.js';
import { finished } from '../engine/things.js';
import { STUFF as S } from './stuff.js';

const { sin, cos, PI, abs, sqrt, sign, max, min } = Math;
const RED = '#c5281e', WHITE = '#f5efe0', INSIGNIA = '#1d3a68', COWL = '#23242c', RUBBER = '#2a2a30', STEEL = '#8b949c', FRAME = '#3b4a4c', LEATHER = '#6b4a34', SKIN = '#d2a37c', SCARF = '#f1ead8';

// body: rings [z, middle, half width, up, down] from the cowl back. cowl: [z, radius]. wing, tail: sections from the root out
// [x, y, front, back, thickness]. fin: [y, front, back, thickness]. glass: [front, back, height, half width, bars, open from, open to].
const ASH = '#cfcdbb', ASHLOW = '#bfc2b8', GREEN = '#48664a', GREENLOW = '#a9b2a8', BLUE = '#5a7fa0', BLUELOW = '#c3ccd0', DRAB = '#6a6a47', DRABLOW = '#9da39c';
export const SPECS = {
  zero: { top: ASH, low: ASHLOW, nose: COWL, sun: true, band: [3.35, 3.62],
    cowl: [[-2.52, 0.47], [-2.46, 0.56], [-2.2, 0.62], [-1.8, 0.64], [-1.36, 0.63]], hub: [0, 0, -2.86], spin: 0.2, blades: 3, prop: 1.45,
    body: [[-1.36, 0, 0.59, 0.60, 0.60], [-0.6, 0.02, 0.58, 0.64, 0.66], [0.4, 0.02, 0.55, 0.66, 0.68], [1.6, 0.05, 0.47, 0.62, 0.60], [3.0, 0.12, 0.35, 0.48, 0.47], [4.6, 0.22, 0.20, 0.32, 0.31], [6.1, 0.34, 0.03, 0.08, 0.08]],
    wing: [[0, -0.42, -0.95, 1.62, 0.34], [0.55, -0.42, -0.95, 1.60, 0.33], [2.6, -0.25, -0.82, 1.24, 0.25], [4.9, -0.05, -0.62, 0.80, 0.15], [5.6, 0, -0.45, 0.66, 0.10], [5.92, 0.02, -0.16, 0.46, 0.05], [6.0, 0.03, 0.08, 0.28, 0.02]],
    tail: [[0, 0.42, 4.25, 5.55, 0.12], [1.5, 0.42, 4.52, 5.50, 0.08], [2.1, 0.42, 4.75, 5.40, 0.05], [2.3, 0.42, 4.95, 5.25, 0.02]], fin: [[0.35, 4.0, 6.0, 0.12], [0.9, 4.62, 6.18, 0.10], [1.5, 5.05, 6.12, 0.07], [1.78, 5.36, 5.92, 0.03]],
    glass: [-0.62, 2.45, 0.52, 0.36, 9, -0.2, 0.55], crew: [0.25], gear: [1.72, -0.62, 0.31, false] },
  val: { top: ASH, low: ASHLOW, nose: COWL, sun: true, band: [3.7, 4.0],
    cowl: [[-3.0, 0.52], [-2.94, 0.64], [-2.6, 0.72], [-2.1, 0.74], [-1.6, 0.72]], hub: [0, 0, -3.36], spin: 0.2, blades: 3, prop: 1.6,
    body: [[-1.6, 0, 0.66, 0.66, 0.68], [-0.6, 0, 0.64, 0.68, 0.74], [0.8, 0.02, 0.58, 0.68, 0.72], [2.4, 0.06, 0.46, 0.58, 0.60], [4.2, 0.14, 0.32, 0.42, 0.44], [5.8, 0.24, 0.18, 0.26, 0.26], [6.9, 0.32, 0.03, 0.08, 0.08]],
    wing: [[0, -0.55, -1.15, 1.70, 0.38], [0.6, -0.55, -1.15, 1.66, 0.36], [2.6, -0.50, -1.05, 1.38, 0.30], [4.6, -0.20, -0.82, 0.96, 0.20], [6.2, 0.06, -0.42, 0.62, 0.11], [6.95, 0.17, -0.05, 0.36, 0.05], [7.18, 0.20, 0.10, 0.22, 0.02]],
    tail: [[0, 0.36, 5.0, 6.45, 0.14], [1.4, 0.36, 5.2, 6.42, 0.10], [2.2, 0.36, 5.5, 6.28, 0.06], [2.55, 0.36, 5.8, 6.05, 0.02]], fin: [[0.35, 2.4, 6.7, 0.10], [0.72, 4.2, 7.0, 0.12], [1.5, 5.6, 7.05, 0.09], [1.95, 6.05, 6.86, 0.04]],
    glass: [-0.7, 3.0, 0.62, 0.40, 9, -0.1, 0.7], crew: [0.3, 2.3], gun: 2.8, gear: [1.95, -0.7, 0.34, true], brakes: 'val' },
  kate: { top: GREEN, low: GREENLOW, nose: COWL, sun: true, rim: true, band: [3.9, 4.2],
    cowl: [[-3.1, 0.50], [-3.04, 0.60], [-2.7, 0.68], [-2.2, 0.70], [-1.7, 0.69]], hub: [0, 0, -3.46], spin: 0.22, blades: 3, prop: 1.6,
    body: [[-1.7, 0, 0.64, 0.66, 0.68], [-0.6, 0, 0.62, 0.68, 0.74], [0.8, 0.02, 0.57, 0.68, 0.72], [2.6, 0.06, 0.46, 0.60, 0.60], [4.4, 0.14, 0.31, 0.42, 0.42], [6.0, 0.24, 0.16, 0.26, 0.24], [6.85, 0.30, 0.03, 0.08, 0.08]],
    wing: [[0, -0.55, -1.30, 1.90, 0.42], [0.6, -0.55, -1.30, 1.86, 0.40], [2.4, -0.52, -1.20, 1.56, 0.34], [5.0, -0.18, -0.92, 0.98, 0.20], [6.9, 0.08, -0.60, 0.62, 0.11], [7.55, 0.17, -0.26, 0.42, 0.05], [7.75, 0.20, 0.02, 0.24, 0.02]],
    tail: [[0, 0.40, 4.9, 6.45, 0.14], [1.8, 0.40, 5.2, 6.40, 0.10], [2.7, 0.40, 5.5, 6.25, 0.06], [3.0, 0.40, 5.8, 6.0, 0.02]], fin: [[0.35, 4.6, 6.8, 0.12], [0.9, 5.3, 7.0, 0.11], [1.6, 5.85, 6.95, 0.08], [1.95, 6.2, 6.75, 0.03]],
    glass: [-0.7, 3.7, 0.60, 0.40, 11, -0.1, 0.6], crew: [0.25, 1.6, 3.0], gun: 3.5, gear: [2.2, -0.7, 0.36, false] },
  jake: { top: GREEN, low: GREENLOW, nose: COWL, sun: true, rim: true,
    cowl: [[-3.4, 0.52], [-3.34, 0.62], [-3.0, 0.69], [-2.5, 0.70], [-2.0, 0.68]], hub: [0, 0, -3.76], spin: 0.22, blades: 3, prop: 1.6,
    body: [[-2.0, 0, 0.60, 0.62, 0.64], [-0.6, 0, 0.58, 0.64, 0.68], [0.8, 0.02, 0.54, 0.64, 0.66], [2.6, 0.06, 0.44, 0.56, 0.56], [4.6, 0.14, 0.29, 0.40, 0.40], [6.4, 0.24, 0.14, 0.24, 0.22], [7.3, 0.30, 0.03, 0.08, 0.08]],
    wing: [[0, -0.42, -1.10, 1.50, 0.38], [0.6, -0.42, -1.10, 1.46, 0.36], [3.0, -0.26, -0.98, 1.18, 0.28], [5.6, -0.04, -0.72, 0.72, 0.16], [6.9, 0.08, -0.36, 0.44, 0.07], [7.25, 0.11, -0.02, 0.22, 0.02]],
    tail: [[0, 0.40, 5.2, 6.8, 0.14], [2.0, 0.40, 5.6, 6.7, 0.09], [2.9, 0.40, 6.0, 6.4, 0.02]], fin: [[0.35, 4.8, 7.2, 0.12], [1.0, 5.6, 7.4, 0.11], [1.8, 6.2, 7.3, 0.07], [2.1, 6.6, 7.05, 0.03]],
    glass: [-0.9, 3.7, 0.58, 0.38, 10, -0.3, 0.4], crew: [0.05, 1.5, 3.0], gun: 3.5, floats: [2.1, -2.35, -3.6, 4.4] },
  dauntless: { top: BLUE, low: BLUELOW, nose: BLUE, star: true,
    cowl: [[-3.0, 0.50], [-2.94, 0.60], [-2.6, 0.68], [-2.1, 0.70], [-1.6, 0.69]], hub: [0, 0, -3.36], spin: 0.16, blades: 3, prop: 1.65,
    body: [[-1.6, 0, 0.64, 0.66, 0.70], [-0.6, 0, 0.64, 0.70, 0.78], [0.8, 0.02, 0.58, 0.70, 0.74], [2.6, 0.08, 0.46, 0.60, 0.58], [4.2, 0.18, 0.32, 0.46, 0.44], [5.8, 0.30, 0.18, 0.28, 0.26], [6.75, 0.38, 0.03, 0.08, 0.08]],
    wing: [[0, -0.66, -1.15, 1.85, 0.40], [0.65, -0.66, -1.15, 1.82, 0.38], [1.95, -0.64, -1.10, 1.62, 0.34], [4.2, -0.26, -0.86, 1.12, 0.22], [5.7, 0.0, -0.60, 0.74, 0.12], [6.2, 0.08, -0.32, 0.50, 0.06], [6.36, 0.11, -0.04, 0.28, 0.02]],
    tail: [[0, 0.50, 4.7, 6.35, 0.14], [1.6, 0.50, 5.0, 6.32, 0.10], [2.4, 0.50, 5.4, 6.18, 0.05], [2.65, 0.50, 5.7, 5.95, 0.02]], fin: [[0.45, 3.6, 6.4, 0.12], [0.95, 4.9, 6.7, 0.11], [1.6, 5.45, 6.72, 0.08], [1.98, 5.85, 6.5, 0.03]],
    glass: [-0.75, 3.05, 0.60, 0.42, 9, -0.1, 0.7], crew: [0.3, 2.35], gun: 2.8, gear: [1.85, -0.62, 0.38, false], brakes: 'holes' },
  devastator: { top: BLUE, low: BLUELOW, nose: BLUE, star: true,
    cowl: [[-3.5, 0.50], [-3.44, 0.60], [-3.1, 0.68], [-2.6, 0.70], [-2.0, 0.69]], hub: [0, 0, -3.86], spin: 0.16, blades: 3, prop: 1.6,
    body: [[-2.0, 0, 0.64, 0.70, 0.72], [-0.6, 0.02, 0.66, 0.76, 0.80], [1.0, 0.04, 0.62, 0.76, 0.78], [3.0, 0.08, 0.50, 0.66, 0.62], [4.8, 0.18, 0.34, 0.50, 0.46], [6.2, 0.30, 0.18, 0.30, 0.26], [7.0, 0.36, 0.03, 0.08, 0.08]],
    wing: [[0, -0.62, -1.45, 2.05, 0.56], [0.7, -0.62, -1.45, 2.02, 0.54], [3.4, -0.48, -1.28, 1.56, 0.42], [5.8, -0.22, -1.05, 1.08, 0.26], [7.1, -0.08, -0.80, 0.74, 0.13], [7.5, -0.03, -0.45, 0.48, 0.06], [7.64, 0, -0.10, 0.22, 0.02]],
    tail: [[0, 0.52, 5.0, 6.7, 0.14], [1.9, 0.52, 5.3, 6.66, 0.10], [2.8, 0.52, 5.7, 6.4, 0.05], [3.1, 0.52, 6.0, 6.2, 0.02]], fin: [[0.45, 4.6, 6.8, 0.12], [1.0, 5.3, 7.1, 0.11], [1.7, 5.85, 7.05, 0.08], [2.1, 6.3, 6.85, 0.03]],
    glass: [-1.3, 4.0, 0.62, 0.44, 13, -0.7, 0.1], crew: [-0.35, 1.4, 3.1], gun: 3.6, gear: [2.3, -0.7, 0.40, false] },
  wildcat: { top: BLUE, low: BLUELOW, nose: BLUE, star: true,
    cowl: [[-2.55, 0.52], [-2.48, 0.62], [-2.2, 0.70], [-1.8, 0.72], [-1.3, 0.72]], hub: [0, 0, -2.88], spin: 0.16, blades: 3, prop: 1.5,
    body: [[-1.3, 0, 0.68, 0.70, 0.80], [-0.4, 0, 0.68, 0.76, 0.88], [0.8, 0.02, 0.58, 0.78, 0.82], [2.2, 0.08, 0.42, 0.66, 0.62], [3.6, 0.18, 0.26, 0.46, 0.42], [4.8, 0.28, 0.14, 0.26, 0.24], [5.5, 0.34, 0.03, 0.08, 0.08]],
    wing: [[0, 0.02, -0.95, 1.45, 0.36], [0.7, 0.02, -0.95, 1.44, 0.35], [2.9, 0.12, -0.90, 1.28, 0.28], [4.9, 0.22, -0.82, 0.98, 0.18], [5.55, 0.25, -0.76, 0.86, 0.12], [5.78, 0.26, -0.58, 0.66, 0.03]],
    tail: [[0, 0.58, 3.7, 5.05, 0.12], [1.5, 0.58, 3.9, 5.0, 0.09], [1.95, 0.58, 4.05, 4.9, 0.03]], fin: [[0.45, 3.2, 5.2, 0.12], [1.0, 3.9, 5.5, 0.10], [1.5, 4.25, 5.5, 0.07], [1.8, 4.5, 5.3, 0.03]],
    glass: [-0.45, 1.1, 0.50, 0.38, 5, -0.05, 0.6], crew: [0.25], gear: [0.78, -0.75, 0.32, false] },
  avenger: { top: BLUE, low: BLUELOW, nose: BLUE, star: true,
    cowl: [[-3.9, 0.60], [-3.82, 0.72], [-3.4, 0.82], [-2.8, 0.85], [-2.1, 0.84]], hub: [0, 0, -4.3], spin: 0.18, blades: 3, prop: 1.98,
    body: [[-2.1, 0, 0.78, 0.86, 0.92], [-0.6, 0, 0.78, 0.92, 1.12], [1.4, 0.02, 0.72, 0.94, 1.12], [3.2, 0.08, 0.56, 0.84, 0.80], [5.0, 0.2, 0.36, 0.58, 0.50], [6.8, 0.34, 0.18, 0.32, 0.28], [7.7, 0.42, 0.03, 0.08, 0.08]],
    wing: [[0, -0.30, -1.50, 2.10, 0.50], [0.8, -0.30, -1.50, 2.08, 0.48], [2.6, -0.28, -1.40, 1.90, 0.42], [5.6, 0.10, -1.05, 1.34, 0.26], [7.7, 0.38, -0.80, 0.94, 0.13], [8.15, 0.44, -0.55, 0.70, 0.05]],
    tail: [[0, 0.60, 5.5, 7.4, 0.16], [2.4, 0.60, 5.9, 7.3, 0.10], [3.1, 0.60, 6.2, 7.1, 0.03]], fin: [[0.55, 4.9, 7.5, 0.14], [1.3, 5.9, 7.9, 0.12], [2.2, 6.4, 7.9, 0.09], [2.7, 6.8, 7.65, 0.03]],
    glass: [-0.9, 2.7, 0.64, 0.46, 8, 9, 9], crew: [0.2], turret: [3.3, 0.95, 0.52] },
  marauder: { top: DRAB, low: DRABLOW, nose: DRAB, star: true, white: true, engines: [[2.35, -0.35, -1.9]],
    hub: [2.35, -0.35, -4.5], spin: 0.4, blades: 4, prop: 2.05, bodyNose: true,
    body: [[-7.0, -0.25, 0.10, 0.12, 0.12], [-6.6, -0.24, 0.55, 0.55, 0.55], [-5.6, -0.12, 0.92, 0.92, 0.90], [-3.6, 0, 1.12, 1.14, 1.12], [1.2, 0.02, 1.14, 1.16, 1.14], [4.8, 0.10, 0.98, 1.02, 0.98], [8.0, 0.32, 0.60, 0.64, 0.62], [10.2, 0.5, 0.34, 0.36, 0.36], [10.8, 0.52, 0.2, 0.2, 0.2]],
    wing: [[0, 0.62, -1.75, 1.75, 0.60], [1.1, 0.62, -1.75, 1.75, 0.58], [3.6, 0.62, -1.55, 1.40, 0.46], [7.2, 0.62, -1.10, 0.90, 0.26], [9.4, 0.62, -0.82, 0.55, 0.12], [9.9, 0.62, -0.45, 0.25, 0.03]],
    tail: [[0, 0.86, 7.7, 10.0, 0.2], [3.2, 1.25, 8.2, 9.8, 0.12], [4.1, 1.36, 8.7, 9.6, 0.03]], fin: [[0.7, 6.9, 10.3, 0.2], [2.0, 8.1, 10.5, 0.16], [3.3, 8.9, 10.5, 0.10], [3.8, 9.4, 10.2, 0.03]],
    glass: [-4.7, -2.7, 0.44, 0.60, 4, 9, 9], turret: [3.6, 1.15, 0.55] },
  fortress: { top: DRAB, low: DRABLOW, nose: DRAB, star: true, white: true, engines: [[3.3, -0.35, -2.4], [6.8, -0.15, -1.9]],
    hub: [3.3, -0.35, -4.4], hubs: [[3.3, -0.35, -4.4], [6.8, -0.15, -3.9]], spin: 0.3, blades: 3, prop: 1.77, bodyNose: true,
    body: [[-9.2, -0.30, 0.10, 0.12, 0.12], [-8.8, -0.28, 0.60, 0.58, 0.58], [-7.4, -0.10, 1.00, 1.00, 0.98], [-4.6, 0, 1.18, 1.26, 1.22], [1.0, 0, 1.18, 1.24, 1.22], [5.0, 0.10, 1.00, 1.04, 1.02], [9.5, 0.34, 0.62, 0.66, 0.62], [12.6, 0.52, 0.34, 0.38, 0.34], [13.3, 0.55, 0.18, 0.2, 0.2]],
    wing: [[0, -0.62, -2.9, 2.9, 0.90], [1.2, -0.62, -2.9, 2.9, 0.88], [6.8, -0.10, -2.05, 2.0, 0.60], [12.4, 0.42, -1.20, 1.15, 0.30], [15.2, 0.68, -0.60, 0.70, 0.12], [15.8, 0.72, -0.05, 0.40, 0.03]],
    tail: [[0, 0.75, 9.4, 12.4, 0.24], [4.2, 0.75, 10.2, 12.2, 0.14], [6.4, 0.75, 11.0, 11.9, 0.04]], fin: [[0.7, 4.0, 12.4, 0.10], [1.5, 8.2, 13.2, 0.20], [3.0, 10.2, 13.4, 0.16], [4.4, 11.2, 13.2, 0.10], [4.9, 11.9, 12.7, 0.03]],
    glass: [-5.6, -3.4, 0.52, 0.66, 4, 9, 9], turret: [-2.6, 1.3, 0.55] },
};

/** A skin over a net of points, shaded round. `ink(r, k)` is the colour of a patch; `ring` joins the last point of each row to the first. */
export function net(m, rows, ink, stuff, ring = false) {
  const R = rows.length, K = rows[0].length, at = (r, k) => rows[r][ring ? ((k % K) + K) % K : min(K - 1, max(0, k))], N = [];
  for (let r = 0; r < R; r++) { N.push([]); for (let k = 0; k < K; k++) { const a = at(r, k - 1), b = at(r, k + 1), c = rows[max(0, r - 1)][k], d = rows[min(R - 1, r + 1)][k], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]]; N[r].push([v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]]); } }
  const n = (r, k) => N[r][ring ? k % K : min(K - 1, k)];
  for (let r = 0; r < R - 1; r++) for (let k = 0; k < (ring ? K : K - 1); k++) { const c = typeof ink === 'string' ? ink : ink(r, k); m.face(at(r, k), at(r, k + 1), at(r + 1, k + 1), n(r, k), n(r, k + 1), n(r + 1, k + 1), c, stuff).face(at(r, k), at(r + 1, k + 1), at(r + 1, k), n(r, k), n(r + 1, k + 1), n(r + 1, k), c, stuff); }
  return m;
}
const E = 0.92, pull = (v) => sign(v) * abs(v) ** E;
const ringAt = (body, z) => { let i = 0; while (i < body.length - 2 && body[i + 1][0] < z) i++; const a = body[i], b = body[i + 1], u = min(1, max(0, (z - a[0]) / (b[0] - a[0]))); return a.map((v, k) => v + (b[k] - v) * u); };
// The aerofoil: how far along from the front, and how high above and below the middle, in thicknesses.
const FOIL = [[0, 0, 0], [0.03, 0.36, -0.22], [0.14, 0.64, -0.34], [0.34, 0.72, -0.34], [0.66, 0.42, -0.2], [1, 0.03, -0.03]], FEW = [FOIL[0], FOIL[2], FOIL[5]];
const onWing = (wing, x, z) => { const [, y, a, b, t] = ringAt(wing, abs(x)), c = min(1, max(0, (z - a) / (b - a))); let i = 0; while (i < FOIL.length - 2 && FOIL[i + 1][0] < c) i++; const p = FOIL[i], q = FOIL[i + 1], u = (c - p[0]) / (q[0] - p[0]); return [y + (p[1] + (q[1] - p[1]) * u) * t, y + (p[2] + (q[2] - p[2]) * u) * t]; };
function flat(m, sections, top, low, near, stuff = S.skin) {
  const foil = near ? FOIL : FEW, loop = [...foil.map(([c, u]) => [c, u]).reverse(), ...foil.slice(1).map(([c, , d]) => [c, d])], half = foil.length - 1;
  for (const s of [-1, 1]) net(m, sections.map(([x, y, a, b, t]) => { const row = loop.map(([c, h]) => [s * x, y + h * t, a + (b - a) * c]); return s < 0 ? row.reverse() : row; }), (r, k) => ((s < 0 ? loop.length - 2 - k : k) < half ? top : low), stuff);
}
/** A round mark laid on a surface: `lie(u, v)` gives the point there. A star goes inside it. */
function mark(m, lie, r, colour, up, star, near, rim) {
  const n = near ? 20 : 8, ring = (q, lift, k) => { const a = (k / n) * PI * 2; return lie(cos(a) * q, sin(a) * q, lift); };
  if (rim) for (let k = 0; k < n; k++) m.quad(ring(r * 1.16, 0.020, k), ring(r * 1.16, 0.020, k + 1), ring(r, 0.020, k + 1), ring(r, 0.020, k), up, WHITE, S.mark);
  const steps = near ? 3 : 1; for (let j = 0; j < steps; j++) for (let k = 0; k < n; k++) m.quad(ring((r * (j + 1)) / steps, 0.026, k), ring((r * (j + 1)) / steps, 0.026, k + 1), ring((r * j) / steps, 0.026, k + 1), ring((r * j) / steps, 0.026, k), up, colour, S.mark);
  // The star follows the curve of the wing, so it is laid on in rings.
  if (star) { const S5 = near ? 4 : 1, p = (i, u) => { const a = (i / 10) * PI * 2 + PI / 2, q = r * (i % 2 ? 0.37 : 0.96) * u; return lie(cos(a) * q, sin(a) * q, 0.040); }; for (let k = 0; k < 10; k++) for (let j = 0; j < S5; j++) m.quad(p(k, (j + 1) / S5), p(k + 1, (j + 1) / S5), p(k + 1, j / S5), p(k, j / S5), up, WHITE, S.mark); }
}
function head(m, y, z, back, gun) { // a flyer from the shoulders up, in a leather helmet with goggles
  const f = back ? -1 : 1, at = (dz) => z + dz * f;
  m.round([[0, y - 0.52, at(0.02), 0.25, 0.17], [0, y - 0.26, at(0.02), 0.27, 0.17], [0, y - 0.14, at(0.01), 0.16, 0.13], [0, y - 0.08, at(0), 0.08, 0.08]], 9, back === null ? LEATHER : '#7a6a4a', S.cloth);
  m.round([[0, y - 0.13, at(0), 0.10, 0.10], [0, y - 0.09, at(0), 0.115, 0.115]], 8, SCARF, S.cloth, { cap: true });
  m.round([[0, y - 0.09, at(-0.01), 0.07, 0.07], [0, y - 0.03, at(-0.015), 0.088, 0.1], [0, y + 0.05, at(-0.01), 0.09, 0.105]], 10, SKIN, S.plain);
  m.round([[0, y - 0.07, at(0.03), 0.085, 0.085], [0, y + 0.02, at(0.025), 0.108, 0.105], [0, y + 0.09, at(0.01), 0.108, 0.122], [0, y + 0.15, at(0.01), 0.075, 0.085], [0, y + 0.17, at(0.01), 0.02, 0.02]], 10, LEATHER, S.plain);
  m.round([[0, y + 0.035, at(-0.075), 0.085, 0.05], [0, y + 0.085, at(-0.08), 0.085, 0.05]], 8, '#27323a', S.plain, { cap: true, foot: true });
  if (gun) { m.pipe([[0, y - 0.22, at(-0.3), 0.035], [0, y - 0.10, at(-1.3), 0.02]], 6, '#2b2d33', S.plain, { cap: true }); m.pipe([[-0.2, y - 0.28, at(-0.05), 0.06], [-0.05, y - 0.24, at(-0.36), 0.05]], 6, '#7a6a4a', S.cloth).pipe([[0.2, y - 0.28, at(-0.05), 0.06], [0.05, y - 0.24, at(-0.36), 0.05]], 6, '#7a6a4a', S.cloth); }
}

export function plane(name, near) {
  const q = SPECS[name], m = carver(), n = near ? 20 : 9, { body, wing } = q, oval = ([z, y, w, up, dn]) => Array.from({ length: n }, (_, k) => { const a = ((k + 0.5) / n) * PI * 2, s = sin(a); return [pull(cos(a)) * w, y + pull(s) * (s > 0 ? up : dn), z]; });
  const rows = near ? body.flatMap((r, i) => (i ? [r.map((v, k) => (v + body[i - 1][k]) / 2 + (k > 1 ? (r[k] === body[i - 1][k] ? 0 : 0.015) : 0)), r] : [r])) : body;
  net(m, rows.map(oval), (r, k) => (sin(((k + 1) / n) * PI * 2) < -0.22 ? q.low : q.top), S.skin, true);
  // The engine: a round cowl, open in front, with the cylinders inside it, and the propeller. A spinning one is a ring of light strokes.
  const engine = (x, y, z, rings, long) => {
    net(m, rings.map(([dz, r]) => Array.from({ length: n }, (_, k) => { const a = ((k + 0.5) / n) * PI * 2; return [x + cos(a) * r, y + sin(a) * r, z + dz]; })), long ? (r, k) => (sin(((k + 1) / n) * PI * 2) < -0.22 ? q.low : q.nose) : q.nose, S.plain, true);
    const [dz, r] = rings[0]; for (let k = 0; k < n; k++) { const p = (i) => { const a = ((i + 0.5) / n) * PI * 2; return [x + cos(a) * r, y + sin(a) * r, z + dz + 0.16]; }; m.tri([x, y, z + dz + 0.1], p(k), p(k + 1), [0, 0, -1], '#1b1c22', S.plain); }
    if (near) for (let k = 0; k < 9; k++) { const a = (k / 9) * PI * 2; m.pipe([[x + cos(a) * r * 0.3, y + sin(a) * r * 0.3, z + dz + 0.05, r * 0.15], [x + cos(a) * r * 0.88, y + sin(a) * r * 0.88, z + dz + 0.06, r * 0.13]], 6, '#6d747a', S.plain, { cap: true }); }
  };
  if (q.cowl) engine(0, 0, 0, q.cowl, true);
  for (const [x, y, z] of q.engines ?? []) for (const s of [-1, 1]) engine(s * x, y, z, [[-2.35, 0.55], [-2.28, 0.66], [-1.9, 0.76], [-1.2, 0.78], [0.4, 0.72], [2.2, 0.50], [3.6, 0.08]], true);
  const hubs = q.hubs ?? [q.hub]; for (const [x, y, z] of hubs) for (const s of x ? [-1, 1] : [1]) {
    m.pipe([[s * x, y, z - q.spin * 1.5, 0.02], [s * x, y, z - q.spin * 0.9, q.spin * 0.72], [s * x, y, z, q.spin], [s * x, y, z + 0.35, q.spin]], near ? 10 : 6, q.sun ? '#7e3a2c' : '#2c3036', S.plain, { foot: true });
    const c = [s * x, y, z]; // a corner of a blade carries the place of its hub where others carry their facing
    for (let b = 0; b < q.blades; b++) { const a = (b / q.blades) * PI * 2, P = (r, w) => [cos(a) * r - sin(a) * w, sin(a) * r + cos(a) * w, w * 0.4], L = q.prop, put = (p1, p2, p3, col) => m.face(p1, p2, p3, c, c, c, col, S.blade); for (const [r0, w0, r1, w1, col] of [[q.spin * 0.7, 0.07, L * 0.5, 0.13, '#3a3d44'], [L * 0.5, 0.13, L * 0.86, 0.10, '#3a3d44'], [L * 0.86, 0.10, L, 0.04, q.sun ? RED : '#e4b63a']]) { put(P(r0, -w0), P(r0, w0), P(r1, w1), col); put(P(r0, -w0), P(r1, w1), P(r1, -w1), col); } }
    const D = near ? 24 : 10; for (let k = 0; k < D; k++) { const p = (i) => [cos((i / D) * PI * 2) * q.prop, sin((i / D) * PI * 2) * q.prop, 0]; m.face([0, 0, 0], p(k), p(k + 1), c, c, c, '#ffffff', S.disc); }
  }
  flat(m, wing, q.top, q.low, near); flat(m, q.tail, q.top, q.low, near);
  { const f = q.fin, loop = near ? FOIL : FEW, ring = [...loop.map(([c]) => [c, 1]).reverse(), ...loop.slice(1).map(([c]) => [c, -1])], th = (c) => { const p = loop.find(([d]) => d === c); return p[1]; }; net(m, f.map(([y, a, b, t]) => ring.map(([c, s]) => [s * th(c) * t, y, a + (b - a) * c])), q.top, S.skin); }
  // Marks: the red sun, or a white star in a blue disc. On the wings above and below, and on the sides.
  const r = min(1.05, (wing[2][3] - wing[2][2]) * 0.36), x = wing[wing.length - 3][0] * 0.82, zed = (a) => { const w = ringAt(wing, a); return w[2] + (w[3] - w[2]) * 0.46; };
  for (const s of [-1, 1]) { mark(m, (u, v, l) => [s * x + u, onWing(wing, x + u * s, zed(x) + v)[0] + l, zed(x) + v], r, q.sun ? RED : INSIGNIA, [0, 1, 0], q.star, near, q.rim); mark(m, (u, v, l) => [s * x + u, onWing(wing, x + u * s, zed(x) + v)[1] - l, zed(x) + v], r, q.sun ? RED : INSIGNIA, [0, -1, 0], q.star, near); }
  const side = (z0, rr) => { for (const s of [-1, 1]) mark(m, (u, v, l) => { const [, y, w, up, dn] = ringAt(body, z0 + u), t = min(0.98, abs(v) / (v > 0 ? up : dn)) ** (1 / E); return [s * (w * (1 - t * t) ** (E / 2) + l), y + v, z0 + u]; }, rr, q.sun ? RED : INSIGNIA, [s, 0, 0], q.star, near, q.rim); };
  const zs = body[body.length - 1][0] * (q.white ? 0.52 : 0.44); side(zs, min(0.62, ringAt(body, zs)[3] * 0.78));
  if (q.band && near) net(m, q.band.map((z) => oval(ringAt(body, z).map((v, k) => (k > 1 ? v + 0.012 : v)))), '#ffffff', S.dyed, true);
  // The glasshouse: thin bars, and panes that woodblock.js lays over the crew at the last.
  if (q.glass) {
    const [z0, z1, h, w, bars] = q.glass, at = (z) => ringAt(body, z), top = (z) => { const u = (z - z0) / (z1 - z0); return h * min(1, u / 0.17) * min(1, (1 - u) / 0.28 + 0.12); };
    const arch = (z, k) => { const [, y, bw, up] = at(z), a = (k / 6) * PI, t = top(z), wide = min(w, bw * 0.86); return [cos(a) * wide * (1 - 0.18 * sin(a)), y + up * 0.80 + sin(a) ** 0.8 * (t + up * 0.2), z]; };
    if (near) { for (let b = 0; b <= bars; b++) { const z = z0 + ((z1 - z0) * b) / bars; m.pipe(Array.from({ length: 7 }, (_, k) => [...arch(z, k), 0.014]), 4, q.top, S.mark); }
      for (const k of [1, 3, 5]) for (let b = 0; b < bars; b++) { const z = z0 + ((z1 - z0) * b) / bars, zz = z0 + ((z1 - z0) * (b + 1)) / bars; m.pipe([[...arch(z, k), 0.011], [...arch(zz, k), 0.011]], 4, q.top, S.mark); } }
    net(m, Array.from({ length: (near ? bars : 5) + 1 }, (_, b) => Array.from({ length: 7 }, (_, k) => arch(z0 + ((z1 - z0) * b) / (near ? bars : 5), k))), '#9cc4cc', near ? S.glass : S.pane);
    for (const [i, z] of (q.crew ?? []).entries()) if (near) head(m, at(z)[1] + at(z)[3] + h * 0.42, z, q.gun && i === q.crew.length - 1 && i > 0, q.gun && i === q.crew.length - 1 && i > 0);
  }
  if (q.turret) { const [z, y, rr] = q.turret; m.round([[0, y - 0.2, z, rr, rr], [0, y + rr * 0.35, z, rr * 0.94, rr * 0.94], [0, y + rr * 0.75, z, rr * 0.6, rr * 0.6], [0, y + rr * 0.95, z, 0.05, 0.05]], near ? 12 : 6, '#7fa6b2', S.pane); m.pipe([[0, y + rr * 0.3, z + rr * 0.7, 0.04], [0, y + rr * 0.45, z + rr + 0.9, 0.03]], 5, '#2b2d33', S.plain); }
  if (q.bodyNose) { const [z, y] = body[1]; net(m, [body[0], body[1], [body[1][0] + 0.5, y + 0.03, 0.74, 0.74, 0.72]].map((v) => oval(v.map((c, k) => (k > 1 ? c + 0.02 : c)))), '#8fb7c2', S.pane, true); }
  // Wheels: folded away in flight, unless they are fixed in spats.
  if (q.gear) { const [gx, gz, gr, fixed] = q.gear, stuff = fixed ? S.plain : S.gear, y0 = onWing(wing, gx, gz + 0.4)[1], foot = -1.86; for (const s of [-1, 1]) {
    m.pipe([[s * gx, y0 + 0.1, gz + 0.2, fixed ? 0.16 : 0.07], [s * gx, foot + gr, gz, fixed ? 0.15 : 0.06]], 8, fixed ? q.top : STEEL, stuff);
    m.pipe([[s * gx - 0.09, foot + gr, gz, gr * 0.7], [s * gx - 0.09, foot + gr, gz, gr], [s * gx + 0.09, foot + gr, gz, gr], [s * gx + 0.09, foot + gr, gz, gr * 0.7]], near ? 14 : 8, RUBBER, stuff, { cap: true, foot: true });
    if (fixed) m.round([[s * gx, foot + gr * 0.55, gz + 0.04, 0.15, gr * 1.3], [s * gx, foot + gr * 1.2, gz + 0.06, 0.19, gr * 1.65], [s * gx, foot + gr * 2.2, gz + 0.12, 0.17, gr * 1.1], [s * gx, foot + gr * 3.2, gz + 0.16, 0.12, gr * 0.7]], 10, q.top, S.plain, { cap: true });
    else m.quad([s * (gx + 0.14), foot + gr * 1.1, gz - 0.24], [s * (gx + 0.14), foot + gr * 1.1, gz + 0.24], [s * (gx + 0.12), y0, gz + 0.34], [s * (gx + 0.12), y0, gz - 0.24], [s, 0, 0], q.low, S.gear); }
    const end = body[body.length - 1][0] - 0.8, [, ty, , , td] = ringAt(body, end); m.pipe([[0, ty - td * 0.6, end, 0.04], [0, ty - td - 0.34, end + 0.12, 0.04]], 5, STEEL, S.plain).pipe([[-0.05, ty - td - 0.40, end + 0.14, 0.13], [0.05, ty - td - 0.40, end + 0.14, 0.13]], 8, RUBBER, S.plain, { cap: true, foot: true }); }
  if (q.floats) { const [fx, fy, a, b] = q.floats; for (const s of [-1, 1]) { m.pipe([[s * fx, fy + 0.12, a, 0.06], [s * fx, fy + 0.04, a + 0.8, 0.34], [s * fx, fy, a + 2.4, 0.46], [s * fx, fy + 0.04, a + 5, 0.40], [s * fx, fy + 0.2, b, 0.06]], near ? 12 : 7, q.low, S.skin, { cap: true, foot: true }); for (const z of [-1.2, 1.1]) m.pipe([[s * fx, fy + 0.3, z, 0.05], [s * 1.7, -0.5, z * 0.7, 0.05]], 5, STEEL, S.plain); } }
  if (q.brakes && near) for (const s of [-1, 1]) { const X0 = q.brakes === 'val' ? 2.4 : 0.9, X1 = q.brakes === 'val' ? 4.6 : 4.3; if (q.brakes === 'val') m.quad([s * X0, onWing(wing, X0, -0.6)[1] - 0.18, -0.55], [s * X1, onWing(wing, X1, -0.6)[1] - 0.18, -0.45], [s * X1, onWing(wing, X1, -0.6)[1] - 0.18, -0.20], [s * X0, onWing(wing, X0, -0.6)[1] - 0.18, -0.28], [0, -1, 0], q.low, S.plain);
    else for (let r = 0; r < 3; r++) for (let k = 0; k < 14; k++) { const xx = X0 + ((k + 0.5) / 14) * (X1 - X0), w = ringAt(wing, xx), z = w[3] - 0.12 - r * 0.15; for (const up of [0, 1]) { const y = onWing(wing, xx, z)[up ? 0 : 1] + (up ? 0.012 : -0.012), ring = (i) => [s * xx + cos((i / 6) * PI * 2) * 0.045, y, z + sin((i / 6) * PI * 2) * 0.045]; for (let i = 0; i < 6; i++) m.tri([s * xx, y, z], ring(i), ring(i + 1), [0, up ? 1 : -1, 0], '#2f3b46', S.mark); } } }
  if (near && q.cowl) m.pipe([[0, ringAt(body, 0.2)[1] + ringAt(body, 0.2)[3] + (q.glass?.[2] ?? 0.4) * 0.9, (q.glass?.[1] ?? 2) - 0.6, 0.035], [0, ringAt(body, 0.2)[3] + (q.glass?.[2] ?? 0.4) + 0.75, (q.glass?.[1] ?? 2) - 0.3, 0.018]], 5, FRAME, S.plain);
  return finished(m);
}
export const PLANES = Object.keys(SPECS);
/** How far a plane's wheels are under its middle when it stands on a deck, tail down, and how far it is tipped back. */
export const STANCE = { up: 1.86, tip: 0.19 };
