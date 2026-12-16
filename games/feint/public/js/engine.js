// Feint rules engine. Pure and deterministic: no DOM, no Math.random, no clock. RULES.md is the source of truth.
//
// A state is plain JSON, so it saves and loads as is. Roles are small integers (0 to 4); there are three copies of each in a
// 15-card deck. `hands[p]` are the hidden cards a player still holds, `lost[p]` the ones turned face up. `who` is the seat that
// must act now. Every state change goes through apply(state, move), which returns a new state and throws InvalidMove on an
// illegal move. The shuffle uses `rs`, a counter that apply() steps, so a seed and a list of moves always replay the same game.
//
// Phases: action (the turn player picks an action), challenge (others may call a role claim), block (others may claim a role to
// stop it), blockChallenge (others may call the block), lose (the player picks which influence to turn face up), swap (the turn
// player picks which cards to keep) and over.

export const ROLES = ['patron', 'shade', 'corsair', 'fence', 'warden'];
export const ROLE_NAME = { patron: 'Patron', shade: 'Shade', corsair: 'Corsair', fence: 'Fence', warden: 'Warden' };
export const PATRON = 0, SHADE = 1, CORSAIR = 2, FENCE = 3, WARDEN = 4;
export const COPIES = 3;
export const START_COINS = 2;
export const OUSTER_COST = 7;
export const STRIKE_COST = 3;
export const FORCED_AT = 10;

// What each action needs: the role it claims (-1 for none), whether it picks a target, its cost, and who may block it with which roles.
export const ACTIONS = {
  income: { claim: -1, target: false, cost: 0 },
  aid: { claim: -1, target: false, cost: 0, blockers: 'anyone', blockWith: [PATRON] },
  ouster: { claim: -1, target: true, cost: OUSTER_COST },
  levy: { claim: PATRON, target: false, cost: 0 },
  strike: { claim: SHADE, target: true, cost: STRIKE_COST, blockers: 'target', blockWith: [WARDEN] },
  raid: { claim: CORSAIR, target: true, cost: 0, blockers: 'target', blockWith: [CORSAIR, FENCE] },
  swap: { claim: FENCE, target: false, cost: 0 },
};
export const ACTION_NAME = { income: 'Income', aid: 'Aid', ouster: 'Ouster', levy: 'Levy', strike: 'Strike', raid: 'Raid', swap: 'Swap' };

export class InvalidMove extends Error {}
const bad = (msg) => { throw new InvalidMove(msg); };

