// How a grid battery works: one day on the site, from midday charging to the evening peak, on the shared stage.
// Built to public/how/battery/scene.js.
import { Color } from 'three';
import { FLOOR } from '../../film/src/scene.js';
import { run } from './stage.js';
import { makeFlow } from './flow.js';
import { LOOK, COATED } from './gas.js';
import { BT, LEVELS, IN, FEED, OUT, sunAt, buildBattery } from './bt-scene.js';
import { SHOTS } from './bt-shots.js';
import { ARROWS } from './bt-arrows.js';

const NAMES = { racks: 'Battery containers', cells: 'Racks of cells', cooling: 'Cooling units', cable: 'Cables', inverter: 'Inverter', grid: 'Transformer and power lines', solar: 'Solar farm', town: 'Town', ground: 'Battery site' };
const STEP_OF = { solar: 'charge', racks: 'hold', cells: 'charge', cooling: 'hold', cable: 'charge', inverter: 'peak', grid: 'peak', town: 'peak' };

const lerp = (a, b, t) => a + (b - a) * t;
const track = (pts) => {
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(...pts[i].map((v, n) => v - pts[i - 1][n])));
  return (t, out) => {
    const d = Math.min(1, Math.max(0, t)) * len[len.length - 1];
    let i = 1; while (i < len.length - 1 && len[i] < d) i++;
    const k = (d - len[i - 1]) / (len[i] - len[i - 1] || 1);
    for (let n = 0; n < 3; n++) out[n] = lerp(pts[i - 1][n], pts[i][n], k) + (n === 1 ? 0.14 : 0);
  };
};
const into = track(IN), feeds = FEED.map(track), away = track(OUT);
const green = new Color(0x3ee6a0), gold = new Color(0xffc24d), white = new Color(0xf2fff8);
const path = (place, color, speed) => ({
  speed, tail: 0.01, place,
  tint(u, c, dark) { c.copy(color); if (dark) c.lerp(white, 0.25); else c.multiplyScalar(0.55); },
  stage: () => 'cable', hot: () => true, size: () => 0.34, alpha: () => 0.95,
});
// in: from the solar farm to the inverter, then on to each row; out: back from the rows, then up to the line
const charging = path((u, s, out) => { if (s.f < 0.6) into(u, out); else feeds[Math.floor(s.j * 2.999)](1 - u, out); }, gold, 0.09);
const sending = path((u, s, out) => { if (s.f < 0.5) feeds[Math.floor(s.j * 2.999)](u, out); else away(u, out); }, green, 0.11);

function pieces() {
  return buildBattery().map((p) => {
    const d = p.mesh.data(), groups = new Map();
    for (let i = 0; i < d.length; i += 7) { let g = groups.get(d[i + 6]); if (!g) groups.set(d[i + 6], (g = [])); g.push(d[i], d[i + 1], d[i + 2], d[i + 3], d[i + 4], d[i + 5]); }
    return { ...p, mesh: null, groups };
  });
}

// each level of cells lights as the charge passes it
const cellIds = Array.from({ length: LEVELS }, (_, k) => BT.CELL + k);
const lit = Object.fromEntries(cellIds.map((id, k) => [id, (now) => 1.15 * Math.min(1, Math.max(0, now.fill * LEVELS - k))]));
lit[BT.WINDOW] = (now) => 0.04 + now.city * 1.1;

run({
  look: {
    ...LOOK, [BT.BOX]: [0xdcdad2, 0.15, 0.46], [BT.RACK]: [0x4a505a, 0.6, 0.5], [BT.SAND]: [0x5d564b, 0, 0.98], [BT.PANEL]: [0x17386f, 0.5, 0.35],
    [BT.TOWN]: [0x2a2f3a, 0.1, 0.85], [BT.WINDOW]: [0x3a3a34, 0.1, 0.5], ...Object.fromEntries(cellIds.map((id) => [id, [0x101216, 0.1, 0.8]])),
  },
  glow: { ...Object.fromEntries(cellIds.map((id) => [id, 0x35f0a0])), [BT.WINDOW]: 0xffcf7a },
  lit,
  coated: new Set([...COATED, BT.BOX]),
  heat: {},
  names: NAMES, stepOf: STEP_OF, shots: SHOTS, arrows: ARROWS, pieces,
  sun: sunAt,
  move: () => [0, 0, 0],
  lift: 0, floor: FLOOR - 0.3, floorDrop: 0,
  opens: (part) => part === 'cells' || part === 'racks',
  together: { cells: ['cells', 'racks'], racks: ['racks', 'cells', 'cooling'], cooling: ['cooling', 'racks'], solar: ['solar', 'cable'], cable: ['cable', 'cells', 'inverter'], inverter: ['inverter', 'cable'], grid: ['grid', 'cable', 'town'], town: ['town', 'grid'] },
  heatOf: () => 0,
  solid: true,
  flames: [],
  lamps: [{ at: [0, 3, 6], hex: 0xdfe6ff, reach: 12, power: 3, always: true }, { at: [13, 3, 4], hex: 0xffc58a, reach: 9, power: 5, always: true }],
  flows: (small) => [Object.assign(makeFlow(small ? 33 : 57, charging), { when: 'charge' }), Object.assign(makeFlow(small ? 33 : 57, sending, 11), { when: 'send' })],
  light: { at: [10, 34, 20], to: [1, -2, -3], angle: 0.85, far: 130 },
  span: [-30, 36],
});
