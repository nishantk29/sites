// Gin Rummy computer opponents (Easy / Medium / Hard). Our own code; pure (no DOM, no Math.random).
//
// Pieces:
//   solve(cards)       exact best-meld partition of a hand (bitmask DP over the cards, sets and runs, ace low).
//   policy(...)        the heuristic player (take-or-draw, discard, knock) used as Medium's base and as the rollout policy.
//   adapter            the ISMCTS adapter over a compact state (cards are 0..51 integers) for one hand of gin.
//   determinize        re-deals what the searching seat cannot see: it reads the opponent's real hand and the stock for
//                      their SIZES only. The opponent's known cards (what they took from the discard pile and still hold)
//                      are kept, and the rest are drawn from the unseen cards, with less weight on cards that would have
//                      completed a meld with a discard they declined.
//   chooseMove(g, level, opts)  the engine move for the computer at a level.
// Algorithm reference: Cowling, Powley and Whitehouse, "Information Set Monte Carlo Tree Search" (2012).
import { RANKS, SUITS, createRng } from './card-table/cards.js';
import { search, createSearch } from './card-table/ai/ismcts.js';
import { levelConfig } from './card-table/ai/levels.js';
import { botMove, legalMoves as engineMoves, KNOCK_MAX, GIN_BONUS, UNDERCUT_BONUS, STOCK_STOP } from './engine.js';

export const GAME_KEY = 'gin-rummy';

// ---------- cards as integers: rank (A=0 .. K=12) * 4 + suit ----------
const rankOf = (c) => c >> 2;
const suitOf = (c) => c & 3;
const pts = (c) => Math.min(10, (c >> 2) + 1);
const idOf = (c) => `${RANKS[c >> 2]}${'CDHS'[c & 3]}`;
const intOf = (card) => RANKS.indexOf(card.rank) * 4 + SUITS.indexOf(card.suit);
const other = (s) => 1 - s;

// ---------- the deadwood solver ----------
const cache = new Map();
const keyOf = (cards) => { let k = 0; for (const c of cards) k += 2 ** c; return k; };

// Every meld in a hand as [mask over hand positions]: sets of 3 or 4, runs of 3 or more in a suit.
function meldMasks(cards) {
  const out = [];
  const byRank = new Map();
  const bySuit = new Map();
  cards.forEach((c, i) => {
    (byRank.get(rankOf(c)) ?? byRank.set(rankOf(c), []).get(rankOf(c))).push(i);
    (bySuit.get(suitOf(c)) ?? bySuit.set(suitOf(c), []).get(suitOf(c))).push(i);
  });
  for (const g of byRank.values()) {
    if (g.length < 3) continue;
    const m = g.reduce((a, i) => a | (1 << i), 0);
    if (g.length === 4) { out.push(m); for (const i of g) out.push(m & ~(1 << i)); } else out.push(m);
  }
  for (const g of bySuit.values()) {
    if (g.length < 3) continue;
    const s = g.slice().sort((a, b) => rankOf(cards[a]) - rankOf(cards[b]));
    for (let i = 0; i < s.length; i += 1) {
      let m = 1 << s[i];
      for (let j = i + 1; j < s.length && rankOf(cards[s[j]]) === rankOf(cards[s[j - 1]]) + 1; j += 1) {
        m |= 1 << s[j];
        if (j - i >= 2) out.push(m);
      }
    }
  }
  return out;
}

