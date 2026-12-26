// node test/show.mjs <lock number>: draws a lock's plan and the shortest way to its warden and its three keys.
import { read, fresh, search, copy, look } from '../public/js/core/logic.js';
import { LOCKS } from '../public/js/locks/index.js';
export const inside = (p) => { const [x, y, w, h] = p.lock.arena; return (q, L, a, b) => a >= x && b >= y && a < x + w && b < y + h; };
export function way(p, goal, labels = false) { return search(p, fresh(p), p.start, goal, { most: 400000, labels }); }
if (process.argv[1]?.endsWith('show.mjs')) for (const n of process.argv.slice(2)) {
  const p = read(LOCKS[n - 1]), t = Date.now(); if (process.env.MAP) p.lock.map.forEach((r, i) => console.log(String(i).padStart(2), r));
  const deeds = (w) => w ? w.map((d) => `${d.do}${d.d === undefined ? '' : '>v<^'[d.d]}${d.x},${d.y}`).join(' ') : 'NO WAY';
  const w = way(p, inside(p)); console.log(`${n} ${p.lock.name} ${p.w}x${p.h} warden: ${w?.length ?? 0} deeds, ${Date.now() - t} ms\n   ${deeds(w)}`);
  for (const k of [0, 1, 2]) { const v = way(p, (q, L) => L.done[p.labels[k]], true); console.log(`   key ${k + 1}: ${v?.length ?? 0} ${process.env.ALL || !v ? deeds(v) : ''}`); }
}
