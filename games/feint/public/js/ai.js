// Feint computer players: Easy, Medium and Hard. Our own code (docs/ai-core.md has the shared search and its credit).
//
// Computers never read the real state. They get viewFor(state, seat): their own cards, and for everyone else only how many cards
// they hold, what is face up, the coins and what each player has claimed. Easy plays a plain heuristic with a flat, low guess of
// who is bluffing. Medium and Hard run information-set Monte Carlo tree search (card-table/ai/ismcts.js) over that view:
// each iteration deals the unseen cards out afresh, weighted toward the roles a player has claimed (the belief model), and the
// other players answer with the same heuristic, which reads public information only. Hard searches longer than Medium.
import { search } from './card-table/ai/ismcts.js';
import { levelConfig } from './card-table/ai/levels.js';
import { ROLES, COPIES, PATRON, SHADE, CORSAIR, FENCE, WARDEN, ACTIONS, apply, clone, legalMoves, viewFor, aliveSeats, alive, isOver } from './engine.js';

const mulberry = (a) => {
  let t = (a + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
// A small random stream from a number, so a policy never touches the state's own counter.
const stream = (seed) => { let a = seed | 0; return () => { a = (a + 0x9e3779b9) | 0; return mulberry(a); }; };

export const TUNE = { bold: 0.45, chal: 0.45, prior: 0.6, honest: 0.75 };
const VALUE = [3, 4, 3, 2, 2.2]; // how much a player wants to keep each role
const lostCount = (s) => s.lost.reduce((t, l) => t + l.length, 0);
const lostOf = (s, r) => s.lost.reduce((t, l) => t + l.filter((x) => x === r).length, 0);
const countIn = (list, r) => list.reduce((t, x) => t + (x === r ? 1 : 0), 0);

// How likely is it that `claimer` holds `role`, from what `seat` can see? Hypergeometric over the cards `seat` cannot see, nudged
// toward honesty because players claim what they hold more often than chance.
export function holdOdds(s, seat, claimer, role, prior = 0.2) {
  const own = s.hands[seat];
  const unseen = ROLES.length * COPIES - lostCount(s) - own.length;
  const copies = COPIES - lostOf(s, role) - countIn(own, role);
  if (copies <= 0) return 0;
  const n = s.hands[claimer].length;
  let p = n >= 2 ? 1 - ((unseen - copies) * (unseen - copies - 1)) / (unseen * (unseen - 1)) : copies / unseen;
  if (!(p >= 0)) p = 1;
  return p + (1 - p) * prior;
}

// Pick a target: the most dangerous player (coins and cards), or for a Raid the richest one who cannot easily block.
function pickTarget(s, seat, kind, rnd) {
  const foes = aliveSeats(s).filter((p) => p !== seat && (kind !== 'raid' || s.coins[p] > 0));
  let best = foes[0], bestScore = -1e9;
  for (const p of foes) {
    let sc = s.coins[p] * 0.6 + rnd() * 0.4;
    if (kind === 'strike' || kind === 'ouster') sc += (s.hands[p].length === 1 ? 2.5 : 0) + (s.claims[p].includes(SHADE) ? 1 : 0) + (s.claims[p].includes(PATRON) ? 0.5 : 0);
    if (kind === 'raid') sc += Math.min(2, s.coins[p]) * 0.8 - (s.claims[p].includes(CORSAIR) || s.claims[p].includes(FENCE) ? 1.5 : 0);
    if (sc > bestScore) { bestScore = sc; best = p; }
  }
  return best;
}

// The heuristic every computer uses to answer and, in the search, the other players use to act. `moves` are the legal moves for `seat`.
// Easy has a flat challenge rate and rarely bluffs; the others use odds and bluff more when it is cheap.
export function policy(s, seat, moves, rnd, { smart = true } = {}) {
  if (moves.length === 1) return moves[0];
  const mine = s.hands[seat];
  const has = (r) => mine.includes(r);
  const find = (type, extra = {}) => moves.find((m) => m.type === type && Object.entries(extra).every(([k, v]) => m[k] === v));
  const bold = smart ? TUNE.bold : 0.12;
  switch (s.phase) {
    case 'action': {
      const c = s.coins[seat];
      if (c >= 10) return { type: 'ouster', target: pickTarget(s, seat, 'ouster', rnd) };
      if (c >= 7 && (rnd() < (smart ? 0.85 : 0.6) || aliveSeats(s).length === 2)) return { type: 'ouster', target: pickTarget(s, seat, 'ouster', rnd) };
      const scored = [];
      const add = (type, base, role, target) => {
        let v = base;
        if (role >= 0 && !has(role)) v = base * bold * (smart ? 1 - 0.25 * Math.min(2, s.claims[seat].length) : 1);
        scored.push([v * (0.7 + rnd() * 0.6), target === undefined ? { type } : { type, target }]);
      };
      add('income', 1.0, -1);
      const aidBlocked = aliveSeats(s).some((p) => p !== seat && s.claims[p].includes(PATRON));
      add('aid', aidBlocked ? 0.9 : 1.8, -1);
      add('levy', 2.6, PATRON);
      add('swap', mine.length === 2 && VALUE[mine[0]] + VALUE[mine[1]] < 5.2 ? 1.9 : 0.9, FENCE);
      if (moves.some((m) => m.type === 'raid')) add('raid', 2.1, CORSAIR, pickTarget(s, seat, 'raid', rnd));
      if (c >= 3) add('strike', c >= 6 ? 2.9 : 2.3, SHADE, pickTarget(s, seat, 'strike', rnd));
      scored.sort((a, b) => b[0] - a[0]);
      return scored.find(([, m]) => moves.some((x) => x.type === m.type && x.target === m.target))?.[1] ?? moves[0];
    }
    case 'challenge': case 'blockChallenge': {
      const claim = s.phase === 'challenge' ? { by: s.act.actor, role: s.act.claim } : { by: s.block.by, role: s.block.role };
      const odds = smart ? holdOdds(s, seat, claim.by, claim.role, TUNE.prior) : 0.8;
      let go = (1 - odds) * (smart ? TUNE.chal : 0.55);
      const hit = (s.phase === 'challenge' && s.act.target === seat && s.act.type === 'strike') ;
      if (hit && !has(WARDEN) && s.hands[seat].length === 1) go = Math.max(go, 0.55);
      if (hit && has(WARDEN)) go *= 0.3; // a real Warden can block it instead, with no risk
      if (s.hands[seat].length === 1 && !hit) go *= 0.7; // a wrong call would end me
      if (odds === 0) go = 1;
      return rnd() < go ? find('challenge') : find('pass');
    }
    case 'block': {
      const type = s.act.type;
      const real = ACTIONS[type].blockWith.find((r) => has(r));
      if (real !== undefined && (type !== 'aid' || rnd() < 0.9)) return find('block', { role: real });
      const dying = type === 'strike';
      let p = 0;
      if (smart) {
        if (type === 'strike') p = mine.length === 1 ? 0.85 : 0.3;
        else if (type === 'raid') p = s.coins[seat] >= 2 ? 0.2 : 0;
        else p = 0.1;
        if (type === 'aid' && s.claims[s.act.actor].length === 0) p = 0.08;
        if (dying && s.claims[seat].includes(WARDEN)) p += 0.15;
      } else p = type === 'strike' && mine.length === 1 ? 0.4 : 0.03;
      if (rnd() < p) return find('block', { role: ACTIONS[type].blockWith[0] });
      return find('pass');
    }
    case 'lose': {
      let worst = moves[0], wv = 1e9;
      for (const m of moves) { const v = VALUE[m.role] + (smart && mine.length === 2 ? 0 : 0) - (countIn(mine, m.role) > 1 ? 1 : 0) + rnd() * 0.2; if (v < wv) { wv = v; worst = m; } }
      return worst;
    }
    case 'swap': {
      let best = moves[0], bv = -1e9;
      for (const m of moves) {
        let v = m.keep.reduce((t, r) => t + VALUE[r], 0) + rnd() * 0.2;
        if (m.keep.length === 2 && m.keep[0] === m.keep[1]) v -= 1.5;
        if (v > bv) { bv = v; best = m; }
      }
      return best;
    }
    default: return moves[0];
  }
}

// ---------- the search adapter ----------
// A search state is a full engine state in which the hidden cards are a guess. `root` is the seat that is searching: every other
// seat has exactly one move, the heuristic's, so the search never lets an opponent "see" the root's cards by choosing against them.
const wdraw = (pool, weight, rnd) => {
  let total = 0;
  for (let r = 0; r < pool.length; r += 1) total += pool[r] * weight[r];
  let x = rnd() * total;
  for (let r = 0; r < pool.length; r += 1) { x -= pool[r] * weight[r]; if (x <= 0 && pool[r] > 0) return r; }
  return pool.findIndex((c) => c > 0);
};

// Deal every card `seat` cannot see out of what is unseen. `boost` raises the weight of a role a player has claimed.
export function determinize(view, seat, rnd, boost = 2) {
  const s = clone(view);
  delete s.log;
  const pool = ROLES.map((_, r) => COPIES - lostOf(view, r) - countIn(view.hands[seat], r));
  const order = aliveSeats(view).filter((p) => p !== seat);
  for (let i = order.length - 1; i > 0; i -= 1) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  // The claim being decided right now: a claimer usually holds what they claim.
  const pending = view.phase === 'challenge' ? { by: view.act.actor, role: view.act.claim } : view.phase === 'blockChallenge' ? { by: view.block.by, role: view.block.role } : null;
  for (const p of order) {
    const n = view.hands[p].length;
    s.hands[p] = [];
    if (pending && pending.by === p && pool[pending.role] > 0 && rnd() < TUNE.honest) { pool[pending.role] -= 1; s.hands[p].push(pending.role); }
    for (let k = s.hands[p].length; k < n; k += 1) {
      const weight = ROLES.map((_, r) => 1 + (view.claims[p].includes(r) ? boost : 0));
      const r = wdraw(pool, weight, rnd);
      pool[r] -= 1;
      s.hands[p].push(r);
    }
  }
  const rest = [];
  pool.forEach((c, r) => { for (let k = 0; k < c; k += 1) rest.push(r); });
  for (let i = rest.length - 1; i > 0; i -= 1) { const j = Math.floor(rnd() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  s.deck = rest.slice(0, view.deck.length);
  if (view.pool && view.pool.some((r) => r < 0)) s.pool = view.pool.map(() => 0);
  s.root = seat;
  s.rs = Math.floor(rnd() * 2 ** 31);
  return s;
}

export const arena = {
  legalMoves: (s, seat) => {
    const moves = legalMoves(s, seat);
    if (s.root === undefined || seat === s.root || moves.length <= 1) return moves;
    return [policy(s, seat, moves, stream(s.rs ^ (seat * 7919)))];
  },
  apply: (s, m) => { const n = apply(s, m); if (s.root !== undefined) n.root = s.root; return n; },
  isTerminal: isOver,
  currentSeat: (s) => s.who,
  reward: (s, seat) => {
    if (isOver(s)) return s.winner === seat ? 1 : 0;
    // The rollout was cut short: score by share of the cards left and a little for coins.
    const left = aliveSeats(s).reduce((t, p) => t + s.hands[p].length + s.coins[p] * 0.04, 0);
    return (s.hands[seat].length + s.coins[seat] * 0.04) / (left || 1);
  },
  moveKey: (m) => `${m.type}${m.target ?? ''}${m.role ?? ''}${m.keep ? m.keep.join('') : ''}`,
};

export const rolloutPolicy = (s, moves, rng) => policy(s, s.who, moves, rng);

// Same game for the arena tests: a seeded start. Hidden cards are dealt for real; the computers still only see views.
export function arenaFor(newGame, players = 2) {
  return { ...arena, initial: (seed, seats = players) => { const g = newGame({ players: seats, seed, log: false }); g.root = undefined; delete g.root; return g; } };
}

// ---------- choosing a move ----------
let serial = 0;
function easyMove(view, seat, moves, level, seed) {
  const rnd = stream(seed);
  if (rnd() < levelConfig(level).noise) return moves[Math.floor(rnd() * moves.length)];
  return policy(view, seat, moves, rnd, { smart: false });
}

// `state` may be the real state; only viewFor(state, seat) is used. opts.seed makes the choice repeatable.
export function computerMove(state, level = 'hard', opts = {}) {
  const seat = state.who;
  const view = viewFor(state, seat);
  const moves = legalMoves(view, seat);
  if (moves.length === 1) return moves[0];
  const seed = opts.seed ?? (state.turnNo * 7919 + seat * 31 + (serial += 1));
  const cfg = levelConfig(level);
  if (!cfg.useSearch) return easyMove(view, seat, moves, level, seed);
  const rnd = stream(seed);
  const r = search({ ...arena, determinize: (v, p, g) => determinize(v, p, g, level === 'hard' ? 2.5 : 1.2) }, view,
    { iterations: opts.iterations ?? cfg.iterations, maxMillis: opts.maxMillis ?? cfg.maxMillis, seed: Math.floor(rnd() * 2 ** 31), rolloutPolicy });
  return r.move;
}

// The same for the browser: the search runs in slices so taps stay responsive on a slow phone.
export async function computerMoveAsync(state, level = 'hard', { sliceMillis = 40, yieldTo = (fn) => setTimeout(fn, 0) } = {}) {
  const cfg = levelConfig(level);
  if (!cfg.useSearch) return computerMove(state, level);
  const seat = state.who;
  const view = viewFor(state, seat);
  if (legalMoves(view, seat).length === 1) return legalMoves(view, seat)[0];
  const rnd = stream(state.turnNo * 7919 + seat * 31 + (serial += 1));
  const t0 = performance.now();
  const totals = new Map();
  let done = 0;
  while (done < cfg.iterations && performance.now() - t0 < cfg.maxMillis) {
    const left = cfg.maxMillis - (performance.now() - t0);
    const r = search({ ...arena, determinize: (v, p, g) => determinize(v, p, g, level === 'hard' ? 2.5 : 1.2) }, view,
      { iterations: Math.min(60, cfg.iterations - done), maxMillis: Math.min(sliceMillis, left), seed: Math.floor(rnd() * 2 ** 31), rolloutPolicy });
    for (const c of r.children) { const t = totals.get(arena.moveKey(c.move)) || { move: c.move, visits: 0, sum: 0 }; t.visits += c.visits; t.sum += c.visits * c.value; totals.set(arena.moveKey(c.move), t); }
    done += r.iterations;
    if (!r.iterations) break;
    await new Promise((res) => yieldTo(res));
  }
  let best = null;
  for (const t of totals.values()) if (!best || t.visits > best.visits || (t.visits === best.visits && t.sum > best.sum)) best = t;
  return best ? best.move : computerMove(state, 'easy');
}
