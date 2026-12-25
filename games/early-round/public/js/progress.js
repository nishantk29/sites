// What is kept between visits, on this device only: where you came, your best times, your own best run to race against,
// and which cart you like.
import { savedGame } from './play.js';

const YEARS = 20 * 365 * 24 * 3600 * 1000;
export function makeProgress(storage) {
  const box = savedGame({ key: 'early-round', version: 1, maxAgeMs: YEARS, ...(storage ? { storage } : {}) });
  const all = { tracks: {}, cart: 'milk', pace: 'gentle', sound: true, music: true, help: true, ...(box.load() || {}) };
  const write = () => box.save(all);
  const of = (id) => (all.tracks[id] ||= { done: false, place: 0, time: 0, clean: false, own: 0, run: null });
  return {
    all, of, write,
    // a race against other drivers. r: { place, time, clean }
    finish(id, r) { const q = of(id), best = !q.time || r.time < q.time, up = !q.place || r.place < q.place; q.done ||= r.place <= 3; if (up) q.place = r.place; if (best) q.time = r.time; q.clean ||= r.clean; write(); return { best, up }; },
    // a lap of honour on your own: the run is kept if it is the best so far
    alone(id, time, run) { const q = of(id), best = !q.own || time < q.own; if (best) { q.own = time; q.run = run; } write(); return { best }; },
    begun: () => Object.values(all.tracks).some((q) => q.time || q.own),
  };
}
