// Spades computer opponents: Easy, Medium and Hard. Our own code (see docs/ai-core.md for the shared search and its credit).
//
// Easy plays the simple computer in engine.js and a random legal card one time in five. Medium and Hard run information-set
// Monte Carlo tree search (card-table/ai/ismcts.js) over a compact copy of the hand, with a fast partner-aware heuristic
// player making the rollouts. Bidding is by heuristics at every level; Hard also plays out the hand many times to decide a
// bid and whether Nil is safe. The search deals unseen cards afresh each iteration and reads other hands for their size only.
import { standardDeck, createRng } from './card-table/cards.js';
import { search } from './card-table/ai/ismcts.js';
import { levelConfig } from './card-table/ai/levels.js';
import { botBid, botPlay, legalPlays, estimateTricks, scoreTeam, partnerOf, teamOf } from './engine.js';

// ---------- compact cards: suit * 13 + rank (2 low .. ace high); suits spades 0 (trump), hearts 1, clubs 2, diamonds 3 ----------
const SUIT_IDX = { spades: 0, hearts: 1, clubs: 2, diamonds: 3 };
const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const suitOf = (c) => (c / 13) | 0;
const rk = (c) => c % 13;
const CARDS = standardDeck().map((card) => ({ card, n: SUIT_IDX[card.suit] * 13 + RANKS.indexOf(card.rank) }));
const ID_TO_N = new Map(CARDS.map(({ card, n }) => [card.id, n]));
const N_TO_ID = [];
CARDS.forEach(({ card, n }) => { N_TO_ID[n] = card.id; });
export const toN = (id) => ID_TO_N.get(id);
export const toId = (n) => N_TO_ID[n];
const idSuit = (id) => ({ S: 0, H: 1, C: 2, D: 3 }[id.slice(-1)]);

const bit = (n) => (n < 26 ? [1 << n, 0] : [0, 1 << (n - 26)]);
const isPlayed = (s, n) => (n < 26 ? (s.lo >> n) & 1 : (s.hi >> (n - 26)) & 1) === 1;

// ---------- the search adapter ----------
// state: { hands, trick: [n], tl, turn, trickNo, broken, taken: [4], bids: [4], bags: [2], lo, hi, voids: [4 suit masks] }

function legal(s, seat) {
  const hand = s.hands[seat];
  if (!s.trick.length) {
    if (s.broken) return hand;
    const rest = hand.filter((c) => suitOf(c) !== 0);
    return rest.length ? rest : hand;
  }
  const led = suitOf(s.trick[0]);
  const follow = hand.filter((c) => suitOf(c) === led);
  return follow.length ? follow : hand;
}

function winnerIndex(trick) {
  const led = suitOf(trick[0]);
  let bi = 0;
  for (let i = 1; i < trick.length; i += 1) {
    const a = trick[i], b = trick[bi];
    const sa = suitOf(a), sb = suitOf(b);
    if (sa === sb ? rk(a) > rk(b) : sa === 0 && sb !== 0) bi = i;
    else if (sb !== 0 && sb !== led && sa === led) bi = i;
  }
  return bi;
}

function applyPlay(s, card) {
  const seat = s.turn;
  const hands = s.hands.slice();
  hands[seat] = s.hands[seat].filter((c) => c !== card);
  const [blo, bhi] = bit(card);
  let voids = s.voids;
  if (s.trick.length && suitOf(card) !== suitOf(s.trick[0]) && !(voids[seat] & (1 << suitOf(s.trick[0])))) {
    voids = voids.slice();
    voids[seat] |= 1 << suitOf(s.trick[0]);
  }
  const trick = s.trick.concat([card]);
  const next = { ...s, hands, voids, lo: s.lo | blo, hi: s.hi | bhi, broken: s.broken || suitOf(card) === 0, trick };
  if (trick.length < 4) { next.turn = (seat + 1) % 4; return next; }
  const winner = (s.tl + winnerIndex(trick)) % 4;
  const taken = s.taken.slice();
  taken[winner] += 1;
  next.taken = taken;
  next.trick = [];
  next.trickNo = s.trickNo + 1;
  next.tl = winner;
  next.turn = winner;
  return next;
}

const teamResults = (s) => [0, 1].map((team) => scoreTeam({ bids: s.bids, taken: s.taken, team, bags: s.bags[team] }));

