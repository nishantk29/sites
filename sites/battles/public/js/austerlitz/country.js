// The country under the armies: roads, streams, village ground and woods drawn with the pen, and where every house, tree, vine
// and chimney stands. Nothing here belongs to either army.
import { PLACES } from './battle.js';
import { STREAMS, DYKE } from './land.js';
import { rng } from '../engine/timeline.js';
import { SORT } from './trees.js';

const GAP = 4.2, CHURCH = 8.6;   // from the middle of a village to its first houses, and to its church
// Villages laid by hand, [x, z, turn, church], clear of the men who march past the reader and fight in front of him.
const LAID = {
  Augezd: [[-8, 41.5, 0.2], [-5, 44, 1.5], [-9.5, 45.5, 0.4], [-4, 40, 0.1], [-2, 47, 1.2], [-6, 48.5, 0.3, 1], [-4.5, 28.2, 0.5]],
  Pratzen: [[-4.8, 3.4, 0.9], [-9, 1.4, 0.3], [-7.4, -2.2, 1.1], [-4.4, -0.6, 0.2], [-10.6, -1.6, 1.4], [-1.6, 1.8, 0.8], [-7, 1.2, 0.5, 1]],
  Kobelnitz: [[-38.2, 13, 0.2], [-31.6, 10.6, 1.4], [-37.8, 9, 0.3], [-32.8, 7.4, 0.1], [-35.6, 6.4, 1.3], [-35.2, 11.4, 1.5, 1]],
  Satschan: [[-34.4, 62.8, 0.2], [-32, 68.4, 1.3], [-35.4, 68, 0.3], [-30.4, 66.6, 0.1], [-22.6, 60.2, 1.2], [-20, 62.4, 0.2], [-33.2, 65.4, 1.4, 1]],
};
// Chapels on the Santon and above Augezd: [x, z, turn].
const CHAPELS = [[-9, -54.2, 0.4], [-14.9, 32.9, 0.4]];
// The great house at Austerlitz and Sokolnitz castle, two wings each: [x, z, turn, length].
const GREAT = [[75, -21, 0.3, 6.4], [71.2, -23.4, 1.87, 4.2], [-37.2, 24.8, 0.1, 3.6], [-38.8, 23, 1.6, 3]];
// Ground the reader looks across and men cross in front of him, [x, z, how far round]: no house is built there.
const OPEN = [[10.5, 1, 4], [9.3, 5.5, 1.5], [-22, -9.6, 6], [20, -40, 3.4], [-38.5, 20.1, 1.5]];

