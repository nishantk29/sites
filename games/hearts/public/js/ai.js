// Hearts computer opponents: Easy, Medium and Hard. Our own code (see docs/ai-core.md for the shared search and its credit).
//
// Easy plays the simple computer in engine.js and a random legal card one time in five. Medium and Hard run information-set
// Monte Carlo tree search (card-table/ai/ismcts.js) over a compact copy of the hand, with a fast heuristic player making the
// rollouts. Passing is chosen by heuristics at every level (Hard also weighs the moon). Nothing here reads another seat's
// hidden cards except for how many it holds: the search deals the unseen cards out afresh each iteration.
import { standardDeck, createRng } from './card-table/cards.js';
import { search } from './card-table/ai/ismcts.js';
import { levelConfig } from './card-table/ai/levels.js';
import { botPass, botPlay, legalPlays, passTarget, rankOf, isQueenOfSpades } from './engine.js';

// ---------- compact cards: suit * 13 + rank (2 low .. ace high), suits clubs 0, diamonds 1, spades 2, hearts 3 ----------
const SUIT_IDX = { clubs: 0, diamonds: 1, spades: 2, hearts: 3 };
const RANK_IDX = { 2: 0, 3: 1, 4: 2, 5: 3, 6: 4, 7: 5, 8: 6, 9: 7, 10: 8, J: 9, Q: 10, K: 11, A: 12 };
const QS = 2 * 13 + 10;
const HEARTS = 3;
const SPADES = 2;
const suitOf = (c) => (c / 13) | 0;
const rk = (c) => c % 13;
const pointsOf = (c) => (c >= 39 ? 1 : c === QS ? 13 : 0);

const CARDS = standardDeck().map((card) => ({ card, n: SUIT_IDX[card.suit] * 13 + RANK_IDX[card.rank] }));
const ID_TO_N = new Map(CARDS.map(({ card, n }) => [card.id, n]));
const N_TO_ID = [];
CARDS.forEach(({ card, n }) => { N_TO_ID[n] = card.id; });
export const toN = (id) => ID_TO_N.get(id);
export const toId = (n) => N_TO_ID[n];

const bit = (n) => (n < 26 ? [1 << n, 0] : [0, 1 << (n - 26)]);
const isPlayed = (s, n) => (n < 26 ? (s.lo >> n) & 1 : (s.hi >> (n - 26)) & 1) === 1;

// ---------- the search adapter (over the compact state) ----------
// state: { hands: [[n]x4], trick: [n], tl (leader of the trick), turn, trickNo, broken, pts: [4], lo, hi (played cards as bits),
//          voids: [4 bitmasks of suits], known: [[n]x4] (cards a seat is known to hold, from a pass), passDir }

function legal(s, seat) {
  const hand = s.hands[seat];
  if (!s.trick.length) {
    if (s.trickNo === 0) return hand.includes(0) ? [0] : hand;
    if (!s.broken) {
      const safe = hand.filter((c) => suitOf(c) !== HEARTS);
      if (safe.length) return safe;
    }
    return hand;
  }
  const led = suitOf(s.trick[0]);
  const follow = hand.filter((c) => suitOf(c) === led);
  if (follow.length) return follow;
  if (s.trickNo === 0) {
    const clean = hand.filter((c) => pointsOf(c) === 0);
    if (clean.length) return clean;
  }
  return hand;
}

function trickWinnerSeat(s, trick) {
  const led = suitOf(trick[0]);
  let bi = 0;
  for (let i = 1; i < trick.length; i += 1) if (suitOf(trick[i]) === led && rk(trick[i]) > rk(trick[bi])) bi = i;
  return (s.tl + bi) % 4;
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
  const next = { ...s, hands, voids, lo: s.lo | blo, hi: s.hi | bhi, broken: s.broken || suitOf(card) === HEARTS, trick };
  if (trick.length < 4) { next.turn = (seat + 1) % 4; return next; }
  const winner = trickWinnerSeat(s, trick);
  const pts = s.pts.slice();
  pts[winner] += trick.reduce((t, c) => t + pointsOf(c), 0);
  next.pts = pts;
  next.trick = [];
  next.trickNo = s.trickNo + 1;
  next.tl = winner;
  next.turn = winner;
  return next;
}

// Points each seat takes into its score from a finished hand: a seat that took all 26 puts 26 on the other three.
function gains(pts) {
  const shooter = pts.indexOf(26);
  return shooter >= 0 ? pts.map((_, i) => (i === shooter ? 0 : 26)) : pts;
}

