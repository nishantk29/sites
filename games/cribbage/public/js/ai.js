// Cribbage computer opponents (Easy / Medium / Hard). Our own code; pure (no DOM, no Math.random).
//
//   chooseDiscard    exact expected value: every 2-card throw from the six dealt is scored with the engine's own scoreHand
//                    against each of the 46 possible cuts, plus a crib estimate (added when the crib is yours, taken off
//                    when it is theirs) from cribEstimate(), our own enumeration of average crib points by thrown pair.
//   pegging          Medium: heuristic play (make 15 and 31, pairs, runs; do not hand over 15, 31 or a pair; keep a card
//                    back for the go). Hard: ISMCTS over determinized opponent hands (they hold 4 cards minus the ones
//                    played) with that heuristic as the rollout policy; a rollout ends at the end of the play and is
//                    scored by pegging points plus the difference between the two hands that will be shown.
//   Cribbage has no muggins in this game: hands are scored for you, so there is nothing to claim.
// Algorithm reference: Cowling, Powley and Whitehouse, "Information Set Monte Carlo Tree Search" (2012).
import { standardDeck, makeCard, RANKS, SUITS, createRng } from './card-table/cards.js';
import { search, createSearch } from './card-table/ai/ismcts.js';
import { levelConfig } from './card-table/ai/levels.js';
import { scoreHand, scorePlay, chooseDiscard as simpleDiscard, botMove, legalPlays, LIMIT } from './engine.js';

export const GAME_KEY = 'cribbage';
// Easy slips more here than the shared 20%: a cribbage computer that discards by exact value is hard to beat, so Easy plays 1 in 3 at random.
const EASY_SLIP = 5 / 3;

// cards as integers: rank (A=0 .. K=12) * 4 + suit
const CARD = Array.from({ length: 52 }, (_, i) => makeCard(RANKS[i >> 2], SUITS[i & 3]));
const intOf = (card) => RANKS.indexOf(card.rank) * 4 + SUITS.indexOf(card.suit);
const pip = (c) => Math.min(10, (c >> 2) + 1);
const rk = (c) => c >> 2;
const other = (s) => 1 - s;
const ALL = Array.from({ length: 52 }, (_, i) => i);