// 0.5 when both sides gain the same from the hand; a 300 point swing is a certain win or loss.
function reward(s, seat) {
  const [a, b] = teamResults(s);
  const diff = (teamOf(seat) === 0 ? a.gain - b.gain : b.gain - a.gain) + (s.base ? (s.base[teamOf(seat)] - s.base[1 - teamOf(seat)]) * 0 : 0);
  return Math.max(0, Math.min(1, 0.5 + diff / 300));
}

// The sure way to deal the unseen cards when the quick random deals above all fail: every unseen card lands in exactly one
// hand and every hand is the right size, so an iteration never runs on placeholder cards. A card goes to a seat not known
// to be out of its suit; when those seats are full, a card already placed there is moved on to make room (an augmenting
// path), which finds a deal that honours every void whenever one exists. Only a card that fits nowhere is placed against a void.
export function fillDeal(s, seat, pool, need, rng) {
  const hands = [[], [], [], []];
  const fixed = new Set();
  for (let i = 0; i < 4; i += 1) {
    if (i === seat || !s.known) continue;
    for (const c of s.known[i]) if (pool.includes(c) && hands[i].length < need[i]) { hands[i].push(c); fixed.add(c); }
  }
  const free = pool.filter((c) => !fixed.has(c));
  for (let i = free.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [free[i], free[j]] = [free[j], free[i]];
  }
  const allowed = (c, i) => i !== seat && !(s.voids[i] & (1 << suitOf(c)));
  const place = (c, seen) => {
    for (let i = 0; i < 4; i += 1) if (allowed(c, i) && hands[i].length < need[i]) { hands[i].push(c); return true; }
    for (let i = 0; i < 4; i += 1) {
      if (!allowed(c, i) || seen.has(i)) continue;
      seen.add(i);
      for (const d of hands[i].slice()) {
        if (fixed.has(d) || !place(d, seen)) continue;
        hands[i].splice(hands[i].indexOf(d), 1);
        hands[i].push(c);
        return true;
      }
    }
    return false;
  };
  const stuck = free.filter((c) => !place(c, new Set()));
  for (const c of stuck) {
    let pick = -1;
    for (let i = 0; i < 4; i += 1) if (i !== seat && (pick < 0 || need[i] - hands[i].length > need[pick] - hands[pick].length)) pick = i;
    hands[pick].push(c);
  }
  const out = s.hands.slice();
  for (let i = 0; i < 4; i += 1) if (i !== seat) out[i] = hands[i];
  return { ...s, hands: out };
}

function determinize(s, seat, rng) {
  const mine = new Set(s.hands[seat]);
  const pool = [];
  for (let n = 0; n < 52; n += 1) if (!isPlayed(s, n) && !mine.has(n)) pool.push(n);
  const need = s.hands.map((h, i) => (i === seat ? 0 : h.length));
  const out = s.hands.slice();
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const left = need.slice();
    const hands = [[], [], [], []];
    const free = pool.slice();
    for (let i = free.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [free[i], free[j]] = [free[j], free[i]];
    }
    const homes = (c) => {
      let n = 0;
      for (let i = 0; i < 4; i += 1) if (i !== seat && left[i] > 0 && !(s.voids[i] & (1 << suitOf(c)))) n += 1;
      return n;
    };
    free.sort((a, b) => homes(a) - homes(b));
    let ok = true;
    for (const c of free) {
      const seats = [];
      let total = 0;
      for (let i = 0; i < 4; i += 1) if (i !== seat && left[i] > 0 && !(s.voids[i] & (1 << suitOf(c)))) { seats.push(i); total += left[i]; }
      if (!seats.length) { ok = false; break; }
      let r = rng() * total;
      let pick = seats[0];
      for (const i of seats) { r -= left[i]; if (r < 0) { pick = i; break; } }
      hands[pick].push(c);
      left[pick] -= 1;
    }
    if (ok) {
      for (let i = 0; i < 4; i += 1) if (i !== seat) out[i] = hands[i];
      return { ...s, hands: out };
    }
  }
  return fillDeal(s, seat, pool, need, rng);
}

export const spadesAdapter = {
  legalMoves: (s, seat) => legal(s, seat),
  apply: applyPlay,
  isTerminal: (s) => s.trickNo >= 13,
  reward,
  currentSeat: (s) => s.turn,
  determinize,
  moveKey: (m) => m,
};

// ---------- the fast heuristic player ----------

