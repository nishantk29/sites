// What is kept between visits, on this device only: which bulbs are lit, which glass is found, and where you stopped.
import { savedGame } from './play.js';

const YEARS = 20 * 365 * 24 * 3600 * 1000;
export function makeProgress(storage) {
  const box = savedGame({ key: 'lines-down', version: 1, maxAgeMs: YEARS, ...(storage ? { storage } : {}) });
  const all = { levels: {}, run: null, sound: true, music: true, ...(box.load() || {}) };
  const write = () => box.save(all);
  const of = (id) => (all.levels[id] ||= { done: false, lit: [], glass: [], time: 0, falls: 0 });
  const join = (id, kept) => { const q = of(id); q.lit = [...new Set([...q.lit, ...kept.lit])].sort((a, b) => a - b); q.glass = kept.glass.map((g, i) => (g || q.glass[i] ? 1 : 0)); return q; };
  return {
    all, of, write,
    // in the middle of a level: the last post reached, and everything lit so far
    stop(id, kept) { join(id, kept); all.run = { id, post: kept.post, falls: kept.falls, time: kept.time }; write(); },
    finish(id, kept) { const q = join(id, kept), best = !q.done || kept.time < q.time; q.done = true; if (best) q.time = kept.time; all.run = null; write(); return { best }; },
    begun: () => !!all.run || Object.values(all.levels).some((q) => q.done || q.lit.length),
    drop() { all.run = null; write(); },
  };
}
