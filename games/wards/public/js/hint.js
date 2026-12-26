// Finds the next thing to do, away from the page so that the game never stutters while it thinks.
import { LOCKS } from './locks/index.js';
import { read, search, copy, pass, WAYS } from './core/logic.js';

// at: where Odo stands. Gives back { deed, path }, { stuck: true } if the lock has jammed, or { lost: true } if it can't tell
export function next(p, L, at) {
  const [ax, ay, aw, ah] = p.lock.arena, e = p.lock.keeper ? 0 : 1, goal = (_p, _L, x, y) => x >= ax + e && y >= ay + e && x <= ax + aw - 1 - e && y <= ay + ah - 1 - e;
  const plan = search(p, L, at, goal, { most: 400000 }); if (!plan) return plan === null ? { stuck: true } : { lost: true };
  const deed = plan[0], from = new Map([[at.join(), null]]), list = [at]; // and the way there
  for (let n = 0; n < list.length; n++) { const [x, y] = list[n]; if (x === deed.x && y === deed.y) { const path = []; for (let q = list[n]; q; q = from.get(q.join())) path.push(q); return { deed, path: path.reverse() }; } for (let d = 0; d < 4; d++) { const q = [x + WAYS[d][0], y + WAYS[d][1]]; if (!from.has(q.join()) && pass(p, L, x, y, d)) { from.set(q.join(), list[n]); list.push(q); } } }
  return { deed, path: [] };
}
if (typeof WorkerGlobalScope !== 'undefined') onmessage = ({ data: { id, L, at } }) => { const p = read(LOCKS.find((l) => l.id === id)); postMessage(next(p, copy({ ...L, grid: null }), at)); };