const lowestOf = (cards) => cards.reduce((a, b) => (rk(b) < rk(a) ? b : a));
const highestOf = (cards) => cards.reduce((a, b) => (rk(b) > rk(a) ? b : a));

function isMaster(s, card, hand) {
  const suit = suitOf(card);
  for (let r = rk(card) + 1; r < 13; r += 1) {
    const c = suit * 13 + r;
    if (!isPlayed(s, c) && !hand.includes(c)) return false;
  }
  return true;
}

// Tricks the seat's team still has to win for its contract (a Nil bidder's tricks do not count towards it).
function needed(s, seat) {
  const t = seat % 2;
  let contract = 0, counted = 0;
  for (const x of [t, t + 2]) if (s.bids[x] > 0) { contract += s.bids[x]; counted += s.taken[x]; }
  return contract - counted;
}

export function heuristicPlay(s, moves, rng) {
  if (moves.length === 1) return moves[0];
  if (rng() < 0.05) return moves[Math.floor(rng() * moves.length)];
  const seat = s.turn;
  const hand = s.hands[seat];
  const partner = (seat + 2) % 4;
  const partnerNil = s.bids[partner] === 0 && s.taken[partner] === 0;
  const need = needed(s, seat);
  const trick = s.trick;
  const side = moves.filter((c) => suitOf(c) !== 0);

  if (s.bids[seat] === 0 && s.taken[seat] === 0) {
    if (!trick.length) return lowestOf(side.length ? side : moves);
    const led = suitOf(trick[0]);
    const wi = winnerIndex(trick);
    const w = trick[wi];
    const follow = moves.filter((c) => suitOf(c) === led);
    if (follow.length) {
      const under = follow.filter((c) => suitOf(w) === led && rk(c) < rk(w));
      return under.length ? highestOf(under) : lowestOf(follow);
    }
    if (side.length) return highestOf(side);
    const under = moves.filter((c) => suitOf(w) === 0 && rk(c) < rk(w));
    return under.length ? highestOf(under) : lowestOf(moves);
  }

  if (!trick.length) {
    if (need > 0 || partnerNil) {
      const masters = side.filter((c) => isMaster(s, c, hand));
      if (masters.length) return highestOf(masters);
      const sm = moves.filter((c) => suitOf(c) === 0 && isMaster(s, c, hand));
      if (sm.length && s.broken && need > 0) return sm[0];
    }
    if (!side.length) return need > 0 ? highestOf(moves) : lowestOf(moves);
    // lead small from the shortest side suit
    let bestSuit = -1, bestN = 99;
    for (let su = 1; su < 4; su += 1) {
      const n = side.filter((c) => suitOf(c) === su).length;
      if (n > 0 && n < bestN) { bestN = n; bestSuit = su; }
    }
    return lowestOf(side.filter((c) => suitOf(c) === bestSuit));
  }

  const led = suitOf(trick[0]);
  const wi = winnerIndex(trick);
  const w = trick[wi];
  const winSeat = (s.tl + wi) % 4;
  const beats = (c) => (suitOf(c) === suitOf(w) ? rk(c) > rk(w) : suitOf(c) === 0);
  const winners = moves.filter(beats);
  const partnerWinning = winSeat === partner;
  if (partnerNil && partnerWinning && winners.length) return lowestOf(winners);
  if (partnerWinning) return lowestOf(side.length ? side : moves);
  if (winners.length && need > 0) return lowestOf(winners);
  if (winners.length) {
    const follow = moves.filter((c) => suitOf(c) === led);
    if (follow.length) return lowestOf(follow);
  }
  const pool = side.length ? side : moves;
  let best = pool[0], bestKey = -Infinity;
  for (const c of pool) {
    let n = 0;
    for (const h of hand) if (suitOf(h) === suitOf(c)) n += 1;
    const key = n * 20 - rk(c);
    if (key > bestKey) { bestKey = key; best = c; }
  }
  return best;
}

// ---------- from the engine's state to the search state ----------

