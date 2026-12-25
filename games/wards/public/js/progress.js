// What is kept between visits, on this device only: which locks are open, the keys found, and where you stopped.
import { savedGame } from './play.js';

const YEARS = 20 * 365 * 24 * 3600 * 1000;
export function makeProgress(storage) {
  const box = savedGame({ key: 'wards', version: 1, maxAgeMs: YEARS, ...(storage ? { storage } : {}) });
  const all = { levels: {}, run: null, sound: true, music: true, easy: false, ...(box.load() || {}) };
  const write = () => box.save(all), of = (id) => (all.levels[id] ||= { done: false, keys: [], time: 0, falls: 0 });
  return {
    all, of, write,
    found(id, n) { const q = of(id); if (!q.keys.includes(n)) { q.keys.push(n); q.keys.sort(); } write(); },
    // at a mat, in the middle of a lock. from: what core/step.js needs to carry on
    stop(id, from, time) { all.run = { id, from, time }; write(); },
    finish(id, time, falls) { const q = of(id), best = !q.done || time < q.time; q.done = true; if (best) { q.time = time; q.falls = falls; } all.run = null; write(); return { best }; },
    begun: () => !!all.run || Object.values(all.levels).some((q) => q.done || q.keys.length),
    drop() { all.run = null; write(); },
  };
}
