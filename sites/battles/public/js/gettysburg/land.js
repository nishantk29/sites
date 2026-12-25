// The ground at Gettysburg: heights, woods, fields, buildings and place names, in field units (1 unit = 56 m; north is -z).
// Heights are surveyed. Woods, orchards and farm lots are simplified by hand to the pattern of 1863.
import { RELIEF } from './relief.js';
import { STREETS, ROADS } from './ways.js';
import { rng } from '../engine/timeline.js';

export const METRES = 56;
export const LIFT = 7; // Heights are drawn seven times too tall, or the ridges could not be seen.
export const HALF = { x: 72, z: 70 };

// Latitude and longitude to field units.
export const at = (lat, lon) => ({ x: (lon + 77.2375) * 1527, z: (39.8185 - lat) * 1982.8 });

const { nx, nz, step, base } = RELIEF;
const metres = new Float32Array(nx * nz);
{
  const raw = atob(RELIEF.data);
  let row = 0;
  for (let j = 0, k = 0; j < nz; j++) {
    let h = 0;
    for (let i = 0; i < nx; i++, k++) {
      const d = (raw.charCodeAt(k) << 24) >> 24;
      if (i === 0) h = row += d; else h += d;
      metres[k] = base + h / 4;
    }
  }
}

// Metres above sea level at a point.
export function elevation(x, z) {
  const u = Math.min(nx - 1.001, Math.max(0, (x - RELIEF.x) / step)), v = Math.min(nz - 1.001, Math.max(0, (z - RELIEF.z) / step));
  const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * nx + i;
  return (metres[k] * (1 - a) + metres[k + 1] * a) * (1 - b) + (metres[k + nx] * (1 - a) + metres[k + nx + 1] * a) * b;
}

// Height in the picture. The land settles onto the sheet at its edges.
export function heightAt(x, z) {
  const edge = Math.min(HALF.x - Math.abs(x), HALF.z - Math.abs(z)) / 5;
  const ease = edge <= 0 ? 0 : edge >= 1 ? 1 : edge * edge * (3 - 2 * edge);
  return Math.max(0, ((elevation(x, z) - 148) * LIFT) / METRES) * ease;
}

const area = (...pairs) => { const out = []; for (let i = 0; i < pairs.length; i += 2) { const p = at(39 + pairs[i], -77 - pairs[i + 1]); out.push([p.x, p.z]); } return out; };
export const WOODS = [
  area(0.8362, 0.2556, 0.8366, 0.2522, 0.8338, 0.2526, 0.8334, 0.2562), // Herbst's woods, where Reynolds fell
  area(0.8335, 0.2462, 0.8335, 0.2446, 0.829, 0.2452, 0.829, 0.2468), // the Seminary
  area(0.8425, 0.2428, 0.8425, 0.241, 0.8382, 0.2428, 0.8382, 0.2446), // Oak Ridge
  area(0.8516, 0.2486, 0.8516, 0.2442, 0.8478, 0.2458, 0.8478, 0.249), // Oak Hill
  area(0.8375, 0.2645, 0.8372, 0.2592, 0.8325, 0.2612, 0.8325, 0.2668), // Springs woods
  area(0.8225, 0.2506, 0.8225, 0.2482, 0.818, 0.2496, 0.818, 0.2524), // McMillan woods
  area(0.8162, 0.2546, 0.8162, 0.2516, 0.8115, 0.2522, 0.808, 0.256, 0.8102, 0.2594), // Spangler's woods
  area(0.8062, 0.2592, 0.8062, 0.2556, 0.8, 0.2572, 0.8, 0.2606), // Pitzer's woods
  area(0.7948, 0.259, 0.7948, 0.256, 0.789, 0.259, 0.789, 0.2628), // Biesecker's woods
  area(0.8214, 0.2226, 0.8226, 0.2192, 0.8196, 0.2164, 0.8146, 0.2164, 0.813, 0.2196, 0.8165, 0.2216), // Culp's Hill
  area(0.8176, 0.2085, 0.8176, 0.2, 0.807, 0.199, 0.807, 0.2076), // Wolf's Hill
  area(0.809, 0.2216, 0.809, 0.2172, 0.806, 0.2172, 0.806, 0.2216), // Power's Hill
  area(0.7902, 0.2404, 0.7925, 0.2356, 0.796, 0.2347, 0.796, 0.2322, 0.787, 0.2336, 0.7818, 0.236, 0.7818, 0.2432, 0.787, 0.2442), // the Round Tops (Little Round Top's west face was bare)
  area(0.7996, 0.2402, 0.7996, 0.2368, 0.7976, 0.237, 0.7972, 0.2408), // Trostle's woods
  area(0.7976, 0.2478, 0.7976, 0.2454, 0.795, 0.245, 0.7944, 0.242, 0.7924, 0.2432, 0.793, 0.248), // Rose's woods
  area(0.7966, 0.242, 0.7966, 0.2394, 0.7936, 0.2404, 0.794, 0.242),
  area(0.803, 0.237, 0.803, 0.2344, 0.8, 0.2344, 0.8, 0.2366), // Weikert's woods
  area(0.8172, 0.2354, 0.8172, 0.2346, 0.8158, 0.2347, 0.8158, 0.2355), // Ziegler's Grove
  area(0.8385, 0.208, 0.8385, 0.202, 0.834, 0.203, 0.834, 0.21),
  area(0.798, 0.222, 0.798, 0.216, 0.792, 0.216, 0.791, 0.223),
  area(0.822, 0.273, 0.822, 0.268, 0.815, 0.27, 0.815, 0.276),
  area(0.803, 0.274, 0.803, 0.269, 0.796, 0.27, 0.797, 0.277),
];
export const WHEAT = area(0.7973, 0.245, 0.7973, 0.2421, 0.7946, 0.2424, 0.795, 0.2448);
export const ORCHARDS = [
  area(0.8012, 0.2498, 0.8012, 0.2474, 0.7994, 0.2478, 0.7994, 0.25), // the Peach Orchard
  area(0.803, 0.2508, 0.803, 0.2494, 0.8016, 0.2502, 0.8016, 0.2518),
  area(0.8148, 0.2362, 0.8148, 0.2352, 0.8139, 0.2352, 0.8139, 0.2362), // Abraham Brian's trees
  area(0.834, 0.2492, 0.834, 0.248, 0.8325, 0.2482, 0.8325, 0.2494),
];

