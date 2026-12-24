// The ground at Ayacucho as one function: how high the land is at any point. The carving and the tests both read it,
// so soldiers stand on the same slopes the stone shows. No drawing code here.
//
// North is -z, east is +x. One unit is about 12 m. The shape follows the descriptions in the sources on the page:
// a small plain about 1.5 km east to west and 600 m north to south, rising gently towards the mountain Condorcunca
// on the east, with a ravine along the north side, a deeper one along the south, and a short steep gully (a lloclla)
// cutting across the plain from the northern ravine. Heights are raised for the eye; nothing here is surveyed.

export const SLAB = { x0: -82, x1: 100, z0: -56, z1: 56, floor: -15 };

const step = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b;
}

// The middle line of each ravine and of the gully.
export const northZ = (x) => -31 - 0.03 * x + 2 * Math.sin(x / 11);
export const southZ = (x) => 33 + 2.5 * Math.sin(x / 13 + 1);
export const gullyX = (z) => 22 + 1.4 * Math.sin(z / 5);
// The gully runs from the northern ravine to a little past the middle of the plain, then fades out.
export const gullyReach = (z) => 1 - step(5, 10, z);

// How far up the mountain a point is, 0 on the plain to 1 at the crest. The mountain curves round the plain's end.
export const mountain = (x, z) => step(36, 100, x + 0.011 * z * z);

export function height(x, z) {
  let h = (x > -20 ? 0.05 : 0.03) * (x + 20) + (noise(x * 0.11, z * 0.11) - 0.5) * 0.5;
  const m = mountain(x, z);
  if (m > 0) {
    // Crags: folded ridges, small on the lower slopes where the royal army stood and bold towards the crest.
    const ridge = 1 - Math.abs(2 * noise(x * 0.09 + 7, z * 0.13) - 1), fold = 1 - Math.abs(2 * noise(x * 0.23, z * 0.27 + 3) - 1);
    h += 31 * Math.pow(m, 1.25) + m * (ridge * 5 + noise(x * 0.35, z * 0.35) * 1.6) + m * m * (ridge * ridge * 9 + fold * 4);
  }
  // Both ravines start on the mountain's flanks and deepen towards the west.
  const grow = 1 - step(34, 72, x);
  const dn = (z - northZ(x)) / 4.2, ds = (z - southZ(x)) / 5;
  h -= 8 * grow * Math.exp(-dn * dn * dn * dn) + 11.5 * grow * Math.exp(-ds * ds * ds * ds);
  if (z > northZ(x)) { const dg = (x - gullyX(z)) / 1.5; h -= 2.6 * gullyReach(z) * Math.exp(-dg * dg * dg * dg); }
  return h;
}

// True on the open plain: between the ravines and off the steep part of the mountain.
export const onPlain = (x, z) => z > northZ(x) + 5.6 && z < southZ(x) - 6.6 && mountain(x, z) < 0.02;