// Exact minimum deadwood. Returns { dw, melds: [[card]], dead: [card] }; results are cached by hand.
export function solve(cards) {
  const key = keyOf(cards);
  const hit = cache.get(key);
  if (hit) return hit;
  const n = cards.length;
  const masks = meldMasks(cards);
  const byLow = Array.from({ length: n }, () => []);
  for (const m of masks) byLow[31 - Math.clz32(m & -m)].push(m); // by lowest card, so each partition is tried once
  const memo = new Map();
  // best deadwood for the cards in `rem`, deciding the lowest one first: leave it loose, or put it in a meld
  const f = (rem) => {
    if (!rem) return 0;
    const got = memo.get(rem);
    if (got !== undefined) return got.dw;
    const i = 31 - Math.clz32(rem & -rem);
    let best = pts(cards[i]) + f(rem & ~(1 << i));
    let pick = 0;
    for (const m of byLow[i]) {
      if ((m & rem) !== m) continue;
      const v = f(rem & ~m);
      if (v < best) { best = v; pick = m; }
    }
    memo.set(rem, { dw: best, pick });
    return best;
  };
  const all = (1 << n) - 1;
  const dw = f(all);
  const melds = [];
  let rem = all;
  while (rem) {
    const e = memo.get(rem);
    const i = 31 - Math.clz32(rem & -rem);
    if (e.pick) { melds.push(cards.filter((_, j) => e.pick & (1 << j)).sort((a, b) => a - b)); rem &= ~e.pick; } else rem &= ~(1 << i);
  }
  const used = new Set(melds.flat());
  const res = { dw, melds, dead: cards.filter((c) => !used.has(c)) };
  if (cache.size > 60000) cache.clear();
  cache.set(key, res);
  return res;
}
export const deadwood = (cards) => solve(cards).dw;

// A loose card can be laid on a meld: a set of three (to four), or a run at either end (ace low).
function fits(meld, c) {
  if (meld.includes(c)) return false;
  if (rankOf(meld[0]) === rankOf(meld[1])) return meld.length < 4 && rankOf(c) === rankOf(meld[0]);
  if (suitOf(c) !== suitOf(meld[0])) return false;
  const r = rankOf(c);
  const sorted = meld.slice().sort((a, b) => a - b);
  return r === rankOf(sorted[0]) - 1 || r === rankOf(sorted.at(-1)) + 1;
}

// ---------- compact state ----------
const ALL = Array.from({ length: 52 }, (_, i) => i);

export function fromEngine(g) {
  const ints = (list) => list.map(intOf);
  const idToInt = new Map([...g.hands.flat(), ...g.discard, ...(g.upcard ? [g.upcard] : []), ...g.stock].map((c) => [c.id, intOf(c)]));
  return {
    hands: g.hands.map(ints), stock: ints(g.stock), discard: ints(g.discard), up: g.upcard ? intOf(g.upcard) : -1,
    picked: g.picked.map((l) => l.map((id) => idToInt.get(id)).filter((v) => v !== undefined)),
    declined: (g.declined || [[], []]).map((l) => l.map((id) => idToInt.get(id)).filter((v) => v !== undefined)),
    phase: g.phase, turn: g.turn, passed: g.passed, stockOnly: g.stockOnly, from: g.from ? intOf({ rank: g.from.slice(0, -1), suit: { C: 'clubs', D: 'diamonds', H: 'hearts', S: 'spades' }[g.from.slice(-1)] }) : -1,
    dealer: g.dealer, over: false, diff: 0,
  };
}

// The result of a knock, from the knocker's side: who wins and by how much (a positive number is good for the knocker).
function knockValue(knockerHand, defenderHand) {
  const k = solve(knockerHand);
  if (k.dw === 0) return GIN_BONUS + deadwood(defenderHand);
  const d = solve(defenderHand);
  let loose = d.dead.slice();
  const melds = k.melds.map((m) => m.slice());
  for (let moved = true; moved;) {
    moved = false;
    for (const c of loose) {
      const m = melds.find((x) => fits(x, c));
      if (m) { m.push(c); loose = loose.filter((v) => v !== c); moved = true; break; }
    }
  }
  const dd = loose.reduce((n, c) => n + pts(c), 0);
  return k.dw < dd ? dd - k.dw : -(k.dw - dd + UNDERCUT_BONUS);
}

// ---------- the adapter ----------
function discardCandidates(S, seat) {
  const hand = S.hands[seat];
  const out = [];
  for (const c of hand) {
    if (c === S.from) continue;
    out.push({ c, dw: deadwood(hand.filter((v) => v !== c)) });
  }
  return out;
}