export function toSearchState(game, seat) {
  const hands = game.hands.map((h, i) => (i === seat ? h.map((c) => toN(c.id)) : h.map(() => 0)));
  let lo = 0, hi = 0;
  const voids = [0, 0, 0, 0];
  const watch = (plays) => {
    if (!plays.length) return;
    const led = idSuit(plays[0][1]);
    for (const [who, id] of plays) {
      const [a, b] = bit(toN(id)); lo |= a; hi |= b;
      if (idSuit(id) !== led) voids[who] |= 1 << led;
    }
  };
  for (const plays of game.log || []) watch(plays);
  watch(game.trick.map((p) => [p.seat, p.card.id]));
  const tl = game.trick.length ? game.trick[0].seat : game.turn;
  return {
    hands, trick: game.trick.map((p) => toN(p.card.id)), tl, turn: game.turn, trickNo: game.trickNo, broken: game.broken,
    taken: game.taken.slice(), bids: game.bids.slice(), bags: game.bags.slice(), lo, hi, voids,
  };
}

// ---------- bidding ----------

// A bid from the hand and what the table has bid. Medium and Hard play the hand out against dealt hands (14 and 36 times) to find
// the tricks it really wins and whether Nil is safe; Easy uses the simple computer's bid.
export function chooseBid(game, seat, level) {
  if (level === 'easy') return botBid(game, seat);
  const hand = game.hands[seat];
  const partnerBid = game.bids[partnerOf(seat)];
  const est = estimateTricks(hand);
  return playoutBid(game, seat, partnerBid, est, level === 'hard' ? 36 : 14);
}

