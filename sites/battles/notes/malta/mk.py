b=open('/tmp/work/harbour.b64').read()
open('/home/user/sites/sites/battles/public/js/malta/harbour.js','w').write('''// The ground of the siege: the real shape of the Grand Harbour, baked from open elevation tiles (Terrain Tiles on AWS,
// Mapzen and others) and smoothed. North is -z, east is +x, one unit is 28 m. Later causeways are removed; quays built
// since 1565 are only softened, so the shore is close to, not exactly, the shore of the time.
// No DOM here, so tests can ask whether a soldier stands on land or a galley on water.

export const UNIT_METRES = 28;
export const EDGE = { x: 120, z: 104 }; // the data runs from -x to x and -z to z, one sample a unit
const W = EDGE.x * 2 + 1, H = EDGE.z * 2 + 1;
const SHORE = 96; // one byte a sample: below is sea (5 a unit from the shore), above is land (metres)
const DATA =
  '''+repr(b)+''';

export const FINE = 4; // samples a unit after smoothing
export const SIZE = { w: EDGE.x * 2 * FINE + 1, h: EDGE.z * 2 * FINE + 1 };

// Signed ground value, smoothed to four samples a unit: metres above the sea, or minus the units to the nearest shore.
function smoothGround() {
  const raw = Uint8Array.from(atob(DATA), (c) => c.charCodeAt(0));
  const at = (i, j) => raw[Math.min(H - 1, Math.max(0, j)) * W + Math.min(W - 1, Math.max(0, i))];
  const weights = Array.from({ length: FINE }, (_, k) => {
    const f = k / FINE, g = 1 - f; // cubic B-spline: no wobble at the shore
    return [g ** 3 / 6, (3 * f ** 3 - 6 * f * f + 4) / 6, (3 * g ** 3 - 6 * g * g + 4) / 6, f ** 3 / 6];
  });
  const mid = new Float32Array(SIZE.w * H), out = new Float32Array(SIZE.w * SIZE.h);
  for (let j = 0; j < H; j++) for (let x = 0; x < SIZE.w; x++) {
    const i = (x / FINE) | 0, w = weights[x % FINE];
    mid[j * SIZE.w + x] = w[0] * at(i - 1, j) + w[1] * at(i, j) + w[2] * at(i + 1, j) + w[3] * at(i + 2, j);
  }
  const row = (j) => Math.min(H - 1, Math.max(0, j)) * SIZE.w;
  for (let y = 0; y < SIZE.h; y++) {
    const j = (y / FINE) | 0, w = weights[y % FINE], a = row(j - 1), b = row(j), c = row(j + 1), d = row(j + 2);
    for (let x = 0; x < SIZE.w; x++) {
      const v = w[0] * mid[a + x] + w[1] * mid[b + x] + w[2] * mid[c + x] + w[3] * mid[d + x] - SHORE;
      out[y * SIZE.w + x] = v > 0 ? (v * 66) / 159 : v / 5;
    }
  }
  return out;
}

export const GROUND = smoothGround();

export function ground(x, z) {
  const fx = Math.min(SIZE.w - 1.001, Math.max(0, (x + EDGE.x) * FINE)), fz = Math.min(SIZE.h - 1.001, Math.max(0, (z + EDGE.z) * FINE));
  const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * SIZE.w + i;
  return (GROUND[k] * (1 - u) + GROUND[k + 1] * u) * (1 - v) + (GROUND[k + SIZE.w] * (1 - u) + GROUND[k + SIZE.w + 1] * u) * v;
}

export const isLand = (x, z) => ground(x, z) > 0;

// Height in the picture: hills are drawn about two and a half times too tall so they read from above.
export const lift = (g) => (g <= 0 ? 0 : 0.3 * Math.min(1, g / 1.5) + g * 0.085);
export const heightAt = (x, z) => lift(ground(x, z));

// Slides a point off the water (want = 1) or off the land (want = -1), so a line of men follows the shore.
export function keepTo(want, x, z, margin, out = [0, 0]) {
  for (let n = 0; n < 14; n++) {
    const g = ground(x, z) * want;
    if (g >= margin) break;
    const dx = (ground(x + 0.6, z) - ground(x - 0.6, z)) * want, dz = (ground(x, z + 0.6) - ground(x, z - 0.6)) * want;
    const l = Math.hypot(dx, dz) || 1;
    x += (dx / l) * 0.45; z += (dz / l) * 0.45;
  }
  out[0] = x; out[1] = z;
  return out;
}
''')
