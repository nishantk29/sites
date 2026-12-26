// A line that says where the reader stands, and a small plan of the field from above: the pictures move from one end of the
// battle to the other, and the plan keeps the way. It is the battle's own record (battle.js) laid as a tiny mosaic: one stone for
// every 200 men or so, and a stone goes when they fall.
import { UNITS } from './battle.js';
import { buildArmy, place, poseAt } from '../engine/timeline.js';
import { stageAt } from './stages.js';

const ARMY = buildArmy(UNITS, 216), round = (v) => Math.round(v * 10) / 10, COLOUR = { gaul: 'centre', light: 'centre' };
/** Where a unit's stones are at a moment, the lost ones left out. */
export function dotsAt(id, t) { const u = ARMY.find((q) => q.id === id), pose = poseAt(u.keys, t); return u.figures.filter((f) => f.falls > t).map((f) => place(pose, f.u, f.v).map(round)); }
/** Where the reader stands: in words, and on the plan. */
export function standing(t) { const { stage } = stageAt(t); return { where: stage.where(t), at: stage.at(t) }; }
/** The Aufidus, down the west side of the plan. */
export function river(from = -64, to = 40) { const zs = Array.from({ length: (to - from) / 8 + 1 }, (_, i) => from + i * 8), side = (s, list) => list.map((z) => `${round(-62 + 2.4 * Math.sin(z * 0.07) + s * 4)} ${z}`).join('L'); return `M${side(-1, zs)}L${side(1, zs.reverse())}Z`; }

export function mountChart(player) {
  const svg = document.getElementById('chart'), where = document.getElementById('where'), here = document.getElementById('here'); if (!svg) return;
  const path = (cls, d) => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('class', cls); p.setAttribute('d', d); here.before(p); return p; }, say = (el, words) => { if (el.textContent !== words) el.textContent = words; };
  path('river', river()); const marks = UNITS.map((u) => ({ id: u.id, p: path(`mark mark--${u.side === 'rome' ? 'rome' : COLOUR[u.kind] ?? 'wings'}`, '') })); let last = NaN, drawn = NaN;
  (function follow() {
    requestAnimationFrame(follow); const { t } = player; if (t === last) return; last = t; const { where: words, at } = standing(t); say(where, words); here.setAttribute('transform', `translate(${round(at[0])} ${round(at[1])})`);
    if (Math.abs(t - drawn) < 0.2) return; drawn = t; if (!svg.getClientRects().length) return; for (const { id, p } of marks) p.setAttribute('d', dotsAt(id, t).map(([x, z]) => `M${x} ${z}h0`).join(''));
  })();
}
