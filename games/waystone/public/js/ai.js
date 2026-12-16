// Waystone computer players: Easy / Medium / Hard. Pure (no DOM, no Math.random); every choice is seeded from the game.
// Easy   = the hand-written plan below, with about one move in five replaced by a random legal move.
// Medium = a short determinized search (information-set Monte Carlo tree search, Cowling, Powley and Whitehouse 2012).
// Hard   = a longer search. Both searches play the game out with the hand-written plan.
// Hidden information: the searching seat sees its own hand, every tableau, the market and the hand sizes. Each search
// iteration re-deals the unseen resource cards (other hands plus the deck) and reshuffles the building and event decks.
import { search } from './card-table/ai/ismcts.js';
import { levelConfig } from './card-table/ai/levels.js';
import { createRng } from './card-table/cards.js';
import {
  RESOURCES, COSTS, TARGET, apply, legalMoves, currentSeat, points, handSize, canPay, bankRate, autoDiscard,
  TRAIL_BANNER_AT, GUARD_BANNER_AT,
} from './engine.js';

export const EASY_NOISE = 0.2;

export const budget = (level) => {
  const base = levelConfig(level);
  if (level === 'hard') return { ...base, iterations: 700, maxMillis: 280, noise: 0 };
  if (level === 'medium') return { ...base, iterations: 70, maxMillis: 80, noise: 0 };
  return { ...base, noise: EASY_NOISE };
};

// ---------- the plan (Easy, and every rollout) ----------

// What the seat should save for next, most valuable first.
export function goals(s, seat) {
  const p = s.players[seat];
  const out = [];
  if (p.towns > 0 && s.capitals > 0) out.push('capital');
  if (p.hamlets > 0 && s.market.includes('town')) out.push('town');
  if (s.market.includes('hamlet')) out.push('hamlet');
  const tb = s.trailBanner === null ? TRAIL_BANNER_AT : s.players[s.trailBanner].trails + 1;
  const gb = s.guardBanner === null ? GUARD_BANNER_AT : s.players[s.guardBanner].guards + 1;
  if (s.market.includes('trail') && s.trailBanner !== seat && tb - p.trails <= 2) out.push('trail');
  if (s.market.includes('guard') && s.guardBanner !== seat && gb - p.guards <= 1) out.push('guard');
  if (s.market.includes('trail') && p.trails < 4) out.push('trail');
  if (s.market.includes('guard') && handSize(p.hand) > 7) out.push('guard');
  return out;
}

const missing = (hand, cost) => RESOURCES.filter((r) => (cost[r] || 0) > hand[r]);
// Cards the seat can spare: more than the first goal needs.
function spare(hand, cost) {
  let best = null;
  for (const r of RESOURCES) {
    const extra = hand[r] - (cost[r] || 0);
    if (extra > 0 && (best === null || extra > hand[best] - (cost[best] || 0))) best = r;
  }
  return best;
}

export function heuristicMove(s, moves, rng) {
  const seat = currentSeat(s);
  const p = s.players[seat];
  const first = moves[0];
  if (first.type === 'discard') return first;
  if (first.type === 'give') {
    const plan = COSTS[goals(s, seat)[0]] || {};
    const r = spare(p.hand, plan) || RESOURCES.find((x) => p.hand[x] > 0);
    return moves.find((m) => m.cards[r]) || first;
  }
  if (first.type === 'accept' || first.type === 'decline') {
    const o = s.offer;
    if (first.type !== 'accept') return first;
    if (points(s, o.from) >= TARGET - 2) return { type: 'decline' };
    const plan = COSTS[goals(s, seat)[0]] || {};
    const keep = (plan[o.take] || 0) >= p.hand[o.take];
    return keep && !(rng && rng() < 0.2) ? { type: 'decline' } : first;
  }
  const builds = moves.filter((m) => m.type === 'build');
  const want = goals(s, seat);
  for (const g of want) {
    const b = builds.find((m) => m.kind === g);
    if (b) return b;
  }
  if (builds.length && handSize(p.hand) > 8) return builds[0];
  const target = want[0] ? COSTS[want[0]] : null;
  if (target) {
    const need = missing(p.hand, target);
    if (need.length) {
      const give = spare(p.hand, target);
      const bank = moves.find((m) => m.type === 'bank' && need.includes(m.take) && p.hand[m.give] - (target[m.give] || 0) >= bankRate(p));
      if (bank) return bank;
      if (give && !s.traded) {
        // ask the player with the most cards, who is least likely to be short of it
        let to = -1;
        for (let o = 0; o < s.players.length; o += 1) if (o !== seat && (to < 0 || handSize(s.players[o].hand) > handSize(s.players[to].hand))) to = o;
        const offer = moves.find((m) => m.type === 'offer' && m.to === to && m.give === give && m.take === need[0]);
        if (offer && !(rng && rng() < 0.3)) return offer;
      }
    }
  }
  return moves[moves.length - 1]; // end the turn
}

