// Rent Day computers: Easy, Medium and Hard. Our own code; the shared search is packages/card-table/ai (docs/ai-core.md).
// Nothing is hidden in this game, so the search is a plain look-ahead: each iteration re-seeds the dice and the card order
// (those are the unknowns), then plays the heuristic player for a few rounds and scores everyone's standing.
// Easy plays the heuristic and a random legal move one time in five. Medium and Hard search.
import { createRng } from './card-table/cards.js';
import { createSearch, search } from './card-table/ai/ismcts.js';
import { levelConfig } from './card-table/ai/levels.js';
import { SPACES, SET_MEMBERS } from './board-data.js';
import { legalMoves, apply, currentSeat, isTerminal as over, activeSeats, netWorth, ownedBy, ownsSet, houseCost, unmortgageCost, newGame } from './engine.js';

const HORIZON_ROUNDS = { medium: 2, hard: 3 };

// ---------- the heuristic player (Easy, and the rollout policy for the searches) ----------
const pickBuild = (moves, cash, reserve) => {
  let best = null;
  for (const m of moves) if (m.t === 'build' && cash - houseCost(m.i) >= reserve && (!best || SPACES[m.i].price > SPACES[best.i].price)) best = m;
  return best;
};
// How much a seat wants a property: completing its own set, blocking another's, or just owning the space.
function want(s, seat, i) {
  const sp = SPACES[i];
  if (!sp.set) return 1;
  const mine = SET_MEMBERS[sp.set].filter((j) => s.owner[j] === seat).length;
  const others = SET_MEMBERS[sp.set].filter((j) => s.owner[j] >= 0 && s.owner[j] !== seat);
  if (mine === SET_MEMBERS[sp.set].length - 1 && !others.length) return 1.7;
  if (others.length && mine === 0 && others.length === SET_MEMBERS[sp.set].length - 1) return 1.3;
  return others.length && mine ? 0.8 : 1;
}

export function heuristic(s, seat) {
  const moves = legalMoves(s, seat);
  if (moves.length === 1) return moves[0];
  const p = s.seats[seat];
  const find = (t) => moves.find((m) => m.t === t);
  const reserve = s.round > s.cap - 3 ? 60 : 220;
  switch (s.phase) {
    case 'roll': return pickBuild(moves, p.cash, reserve) || find('roll');
    case 'jail': {
      if (find('card')) return find('card');
      if (find('pay') && s.round <= s.cap / 2 && p.cash > 500) return find('pay');
      return find('roll');
    }
    case 'buy': {
      const price = SPACES[s.pend].price;
      return find('buy') && p.cash - price >= (want(s, seat, s.pend) > 1 ? 20 : 120) ? find('buy') : find('pass');
    }
    case 'auction': {
      const a = s.auction, i = a.i;
      const limit = SPACES[i].price * 0.85 * want(s, seat, i);
      const bid = moves.find((m) => m.t === 'bid');
      return bid && bid.a <= limit && p.cash - bid.a >= 80 ? bid : find('fold');
    }
    case 'after': {
      const b = pickBuild(moves, p.cash, reserve);
      if (b) return b;
      const un = moves.filter((m) => m.t === 'unmortgage' && p.cash - unmortgageCost(m.i) >= 400);
      return un[0] || find('end');
    }
    default: return moves[0];
  }
}

// ---------- the search adapter ----------
// What a seat's position is worth to it: cash, property (more when it is building a set no one else can finish), houses.
function worth(s, seat) {
  const p = s.seats[seat];
  if (p.out) return 0;
  let w = p.cash;
  for (const i of ownedBy(s, seat)) {
    const sp = SPACES[i];
    let v = s.mort[i] ? sp.price * 0.45 : sp.price;
    if (sp.set) {
      const members = SET_MEMBERS[sp.set];
      const mine = members.filter((j) => s.owner[j] === seat).length;
      const blocked = members.some((j) => s.owner[j] >= 0 && s.owner[j] !== seat);
      if (!blocked) v *= 1 + 0.6 * (mine / members.length) ** 2;
      v += s.level[i] * houseCost(i) * 0.9;
    }
    w += v;
  }
  return w;
}

