// The score sheet: a list of entries, and totals worked out from them. Undo is dropping the last entry, so a mistake
// can never leave a total out of step with its history. No DOM here.
//   { p, v }             add v points to player p        (any game)
//   { round: {p: v} }    one round, several players      (any game)
//   { p, k, v }          set field k of player p to v    (a named game's sheet; the latest one counts)
import { sheetTotal } from './games.js';

export const MAX_POINTS = 100000;

// A whole number of points, or null for anything else (an empty box, letters, a half).
export function points(text) {
  const t = String(text).trim().replace('−', '-');
  if (!/^-?\d+$/.test(t)) return null;
  const n = Number(t);
  return Math.abs(n) <= MAX_POINTS ? n : null;
}

export function fields(events, id) {
  const out = {};
  for (const e of events) if (e.p === id && e.k) out[e.k] = e.v;
  return out;
}

export function total(events, id, game = 'any', ids = [id]) {
  if (game !== 'any') {
    // Nothing counted yet shows 0, not the sum of an empty farm or zoo.
    const mine = fields(events, id);
    return Object.keys(mine).length ? sheetTotal(game, mine, ids.map((x) => fields(events, x)), ids.length) : 0;
  }
  let sum = 0;
  for (const e of events) {
    if (e.round) sum += e.round[id] ?? 0;
    else if (e.p === id && !e.k) sum += e.v;
  }
  return sum;
}

export const undo = (events) => events.slice(0, -1);

// Best first. tie(id) gives a list of tie-break numbers (higher is better). Players level on everything share a place.
export function standings(players, events, { game = 'any', lowWins = false, tie = () => [] } = {}) {
  const ids = players.map((p) => p.id);
  const rows = players.map((p) => ({ ...p, total: total(events, p.id, game, ids), tie: tie(p.id) }));
  const cmp = (a, b) => {
    const d = lowWins ? a.total - b.total : b.total - a.total;
    if (d) return d;
    for (let i = 0; i < a.tie.length; i++) if (b.tie[i] !== a.tie[i]) return b.tie[i] - a.tie[i];
    return 0;
  };
  rows.sort(cmp);
  rows.forEach((r, i) => { r.place = i && cmp(rows[i - 1], r) === 0 ? rows[i - 1].place : i + 1; });
  return rows;
}