// ---------- search adapter ----------

// The moves the search considers: every build, the end of the turn, and bank swaps and offers that fill a gap in a goal.
function searchMoves(s) {
  const moves = legalMoves(s);
  if (s.pending.length || s.offer || moves.length <= 1) return moves;
  const seat = currentSeat(s);
  const p = s.players[seat];
  const need = new Set();
  for (const g of goals(s, seat).slice(0, 3)) for (const r of missing(p.hand, COSTS[g])) need.add(r);
  let most = -1;
  for (let o = 0; o < s.players.length; o += 1) if (o !== seat && (most < 0 || handSize(s.players[o].hand) > handSize(s.players[most].hand))) most = o;
  const kept = moves.filter((m) => m.type === 'build' || m.type === 'end'
    || (m.type === 'bank' && need.has(m.take) && !need.has(m.give))
    || (m.type === 'offer' && m.to === most && need.has(m.take) && !need.has(m.give) && p.hand[m.give] >= 2));
  return kept.length ? kept : moves;
}

const shuffleWith = (list, rng) => {
  const out = list.slice().sort();
  for (let i = out.length - 1; i > 0; i -= 1) { const j = Math.floor(rng() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
};

// Re-deals every resource card the seat cannot see (keeping hand sizes) and reshuffles the hidden decks.
export function determinize(s, seat, rng) {
  const pool = [...s.deck];
  s.players.forEach((p, o) => { if (o !== seat) for (const r of RESOURCES) for (let k = 0; k < p.hand[r]; k += 1) pool.push(r); });
  // An open offer shows one card of the offerer's hand: keep it there.
  const shown = s.offer && s.offer.from !== seat ? s.offer : null;
  if (shown) pool.splice(pool.indexOf(shown.give), 1);
  const mixed = shuffleWith(pool, rng);
  let at = 0;
  const players = s.players.map((p, o) => {
    if (o === seat) return { ...p, hand: { ...p.hand } };
    const hand = { clay: 0, pine: 0, fleece: 0, barley: 0, iron: 0 };
    let k = handSize(p.hand);
    if (shown && o === shown.from) { hand[shown.give] += 1; k -= 1; }
    for (; k > 0; k -= 1) hand[mixed[at++]] += 1;
    return { ...p, hand };
  });
  return { ...s, players, deck: mixed.slice(at), buildDeck: shuffleWith(s.buildDeck, rng), events: shuffleWith(s.events, rng) };
}

function reward(s, seat) {
  if (s.phase !== 'play') return s.winner === seat ? 1 : 0.1 * Math.min(1, points(s, seat) / TARGET);
  let best = 0;
  for (let o = 0; o < s.players.length; o += 1) if (o !== seat) best = Math.max(best, points(s, o));
  const lead = points(s, seat) - best;
  return Math.max(0, Math.min(1, 0.5 + lead / 10 + handSize(s.players[seat].hand) / 200));
}

export const waystoneAdapter = {
  legalMoves: (s) => searchMoves(s),
  apply: (s, m) => apply(s, m),
  isTerminal: (s) => s.phase !== 'play',
  currentSeat: (s) => currentSeat(s),
  reward,
  determinize,
};

// ---------- choosing a move ----------

const randomOf = (list, rng) => list[Math.floor(rng() * list.length)];
const rngFor = (game, tag) => createRng(`${game.seed}:${game.turns}:${game.log.length}:${game.shuffles}:${currentSeat(game)}:${tag}:${JSON.stringify(game.players[currentSeat(game)].hand)}`);
const rollout = (s, moves, rng) => heuristicMove(s, moves, rng);
const searchOpts = (cfg, maxMillis, seed) => ({ iterations: cfg.iterations, maxMillis, seed, rolloutPolicy: rollout, maxRolloutSteps: 160 });

// Event answers for a computer are chosen by the plan, never searched (the rules say they resolve at once).
export function computerMove(game, level = 'hard', { maxMillis } = {}) {
  const moves = legalMoves(game);
  if (moves.length <= 1) return moves[0];
  const cfg = budget(level);
  const rng = rngFor(game, level);
  if (game.pending.length) return heuristicMove(game, moves, rng);
  if (!cfg.useSearch) return rng() < cfg.noise ? randomOf(searchMoves(game), rng) : heuristicMove(game, moves);
  const small = searchMoves(game);
  if (small.length <= 1) return small[0];
  return search(waystoneAdapter, game, searchOpts(cfg, maxMillis ?? cfg.maxMillis, Math.floor(rng() * 2 ** 31))).move;
}

// The same choice for the browser, searched in slices with a yield between them so taps stay responsive.
export async function computerMoveAsync(game, level = 'hard', { yieldTo = (fn) => setTimeout(fn, 0), sliceMillis = 40 } = {}) {
  const cfg = budget(level);
  const moves = game.phase === 'play' ? searchMoves(game) : [];
  if (game.phase !== 'play' || !cfg.useSearch || game.pending.length || moves.length <= 1) return computerMove(game, level);
  const rng = rngFor(game, level);
  const t0 = performance.now();
  const totals = new Map();
  let done = 0, slice = Math.min(30, cfg.iterations);
  while (done < cfg.iterations && performance.now() - t0 < cfg.maxMillis) {
    const left = cfg.maxMillis - (performance.now() - t0);
    const r = search(waystoneAdapter, game, { ...searchOpts(cfg, Math.min(sliceMillis, left), Math.floor(rng() * 2 ** 31)), iterations: slice });
    for (const c of r.children) {
      const key = JSON.stringify(c.move);
      const t = totals.get(key) || { move: c.move, visits: 0, sum: 0 };
      t.visits += c.visits; t.sum += c.visits * c.value;
      totals.set(key, t);
    }
    done += r.iterations;
    if (!r.iterations) break;
    const perIt = Math.max(0.01, (performance.now() - t0) / done);
    slice = Math.max(10, Math.min(cfg.iterations - done, Math.floor(sliceMillis / perIt)));
    await new Promise((res) => yieldTo(res));
  }
  let best = null;
  for (const t of totals.values()) if (!best || t.visits > best.visits || (t.visits === best.visits && t.sum > best.sum)) best = t;
  return best ? best.move : moves[0];
}

// A whole-game adapter for card-table/ai/measure.js: the winner scores 1.
export function gameArena(engine, { players = 3 } = {}) {
  return {
    initial: (seed, seats = players) => engine.newGame({ names: Array.from({ length: seats }, (_, i) => `p${i}`), seed: `arena${seed}` }),
    legalMoves: (g) => engine.legalMoves(g),
    apply: engine.apply,
    isTerminal: (g) => g.phase !== 'play',
    currentSeat: (g) => engine.currentSeat(g),
    reward: (g, seat) => (g.winner === seat ? 1 : 0),
    determinize: (g) => g,
  };
}
export { autoDiscard, canPay };
