// Eights Wild computer opponent: Easy / Medium / Hard. Pure (no DOM, no Math.random); every choice is seeded from the game.
// Easy  = the engine's simple computer with about one move in four replaced by a random legal move.
// Medium = a short determinized search (information-set Monte Carlo tree search, Cowling, Powley and Whitehouse 2012).
// Hard  = a longer search. Both searches play the rest of the round with the hand-written heuristic below.
// Hidden information: the searching seat sees its own hand, the discard and the other hands' sizes only. Every search
// iteration re-deals the unseen cards (other hands plus the stock) at random, respecting what draws have revealed
// (a player who had to draw held no card of the live suit or rank, and no eight; see engine voids).
import { search } from './card-table/ai/ismcts.js';
import { levelConfig } from './card-table/ai/levels.js';
import { createRng, SUITS } from './card-table/cards.js';
import { apply, legalMoves, botMove, points, handPoints } from './engine.js';

export const EASY_NOISE = 0.25;

// Hard's 280 ms cap binds first on a phone; the iteration count is the ceiling on a fast machine.
export const budget = (level) => {
  const base = levelConfig(level);
  if (level === 'hard') return { ...base, iterations: 1500, maxMillis: 280, noise: EASY_NOISE * 0 };
  if (level === 'medium') return { ...base, iterations: 120, maxMillis: 90, noise: 0 };
  return { ...base, noise: EASY_NOISE };
};

// ---------- heuristic ----------

const unseenBySuit = (s, hand) => {
  const seen = { clubs: 0, diamonds: 0, hearts: 0, spades: 0 };
  for (const c of hand) seen[c.suit] += 1;
  for (const c of s.discard) seen[c.suit] += 1;
  return seen; // cards of the suit already in view; 13 - seen is how many are hidden
};

// What holding back an eight is worth, by the smallest other hand: an eight left in hand costs 50 points, so the nearer
// someone is to going out the cheaper it is to spend one (two eights cannot both be dumped on the last turn).
const EIGHT_COST = [6, 6, 10, 16, 24, 32, 40];

// Picks one move for the seat to act. `rng` (optional) adds a little variety inside rollouts.
export function heuristicMove(s, moves, rng) {
  if (moves[0].type !== 'play') return moves[0];
  const seat = s.turn;
  const hand = s.hands[seat];
  const n = s.hands.length;
  const seen = unseenBySuit(s, hand);
  let minOpp = 99;
  for (let o = 0; o < n; o += 1) if (o !== seat && s.hands[o].length < minOpp) minOpp = s.hands[o].length;
  const nextCount = s.hands[(seat + 1) % n].length;
  const threat = minOpp <= 1;
  let best = null, bestScore = -Infinity;
  for (const m of moves) {
    const card = hand.find((c) => c.id === m.id);
    const eight = card.rank === '8';
    const suit = eight ? m.suit : card.suit;
    let follow = 0, sameRank = 0;
    for (const c of hand) {
      if (c === card || c.rank === '8') continue;
      if (c.suit === suit || (!eight && c.rank === card.rank)) follow += 1;
      if (!eight && c.rank === card.rank) sameRank += 1;
    }
    let score = follow * 3 + (hand.length === 1 ? 1000 : 0);
    if (eight) {
      score -= EIGHT_COST[Math.min(minOpp, EIGHT_COST.length - 1)];
      score += hand.filter((c) => c.suit === suit && c.rank !== '8').length;
    } else {
      score += points(card) * 0.6 - sameRank * 0.5;
    }
    // block the player about to go out, or the one next in turn: leave a suit that is mostly in view
    const pressure = nextCount <= 2 ? 1 : threat ? 0.6 : 0.15;
    score += pressure * (seen[suit] - 6) * 0.8;
    if (rng) score += rng() * 0.6;
    if (score > bestScore) { bestScore = score; best = m; }
  }
  return best;
}

// ---------- search adapter ----------

