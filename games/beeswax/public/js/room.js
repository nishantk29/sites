// What the room server knows about Beeswax: who is cleaning, which floor, and how it ended. The night itself runs on
// the Host's screen (js/playing.js); the server passes it on without looking at it (src/worker.js).
import { makeRoom } from '../rooms/core.js';
import { PLANS } from './floors/index.js';

const FLOORS = new Set(PLANS.map((f) => f.id));
export const room = makeRoom({
  min: 2, max: 5, roundWord: 'floor', settingsMidGame: true,
  // screen: the id of a player whose device only shows the museum, like a TV or a laptop
  defaults: { floor: PLANS[0].id, screen: null },
  settings(now, ask) {
    if ('floor' in ask) { if (!FLOORS.has(ask.floor)) return { error: 'Pick a floor from the list.' }; now.floor = ask.floor; }
    if ('screen' in ask) now.screen = typeof ask.screen === 'string' ? ask.screen.slice(0, 8) : null;
    return now;
  },
  start({ players, settings, rng }) {
    const seats = players.filter((p) => p.id !== settings.screen);
    if (!seats.length) return { error: 'Someone has to clean. Ask a friend to join.' };
    if (seats.length > 4) return { error: 'Four cleaners at most. Let one screen just show the museum.' };
    return { state: { floor: settings.floor, seed: 1 + Math.floor(rng() * 1e9), seats: seats.map((p, n) => ({ id: p.id, name: p.name, n })), gone: [], over: null } };
  },
  act(s, a) {
    if (a.type !== 'end' || !a.host) return { error: 'Only the Host’s screen can end the floor.' };
    if (s.over) return { state: s };
    const n = (v, most) => Math.max(0, Math.min(most, Math.round(Number(v) || 0)));
    return { state: { ...s, over: { how: ['won', 'late', 'shut'].includes(a.how) ? a.how : 'shut', time: n(a.time, 99999), used: n(a.used, 9), left: n(a.left, 999), item: !!a.item } } };
  },
  view: (s) => s,
  isOver: (s) => !!s.over,
  leave(s, id) {
    const seat = s.seats.find((q) => q.id === id); if (!seat) return { state: s };
    const gone = [...s.gone, seat.n]; return { state: { ...s, gone, over: s.over || (gone.length === s.seats.length ? { how: 'shut', time: 0, used: 0, left: 0, item: false } : null) } };
  },
});