// ---------- discard ----------
const hit = new Map();
// Average crib points for a thrown pair: the pair, two more unknown cards and the cut, scored as a crib.
// Enumerated by seeded sampling the first time a pair class (ranks and whether suited) is asked for, then remembered.
export function cribEstimate(a, b) {
  const [lo, hi] = [rk(a), rk(b)].sort((x, y) => x - y);
  const key = `${lo}-${hi}-${(a & 3) === (b & 3) ? 's' : 'o'}`;
  if (hit.has(key)) return hit.get(key);
  const sa = (a & 3), sb = (a & 3) === (b & 3) ? (a & 3) : (a & 3) === 0 ? 1 : 0;
  const ca = lo * 4 + sa;
  const cb = hi * 4 + (lo === hi && sb === sa ? (sa + 1) % 4 : sb);
  const rng = createRng(`crib-${key}`);
  const rest = ALL.filter((c) => c !== ca && c !== cb);
  let total = 0;
  const N = 220;
  for (let n = 0; n < N; n += 1) {
    for (let i = 0; i < 3; i += 1) { const j = i + Math.floor(rng() * (rest.length - i)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
    total += scoreHand([CARD[ca], CARD[cb], CARD[rest[0]], CARD[rest[1]]], CARD[rest[2]], { crib: true }).total;
  }
  const v = total / N;
  hit.set(key, v);
  return v;
}

// The two cards to throw from `hand` (card objects) with the highest expected value. Returns { ids, value, keep }.
export function bestDiscard(hand, isDealer, { crib = true } = {}) {
  const ints = hand.map(intOf);
  const unseen = ALL.filter((c) => !ints.includes(c));
  let best = null;
  for (let i = 0; i < hand.length; i += 1) {
    for (let j = i + 1; j < hand.length; j += 1) {
      const keep = hand.filter((_, n) => n !== i && n !== j);
      let sum = 0;
      for (const s of unseen) sum += scoreHand(keep, CARD[s]).total;
      const keepValue = sum / unseen.length;
      const cribValue = crib ? (isDealer ? 1 : -1) * cribEstimate(ints[i], ints[j]) : 0;
      const value = keepValue + cribValue;
      if (!best || value > best.value + 1e-9) best = { ids: [hand[i].id, hand[j].id], value, keepValue };
    }
  }
  return best;
}

// ---------- pegging: compact state ----------
// { hands, played: [[int],[int]] (every card each seat has laid, all rounds), seq, count, turn, starter, dealer, peg: points
//   from pegging seat0 minus seat1 in this search, over }
export function fromEngine(g) {
  const played = [[], []];
  for (const l of g.laid) played[l.seat].push(intOf(l.card));
  return {
    hands: g.hands.map((h) => h.map(intOf)), played, seq: g.seq.map(intOf), count: g.count, turn: g.turn,
    starter: intOf(g.starter), dealer: g.dealer, peg: 0, over: false,
    // my own two crib cards are known to me; the non-dealer throws first, so they sit first in the crib
    thrown: [0, 1].map((s) => g.crib.slice(s === (1 - g.dealer) ? 0 : 2, s === (1 - g.dealer) ? 2 : 4).map(intOf)),
  };
}

const sumPts = (items) => items.reduce((n, it) => n + it.points, 0);
const canPlay = (S, seat) => S.hands[seat].some((c) => S.count + pip(c) <= LIMIT);

export const adapter = {
  currentSeat: (S) => S.turn,
  isTerminal: (S) => S.over,
  legalMoves: (S) => S.hands[S.turn].filter((c) => S.count + pip(c) <= LIMIT).map((c) => ({ c })),
  moveKey: (m) => String(m.c),
  // a win-probability proxy: pegging gained plus the difference between the hands still to be shown
  reward(S, seat) {
    const shown = (s) => scoreHand([...S.played[s], ...S.hands[s]].map((c) => CARD[c]), CARD[S.starter], {}).total;
    const diff = S.peg + shown(0) - shown(1);
    return 0.5 + 0.5 * Math.tanh((seat === 0 ? diff : -diff) / 8);
  },
  apply(S, m) {
    const me = S.turn;
    const n = { ...S, hands: [S.hands[0], S.hands[1]], played: [S.played[0], S.played[1]] };
    n.hands[me] = S.hands[me].filter((c) => c !== m.c);
    n.played[me] = [...S.played[me], m.c];
    n.seq = [...S.seq, m.c];
    n.count = S.count + pip(m.c);
    let gain = sumPts(scorePlay(n.seq.map((c) => CARD[c])));
    const bothEmpty = !n.hands[0].length && !n.hands[1].length;
    const scored31 = n.count === LIMIT;
    const opp = other(me);
    const restart = () => { n.count = 0; n.seq = []; const lead = other(me); n.turn = n.hands[lead].length ? lead : me; };
    if (bothEmpty) { if (!scored31) gain += 1; n.over = true; } else if (scored31) restart();
    else if (n.hands[opp].length && canPlay(n, opp)) n.turn = opp;
    else if (n.hands[me].length && canPlay(n, me)) n.turn = me; // the go: they cannot play, I carry on
    else { gain += 1; restart(); }
    n.peg = S.peg + (me === 0 ? gain : -gain);
    return n;
  },
  // Re-deal the opponent's hidden cards. Reads the real hand only for how many cards it has.
  determinize(S, seat, rng) {
    const opp = other(seat);
    const seen = new Set([...S.hands[seat], ...S.played[0], ...S.played[1], S.starter, ...S.thrown[seat]]);
    const pool = ALL.filter((c) => !seen.has(c));
    const need = S.hands[opp].length;
    for (let i = 0; i < need; i += 1) { const j = i + Math.floor(rng() * (pool.length - i)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const hands = [null, null];
    hands[seat] = S.hands[seat]; hands[opp] = pool.slice(0, need);
    return { ...S, hands };
  },
};

// ---------- pegging: the heuristic player ----------
export function pegPolicy(S) {
  const me = S.turn;
  const legal = adapter.legalMoves(S);
  let best = null;
  for (const m of legal) {
    const seq = [...S.seq, m.c];
    const gain = sumPts(scorePlay(seq.map((c) => CARD[c])));
    const count = S.count + pip(m.c);
    let risk = 0;
    if (count === 5) risk = 1.3; else if (count === 10) risk = 0.5; else if (count === 14) risk = 0.5; else if (count === 21) risk = 0.8;
    else if (count >= 20 && count <= 25) risk = 0.2;
    if (gain === 0 && seq.length >= 2 && rk(seq.at(-1)) === rk(seq.at(-2))) risk += 0.3;
    if (S.seq.length >= 2 && gain === 0) { // do not hand over a run or pair to a card they may hold
      const last = rk(m.c);
      risk += rk(S.seq.at(-1)) === last ? 0.4 : 0;
    }
    const lead = S.seq.length === 0 ? (pip(m.c) === 5 ? 1.2 : pip(m.c) === 10 ? 0.4 : 0) : 0;
    const hold = rk(m.c) === 4 ? 0.15 : 0;
    // with two cards left, keep the one that can still make the go or 31
    const value = gain * 2 - risk - lead - hold + pip(m.c) * 0.01 * (S.hands[me].length > 2 ? -1 : 1);
    if (!best || value > best.value + 1e-9) best = { value, m };
  }
  return best.m;
}

// ---------- engine glue ----------
// Everything up to the search: either the move itself ({ move }), or the search to run and how to read its answer.
function prepare(g, level, { seed = 1, rng = createRng(`crib-ai-${seed}`), scale = 1, timed = true } = {}) {
  const cfg = levelConfig(level);
  const done = (move) => ({ move });
  if (g.phase === 'discard') {
    const hand = g.hands[g.turn];
    if (cfg.noise && rng() < cfg.noise * EASY_SLIP) { const a = Math.floor(rng() * hand.length); let b = Math.floor(rng() * (hand.length - 1)); if (b >= a) b += 1; return done({ type: 'discard', ids: [hand[a].id, hand[b].id] }); }
    if (!cfg.useSearch) return done(botMove(g));
    return done({ type: 'discard', ids: bestDiscard(hand, g.turn === g.dealer, { crib: level === 'hard' }).ids });
  }
  if (g.phase !== 'play') return done(botMove(g));
  const plays = legalPlays(g, g.turn);
  if (cfg.noise && rng() < cfg.noise * EASY_SLIP) return done({ type: 'play', id: plays[Math.floor(rng() * plays.length)].id });
  if (!cfg.useSearch) return done(botMove(g));
  const S = fromEngine(g);
  if (level === 'medium') return done({ type: 'play', id: CARD[pegPolicy(S).c].id });
  if (plays.length === 1) return done({ type: 'play', id: plays[0].id });
  return {
    state: S,
    opts: {
      iterations: Math.max(1, Math.round(cfg.iterations * scale)), maxMillis: timed ? cfg.maxMillis : Infinity,
      seed: Math.floor(rng() * 2 ** 31), rolloutPolicy: (s) => pegPolicy(s),
    },
    toMove: (r) => ({ type: 'play', id: CARD[r.move.c].id }),
  };
}

// The move for the computer (g.turn) at a level. `seed` fixes the result; scale/timed are for tests. Synchronous: Node and tests.
export function chooseMove(g, level = 'hard', opts = {}) {
  const p = prepare(g, level, opts);
  return p.move || p.toMove(search(adapter, p.state, p.opts));
}

// The same choice for the browser: the one search runs in slices of about 40 ms with a yield between them, so the page never
// freezes while the computer thinks. It is the same tree and the same random stream as chooseMove, so with `timed: false`
// (an iteration limit) the two give the same move for the same seed.
export async function chooseMoveAsync(g, level = 'hard', { yieldTo = (fn) => setTimeout(fn, 0), sliceMillis = 40, ...opts } = {}) {
  // The slow part of a discard is the crib estimate of each pair it could throw. They are remembered, so making them one at a
  // time first, with a yield between, gives the same answer without a freeze in the middle of the deal.
  if (g.phase === 'discard' && level === 'hard') {
    const ints = g.hands[g.turn].map(intOf);
    for (let i = 0; i < ints.length; i += 1) for (let j = i + 1; j < ints.length; j += 1) {
      cribEstimate(ints[i], ints[j]);
      await new Promise((res) => yieldTo(res));
    }
  }
  const p = prepare(g, level, opts);
  if (p.move) return p.move;
  const s = createSearch(adapter, p.state, p.opts);
  while (!s.step(sliceMillis)) await new Promise((res) => yieldTo(res));
  return p.toMove(s.result());
}

export { intOf, simpleDiscard, standardDeck };