// ---------- random numbers (a 32-bit counter, so the state stays JSON) ----------
const mulberry = (a) => {
  let t = (a + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const seedNumber = (seed) => {
  let h = 2166136261;
  for (const ch of String(seed)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h | 0;
};
function rand(s) {
  s.rs = (s.rs + 0x9e3779b9) | 0;
  return mulberry(s.rs);
}
function shuffleInPlace(s, list) {
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand(s) * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
}

// ---------- state ----------
export function clone(s) {
  const c = { ...s };
  c.coins = s.coins.slice();
  c.hands = s.hands.map((h) => h.slice());
  c.lost = s.lost.map((h) => h.slice());
  c.claims = s.claims.map((h) => h.slice());
  c.deck = s.deck.slice();
  c.queue = s.queue.slice();
  if (s.act) c.act = { ...s.act };
  if (s.block) c.block = { ...s.block };
  if (s.pool) c.pool = s.pool.slice();
  if (s.log) c.log = s.log.slice();
  return c;
}

const emit = (s, e) => { if (s.log) { s.log.push(e); if (s.log.length > 60) s.log.shift(); } };

export function newGame({ players = 2, seed = 1, log = true } = {}) {
  if (!Number.isInteger(players) || players < 2 || players > 6) throw new RangeError('Feint is for 2 to 6 players');
  const s = {
    n: players, coins: Array(players).fill(START_COINS), hands: [], lost: Array.from({ length: players }, () => []),
    claims: Array.from({ length: players }, () => []), deck: [], turn: 0, who: 0, phase: 'action',
    act: null, block: null, queue: [], next: '', pool: null, winner: -1, turnNo: 1, rs: seedNumber(seed),
  };
  if (log) s.log = [];
  for (let r = 0; r < ROLES.length; r += 1) for (let k = 0; k < COPIES; k += 1) s.deck.push(r);
  shuffleInPlace(s, s.deck);
  for (let p = 0; p < players; p += 1) s.hands.push([s.deck.pop(), s.deck.pop()]);
  s.turn = Math.floor(rand(s) * players);
  s.who = s.turn;
  return s;
}

export const alive = (s, p) => s.hands[p].length > 0;
export const aliveSeats = (s) => s.hands.map((h, p) => (h.length ? p : -1)).filter((p) => p >= 0);
export const isOver = (s) => s.phase === 'over';
const nextAlive = (s, from) => { let p = from; do { p = (p + 1) % s.n; } while (!alive(s, p)); return p; };
// Others in seat order, starting after `from`.
const othersAfter = (s, from) => { const out = []; for (let i = 1; i < s.n; i += 1) { const p = (from + i) % s.n; if (alive(s, p)) out.push(p); } return out; };

// ---------- legal moves ----------
export function legalMoves(s, seat = s.who) {
  if (s.phase === 'over' || seat !== s.who) return [];
  const mine = s.hands[seat];
  switch (s.phase) {
    case 'action': {
      const foes = aliveSeats(s).filter((p) => p !== seat);
      const c = s.coins[seat];
      if (c >= FORCED_AT) return foes.map((target) => ({ type: 'ouster', target }));
      const out = [{ type: 'income' }, { type: 'aid' }, { type: 'levy' }, { type: 'swap' }];
      for (const t of foes) if (s.coins[t] > 0) out.push({ type: 'raid', target: t });
      if (c >= STRIKE_COST) for (const t of foes) out.push({ type: 'strike', target: t });
      if (c >= OUSTER_COST) for (const t of foes) out.push({ type: 'ouster', target: t });
      return out;
    }
    case 'challenge': case 'blockChallenge': return [{ type: 'challenge' }, { type: 'pass' }];
    case 'block': {
      const out = [{ type: 'pass' }];
      for (const role of ACTIONS[s.act.type].blockWith) out.push({ type: 'block', role });
      return out;
    }
    case 'lose': return [...new Set(mine)].sort((a, b) => a - b).map((role) => ({ type: 'lose', role }));
    case 'swap': return keepChoices(s.pool, mine.length).map((keep) => ({ type: 'keep', keep }));
    default: return [];
  }
}

// Every distinct multiset of `size` cards from the pool (at most 6 for a 4-card pool).
function keepChoices(pool, size) {
  const seen = new Map();
  const pick = (start, chosen) => {
    if (chosen.length === size) { const k = chosen.slice().sort((a, b) => a - b); seen.set(k.join(','), k); return; }
    for (let i = start; i < pool.length; i += 1) pick(i + 1, [...chosen, pool[i]]);
  };
  pick(0, []);
  return [...seen.values()];
}

const sameMove = (a, b) => a.type === b.type && a.target === b.target && a.role === b.role && JSON.stringify(a.keep) === JSON.stringify(b.keep);
export const isLegal = (s, move, seat = s.who) => !!move && legalMoves(s, seat).some((m) => sameMove(m, move));

// ---------- applying a move ----------
export function apply(state, move) {
  if (state.phase === 'over') bad('The game is over');
  if (!isLegal(state, move)) bad(`${move?.type ?? 'That move'} is not allowed now`);
  const s = clone(state);
  s.rs = (s.rs + 0x7f4a7c15) | 0;
  const seat = s.who;
  switch (s.phase) {
    case 'action': startAction(s, seat, move); break;
    case 'challenge': respondClaim(s, seat, move, 'action'); break;
    case 'block': respondBlock(s, seat, move); break;
    case 'blockChallenge': respondClaim(s, seat, move, 'block'); break;
    case 'lose': loseCard(s, seat, move.role); resume(s); break;
    case 'swap': finishSwap(s, seat, move.keep); break;
    default: break;
  }
  return s;
}

function startAction(s, seat, move) {
  const spec = ACTIONS[move.type];
  s.coins[seat] -= spec.cost;
  s.act = { type: move.type, actor: seat, target: spec.target ? move.target : -1, claim: spec.claim, paid: spec.cost };
  emit(s, { k: 'action', by: seat, type: move.type, target: s.act.target });
  if (move.type === 'income') { s.coins[seat] += 1; endTurn(s); return; }
  if (move.type === 'ouster') { s.next = 'end'; demand(s, move.target); return; }
  if (spec.claim >= 0) { openClaim(s, seat, 'action'); return; }
  openBlock(s);
}

// A claim window: every other living player, in seat order, may call it or let it stand.
function openClaim(s, claimant, kind) {
  s.phase = kind === 'action' ? 'challenge' : 'blockChallenge';
  s.queue = othersAfter(s, claimant);
  s.who = s.queue.shift();
}

function claimOf(s, kind) { return kind === 'action' ? { by: s.act.actor, role: s.act.claim } : { by: s.block.by, role: s.block.role }; }

function respondClaim(s, seat, move, kind) {
  const { by, role } = claimOf(s, kind);
  if (move.type === 'pass') {
    emit(s, { k: 'pass', by: seat });
    if (s.queue.length) { s.who = s.queue.shift(); return; }
    // Nobody called it: the claim stands and counts as a sign the player holds the role.
    if (!s.claims[by].includes(role)) s.claims[by].push(role);
    s.queue = [];
    if (kind === 'action') openBlock(s); else { emit(s, { k: 'blocked', by: s.block.by, type: s.act.type }); endTurn(s); }
    return;
  }
  emit(s, { k: 'challenge', by: seat, on: by, role });
  s.queue = [];
  const i = s.hands[by].indexOf(role);
  if (i >= 0) {
    // Caught being honest: show it, shuffle it back, draw a fresh card; the caller pays.
    emit(s, { k: 'proved', by, role });
    s.hands[by].splice(i, 1);
    s.deck.push(role);
    shuffleInPlace(s, s.deck);
    s.hands[by].push(s.deck.pop());
    s.claims[by] = [];
    s.next = kind === 'action' ? 'block' : 'end';
    demand(s, seat);
  } else {
    emit(s, { k: 'caught', by, role });
    // A failed Strike gives its coins back.
    if (kind === 'action' && s.act.paid) { s.coins[s.act.actor] += s.act.paid; s.act.paid = 0; }
    s.next = kind === 'action' ? 'end' : 'resolve';
    demand(s, by);
  }
}

function openBlock(s) {
  const spec = ACTIONS[s.act.type];
  if (!spec.blockWith) { resolve(s); return; }
  const actor = s.act.actor;
  const list = spec.blockers === 'anyone' ? othersAfter(s, actor) : (alive(s, s.act.target) ? [s.act.target] : []);
  if (!list.length) { resolve(s); return; }
  s.phase = 'block';
  s.queue = list;
  s.who = s.queue.shift();
}

function respondBlock(s, seat, move) {
  if (move.type === 'pass') {
    emit(s, { k: 'pass', by: seat });
    if (s.queue.length) { s.who = s.queue.shift(); return; }
    s.queue = [];
    resolve(s);
    return;
  }
  s.block = { by: seat, role: move.role };
  s.queue = [];
  emit(s, { k: 'block', by: seat, role: move.role });
  openClaim(s, seat, 'block');
}

function resolve(s) {
  const { type, actor, target } = s.act;
  if (type === 'aid') { s.coins[actor] += 2; endTurn(s); return; }
  if (type === 'levy') { s.coins[actor] += 3; endTurn(s); return; }
  if (type === 'raid') {
    if (alive(s, target)) { const take = Math.min(2, s.coins[target]); s.coins[target] -= take; s.coins[actor] += take; emit(s, { k: 'took', by: actor, from: target, n: take }); }
    endTurn(s);
    return;
  }
  if (type === 'strike') {
    if (alive(s, target)) { s.next = 'end'; demand(s, target); } else endTurn(s);
    return;
  }
  if (type === 'swap') {
    s.pool = [...s.hands[actor], s.deck.pop(), s.deck.pop()];
    s.phase = 'swap';
    s.who = actor;
    return;
  }
  endTurn(s);
}

function finishSwap(s, seat, keep) {
  const pool = s.pool.slice();
  for (const r of keep) pool.splice(pool.indexOf(r), 1);
  s.hands[seat] = keep.slice();
  s.deck.push(...pool);
  shuffleInPlace(s, s.deck);
  s.pool = null;
  s.claims[seat] = [];
  emit(s, { k: 'swapped', by: seat });
  endTurn(s);
}

// `seat` must turn one card face up. With one card, or two of the same, there is nothing to choose.
function demand(s, seat) {
  const mine = s.hands[seat];
  if (mine.length === 1 || mine[0] === mine[1]) { loseCard(s, seat, mine[0]); resume(s); return; }
  s.phase = 'lose';
  s.who = seat;
}

function loseCard(s, seat, role) {
  s.hands[seat].splice(s.hands[seat].indexOf(role), 1);
  s.lost[seat].push(role);
  const k = s.claims[seat].indexOf(role);
  if (k >= 0) s.claims[seat].splice(k, 1);
  emit(s, { k: 'lost', by: seat, role });
  if (!s.hands[seat].length) {
    s.coins[seat] = 0;
    s.claims[seat] = [];
    emit(s, { k: 'out', by: seat });
    const left = aliveSeats(s);
    if (left.length === 1) { s.phase = 'over'; s.winner = left[0]; s.who = left[0]; s.queue = []; s.next = ''; emit(s, { k: 'won', by: left[0] }); }
  }
}

// After a card is lost, carry on with what the loss interrupted.
function resume(s) {
  if (s.phase === 'over') return;
  const next = s.next;
  s.next = '';
  if (next === 'block') openBlock(s);
  else if (next === 'resolve') resolve(s);
  else endTurn(s);
}

function endTurn(s) {
  if (s.phase === 'over') return;
  s.act = null; s.block = null; s.queue = []; s.pool = null; s.next = '';
  s.phase = 'action';
  s.turn = nextAlive(s, s.turn);
  s.who = s.turn;
  s.turnNo += 1;
}

// ---------- what a seat may see ----------
// Other players' cards, and the deck, are blanked to -1 (their count stays). The swap pool shows only to the player choosing from it.
// The random counter is zeroed so it cannot be used to replay the shuffle. Computers read only this view.
export function viewFor(s, seat) {
  const v = clone(s);
  v.hands = s.hands.map((h, p) => (p === seat ? h.slice() : h.map(() => -1)));
  v.deck = s.deck.map(() => -1);
  if (s.pool && !(s.phase === 'swap' && s.who === seat)) v.pool = s.pool.map(() => -1);
  v.rs = 0;
  return v;
}

export const influence = (s, p) => s.hands[p].length;