export function inside(poly, x, z) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, az] = poly[i], [bx, bz] = poly[j];
    if ((az > z) !== (bz > z) && x < ((bx - ax) * (z - az)) / (bz - az) + ax) hit = !hit;
  }
  return hit;
}

// Names lettered on the ground: text, latitude, longitude, letter height, turn in degrees, letter spacing.
export const NAMES = [
  ['Gettysburg', 39.8368, -77.2168, 3.4, 0, 0.08],
  ['McPherson’s Ridge', 39.8302, -77.2535, 2, -74, 0.05],
  ['Seminary Ridge', 39.8195, -77.2478, 2.5, -80, 0.3],
  ['Oak Hill', 39.8522, -77.2425, 2.4, 0, 0.05],
  ['Barlow’s Knoll', 39.8482, -77.2262, 1.8, 0, 0.03],
  ['Cemetery Hill', 39.8240, -77.2272, 2.1, 0, 0.02],
  ['Cemetery Ridge', 39.8080, -77.2305, 2, -88, 0.16],
  ['Culp’s Hill', 39.8200, -77.2120, 1.9, 0, 0.04],
  ['Benner’s Hill', 39.8300, -77.2090, 1.8, 0, 0.03],
  ['Little Round Top', 39.7932, -77.2272, 1.5, 0, 0.02],
  ['Big Round Top', 39.7862, -77.2275, 1.9, 0, 0.02],
  ['Devil’s Den', 39.7896, -77.2462, 1.8, 0, 0.02],
  ['The Wheatfield', 39.7986, -77.2436, 1.5, 0, 0.02],
  ['The Peach Orchard', 39.8022, -77.2545, 1.7, 0, 0.02],
  ['Herr’s Ridge', 39.8345, -77.2705, 2, -74, 0.2],
  ['Warfield Ridge', 39.7905, -77.2640, 1.9, -70, 0.1],
];