function reward(s, seat) {
  const g = gains(s.pts);
  const others = (g[0] + g[1] + g[2] + g[3] - g[seat]) / 3;
  return Math.max(0, Math.min(1, 0.5 + (others - g[seat]) / 20));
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

// Deals the cards `seat` cannot see to the other three seats: right counts, no suit to a seat known to be out of it, and the
// cards this seat passed to someone kept with that seat while they are still unplayed.
function determinize(s, seat, rng) {
  const mine = new Set(s.hands[seat]);
  const need = s.hands.map((h, i) => (i === seat ? 0 : h.length));
  const pool = [];
  for (let n = 0; n < 52; n += 1) if (!isPlayed(s, n) && !mine.has(n)) pool.push(n);
  const out = s.hands.slice();
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const left = need.slice();
    const hands = [[], [], [], []];
    const free = [];
    for (let i = 0; i < 4; i += 1) {
      if (i === seat) continue;
      for (const c of s.known[i]) {
        if (pool.includes(c) && left[i] > 0) { hands[i].push(c); left[i] -= 1; }
      }
    }
    const placed = new Set(hands.flat());
    for (const c of pool) if (!placed.has(c)) free.push(c);
    for (let i = free.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [free[i], free[j]] = [free[j], free[i]];
    }
    // most constrained cards first: a suit some seats are out of has fewer homes
    const homes = (c) => {
      let n = 0;
      for (let i = 0; i < 4; i += 1) if (i !== seat && left[i] > 0 && !(s.voids[i] & (1 << suitOf(c)))) n += 1;
      return n;
    };
    free.sort((a, b) => homes(a) - homes(b));
    let ok = true;
    for (const c of free) {
      const seats = [];
      for (let i = 0; i < 4; i += 1) if (i !== seat && left[i] > 0 && !(s.voids[i] & (1 << suitOf(c)))) seats.push(i);
      if (!seats.length) { ok = false; break; }
      // weight by room left so a long suit does not pile into one seat
      let total = 0;
      for (const i of seats) total += left[i];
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

export const heartsAdapter = {
  legalMoves: (s, seat) => legal(s, seat),
  apply: applyPlay,
  isTerminal: (s) => s.trickNo >= 13,
  reward,
  currentSeat: (s) => s.turn,
  determinize,
  moveKey: (m) => m,
};

// ---------- the fast heuristic player (rollouts, and the base the levels are built on) ----------

const lowestOf = (cards) => cards.reduce((a, b) => (rk(b) < rk(a) || (rk(b) === rk(a) && b < a) ? b : a));
const highestOf = (cards) => cards.reduce((a, b) => (rk(b) > rk(a) || (rk(b) === rk(a) && b > a) ? b : a));

export function heuristicPlay(s, moves, rng) {
  if (moves.length === 1) return moves[0];
  if (rng() < 0.06) return moves[Math.floor(rng() * moves.length)];
  const seat = s.turn;
  const hand = s.hands[seat];
  const qsOut = isPlayed(s, QS);
  const count = (suit) => { let n = 0; for (const c of hand) if (suitOf(c) === suit) n += 1; return n; };
  const trick = s.trick;
  if (!trick.length) {
    const spadeDanger = !qsOut && hand.some((c) => suitOf(c) === SPADES && rk(c) >= 10);
    let best = moves[0], bestScore = Infinity;
    for (const c of moves) {
      let sc = rk(c) * 3 + (suitOf(c) === HEARTS ? 8 : 0) + count(suitOf(c));
      if (suitOf(c) === SPADES && spadeDanger) sc += 100;
      // a high spade lead with the queen still out and unaccounted for is the way to catch it, not to lead low into it
      if (sc < bestScore) { bestScore = sc; best = c; }
    }
    return best;
  }
  const led = suitOf(trick[0]);
  if (suitOf(moves[0]) === led) {
    let wi = 0;
    for (let i = 1; i < trick.length; i += 1) if (suitOf(trick[i]) === led && rk(trick[i]) > rk(trick[wi])) wi = i;
    const w = trick[wi];
    const last = trick.length === 3;
    let tp = 0;
    for (const c of trick) tp += pointsOf(c);
    if (last && moves.includes(QS) && suitOf(w) === SPADES && rk(w) > 10) return QS;
    const under = moves.filter((c) => rk(c) < rk(w) && c !== QS);
    if (under.length) return highestOf(under);
    const pool = moves.filter((c) => c !== QS);
    const use = pool.length ? pool : moves;
    return last && tp === 0 ? highestOf(use) : lowestOf(use);
  }
  let best = moves[0], bestScore = -Infinity;
  for (const c of moves) {
    let sc;
    if (c === QS) sc = 1000;
    else if (suitOf(c) === HEARTS) sc = 500 + rk(c);
    else if (suitOf(c) === SPADES && rk(c) > 10 && !qsOut) sc = 400 + rk(c);
    else sc = rk(c) * 2 + Math.max(0, 5 - count(suitOf(c))) * 3;
    if (sc > bestScore) { bestScore = sc; best = c; }
  }
  return best;
}

// ---------- from the engine's state to the search state ----------

// What `seat` can see: its own hand, every card played, who has shown a void, and what it passed.
export function toSearchState(game, seat) {
  const hands = game.hands.map((h, i) => (i === seat ? h.map((c) => toN(c.id)) : h.map(() => 0)));
  let lo = 0, hi = 0;
  const voids = [0, 0, 0, 0];
  const mark = (id) => { const [a, b] = bit(toN(id)); lo |= a; hi |= b; };
  const watch = (plays) => {
    if (!plays.length) return;
    const led = SUIT_IDX[game_suit(plays[0][1])];
    for (const [who, id] of plays) if (SUIT_IDX[game_suit(id)] !== led) voids[who] |= 1 << led;
  };
  for (const plays of game.log || []) { watch(plays); for (const [, id] of plays) mark(id); }
  const live = game.trick.map((p) => [p.seat, p.card.id]);
  watch(live);
  for (const [, id] of live) mark(id);
  const pts = game.taken.map((cards) => cards.reduce((t, c) => t + (c.suit === 'hearts' ? 1 : isQueenOfSpades(c) ? 13 : 0), 0));
  const known = [[], [], [], []];
  if (game.passes && game.passes[seat] && game.direction !== 'hold') {
    const target = passTarget(seat, game.direction);
    if (target !== seat) known[target] = game.passes[seat].map(toN);
  }
  const tl = game.trick.length ? game.trick[0].seat : game.turn;
  return { hands, trick: game.trick.map((p) => toN(p.card.id)), tl, turn: game.turn, trickNo: game.trickNo, broken: game.broken, pts, lo, hi, voids, known };
}
const game_suit = (id) => ({ C: 'clubs', D: 'diamonds', S: 'spades', H: 'hearts' }[id.slice(-1)]);

// ---------- passing ----------

// Hands that can run the table keep their strength: a long run of top hearts plus aces. Rare, and only worth trying at Hard.
function moonish(hand) {
  const hearts = hand.filter((c) => c.suit === 'hearts');
  const topHearts = hearts.filter((c) => rankOf(c) >= 12).length;
  const aces = hand.filter((c) => c.suit !== 'hearts' && rankOf(c) === 14).length;
  return hearts.length >= 7 && topHearts >= 3 && aces >= 2;
}

function passScoreSharp(card, hand, direction) {
  const same = hand.filter((c) => c.suit === card.suit);
  const n = same.length;
  const r = rankOf(card);
  let score = r;
  if (isQueenOfSpades(card)) {
    const guards = hand.filter((c) => c.suit === 'spades' && rankOf(c) < 12).length;
    score += guards >= 4 ? -10 : 220;
  } else if (card.suit === 'spades') {
    const hasQ = hand.some(isQueenOfSpades);
    if (r > 12) score += n <= 4 ? 160 : 10;
    else if (hasQ) score -= 30;
    else if (r >= 9 && n <= 3) score += 12;
  }
  if (card.suit === 'hearts') score += r >= 11 ? 70 : r >= 8 ? 35 : n <= 2 ? 10 : 0;
  // a short, high side suit can be voided: that lets points be thrown later
  if (card.suit === 'clubs' || card.suit === 'diamonds') {
    if (n <= 2) score += 38 - (n - 1) * 8;
    else if (n === 3) score += 14;
    if (r >= 12) score += 14;
  }
  if (card.id === '2C') score -= 40;
  // passing across or to the right, keep a little more: the receiver acts later in the cycle
  if (direction === 'across' && card.suit === 'hearts' && r < 9) score -= 4;
  return score;
}

// Three card ids to pass. level 'hard' also looks for a moon hand and plays the sharper scoring.
export function choosePass(game, seat, level) {
  if (level === 'easy') return botPass(game, seat);
  const hand = game.hands[seat];
  const byId = (a, b) => (a.id < b.id ? -1 : 1);
  if (level === 'hard' && moonish(hand)) {
    return hand.slice().sort((a, b) => rankOf(a) - rankOf(b) || byId(a, b)).filter((c) => c.suit !== 'hearts').slice(0, 3).map((c) => c.id);
  }
  return hand.slice().sort((a, b) => passScoreSharp(b, hand, game.direction) - passScoreSharp(a, hand, game.direction) || byId(a, b)).slice(0, 3).map((c) => c.id);
}

// ---------- choosing a card ----------

// The search plays by its own compact copy of the rules. The engine has the last word: a card it would refuse is never
// returned. `ranked` is the search's root moves; the most visited one the engine allows is played, or else the simple computer's card.
export function enginePlay(game, seat, plays, move, ranked) {
  const ok = new Set(plays.map((c) => c.id));
  if (move !== null && move !== undefined && ok.has(toId(move))) return toId(move);
  const order = ranked.slice().sort((a, b) => b.visits - a.visits || b.value - a.value);
  for (const c of order) if (ok.has(toId(c.move))) return toId(c.move);
  const bot = botPlay(game, seat);
  return ok.has(bot) ? bot : plays[0].id;
}

const randomOf = (list, rng) => list[Math.floor(rng() * list.length)];

// A deterministic stream for this exact position, so a saved game replays the computer's choices.
// The budgets this game ships: Hard's 280 ms time cap is the limiter (a phone is several times slower than a laptop, so it
// simply gets fewer iterations); the iteration counts are ceilings for fast machines. Medium stays small and quick.
export const budget = (level) => {
  const base = levelConfig(level);
  if (level === 'hard') return { ...base, iterations: 3000, maxMillis: 280 };
  if (level === 'medium') return { ...base, iterations: 400, maxMillis: 100 };
  return base;
};

const rngFor = (game, tag) => createRng(`${game.seed}:${game.round}:${game.moves}:${tag}`);

// The move for the seat to act, as the engine's own move. Synchronous: Node, tests and short searches.
export function computerMove(game, level = 'hard', { maxMillis, iterations } = {}) {
  if (game.phase === 'pass') return { type: 'passCards', ids: choosePass(game, game.turn, level) };
  if (game.phase === 'round-over') return { type: 'nextRound' };
  const seat = game.turn;
  const cfg = budget(level);
  const plays = legalPlays(game, seat);
  if (plays.length === 1) return { type: 'play', id: plays[0].id };
  const rng = rngFor(game, level);
  if (cfg.noise && rng() < cfg.noise) return { type: 'play', id: randomOf(plays, rng).id };
  if (!cfg.useSearch) return { type: 'play', id: botPlay(game, seat) };
  const r = search(heartsAdapter, toSearchState(game, seat), {
    iterations: iterations ?? cfg.iterations, maxMillis: maxMillis ?? cfg.maxMillis, seed: Math.floor(rng() * 2 ** 31), rolloutPolicy: heuristicPlay,
  });
  return { type: 'play', id: enginePlay(game, seat, plays, r.move, r.children) };
}

// The same choice for the browser: runs the search in slices and yields between them so taps stay responsive on a slow phone.
// Independent searches are combined by summing their root visit counts (root parallelisation).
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
    const r = search(heartsAdapter, state, {
      iterations: slice, maxMillis: Math.min(sliceMillis, left), seed: Math.floor(rng() * 2 ** 31), rolloutPolicy: heuristicPlay,
    });
    for (const c of r.children) {
      const t = totals.get(c.move) || { visits: 0, sum: 0 };
      t.visits += c.visits; t.sum += c.visits * c.value;
      totals.set(c.move, t);
    }
    done += r.iterations;
    if (!r.iterations) break;
    // after the first slice we know the speed: grow the slice so a fast device is not held to tiny trees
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

// An engine-level adapter for a short game of `hands` hands (default four: pass left, right, across, then hold), so
// card-table/ai/arena.js can play seeded games. The game ends after the last hand; the reward compares each seat's points.
export function handArena(engine, { hands = 4 } = {}) {
  const { newGame, apply, legalMoves, legalPlays: lp } = engine;
  const combos = (hand) => {
    const out = [];
    for (let a = 0; a < hand.length; a += 1) for (let b = a + 1; b < hand.length; b += 1) for (let c = b + 1; c < hand.length; c += 1) out.push({ type: 'passCards', ids: [hand[a].id, hand[b].id, hand[c].id] });
    return out;
  };
  return {
    initial: (seed) => newGame({ names: ['a', 'b', 'c', 'd'], seed: `arena${seed}` }),
    legalMoves: (g) => (g.phase === 'pass' ? combos(g.hands[g.turn]) : g.phase === 'play' ? lp(g).map((c) => ({ type: 'play', id: c.id })) : legalMoves(g)),
    apply,
    isTerminal: (g) => g.phase === 'game-over' || (g.phase === 'round-over' && g.round >= hands),
    currentSeat: (g) => g.turn,
    reward: (g, seat) => {
      const others = (g.scores.reduce((t, v) => t + v, 0) - g.scores[seat]) / 3;
      return Math.max(0, Math.min(1, 0.5 + (others - g.scores[seat]) / (12 * hands)));
    },
    determinize: (g) => g,
  };
}