/** Draws the pen work and lists what stands on the ground: { pen, trees: [x, z, size, sort], houses, chimneys: [x, y, z, seed], extras }. */
export function drawCountry(heightAt, isWet) {
  const rand = rng(1805), trees = [], houses = [], chimneys = [];
  const church = (x, z, angle, k) => { const y = heightAt(x, z) - 0.1; houses.push([x, y, z, angle, 1.7 * k, 2 * k, 3.2 * k, 1, 0.58, 0.34, 0.26], [x - Math.cos(angle) * 2.2 * k, y, z + Math.sin(angle) * 2.2 * k, angle, 0.95 * k, 2.3 * k, 0.95 * k, 0.02, 0.36, 0.38, 0.40]); };
  const pen = document.createElement('canvas'); pen.width = pen.height = 2048;
  const c = pen.getContext('2d'); c.scale(2048 / 200, 2048 / 200); c.translate(100, 100); c.lineCap = c.lineJoin = 'round';
  const line = (pts, colour, w) => { c.beginPath(); pts.forEach(([x, z], i) => (i ? c.lineTo(x, z) : c.moveTo(x, z))); c.strokeStyle = colour; c.lineWidth = w; c.stroke(); };
  const curve = (pts) => { let p = pts; for (let n = 0; n < 3; n++) { const q = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const [a, b] = [p[i], p[i + 1]]; q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } q.push(p[p.length - 1]); p = q; } return p; };
  // The Olmütz road (straight, tree-lined) and village roads. Lines between villages are guesses.
  const highRoad = curve([[-98, -36], [-62, -44], [-27, -46.5], [-7, -46.5], [16, -46], [30, -50], [43, -60], [60, -80], [70, -97]]);
  const roads = [[[-36, -31], [-26, -22], [-24, -14], [-31, -2], [-33, 10], [-38, 22], [-39, 29], [-42, 42], [-44.5, 50], [-44.5, 57]], [[-33.6, 58.6], [-30, 59], [-20, 68], [-14, 86]], [[-42, 42], [-28, 40], [-13, 39], [4, 36], [22, 24], [38, 4]],
    [[-24, -14], [-14, -6], [-7, 0], [6, 4], [22, 2], [38, 1], [56, -5], [73, -14]], [[-13, -32], [-2, -31], [8, -29], [18, -35], [28, -41], [30, -50]], [[-7, 0], [-9, 13], [-12, 28], [-13, 39]], [[8, -29], [6, -11], [-7, 0]], [[-14, -46], [-13, -32], [-24, -14]], [[-39, 29], [-56, 26], [-74, 24], [-97, 28]], [[-42, 42], [-58, 41], [-76, 40], [-97, 46]], [[73, -14], [58, -30], [44, -48], [40, -58]]].map(curve);
  for (const r of roads) { line(r, 'rgba(96,74,54,.5)', 0.42); line(r, 'rgba(226,206,164,.95)', 0.26); }
  line(highRoad, 'rgba(90,70,52,.65)', 0.75); line(highRoad, 'rgba(234,216,176,1)', 0.5);
  line([[DYKE[0], DYKE[1]], [DYKE[2], DYKE[3]]], 'rgba(80,66,48,.9)', 0.95); line([[DYKE[0], DYKE[1]], [DYKE[2], DYKE[3]]], 'rgba(196,172,126,1)', 0.45);
  for (const k in STREAMS) { const s = curve(STREAMS[k]); line(s, 'rgba(110,118,92,.35)', 1.5); line(s, 'rgba(74,92,100,.85)', 0.46); line(s, 'rgba(150,176,186,.95)', 0.24);
    for (let i = 0; i < s.length; i += 5) if (rand() < 0.55) trees.push([s[i][0] + (rand() - 0.5) * 2.4, s[i][1] + (rand() - 0.5) * 2.4, 1.5 + rand() * 1.1, rand() * 4 | 0]); }
  for (let i = 0; i < highRoad.length; i++) for (const side of [-0.9, 0.9]) if (rand() < 0.9) trees.push([highRoad[i][0], highRoad[i][1] + side, 1.7 + rand() * 0.6, (rand() * 2 | 0) * 2]);
  const blot = (x, z, r, colour) => { c.beginPath(); for (let a = 0; a < 6.28; a += 0.4) c.lineTo(x + Math.cos(a) * r * (0.8 + rand() * 0.4), z + Math.sin(a) * r * (0.8 + rand() * 0.4)); c.closePath(); c.fillStyle = colour; c.fill(); };

  // Villages, drawn to the soldiers' own size, so a few houses stand for each. Two rows with the road through a gap in the
  // middle, a church in the bigger ones, fruit trees behind. Each has its own dice, so that a change to one moves no other.
  PLACES.forEach(([name, x, z, n, kind], place) => {
    if (kind === 'hill') return;
    const own = rng(1805 + place * 31), turn = name === 'Austerlitz' ? 0.3 : /nitz/.test(name) && x < -20 ? 1.45 : own() * 3, dx = Math.cos(turn), dz = Math.sin(turn);
    const house = (hx, hz, angle) => {
      const wide = 1.55 + own() * 0.3, high = 1.35 + own() * 0.25, long = 2.3 + own() * 0.7, tile = own(), smokes = own(), tree = own(), a = own() * 6.3, size = own(), sort = own() * 4 | 0;
      if (isWet(hx, hz) || OPEN.some(([ox, oz, r]) => Math.hypot(hx - ox, hz - oz) < r)) return;
      const y = heightAt(hx, hz) - 0.12;
      houses.push([hx, y, hz, angle, wide, high, long, 1, ...(tile < 0.45 ? [0.62, 0.36, 0.26] : tile < 0.75 ? [0.50, 0.42, 0.33] : [0.66, 0.58, 0.44])]);
      if (smokes < 0.6) chimneys.push([hx, y + high * 1.7, hz, smokes]);
      if (tree < 0.8) trees.push([hx + Math.cos(a) * 2.6, hz + Math.sin(a) * 2.6, 1.4 + size * 0.9, sort]);
    };
    for (let k = -1; k < 2; k++) blot(x + dx * k * n * 0.09, z + dz * k * n * 0.09, 1.6 + n * 0.045, 'rgba(176,152,112,.38)');
    if (LAID[name]) { for (const [hx, hz, angle, big] of LAID[name]) if (big) church(hx, hz, angle, big); else house(hx, hz, angle); return; }
    for (let i = 0; i < Math.max(4, Math.round(n * 0.3)); i++) {
      const row = i >> 1, side = i % 2 ? 1 : -1, along = (row % 2 ? 1 : -1) * (GAP + (row >> 1) * 3.5) + (own() - 0.5) * 0.5, off = side * (1.7 + own() * 0.5);
      house(x + dx * along - dz * off, z + dz * along + dx * off, -turn + (own() < 0.3 ? 1.57 : 0) + (own() - 0.5) * 0.2);
    }
    if (name && n > 15) church(x + dx * CHURCH - dz * 0.4, z + dz * CHURCH + dx * 0.4, -turn, 1);
  });
  for (const [x, z, angle] of CHAPELS) church(x, z, angle, 0.72);
  for (const [x, z, angle, long] of GREAT) houses.push([x, heightAt(x, z) - 0.12, z, angle, 2.1, 2.3, long, 1, 0.55, 0.36, 0.28]);
  for (const [x, z, r, n] of [[-36.5, 17.5, 3.4, 70], [-55, -4, 6, 110], [58, -48, 5, 60], [38, 40, 6, 60], [66, 48, 7, 60]]) { for (let i = 0; i < 4; i++) blot(x + (rand() - 0.5) * r, z + (rand() - 0.5) * r, r * 0.8, 'rgba(104,98,74,.34)'); for (let i = 0; i < n; i++) { const a = rand() * 6.3, d = Math.sqrt(rand()) * r; trees.push([x + Math.cos(a) * d, z + Math.sin(a) * d, 1.5 + rand() * 1.1, rand() * 4 | 0]); } }
  for (let i = 0; i < 1500; i++) { const x = rand() * 176 - 88, z = -88 + rand() * 42, h = heightAt(x, z); if (h > 5.1 + rand() * 2) trees.push([x, z, 1.6 + rand() * 1.2, rand() < 0.45 ? 4 + (rand() * 2 | 0) : rand() * 4 | 0]); }
  for (let i = 0; i < 260; i++) trees.push([rand() * 160 - 80, rand() * 150 - 72, 0.9 + rand() * 0.8, rand() * 4 | 0]);
  // Vineyards on the slopes below the Old Vineyards and the Pratzeberg, in rows across the slope; stacks, scrub and reeds elsewhere.
  for (const [x, z, turn, rows, long] of [[10, -4.5, 0.5, 7, 5], [-1, -19.5, 0.2, 6, 5], [-16, 17, 2.1, 7, 5], [-1, 21.5, 0.9, 6, 4], [15, -13, 1.2, 6, 4]]) {
    const cx = Math.cos(turn), cz = Math.sin(turn); blot(x, z, 4.6, 'rgba(156,128,96,.3)');
    for (let r = 0; r < rows; r++) for (let k = 0; k < long; k++) trees.push([x + cx * (k - long / 2) * 1.5 - cz * (r - rows / 2) * 1.2, z + cz * (k - long / 2) * 1.5 + cx * (r - rows / 2) * 1.2, 0.56 + rand() * 0.16, SORT.vine]);
  }
  const dry = (n, size, sort) => { for (let i = 0; i < n; i++) { const x = rand() * 130 - 72, z = rand() * 126 - 56; if (!isWet(x, z) && (sort !== SORT.hay || Math.hypot(x + 6, z - 10) > 13)) trees.push([x, z, size * (0.8 + rand() * 0.5), sort]); } };
  dry(30, 0.95, SORT.hay); dry(420, 0.75, SORT.scrub);
  for (let i = 0; i < 2600; i++) { const x = rand() * 60 - 66, z = 42 + rand() * 32; if (!isWet(x, z) && (isWet(x + 1.1, z) || isWet(x - 1.1, z) || isWet(x, z + 1.1) || isWet(x, z - 1.1)) && rand() < 0.5) trees.push([x, z, 0.9 + rand() * 0.4, SORT.reed]); }
  return { pen, trees, houses, chimneys, extras: folk() };
}