const byId = (a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

// Re-deals every card the searching seat cannot see, keeping hand sizes, using what draws revealed.
function determinize(s, seat, rng) {
  const n = s.hands.length;
  const pool = [];
  for (let o = 0; o < n; o += 1) if (o !== seat) pool.push(...s.hands[o]);
  pool.push(...s.stock);
  pool.sort(byId); // the order of the real hidden cards must not leak
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const taken = new Array(pool.length).fill(false);
  const hands = s.hands.map((h) => h);
  for (let o = 0; o < n; o += 1) {
    if (o === seat) continue;
    const need = s.hands[o].length;
    const voids = (s.voids && s.voids[o]) || [];
    // Draw i proved the seat then held no eight and nothing matching that draw's suit or rank, so any such card it
    // holds now came from that draw or a later one: at most (draws on record - i) of them, the newest draw allowing one.
    const k = voids.length;
    const count = new Array(k).fill(0);
    const hand = [];
    for (let i = 0; i < pool.length && hand.length < need; i += 1) {
      if (taken[i]) continue;
      const c = pool[i];
      let ok = true;
      for (let v = 0; v < k && ok; v += 1) if ((c.rank === '8' || c.suit === voids[v].suit || c.rank === voids[v].rank) && count[v] >= k - v) ok = false;
      if (!ok) continue;
      for (let v = 0; v < k; v += 1) if (c.rank === '8' || c.suit === voids[v].suit || c.rank === voids[v].rank) count[v] += 1;
      taken[i] = true; hand.push(c);
    }
    for (let i = 0; i < pool.length && hand.length < need; i += 1) if (!taken[i]) { taken[i] = true; hand.push(pool[i]); }
    hands[o] = hand;
  }
  const stock = pool.filter((_, i) => !taken[i]);
  return { ...s, hands, stock };
}

// Reward in [0, 1] for `seat`: a reading of its chance to win the GAME, not the round. The round winner takes the points
// left in the other hands and the game runs to 100, so a round lost with a light hand is worth far more than one lost
// holding an eight. A finished game scores 1 or 0; otherwise the lead over the best other seat sets the value, 0.5 when level.
// Mid-round (a search that stops early) the points still in hand stand in for the round's result.
const SCALE = 120; // a 60-point lead reads as a near-certain game
const lead = (s, seat, inHand) => {
  const standing = (o) => s.scores[o] - inHand * handPoints(s.hands[o]);
  let other = -Infinity;
  for (let o = 0; o < s.scores.length; o += 1) if (o !== seat && standing(o) > other) other = standing(o);
  return standing(seat) - other;
};
function reward(s, seat) {
  if (s.phase === 'game-over') return s.winner === seat ? 1 : 0;
  const d = s.phase === 'play' ? lead(s, seat, 0.5) : lead(s, seat, 0);
  return Math.max(0.02, Math.min(0.98, 0.5 + d / SCALE));
}

export const eightsAdapter = {
  legalMoves: (s) => legalMoves(s),
  apply: (s, m) => apply(s, m),
  isTerminal: (s) => s.phase !== 'play',
  currentSeat: (s) => s.turn,
  reward,
  determinize,
};

// ---------- choosing a move ----------

const randomOf = (list, rng) => list[Math.floor(rng() * list.length)];
const rngFor = (game, tag) => createRng(`${game.seed}:${game.round}:${game.moves}:${tag}`);
const rollout = (s, moves, rng) => heuristicMove(s, moves, rng);
const searchOpts = (cfg, maxMillis, seed) => ({ iterations: cfg.iterations, maxMillis, seed, rolloutPolicy: rollout, maxRolloutSteps: 80 });

// The engine move for the seat to act. Synchronous: Node, tests, short searches.
export function computerMove(game, level = 'hard', { maxMillis } = {}) {
  if (game.phase === 'round-over') return { type: 'nextRound' };
  const moves = legalMoves(game);
  if (moves.length <= 1) return moves[0];
  const cfg = budget(level);
  const rng = rngFor(game, level);
  if (!cfg.useSearch) return rng() < cfg.noise ? randomOf(moves, rng) : botMove(game);
  return search(eightsAdapter, game, searchOpts(cfg, maxMillis ?? cfg.maxMillis, Math.floor(rng() * 2 ** 31))).move;
}

// The same choice for the browser. The search runs in slices with a yield between them so taps stay responsive;
// separate slices are combined by summing their root visit counts.
export async function computerMoveAsync(game, level = 'hard', { yieldTo = (fn) => setTimeout(fn, 0), sliceMillis = 40 } = {}) {
  const cfg = budget(level);
  const moves = game.phase === 'play' ? legalMoves(game) : [];
  if (game.phase !== 'play' || !cfg.useSearch || moves.length <= 1) return computerMove(game, level);
  const rng = rngFor(game, level);
  const t0 = performance.now();
  const totals = new Map();
  let done = 0, slice = Math.min(40, cfg.iterations);
  while (done < cfg.iterations && performance.now() - t0 < cfg.maxMillis) {
    const left = cfg.maxMillis - (performance.now() - t0);
    const r = search(eightsAdapter, game, { ...searchOpts(cfg, Math.min(sliceMillis, left), Math.floor(rng() * 2 ** 31)), iterations: slice });
    for (const c of r.children) {
      const key = JSON.stringify(c.move);
      const t = totals.get(key) || { move: c.move, visits: 0, sum: 0 };
      t.visits += c.visits; t.sum += c.visits * c.value;
      totals.set(key, t);
    }
    done += r.iterations;
    if (!r.iterations) break;
    const perIt = Math.max(0.01, (performance.now() - t0) / done);
    slice = Math.max(20, Math.min(cfg.iterations - done, Math.floor(sliceMillis / perIt)));
    await new Promise((res) => yieldTo(res));
  }
  let best = null;
  for (const t of totals.values()) if (!best || t.visits > best.visits || (t.visits === best.visits && t.sum > best.sum)) best = t;
  return best ? best.move : moves[0];
}

// ---------- measuring (tests and tools) ----------

// A whole-game adapter for card-table/ai/arena.js: play rounds to the 100-point target; the winner scores 1.
export function gameArena(engine, { players = 4 } = {}) {
  return {
    initial: (seed, seats = players) => engine.newGame({ names: Array.from({ length: seats }, (_, i) => `p${i}`), seed: `arena${seed}` }),
    legalMoves: (g) => engine.legalMoves(g),
    apply: engine.apply,
    isTerminal: (g) => g.phase === 'game-over',
    currentSeat: (g) => g.turn,
    reward: (g, seat) => (g.winner === seat ? 1 : 0),
    determinize: (g) => g,
  };
}
export { SUITS };