export const adapter = {
  currentSeat: (S) => S.turn,
  isTerminal: (S) => S.over,
  // a win-probability proxy for the hand: 0.5 for a draw, towards 1 or 0 with the size of the swing
  reward: (S, seat) => 0.5 + 0.5 * Math.tanh((seat === 0 ? S.diff : -S.diff) / 30),
  legalMoves(S) {
    if (S.phase === 'offer') return [{ t: 'take' }, { t: 'pass' }];
    if (S.phase === 'draw') return [{ t: 'draw', from: 'stock' }, ...(S.stockOnly || !S.discard.length ? [] : [{ t: 'draw', from: 'discard' }])];
    const cand = discardCandidates(S, S.turn);
    const low = Math.min(...cand.map((x) => x.dw));
    const moves = [];
    for (const x of cand) {
      if (x.dw <= KNOCK_MAX) moves.push({ t: 'knock', c: x.c });
      if (x.dw <= low + 4) moves.push({ t: 'discard', c: x.c }); // keep the search to sensible throws
    }
    return moves;
  },
  moveKey: (m) => `${m.t}${m.c ?? m.from ?? ''}`,
  apply(S, m) {
    const me = S.turn;
    const n = { ...S, hands: [S.hands[0], S.hands[1]], picked: [S.picked[0], S.picked[1]], declined: [S.declined[0], S.declined[1]] };
    if (S.phase === 'offer') {
      if (m.t === 'take') {
        n.hands[me] = [...S.hands[me], S.up]; n.picked[me] = [...S.picked[me], S.up];
        n.from = S.up; n.up = -1; n.phase = 'discard';
        return n;
      }
      n.declined[me] = [...S.declined[me], S.up];
      n.passed += 1;
      if (n.passed === 1) { n.turn = other(me); return n; }
      n.discard = [S.up]; n.up = -1; n.turn = other(S.dealer); n.phase = 'draw'; n.stockOnly = true;
      return n;
    }
    if (S.phase === 'draw') {
      if (m.from === 'discard') {
        const c = S.discard[S.discard.length - 1];
        n.discard = S.discard.slice(0, -1); n.hands[me] = [...S.hands[me], c]; n.picked[me] = [...S.picked[me], c]; n.from = c;
      } else {
        if (S.discard.length && !S.stockOnly) n.declined[me] = [...S.declined[me], S.discard[S.discard.length - 1]];
        n.hands[me] = [...S.hands[me], S.stock[S.stock.length - 1]]; n.stock = S.stock.slice(0, -1); n.from = -1;
      }
      n.stockOnly = false; n.phase = 'discard';
      return n;
    }
    const rest = S.hands[me].filter((c) => c !== m.c);
    n.from = -1;
    if (m.t === 'knock') {
      n.hands[me] = rest; n.over = true;
      const v = knockValue(rest, S.hands[other(me)]);
      n.diff = me === 0 ? v : -v;
      return n;
    }
    n.hands[me] = rest; n.discard = [...S.discard, m.c];
    if (S.stock.length <= STOCK_STOP) { n.over = true; n.diff = 0; return n; }
    n.turn = other(me); n.phase = 'draw';
    return n;
  },

  // Re-deal everything `seat` cannot see. Reads the opponent's real hand and the stock for their sizes only.
  determinize(S, seat, rng) {
    const opp = other(seat);
    const seen = new Set([...S.hands[seat], ...S.discard]);
    if (S.up >= 0) seen.add(S.up);
    const known = S.picked[opp].filter((c) => !seen.has(c));
    const knownSet = new Set(known);
    const pool = ALL.filter((c) => !seen.has(c) && !knownSet.has(c));
    const need = S.hands[opp].length - known.length;
    const w = pool.map((c) => {
      let x = 1;
      for (const d of S.declined[opp]) if (rankOf(c) === rankOf(d) || (suitOf(c) === suitOf(d) && Math.abs(rankOf(c) - rankOf(d)) <= 2)) x *= 0.5;
      return x;
    });
    const hand = known.slice();
    const bag = pool.slice();
    for (let k = 0; k < need; k += 1) {
      let tot = 0;
      for (let i = 0; i < bag.length; i += 1) tot += w[i];
      let r = rng() * tot, j = 0;
      for (; j < bag.length - 1; j += 1) { r -= w[j]; if (r < 0) break; }
      hand.push(bag[j]); bag.splice(j, 1); w.splice(j, 1);
    }
    for (let i = bag.length - 1; i > 0; i -= 1) { const j = Math.floor(rng() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
    const hands = [null, null];
    hands[seat] = S.hands[seat]; hands[opp] = hand.sort((a, b) => a - b);
    return { ...S, hands, stock: bag };
  },
};

// ---------- the heuristic player ----------
// Cards that would add to a pair or a near-run in `dead`, still possibly available (not in my hand, not buried in the discard).
function outs(a, b, gone) {
  const list = [];
  if (rankOf(a) === rankOf(b)) { for (let s = 0; s < 4; s += 1) list.push(rankOf(a) * 4 + s); }
  else if (suitOf(a) === suitOf(b)) {
    const lo = Math.min(rankOf(a), rankOf(b)), hi = Math.max(rankOf(a), rankOf(b)), s = suitOf(a);
    if (hi - lo === 1) { if (lo > 0) list.push((lo - 1) * 4 + s); if (hi < 12) list.push((hi + 1) * 4 + s); }
    else if (hi - lo === 2) list.push((lo + 1) * 4 + s);
  }
  return list.filter((c) => c !== a && c !== b && !gone.has(c));
}

function potential(dead, gone) {
  let v = 0;
  for (let i = 0; i < dead.length; i += 1) for (let j = i + 1; j < dead.length; j += 1) v += outs(dead[i], dead[j], gone).length * TUNE.pot;
  return v;
}

function danger(card, S, me) {
  let d = 0;
  for (const p of S.picked[other(me)]) {
    if (p === card || S.discard.includes(p)) continue;
    if (rankOf(p) === rankOf(card) || (suitOf(p) === suitOf(card) && Math.abs(rankOf(p) - rankOf(card)) <= 2)) d += TUNE.danger;
  }
  return Math.min(d, TUNE.danger * 2);
}

function bestThrow(S, me) {
  const hand = S.hands[me];
  const gone = new Set([...hand, ...S.discard]);
  let best = null;
  for (const c of hand) {
    if (c === S.from) continue;
    const rest = hand.filter((v) => v !== c);
    const r = solve(rest);
    const score = r.dw * 3 - potential(r.dead, gone) + danger(c, S, me) + (c === S.from ? 99 : 0);
    if (!best || score < best.score - 1e-9 || (Math.abs(score - best.score) < 1e-9 && pts(c) > pts(best.c))) best = { c, score, dw: r.dw };
  }
  return best;
}

// Take the upcard only when it makes the hand better, or joins a meld without making it worse.
function wantsUp(S, me, up) {
  const hand = S.hands[me];
  const cur = deadwood(hand);
  const withUp = [...hand, up];
  let best = Infinity, bestRest = null;
  for (const c of withUp) {
    if (c === up) continue;
    const rest = withUp.filter((v) => v !== c);
    const d = deadwood(rest);
    if (d < best) { best = d; bestRest = rest; }
  }
  if (best < cur) return true;
  return best === cur && solve(bestRest).melds.some((m) => m.includes(up));
}

export const TUNE = { pot: 0.28, danger: 1.2, k1: 2, k2: 5, s2: 28, s3: 16 };
export function knockOk(dw, stockLeft) {
  if (dw === 0) return true;
  if (dw <= TUNE.k1) return true;
  if (dw <= TUNE.k2) return stockLeft <= TUNE.s2;
  return stockLeft <= TUNE.s3;
}

// The Easy player's rules: take a discard only when it completes a meld, throw whatever leaves least deadwood (no thought for
// what is nearly a meld or what the opponent wants), and knock only late in the hand.
export function easyPolicy(S) {
  const me = S.turn;
  const joins = (up) => {
    const withUp = [...S.hands[me], up];
    let best = null;
    for (const c of withUp) { if (c === up) continue; const rest = withUp.filter((v) => v !== c); const r = solve(rest); if (!best || r.dw < best.dw) best = r; }
    return best.dw < deadwood(S.hands[me]) && best.melds.some((m) => m.includes(up));
  };
  if (S.phase === 'offer') return { t: joins(S.up) ? 'take' : 'pass' };
  if (S.phase === 'draw') { const up = S.discard[S.discard.length - 1]; return { t: 'draw', from: !S.stockOnly && up !== undefined && joins(up) ? 'discard' : 'stock' }; }
  const cand = discardCandidates(S, me);
  const gin = cand.find((x) => x.dw === 0);
  if (gin) return { t: 'knock', c: gin.c };
  cand.sort((a, b) => a.dw - b.dw || pts(b.c) - pts(a.c));
  if (cand[0].dw <= KNOCK_MAX && S.stock.length <= 14) return { t: 'knock', c: cand[0].c };
  return { t: 'discard', c: cand[0].c };
}

export function policy(S) {
  const me = S.turn;
  if (S.phase === 'offer') return { t: wantsUp(S, me, S.up) ? 'take' : 'pass' };
  if (S.phase === 'draw') {
    const up = S.discard[S.discard.length - 1];
    return { t: 'draw', from: !S.stockOnly && up !== undefined && wantsUp(S, me, up) ? 'discard' : 'stock' };
  }
  const cand = discardCandidates(S, me);
  const gin = cand.filter((x) => x.dw === 0).sort((a, b) => pts(b.c) - pts(a.c))[0];
  if (gin) return { t: 'knock', c: gin.c };
  const pick = bestThrow(S, me);
  if (pick.dw <= KNOCK_MAX && knockOk(pick.dw, S.stock.length)) {
    const k = cand.filter((x) => x.dw <= KNOCK_MAX).sort((a, b) => a.dw - b.dw || pts(b.c) - pts(a.c))[0];
    return { t: 'knock', c: k.c };
  }
  return { t: 'discard', c: pick.c };
}

// ---------- engine glue ----------
export const toEngine = (m, g) => {
  if (m.t === 'take') return { type: 'take' };
  if (m.t === 'pass') return { type: 'pass' };
  if (m.t === 'draw') return { type: 'draw', from: m.from };
  const id = [...g.hands[g.turn]].find((c) => intOf(c) === m.c).id;
  return { type: m.t === 'knock' ? 'knock' : 'discard', id };
};

const handsActive = (g) => ['offer', 'draw', 'discard'].includes(g.phase);

// The move for the computer (g.turn) at a level. Easy: the simple computer with a 20% random legal move. Medium and Hard:
// the heuristic player plus search over determinized opponent hands (Hard searches more). `seed` fixes the result.
export function chooseMove(g, level = 'hard', opts = {}) {
  const p = prepare(g, level, opts);
  return p.move || p.toMove(search(adapter, p.state, p.opts));
}

// Everything up to the search: either the move itself ({ move }), or the search to run and how to read its answer.
function prepare(g, level, { seed = 1, rng = createRng(`gin-ai-${seed}`), scale = 1, timed = true } = {}) {
  if (!handsActive(g)) return { move: botMove(g) };
  const cfg = levelConfig(level);
  if (cfg.noise && rng() < cfg.noise * 1.25) { const ms = engineMoves(g); return { move: ms[Math.floor(rng() * ms.length)] }; }
  if (!cfg.useSearch) return { move: toEngine(easyPolicy(fromEngine(g)), g) };
  return {
    state: fromEngine(g),
    opts: {
      iterations: Math.max(1, Math.round(cfg.iterations * scale)), maxMillis: timed ? cfg.maxMillis : Infinity, seed: Math.floor(rng() * 2 ** 31),
      rolloutPolicy: (s) => policy(s),
    },
    toMove: (r) => toEngine(r.move, g),
  };
}

// The same choice for the browser: the one search runs in slices of about 40 ms with a yield between them, so the page never
// freezes while the computer thinks. It is the same tree and the same random stream as chooseMove, so with `timed: false`
// (an iteration limit) the two give the same move for the same seed.
export async function chooseMoveAsync(g, level = 'hard', { yieldTo = (fn) => setTimeout(fn, 0), sliceMillis = 40, ...opts } = {}) {
  const p = prepare(g, level, opts);
  if (p.move) return p.move;
  const s = createSearch(adapter, p.state, p.opts);
  while (!s.step(sliceMillis)) await new Promise((res) => yieldTo(res));
  return p.toMove(s.result());
}

export { intOf, idOf };
