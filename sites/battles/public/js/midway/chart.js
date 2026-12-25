// The clock, a line that says where the reader stands, and a small chart of the whole day: the pictures jump from ship to ship,
// 250 miles apart, and the chart keeps the way. It is the battle's own map (battle.js), north at the top.
import { PLACES, UNITS, hourAt } from './battle.js';
import { poseAt } from '../engine/timeline.js';
import { stageAt } from './stages.js';

const SHAPES = { ship: 'M-6 -1.6L4 -1.6L6 0L4 1.6L-6 1.6Z', air: 'M0 -2.2L2.2 0L0 2.2L-2.2 0Z' };
/** The four Japanese and three American carriers, and every flight that has a name on the page. */
export const MARKED = UNITS.filter((u) => u.label);
/** Where a unit is on the chart, or null while its planes are still aboard or are home again, or once it is lost. */
export function markAt(u, t) {
  if (u.kind === 'air' && (t < (u.from?.[1] ?? 0) || t > (u.to?.[2] ?? Infinity))) return null;
  const p = poseAt(u.keys, t); return p.alive === 0 ? null : [p.x, p.z];
}
export const clockAt = (t) => { const m = Math.round((hourAt(t) * 60) / 5) * 5, h = Math.floor(m / 60); return `${((h + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
export function standing(t) { const { stage } = stageAt(t), by = stage.by(t); return { where: stage.where(t), at: PLACES[by] ? [PLACES[by].x, PLACES[by].z] : markAt(UNITS.find((u) => u.id === by), t) }; }

export function mountChart(player) {
  const svg = document.getElementById('chart'), hour = document.getElementById('hour'), where = document.getElementById('where'), here = document.getElementById('here'); if (!svg) return;
  const marks = MARKED.map((u) => { const g = document.createElementNS('http://www.w3.org/2000/svg', 'path'); g.setAttribute('class', `mark mark--${u.side}`); g.setAttribute('d', SHAPES[u.kind]); svg.insertBefore(g, here); return { u, g }; });
  const say = (el, words) => { if (el.textContent !== words) el.textContent = words; }; let last = NaN;
  (function follow() {
    requestAnimationFrame(follow); const { t } = player; if (t === last) return; last = t; const { where: words, at } = standing(t); say(hour, clockAt(t)); say(where, words);
    if (at) here.setAttribute('transform', `translate(${at[0].toFixed(1)} ${at[1].toFixed(1)})`);
    for (const { u, g } of marks) { const p = markAt(u, t); g.style.display = p ? '' : 'none'; if (p) g.setAttribute('transform', `translate(${p[0].toFixed(1)} ${p[1].toFixed(1)})`); }
  })();
}
