// What the room server knows about Early Round: who is racing, in which cart, on which track, and who came home when.
// The race itself runs on the phones (js/playing.js); the server passes their carts on without saving them (src/relay.js).
import { makeRoom } from '../rooms/core.js';
import { TRACKS } from './tracks/index.js';
import { CARTS } from './core/carts.js';

const IDS = new Set(TRACKS.map((t) => t.id)), PACES = ['gentle', 'steady', 'quick'];
// everybody has a cart: the computer takes what is left over, and the grid is complete
function ready(s, rng) {
  const live = s.seats.filter((q) => !s.gone.includes(q.n)); if (s.kinds || !live.length || live.some((q) => q.kind == null)) return s;
  const left = CARTS.map((_, i) => i).filter((i) => !s.seats.some((q) => q.kind === i && !s.gone.includes(q.n))); for (let i = left.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [left[i], left[j]] = [left[j], left[i]]; }
  return { ...s, kinds: CARTS.map((_, n) => { const q = live.find((p) => p.n === n); return q ? q.kind : left.pop(); }) };
}
export const room = makeRoom({
  min: 2, max: 5, roundWord: 'race', settingsMidGame: true,
  // screen: the id of a player whose device only shows the race, like a TV or a laptop
  defaults: { track: TRACKS[0].id, pace: 'gentle', screen: null },
  settings(now, ask) {
    if ('track' in ask) { if (!IDS.has(ask.track)) return { error: 'Pick a track from the list.' }; now.track = ask.track; }
    if ('pace' in ask) { if (!PACES.includes(ask.pace)) return { error: 'Pick gentle, steady or quick.' }; now.pace = ask.pace; }
    if ('screen' in ask) now.screen = typeof ask.screen === 'string' ? ask.screen.slice(0, 8) : null;
    return now;
  },
  start({ players, settings, rng }) {
    const seats = players.filter((p) => p.id !== settings.screen);
    if (!seats.length) return { error: 'Someone has to drive. Ask a friend to join.' };
    if (seats.length > 4) return { error: 'Four drivers at most. Let one screen just show the race.' };
    // people start at the back of the grid, behind the computer's carts
    return { state: { track: settings.track, pace: settings.pace, seed: 1 + Math.floor(rng() * 1e9), seats: seats.map((p, i) => ({ id: p.id, name: p.name, n: CARTS.length - seats.length + i, kind: null })), kinds: null, gone: [], order: null } };
  },
  act(s, a, { rng }) {
    if (a.type === 'pick') {
      const seat = s.seats.find((q) => q.id === a.by), kind = Number(a.kind); if (!seat || s.kinds) return { error: 'The race has started.' }; if (!CARTS[kind]) return { error: 'Pick a cart from the list.' };
      const has = s.seats.find((q) => q.kind === kind && q !== seat && !s.gone.includes(q.n)); if (has) return { error: `${has.name} has that one.` };
      return { state: ready({ ...s, seats: s.seats.map((q) => (q === seat ? { ...q, kind } : q)) }, rng) };
    }
    if (a.type !== 'end' || !a.host || !s.kinds) return { error: 'Only the Host’s screen can end the race.' };
    if (s.order) return { state: s };
    const got = Array.isArray(a.order) ? a.order : [], seen = new Set(), order = [];
    for (const q of got) { const n = Number(q?.[0]); if (CARTS[n] && !seen.has(n)) { seen.add(n); order.push([n, Math.max(0, Math.min(54000, Math.round(Number(q[1]) || 0)))]); } }
    return order.length === CARTS.length ? { state: { ...s, order } } : { error: 'That result is not complete.' };
  },
  view: (s) => s,
  isOver: (s) => !!s.order,
  leave(s, id, { rng } = {}) {
    const seat = s.seats.find((q) => q.id === id); if (!seat) return { state: s };
    const gone = [...s.gone, seat.n]; if (gone.length === s.seats.length) return { state: { ...s, gone, order: CARTS.map((_, n) => [n, 0]) } };
    return { state: ready({ ...s, gone }, rng || Math.random) };
  },
});
