// Waystone computer players: Easy / Medium / Hard. Pure (no DOM, no Math.random); every choice is seeded from the game.
// Everything is face up except the order of the stone pile, and no level reads it.
// Easy   = takes the move that looks best right now, but about one move in three is a random one.
// Medium = always takes the move that looks best right now.
// Hard   = also asks what the next player could do with what it leaves behind.
import { createRng } from './card-table/cards.js';
import {
  KINDS, WEIGHTS, CAP_POINT, apply, legalMoves, standing, totalWeight, weightOf,
} from './engine.js';

export const EASY_NOISE = 0.35;
export const HARD_WIDTH = 6;
export const HARD_TRIES = 4;

// What a waystone still in the air is worth to each seat: the prize for the place held, discounted while it is low.
function promise(w, seats) {
  const out = Array(seats).fill(0);
  if (!w || !w.stones.length) return out;
  const rows = standing(w);
  const fill = Math.min(1, totalWeight(w) / w.height);
  const sure = 0.25 + 0.55 * fill;
  const lead = rows[0].weight - (rows[1]?.weight || 0);
  const hold = Math.min(1, 0.6 + lead * 0.1);
  out[rows[0].seat] += w.first * sure * hold;
  out[rows[0].seat] += w.second * sure * (1 - hold);
  if (rows[1]) { out[rows[1].seat] += w.second * sure * hold + (w.first - w.second) * sure * (1 - hold); }
  return out;
}

// Points banked plus points in the air, mine against the best of the others.
export function worth(s, seat) {
  const n = s.names.length;
  const all = s.scores.slice();
  for (const w of s.road) promise(w, n).forEach((v, i) => { all[i] += v; });
  if (s.pocket[seat]) all[seat] += 0.35 * s.pocket[seat].n;
  let best = -Infinity;
  for (let o = 0; o < n; o += 1) if (o !== seat) best = Math.max(best, all[o]);
  const lead = all[seat] - best;
  if (s.phase === 'over') return s.winners.includes(seat) ? 1000 + lead : -1000 + lead;
  return lead;
}

// The most the next player could gain at once: finishing a waystone with any stone they can see.
function threat(s, seat) {
  if (s.phase !== 'play') return 0;
  const next = s.turn;
  const stones = [...s.quarry, s.pocket[next]].filter(Boolean);
  let worst = 0;
  for (const w of s.road) {
    if (!w) continue;
    for (const stone of stones) {
      const weight = weightOf(stone, w);
      if (totalWeight(w) + weight < w.height) continue;
      const after = { ...w, stones: [...w.stones, { seat: next, w: weight }] };
      const [first, second] = standing(after);
      let gain = CAP_POINT;
      if (first.seat === next) gain += w.first;
      else if (second?.seat === next) gain += w.second;
      const lost = first.seat === seat ? 0 : (promise(w, s.names.length)[seat] || 0);
      worst = Math.max(worst, gain * 0.6 + lost * 0.5);
    }
  }
  // the stone that replaces the one taken is unseen: allow a little for a nearly finished waystone
  const close = s.road.filter((w) => w && w.height - totalWeight(w) <= 2).length;
  return worst + close * 0.2;
}

// The order of the pile is hidden, so no level may look at it: this deals a made-up pile to think with.
function guess(s, rng) {
  const pile = [];
  for (let i = 0; i < 12; i += 1) pile.push({ kind: KINDS[Math.floor(rng() * KINDS.length)], n: WEIGHTS[Math.floor(rng() * WEIGHTS.length)] });
  return { ...s, pile, spent: [] };
}

// Every move with the position it leads to, best first.
function ranked(game) {
  const seat = game.turn;
  return legalMoves(game)
    .map((move) => { const after = apply(game, move); return { move, after, value: worth(after, seat) }; })
    .sort((a, b) => b.value - a.value);
}

// Hard plays each promising move forward, with everyone else (and then itself) taking what looks best, and keeps the
// move that ends up furthest ahead on average.
function looked(game, rng) {
  const seat = game.turn;
  const picks = ranked(guess(game, rng)).slice(0, HARD_WIDTH);
  const totals = picks.map(() => 0);
  for (let t = 0; t < HARD_TRIES; t += 1) {
    const seen = guess(game, rng);
    picks.forEach((c, i) => {
      let s = apply(seen, c.move);
      for (let k = 0; k < game.names.length && s.phase === 'play'; k += 1) s = apply(s, ranked(s)[0].move);
      totals[i] += worth(s, seat);
    });
  }
  return picks.map((c, i) => ({ move: c.move, value: c.value + totals[i] / HARD_TRIES }));
}

export function computerMove(game, level = 'hard') {
  const moves = legalMoves(game);
  if (moves.length <= 1) return moves[0];
  const rng = createRng(`${game.seed}:${game.turns}:${level}`);
  if (level === 'easy' && rng() < EASY_NOISE) return moves[Math.floor(rng() * moves.length)];
  const list = level === 'hard' ? looked(game, rng) : ranked(guess(game, rng));
  let best = null;
  for (const c of list) {
    const value = c.value + rng() * 0.01;
    if (!best || value > best.value) best = { move: c.move, value };
  }
  return best.move;
}

export function gameArena(engine, { players = 3 } = {}) {
  return {
    initial: (seed, seats = players) => engine.newGame({ names: Array.from({ length: seats }, (_, i) => `p${i}`), seed: `arena${seed}` }),
    legalMoves: (g) => engine.legalMoves(g),
    apply: engine.apply,
    isTerminal: (g) => g.phase !== 'play',
    currentSeat: (g) => engine.currentSeat(g),
    reward: (g, seat) => (g.winners.includes(seat) ? 1 / g.winners.length : 0),
    determinize: (g) => g,
  };
}
