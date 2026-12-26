// A line that says where the reader stands, and a small chart of the river from above: the pictures move from ship to ship and
// bank to bank, and the chart keeps the way. It is the battle's own record (battle.js) with nothing added: one dot for every
// thousand men or so, one red dot for each fire ship, and a dot goes out when they are lost.
import { RIVER, UNITS } from './battle.js';
import { buildArmy, place, poseAt } from '../engine/timeline.js';
import { stageAt } from './stages.js';

const ARMY = buildArmy(UNITS, 208), round = (v) => Math.round(v * 10) / 10;
/** Where a unit's dots are at a moment, the lost ones left out. */
export function dotsAt(id, t) { const u = ARMY.find((q) => q.id === id), pose = poseAt(u.keys, t); return u.figures.filter((f) => f.falls > t).map((f) => place(pose, f.u, f.v).map(round)); }
/** Where the reader stands: in words, and on the chart. */
export function standing(t) { const { stage } = stageAt(t); return { where: stage.where(t), at: stage.at(t) }; }
/** The river on the chart, from one side of the sheet to the other. */
export function river(from = -84, to = 84) { const side = (s, xs) => xs.map((x) => `${x} ${round(RIVER.mid(x) + s * RIVER.half)}`), xs = Array.from({ length: (to - from) / 6 + 1 }, (_, i) => from + i * 6); return `M${side(-1, xs).join('L')}L${side(1, xs.reverse()).join('L')}Z`; }

export function mountChart(player) {
  const svg = document.getElementById('chart'), where = document.getElementById('where'), here = document.getElementById('here'); if (!svg) return;
  const path = (cls, d) => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('class', cls); p.setAttribute('d', d); here.before(p); return p; }, say = (el, words) => { if (el.textContent !== words) el.textContent = words; };
  path('river', river()); const marks = UNITS.map((u) => ({ id: u.id, p: path(`mark mark--${u.kind === 'fireship' ? 'fire' : u.side}`, '') })); let last = NaN, drawn = NaN;
  (function follow() {
    requestAnimationFrame(follow); const { t } = player; if (t === last) return; last = t; const { where: words, at } = standing(t); say(where, words); here.setAttribute('transform', `translate(${round(at[0])} ${round(at[1])})`);
    if (Math.abs(t - drawn) < 0.2) return; drawn = t; if (!svg.getClientRects().length) return; for (const { id, p } of marks) p.setAttribute('d', dotsAt(id, t).map(([x, z]) => `M${x} ${z}h0`).join(''));
  })();
}