// Buildings: [x, z, width, depth, height, turn, wall colour, roof colour, cupola].
const BRICK = '#b0705a', WHITE = '#efe6d2', STONE = '#c9bda3', BUFF = '#d8c08e', SLATE = '#7c7b78', SHINGLE = '#98866c';
export const BUILDINGS = (() => {
  const rand = rng(1863), out = [];
  const put = (lat, lon, w, d, h, turn, wall, roof, cupola) => { const p = at(lat, lon); out.push([p.x, p.z, w, d, h, turn, wall, roof, cupola]); };
  put(39.8321, -77.2447, 2.4, 1.1, 1.7, 90, BRICK, SLATE, 1); // Lutheran Seminary
  put(39.8358, -77.2342, 2.2, 1.1, 1.5, 0, WHITE, SLATE, 1); // Pennsylvania College
  put(39.8377, -77.2508, 1.3, 0.9, 0.9, 20, STONE, SHINGLE); // McPherson's barn
  put(39.8218, -77.2287, 0.6, 0.5, 1.2, 0, BRICK, SLATE); // Evergreen Cemetery gatehouse, two towers
  put(39.8218, -77.2281, 0.6, 0.5, 1.2, 0, BRICK, SLATE);
  put(39.8147, -77.2351, 0.8, 0.6, 0.6, 0, WHITE, SHINGLE); // Abraham Brian's house
  put(39.8143, -77.2325, 0.8, 0.6, 0.6, 0, WHITE, SHINGLE); // Lydia Leister's house, Meade's headquarters
  put(39.8108, -77.2394, 1.4, 1, 1, 30, BRICK, SHINGLE); // Codori
  put(39.8152, -77.2432, 1.1, 0.8, 0.8, 10, STONE, SHINGLE); // Bliss
  put(39.8052, -77.2464, 0.9, 0.6, 0.6, 30, WHITE, SHINGLE); // Klingle
  put(39.8022, -77.2512, 1, 0.7, 0.8, 30, BRICK, SHINGLE); // Sherfy
  put(39.8018, -77.2428, 1.3, 0.9, 0.9, 80, BRICK, SHINGLE); // Trostle
  put(39.7962, -77.2492, 1, 0.8, 0.8, 20, STONE, SHINGLE); // Rose
  put(39.8262, -77.2212, 1.1, 0.8, 0.8, 0, BRICK, SHINGLE); // Culp
  put(39.8349, -77.2463, 0.9, 0.6, 0.7, 25, STONE, SHINGLE); // Mary Thompson's house, Lee's headquarters
  put(39.8421, -77.2645, 1, 0.8, 0.9, 25, BRICK, SHINGLE); // Herr's tavern
  put(39.8432, -77.2262, 1.2, 0.8, 0.9, 10, BRICK, SLATE); // Almshouse
  put(39.8462, -77.2412, 1, 0.8, 0.8, 0, BRICK, SHINGLE); // McLean
  // The town: houses shoulder to shoulder along its streets.
  const centre = at(39.8303, -77.2313), taken = out.map((b) => [b[0], b[1]]);
  const along = (line, reach) => {
    for (let i = 0; i + 3 < line.length; i += 2) {
      const [ax, az, bx, bz] = line.slice(i, i + 4), len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len;
      for (let s = 0.4; s < len; s += 0.95) for (const side of [-1, 1]) {
        const x = ax + dx * s - dz * side * 1.02, z = az + dz * s + dx * side * 1.02; // far enough back to leave a street between the rows
        if (Math.hypot((x - centre.x) * 1.15, z - centre.z) > reach || rand() < 0.12) continue;
        if (taken.some(([p, q]) => Math.hypot(p - x, q - z) < 0.86)) continue;
        taken.push([x, z]);
        const wall = [BRICK, BRICK, WHITE, BUFF, WHITE][Math.floor(rand() * 5)];
        out.push([x, z, 0.7 + rand() * 0.2, 0.55 + rand() * 0.2, 0.55 + rand() * 0.35, (Math.atan2(dz, dx) * 180) / Math.PI, wall, rand() < 0.5 ? SLATE : SHINGLE]);
      }
    }
  };
  for (const line of STREETS) along(line, 9);
  for (const line of ROADS) along(line, 10);
  return out;
})();

// Where trees stand: [x, z, size, kind]. Kind 0 to 2 are forest trees, 3 is an orchard tree.
export const TREES = (() => {
  const rand = rng(77), out = [];
  const box = (poly) => poly.reduce(([a, b, c, d], [x, z]) => [Math.min(a, x), Math.min(b, z), Math.max(c, x), Math.max(d, z)], [99, 99, -99, -99]);
  const clear = (x, z) => BUILDINGS.every((b) => Math.hypot(b[0] - x, b[1] - z) > 1.3);
  for (const poly of WOODS) {
    const [x0, z0, x1, z1] = box(poly);
    for (let z = z0; z < z1; z += 1.15) for (let x = x0; x < x1; x += 1.15) {
      const px = x + (rand() - 0.5) * 0.9, pz = z + (rand() - 0.5) * 0.9;
      if (inside(poly, px, pz) && clear(px, pz) && Math.abs(px) < HALF.x - 2 && Math.abs(pz) < HALF.z - 2) out.push([px, pz, 1.3 + rand() * 0.6, Math.floor(rand() * 3)]);
    }
  }
  for (const poly of ORCHARDS) {
    const [x0, z0, x1, z1] = box(poly);
    for (let z = z0; z < z1; z += 0.72) for (let x = x0; x < x1; x += 0.72) if (inside(poly, x, z) && clear(x, z)) out.push([x, z, 0.8 + rand() * 0.2, 3]);
  }
  const copse = at(39.8126, -77.2358); // the small copse by the Angle
  for (let i = 0; i < 7; i++) out.push([copse.x + (rand() - 0.5) * 1.1, copse.z + (rand() - 0.5) * 1.1, 1 + rand() * 0.3, i % 3]);
  // Odd trees along fences and streams.
  for (let i = 0; i < 260; i++) {
    const x = (rand() - 0.5) * 138, z = (rand() - 0.5) * 134;
    if (clear(x, z)) out.push([x, z, 0.9 + rand() * 0.7, Math.floor(rand() * 3)]);
  }
  return out;
})();
