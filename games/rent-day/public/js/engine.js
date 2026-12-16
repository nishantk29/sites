// Rent Day rules. Pure functions over a plain JSON state: no DOM, no random calls, no clock. apply(state, move) returns a new
// state (the old one is never changed), so the computers can search it and a saved game is just the state.
// Dice and card order come from a seed carried in the state (s.r), so a game replays exactly from its seed and moves.
//
// Phases: roll (move or build), jail (in the Lockup), buy (turn down a street and it is auctioned), auction, after (build, then
// end the turn), over. Every apply() also fills s.ev with what just happened, for a view to animate or log.
import { SPACES, SETS, SET_MEMBERS, TRAMS, LOCKUP, SENT_DOWN, CARDS, N } from './board-data.js';

export const START_CASH = 1500;
export const PASS_START = 200;
export const LOCKUP_FEE = 50;
export const QUICK_ROUNDS = 15;
export const FULL_ROUNDS = 60;
export class InvalidMove extends Error {}

// ---------- randomness ----------
function next(s) {
  let t = (s.r = (s.r + 0x6D2B79F5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const seedNumber = (seed) => {
  let h = 2166136261;
  for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h | 0;
};
const shuffle = (list, s) => {
  for (let i = list.length - 1; i > 0; i -= 1) { const j = Math.floor(next(s) * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  return list;
};

// ---------- state ----------
// mode 'quick' plays `rounds` rounds and the richest wins; 'full' plays to the last player standing, with a round cap.
export function newGame({ names, seed = 1, mode = 'quick', rounds } = {}) {
  const s = {
    r: seedNumber(seed), mode, cap: rounds || (mode === 'quick' ? QUICK_ROUNDS : FULL_ROUNDS),
    seats: names.map((name) => ({ name, cash: START_CASH, pos: 0, jail: false, jt: 0, cards: 0, out: false })),
    owner: Array(N).fill(-1), level: Array(N).fill(0), mort: Array(N).fill(false),
    decks: { fortune: [], town: [] },
    turn: 0, phase: 'roll', dice: [0, 0], dbl: 0, extra: false, round: 1, turns: 0, hz: 0,
    pend: -1, auction: null, winners: [], ev: [],
  };
  s.decks.fortune = shuffle([...CARDS.fortune.keys()], s);
  s.decks.town = shuffle([...CARDS.town.keys()], s);
  return s;
}

const clone = (s) => ({
  ...s, seats: s.seats.map((p) => ({ ...p })), owner: s.owner.slice(), level: s.level.slice(), mort: s.mort.slice(),
  decks: { fortune: s.decks.fortune.slice(), town: s.decks.town.slice() }, dice: s.dice.slice(),
  auction: s.auction ? { ...s.auction, active: s.auction.active.slice() } : null, winners: s.winners.slice(), ev: [],
});

export const activeSeats = (s) => s.seats.flatMap((p, i) => (p.out ? [] : [i]));
const nextActive = (s, from) => { for (let k = 1; k <= s.seats.length; k += 1) { const i = (from + k) % s.seats.length; if (!s.seats[i].out) return i; } return from; };

// ---------- ownership helpers ----------
export const ownedBy = (s, seat) => SPACES.filter((sp) => s.owner[sp.i] === seat).map((sp) => sp.i);
export const ownsSet = (s, seat, set) => SET_MEMBERS[set].every((i) => s.owner[i] === seat);
const setMortgaged = (s, set) => SET_MEMBERS[set].some((i) => s.mort[i]);
export const houseCost = (i) => SETS[SPACES[i].set].house;

export function rentFor(s, i, mult = 1) {
  const sp = SPACES[i], o = s.owner[i];
  if (o < 0 || s.mort[i]) return 0;
  if (sp.kind === 'street') {
    const lvl = s.level[i];
    return sp.rent[lvl] * (lvl === 0 && ownsSet(s, o, sp.set) ? 2 : 1);
  }
  if (sp.kind === 'tram') return sp.rent[TRAMS.filter((t) => s.owner[t] === o).length] * mult;
  return 10 * (s.dice[0] + s.dice[1]);
}

// What a seat is worth for the final count: cash, property at price (half if mortgaged) and houses at cost.
export function netWorth(s, seat) {
  const p = s.seats[seat];
  if (p.out) return 0;
  let w = p.cash;
  for (const i of ownedBy(s, seat)) {
    const sp = SPACES[i];
    w += s.mort[i] ? sp.price / 2 : sp.price;
    if (sp.kind === 'street') w += s.level[i] * houseCost(i);
  }
  return w;
}

export function canBuild(s, seat, i) {
  const sp = SPACES[i];
  if (sp.kind !== 'street' || s.owner[i] !== seat || !ownsSet(s, seat, sp.set) || setMortgaged(s, sp.set)) return false;
  if (s.level[i] >= 5 || s.seats[seat].cash < houseCost(i)) return false;
  return s.level[i] <= Math.min(...SET_MEMBERS[sp.set].map((j) => s.level[j]));
}
export const unmortgageCost = (i) => Math.ceil(SPACES[i].price * 0.55);

// ---------- money ----------
const ev = (s, e) => s.ev.push(e);

// Cover a debt by selling houses (highest first, for half their cost) and then mortgaging, cheapest and least useful first.
function raise(s, seat, need) {
  const p = s.seats[seat];
  while (p.cash < need) {
    let pick = -1;
    for (const i of ownedBy(s, seat)) if (s.level[i] > 0 && (pick < 0 || s.level[i] > s.level[pick] || (s.level[i] === s.level[pick] && SPACES[i].price > SPACES[pick].price))) pick = i;
    if (pick >= 0) { s.level[pick] -= 1; p.cash += houseCost(pick) / 2; ev(s, { k: 'sellHouse', seat, i: pick }); continue; }
    const cand = ownedBy(s, seat).filter((i) => !s.mort[i]);
    if (!cand.length) break;
    cand.sort((a, b) => (SPACES[a].set && ownsSet(s, seat, SPACES[a].set)) - (SPACES[b].set && ownsSet(s, seat, SPACES[b].set)) || SPACES[a].price - SPACES[b].price);
    s.mort[cand[0]] = true; p.cash += SPACES[cand[0]].price / 2; ev(s, { k: 'mortgage', seat, i: cand[0] });
  }
  return p.cash >= need;
}

function bankrupt(s, seat, to) {
  const p = s.seats[seat];
  ev(s, { k: 'bankrupt', seat, to });
  if (to >= 0) s.seats[to].cash += p.cash;
  p.cash = 0; p.out = true; p.cards = 0;
  for (const i of ownedBy(s, seat)) { s.level[i] = 0; if (to >= 0) s.owner[i] = to; else { s.owner[i] = -1; s.mort[i] = false; } }
  if (activeSeats(s).length <= 1) finish(s);
}

// to = -1 pays the bank. Returns false if the payer went bankrupt.
function pay(s, seat, to, amt, why) {
  if (amt <= 0) return true;
  const p = s.seats[seat];
  if (!raise(s, seat, amt)) { ev(s, { k: 'pay', seat, to, amt: p.cash, why, short: true }); bankrupt(s, seat, to); return false; }
  p.cash -= amt;
  if (to >= 0) s.seats[to].cash += amt;
  ev(s, { k: 'pay', seat, to, amt, why });
  return true;
}
const gain = (s, seat, amt, why) => { s.seats[seat].cash += amt; ev(s, { k: 'gain', seat, amt, why }); };

function finish(s) {
  s.phase = 'over';
  const act = activeSeats(s);
  const top = Math.max(...act.map((i) => netWorth(s, i)));
  s.winners = act.filter((i) => netWorth(s, i) === top);
  ev(s, { k: 'over', winners: s.winners });
}

// ---------- movement ----------
function moveTo(s, seat, to, collect) {
  const p = s.seats[seat], from = p.pos;
  const passed = collect && (to < from || (to === 0 && from !== 0));
  p.pos = to;
  ev(s, { k: 'move', seat, from, to, passed });
  if (passed) gain(s, seat, PASS_START, 'Rent Day');
}
function toLockup(s, seat) {
  const p = s.seats[seat];
  const from = p.pos;
  p.pos = LOCKUP; p.jail = true; p.jt = 0; s.extra = false;
  ev(s, { k: 'move', seat, from, to: LOCKUP, passed: false });
  ev(s, { k: 'lockup', seat });
}

function draw(s, seat, deck) {
  const id = s.decks[deck].shift();
  const card = CARDS[deck][id];
  ev(s, { k: 'card', seat, deck, id });
  if (card.fx === 'free') s.seats[seat].cards += 1; else s.decks[deck].push(id);
  const p = s.seats[seat];
  switch (card.fx) {
    case 'gain': gain(s, seat, card.n, 'card'); return false;
    case 'pay': pay(s, seat, -1, card.n, 'card'); return false;
    case 'goto': moveTo(s, seat, card.n, true); return land(s, seat, 1, false);
    case 'back': moveTo(s, seat, (p.pos - card.n + N) % N, false); return land(s, seat, 1, false);
    case 'tram': { const to = TRAMS.find((t) => t > p.pos) ?? TRAMS[0]; moveTo(s, seat, to, true); return land(s, seat, 2, false); }
    case 'lockup': toLockup(s, seat); return false;
    case 'eachPay': for (const o of activeSeats(s)) if (o !== seat) pay(s, o, seat, card.n, 'card'); return false;
    case 'payEach': for (const o of activeSeats(s)) if (o !== seat && !p.out) pay(s, seat, o, card.n, 'card'); return false;
    case 'repairs': {
      let amt = 0;
      for (const i of ownedBy(s, seat)) amt += s.level[i] === 5 ? card.hotel : s.level[i] * card.house;
      pay(s, seat, -1, amt, 'card'); return false;
    }
    default: return false;
  }
}

// Resolve the space a seat is standing on. Returns true if it opened a buy or an auction decision.
function land(s, seat, mult, fresh) {
  const p = s.seats[seat];
  const sp = SPACES[p.pos];
  switch (sp.kind) {
    case 'street': case 'tram': case 'gas': {
      const o = s.owner[sp.i];
      if (o < 0) {
        if (p.cash >= sp.price) { s.phase = 'buy'; s.pend = sp.i; return true; }
        startAuction(s, seat, sp.i); return true;
      }
      if (o !== seat && !s.mort[sp.i]) { const rent = rentFor(s, sp.i, mult); pay(s, seat, o, rent, 'rent'); ev(s, { k: 'rent', seat, to: o, i: sp.i, amt: rent }); }
      return false;
    }
    case 'tax': pay(s, seat, -1, 100, 'rates'); return false;
    case 'fortune': return draw(s, seat, 'fortune');
    case 'town': return draw(s, seat, 'town');
    case 'sent': toLockup(s, seat); return false;
    default: return false;
  }
}

function startAuction(s, from, i) {
  const act = activeSeats(s);
  const order = [...act.filter((x) => x > from), ...act.filter((x) => x <= from)];
  s.phase = 'auction'; s.pend = i;
  s.auction = { i, bid: 0, bidder: -1, cur: order[0], active: order };
  ev(s, { k: 'auction', i });
}

function afterLanding(s) {
  if (s.phase === 'over') return;
  if (s.seats[s.turn].out) { endTurn(s); return; }
  if (s.phase !== 'buy' && s.phase !== 'auction') s.phase = 'after';
}

function startTurn(s, seat) {
  s.turn = seat; s.dbl = 0; s.extra = false; s.pend = -1;
  s.phase = s.seats[seat].jail ? 'jail' : 'roll';
  ev(s, { k: 'turn', seat });
}
function endTurn(s) {
  if (s.phase === 'over') return;
  const cur = s.turn, nxt = nextActive(s, cur);
  s.turns += 1;
  if (nxt <= cur) s.round += 1;
  if (s.round > s.cap) { finish(s); return; }
  startTurn(s, nxt);
}

function rollDice(s) {
  s.dice = [1 + Math.floor(next(s) * 6), 1 + Math.floor(next(s) * 6)];
  ev(s, { k: 'roll', seat: s.turn, dice: s.dice.slice() });
}

function doMove(s, seat) {
  moveTo(s, seat, (s.seats[seat].pos + s.dice[0] + s.dice[1]) % N, true);
  land(s, seat, 1, true);
  afterLanding(s);
}

// ---------- moves ----------
export function legalMoves(s, seat) {
  if (s.phase === 'over') return [];
  const p = s.seats[seat];
  if (s.phase === 'auction') {
    if (s.auction.cur !== seat) return [];
    const min = s.auction.bid + 10, out = [{ t: 'fold' }];
    for (const a of new Set([min, s.auction.bid + 50, s.auction.bid + 150])) if (a <= p.cash) out.push({ t: 'bid', a });
    return out;
  }
  if (seat !== s.turn || p.out) return [];
  const builds = () => SPACES.filter((sp) => canBuild(s, seat, sp.i)).map((sp) => ({ t: 'build', i: sp.i }));
  switch (s.phase) {
    case 'roll': return [{ t: 'roll' }, ...builds()];
    case 'jail': {
      const out = [{ t: 'roll' }];
      if (p.cards > 0) out.push({ t: 'card' });
      if (p.cash >= LOCKUP_FEE) out.push({ t: 'pay' });
      return out;
    }
    case 'buy': return [...(p.cash >= SPACES[s.pend].price ? [{ t: 'buy' }] : []), { t: 'pass' }];
    case 'after': {
      const out = builds();
      for (const i of ownedBy(s, seat)) if (s.mort[i] && p.cash >= unmortgageCost(i)) out.push({ t: 'unmortgage', i });
      out.push({ t: 'end' });
      return out;
    }
    default: return [];
  }
}

export const currentSeat = (s) => (s.phase === 'auction' ? s.auction.cur : s.turn);
export const isTerminal = (s) => s.phase === 'over';

export function apply(state, move) {
  const s = clone(state);
  const seat = currentSeat(s);
  const legal = legalMoves(s, seat);
  const key = JSON.stringify(move);
  if (!legal.some((m) => JSON.stringify(m) === key)) throw new InvalidMove(`${move?.t} is not allowed now`);
  const p = s.seats[seat];
  switch (move.t) {
    case 'roll': {
      rollDice(s);
      const [a, b] = s.dice;
      if (p.jail) {
        if (a === b) { p.jail = false; ev(s, { k: 'free', seat }); doMove(s, seat); s.extra = false; break; }
        p.jt += 1;
        if (p.jt >= 3) { pay(s, seat, -1, LOCKUP_FEE, 'lockup'); if (s.phase === 'over' || p.out) { afterLanding(s); break; } p.jail = false; ev(s, { k: 'free', seat }); doMove(s, seat); s.extra = false; break; }
        s.phase = 'after'; break;
      }
      if (a === b) {
        s.dbl += 1;
        if (s.dbl >= 3) { toLockup(s, seat); s.phase = 'after'; break; }
        s.extra = true;
      } else s.extra = false;
      doMove(s, seat);
      break;
    }
    case 'pay': pay(s, seat, -1, LOCKUP_FEE, 'lockup'); p.jail = false; ev(s, { k: 'free', seat }); s.phase = 'roll'; break;
    case 'card': p.cards -= 1; p.jail = false; if (!s.decks.fortune.includes(7)) s.decks.fortune.push(7); else s.decks.town.push(5); ev(s, { k: 'free', seat }); s.phase = 'roll'; break;
    case 'buy': {
      const i = s.pend;
      p.cash -= SPACES[i].price; s.owner[i] = seat; s.pend = -1;
      ev(s, { k: 'bought', seat, i, price: SPACES[i].price });
      s.phase = 'after'; break;
    }
    case 'pass': startAuction(s, seat, s.pend); break;
    case 'bid': {
      const a = s.auction;
      a.bid = move.a; a.bidder = seat; ev(s, { k: 'bid', seat, amt: move.a });
      a.cur = a.active[(a.active.indexOf(seat) + 1) % a.active.length];
      break;
    }
    case 'fold': {
      const a = s.auction, at = a.active.indexOf(seat);
      a.active.splice(at, 1); ev(s, { k: 'fold', seat });
      a.cur = a.active[at % Math.max(1, a.active.length)];
      break;
    }
    case 'build': s.seats[seat].cash -= houseCost(move.i); s.level[move.i] += 1; ev(s, { k: 'build', seat, i: move.i, level: s.level[move.i] }); break;
    case 'unmortgage': p.cash -= unmortgageCost(move.i); s.mort[move.i] = false; ev(s, { k: 'unmortgage', seat, i: move.i }); break;
    case 'end':
      if (s.extra && !p.jail && !p.out) { s.phase = 'roll'; ev(s, { k: 'again', seat }); } else endTurn(s);
      break;
    default: throw new InvalidMove('unknown move');
  }
  if (s.phase === 'auction') settleAuction(s);
  return s;
}

function settleAuction(s) {
  const a = s.auction;
  const done = a.active.length === 0 || (a.active.length === 1 && a.bidder === a.active[0]);
  if (!done) return;
  if (a.bidder >= 0) {
    s.seats[a.bidder].cash -= a.bid; s.owner[a.i] = a.bidder;
    ev(s, { k: 'sold', seat: a.bidder, i: a.i, price: a.bid });
  } else ev(s, { k: 'unsold', i: a.i });
  s.auction = null; s.pend = -1; s.phase = 'after';
  if (s.seats[s.turn].out) endTurn(s);
}

// A seat that is out can't be in an auction; if the turn seat went bust while an auction was pending the turn moves on above.
