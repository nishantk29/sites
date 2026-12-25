// What is kept between visits, on this device only: which doors have the time, the best run, and where you stopped.
import { savedGame } from './play.js';

const YEARS = 20 * 365 * 24 * 3600 * 1000;
export function makeProgress(storage) {
  const box = savedGame({ key: 'on-the-hour', version: 1, maxAgeMs: YEARS, ...(storage ? { storage } : {}) });
  const all = { levels: {}, run: null, sound: true, music: true, ...(box.load() || {}) };
  const write = () => box.save(all);
  const of = (id) => (all.levels[id] ||= { done: false, door: [], time: 0, falls: 0 });
  const join = (id, kept) => { const q = of(id); q.door = [...new Set([...q.door, ...kept.door])].sort((a, b) => a - b); return q; };
  return {
    all, of, write,
    // in the middle of a level: the last clock passed, and every door told so far
    stop(id, kept) { join(id, kept); all.run = { id, clock: kept.clock, secs: kept.secs, falls: kept.falls, knocks: kept.knocks, time: kept.time }; write(); },
    finish(id, kept) { const q = join(id, kept), best = !q.done || kept.time < q.time; q.done = true; if (best) { q.time = kept.time; q.falls = kept.falls; } all.run = null; write(); return { best }; },
    begun: () => !!all.run || Object.values(all.levels).some((q) => q.done || q.door.length),
    drop() { all.run = null; write(); },
  };
}