// Country people and their carts, keeping to the roads and well away from the fighting. `at` gives place, way, stride and step for a time.
function folk() {
  const out = [], along = (road, t0, t1, back) => (t) => {
    const legs = road.slice(1).map(([x, z], i) => Math.hypot(x - road[i][0], z - road[i][1])), all = legs.reduce((a, b) => a + b); let d = Math.max(0, all * Math.min(1, Math.max(0, (t - t0) / (t1 - t0))) - back);
    const moving = t > t0 && t < t1, gone = d; let i = 0; while (i < legs.length - 1 && d > legs[i]) d -= legs[i++];
    const [a, b] = [road[i], road[i + 1]], k = Math.min(1, d / legs[i]), way = Math.atan2(b[0] - a[0], a[1] - b[1]);
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, way, gone * 6.3, moving ? 0.8 : 0];
  };
  for (const [road, t0, t1] of [[[[-9, 41], [4, 37.5], [22, 25], [37, 6]], 0, 78], [[[-4, -3], [6, 4.5], [22, 2.5], [37, 2]], 2, 60], [[[40, -58], [34, -50], [30, -36]], 70, 150], [[[-60, 30], [-74, 25], [-90, 27]], 4, 64]]) {
    out.push({ part: 'cart', size: 1.25, luck: 0.5, at: along(road, t0, t1, 0) }, { part: 'team', size: 1.02, luck: 0.4, at: along(road, t0, t1, -1.7) });
    for (let k = 0; k < 5; k++) out.push({ part: 'village-foot', size: 1.0 + (k % 3) * 0.06, luck: (k * 0.37) % 1, at: along(road, t0, t1, 1.8 + k * 0.85) });
  }
  return out;
}