function playoutBid(game, seat, partnerBid, est, runs) {
  const rng = createRng(`${game.seed}:${game.hand}:bid:${seat}`);
  const mine = game.hands[seat].map((c) => toN(c.id));
  const rest = [];
  for (let n = 0; n < 52; n += 1) if (!mine.includes(n)) rest.push(n);
  let tricks = 0, nilSafe = 0;
  const guess = (cards) => Math.max(1, Math.min(7, Math.round(estimateFromInts(cards))));
  for (let k = 0; k < runs; k += 1) {
    const deck = rest.slice();
    for (let i = deck.length - 1; i > 0; i -= 1) { const j = Math.floor(rng() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    const hands = [[], [], [], []];
    let at = 0;
    for (let i = 0; i < 4; i += 1) hands[i] = i === seat ? mine.slice() : deck.slice(at, (at += 13));
    for (const nil of [false, true]) {
      if (nil && (partnerBid === 0 || est > 2.2)) continue;
      const bids = hands.map((h, i) => (i === seat ? (nil ? 0 : 3) : (i === partnerOf(seat) && partnerBid != null ? partnerBid : guess(h))));
      let s = { hands, trick: [], tl: (game.dealer + 1) % 4, turn: (game.dealer + 1) % 4, trickNo: 0, broken: false, taken: [0, 0, 0, 0], bids, bags: [0, 0], lo: 0, hi: 0, voids: [0, 0, 0, 0] };
      while (s.trickNo < 13) s = applyPlay(s, heuristicPlay(s, legal(s, s.turn), rng));
      if (nil) { if (s.taken[seat] === 0) nilSafe += 1; } else tricks += s.taken[seat];
    }
  }
  const mean = tricks / runs;
  const nilRate = nilSafe / runs;
  if (partnerBid !== 0 && est <= 2.2 && nilRate >= 0.7) return 0;
  let bid = Math.max(1, Math.floor(mean + 0.35));
  if (partnerBid === 0) bid = Math.max(bid, 3);
  if (partnerBid > 0 && bid + partnerBid > 12) bid = Math.max(1, 12 - partnerBid);
  return Math.min(bid, 9);
}

// The engine's trick estimate on compact cards (spades are suit 0).
function estimateFromInts(cards) {
  return estimateTricks(cards.map((n) => ({ suit: ['spades', 'hearts', 'clubs', 'diamonds'][suitOf(n)], rank: RANKS[rk(n)] })));
}

// ---------- choosing a card ----------

// The search plays by its own compact copy of the rules. The engine has the last word: a card it would refuse is never
// returned. `ranked` is the search's root moves; the most visited one the engine allows is played, or else the simple computer's card.
export function enginePlay(game, seat, plays, move, ranked) {
  const ok = new Set(plays.map((c) => c.id));
  if (move !== null && move !== undefined && ok.has(toId(move))) return toId(move);
  const order = ranked.slice().sort((a, b) => b.visits - a.visits || b.value - a.value);
  for (const c of order) if (ok.has(toId(c.move))) return toId(c.move);
  const bot = botPlay(game, seat).id;
  return ok.has(bot) ? bot : plays[0].id;
}

// The budgets this game ships: Hard's 280 ms time cap is the limiter (a phone is several times slower than a laptop, so it
// simply gets fewer iterations); the iteration counts are ceilings for fast machines. Medium stays small and quick.
export const budget = (level) => {
  const base = levelConfig(level);
  if (level === 'hard') return { ...base, iterations: 3000, maxMillis: 280 };
  if (level === 'medium') return { ...base, iterations: 400, maxMillis: 100 };
  return base;
};

const rngFor = (game, tag) => createRng(`${game.seed}:${game.hand}:${game.moves}:${tag}`);

export function computerMove(game, level = 'hard', { maxMillis, iterations } = {}) {
  if (game.phase === 'bid') return { type: 'bid', bid: chooseBid(game, game.turn, level) };
  if (game.phase !== 'play') return { type: 'nextHand' };
  const seat = game.turn;
  const cfg = budget(level);
  const plays = legalPlays(game, seat);
  if (plays.length === 1) return { type: 'play', id: plays[0].id };
  const rng = rngFor(game, level);
  if (cfg.noise && rng() < cfg.noise) return { type: 'play', id: plays[Math.floor(rng() * plays.length)].id };
  if (!cfg.useSearch) return botPlay(game, seat);
  const r = search(spadesAdapter, toSearchState(game, seat), {
    iterations: iterations ?? cfg.iterations, maxMillis: maxMillis ?? cfg.maxMillis, seed: Math.floor(rng() * 2 ** 31), rolloutPolicy: heuristicPlay,
  });
  return { type: 'play', id: enginePlay(game, seat, plays, r.move, r.children) };
}

// The browser's version: the search runs in slices with a yield between them so taps stay responsive on a slow phone. The
// independent searches are combined by summing their root visit counts.
export async function computerMoveAsync(game, level = 'hard', { yieldTo = (fn) => setTimeout(fn, 0), sliceMillis = 40 } = {}) {
  const cfg = budget(level);
  if (game.phase !== 'play' || !cfg.useSearch) return computerMove(game, level);
  const seat = game.turn;
  const plays = legalPlays(game, seat);
  if (plays.length === 1) return { type: 'play', id: plays[0].id };
  const rng = rngFor(game, level);
  const state = toSearchState(game, seat);
  const t0 = performance.now();
  const totals = new Map();
  let done = 0, slice = Math.min(40, cfg.iterations);
  while (done < cfg.iterations && performance.now() - t0 < cfg.maxMillis) {
    const left = cfg.maxMillis - (performance.now() - t0);
    const r = search(spadesAdapter, state, {
      iterations: slice, maxMillis: Math.min(sliceMillis, left), seed: Math.floor(rng() * 2 ** 31), rolloutPolicy: heuristicPlay,
    });
    for (const c of r.children) {
      const t = totals.get(c.move) || { visits: 0, sum: 0 };
      t.visits += c.visits; t.sum += c.visits * c.value;
      totals.set(c.move, t);
    }
    done += r.iterations;
    if (!r.iterations) break;
    const perIt = Math.max(0.01, (performance.now() - t0) / done);
    slice = Math.max(20, Math.min(cfg.iterations - done, Math.floor(sliceMillis / perIt)));
    await new Promise((res) => yieldTo(res));
  }
  let best = null;
  for (const [move, t] of totals) if (!best || t.visits > best.visits || (t.visits === best.visits && t.sum > best.sum)) best = { move, ...t };
  const ranked = [...totals].map(([move, t]) => ({ move, visits: t.visits, value: t.sum }));
  return { type: 'play', id: enginePlay(game, seat, plays, best ? best.move : null, ranked) };
}

// ---------- measuring (tests and tools) ----------

// An engine-level adapter for a short game of `hands` hands, for card-table/ai/arena.js with two strategies (one per team).
export function handArena(engine, { hands = 2 } = {}) {
  const { newGame, apply, legalMoves } = engine;
  return {
    initial: (seed) => newGame({ names: ['a', 'b', 'c', 'd'], seed: `arena${seed}` }),
    legalMoves: (g) => legalMoves(g),
    apply,
    isTerminal: (g) => g.phase === 'game-over' || (g.phase === 'hand-over' && g.hand >= hands),
    currentSeat: (g) => g.turn,
    reward: (g, seat) => {
      const diff = g.scores[teamOf(seat)] - g.scores[1 - teamOf(seat)];
      return Math.max(0, Math.min(1, 0.5 + diff / (300 * hands)));
    },
    determinize: (g) => g,
  };
}