const adapter = (rounds) => ({
  legalMoves, apply, currentSeat,
  isTerminal: (s) => over(s) || (s.hz > 0 && s.turns >= s.hz),
  reward(s, seat) {
    if (over(s)) return s.winners.includes(seat) ? 1 / s.winners.length : 0;
    const act = activeSeats(s);
    if (!act.includes(seat)) return 0;
    const total = act.reduce((t, i) => t + worth(s, i), 0);
    return Math.min(1, (worth(s, seat) / total) * act.length / 2);
  },
  // Everything is public; only the dice and the card order are unknown, so draw them afresh.
  determinize(s, seat, rng) {
    const d = { ...s, seats: s.seats, decks: { fortune: s.decks.fortune.slice(), town: s.decks.town.slice() }, ev: [] };
    d.r = Math.floor(rng() * 2 ** 31);
    for (const k of ['fortune', 'town']) { const a = d.decks[k]; for (let i = a.length - 1; i > 0; i -= 1) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } }
    d.hz = s.turns + rounds * activeSeats(s).length;
    return d;
  },
});
const ADAPTERS = { medium: adapter(HORIZON_ROUNDS.medium), hard: adapter(HORIZON_ROUNDS.hard) };
export const searchAdapter = (level) => ADAPTERS[level] || ADAPTERS.hard;

const rollout = (s, moves) => heuristic(s, currentSeat(s));
const seedFor = (s) => (s.r ^ (s.turns * 7919) ^ (s.phase.length * 131)) >>> 0;

// One move for the seat to act. opts: { seed, maxMillis } (maxMillis Infinity for tests: then only iterations limit the search).
export function computerMove(s, level, opts = {}) {
  const seat = currentSeat(s), moves = legalMoves(s, seat);
  if (moves.length <= 1) return moves[0];
  const cfg = levelConfig(level);
  const rng = createRng(opts.seed ?? seedFor(s));
  if (cfg.noise && rng() < cfg.noise) return moves[Math.floor(rng() * moves.length)];
  if (!cfg.useSearch) return heuristic(s, seat);
  return search(searchAdapter(level), s, { iterations: cfg.iterations, maxMillis: opts.maxMillis ?? cfg.maxMillis, seed: Math.floor(rng() * 2 ** 31), rolloutPolicy: rollout }).move;
}

// The same, a slice at a time so the page never freezes.
export function computerMoveAsync(s, level, opts = {}) {
  const seat = currentSeat(s), moves = legalMoves(s, seat);
  const cfg = levelConfig(level);
  const rng = createRng(opts.seed ?? seedFor(s));
  if (moves.length <= 1) return Promise.resolve(moves[0]);
  if (cfg.noise && rng() < cfg.noise) return Promise.resolve(moves[Math.floor(rng() * moves.length)]);
  if (!cfg.useSearch) return Promise.resolve(heuristic(s, seat));
  const run = createSearch(searchAdapter(level), s, { iterations: cfg.iterations, maxMillis: opts.maxMillis ?? cfg.maxMillis, seed: Math.floor(rng() * 2 ** 31), rolloutPolicy: rollout });
  return new Promise((resolve) => {
    const tick = () => { if (run.step(40)) resolve(run.result().move); else setTimeout(tick, 0); };
    tick();
  });
}

// For the arena tests: a seeded game and a way to score it.
export const arena = {
  legalMoves, apply, currentSeat, isTerminal: over,
  reward: (s, seat) => (s.winners.includes(seat) ? 1 / s.winners.length : 0),
  initial: (seed, seats) => newGame({ names: Array.from({ length: seats }, (_, i) => `P${i + 1}`), seed, mode: 'quick', rounds: 12 }),
};
export { netWorth, ownsSet };
