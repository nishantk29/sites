// What is kept between visits, on this device only: which floors shine, how quickly, and what turned up on them.
import { savedGame } from './play.js';

const YEARS = 20 * 365 * 24 * 3600 * 1000;
export function makeProgress(storage) {
  const box = savedGame({ key: 'beeswax', version: 1, maxAgeMs: YEARS, ...(storage ? { storage } : {}) });
  const all = { floors: {}, run: null, sound: true, music: true, arrows: false, gentle: false, ...(box.load() || {}) };
  const write = () => box.save(all);
  const of = (id) => (all.floors[id] ||= { done: false, time: 0, clean: false, item: false });
  return {
    all, of, write,
    keep(id, night) { all.run = { id, night }; write(); },
    drop() { if (all.run) { all.run = null; write(); } },
    // what this night adds: { best, item } say what is new
    finish(id, { time, used, item }) {
      const q = of(id), best = !q.done || time < q.time, found = item && !q.item;
      Object.assign(q, { done: true, time: best ? time : q.time, clean: q.clean || used === 0, item: q.item || item }); all.run = null; write(); return { best, found };
    },
    begun: () => !!all.run || Object.values(all.floors).some((q) => q.done),
  };
}
