// Waystone rules engine. Pure: no DOM, no Math.random, no clock. Every shuffle is seeded from the game's seed, so the same
// seed and the same moves always give the same game. A state is plain JSON (saved after every move).
// RULES.md is the source of truth; tests/engine.test.js follows it.
import { createRng } from './card-table/cards.js';

export const RESOURCES = ['clay', 'pine', 'fleece', 'barley', 'iron'];
export const RESOURCE_COUNTS = { clay: 11, pine: 11, fleece: 14, barley: 12, iron: 13 }; // 61
export const BUILDING_COUNTS = { trail: 10, hamlet: 11, town: 5, guard: 8 }; // 34, plus 4 capitals kept apart
export const CAPITALS = 4;
export const MARKET_SIZE = 5;
export const EVENTS = ['harvest', 'alms', 'bandits', 'bandits', 'bandits', 'fair', 'grant'];
export const COSTS = {
  trail: { clay: 1, pine: 1 },
  hamlet: { clay: 1, pine: 1, fleece: 1, barley: 1 },
  town: { barley: 2, iron: 3 },
  capital: { fleece: 3, iron: 1 },
  guard: { fleece: 1, barley: 1, iron: 1 },
};
export const POINTS = { hamlet: 1, town: 2, capital: 3 };
export const BANNER_POINTS = 2;
export const TARGET = 7;
export const HAND_LIMIT = 7;
export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 4;
export const TURN_CAP = 400; // a safety stop; real games end far sooner
export const TRAIL_BANNER_AT = 3;
export const GUARD_BANNER_AT = 2;

export class InvalidMove extends Error {}
const fail = (msg) => { throw new InvalidMove(msg); };

const emptyHand = () => ({ clay: 0, pine: 0, fleece: 0, barley: 0, iron: 0 });
export const handSize = (hand) => RESOURCES.reduce((t, r) => t + hand[r], 0);
export const handLimit = (p) => HAND_LIMIT + p.guards;

function shuffled(list, seed) {
  const out = list.slice();
  const rng = createRng(seed);
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// A fresh seeded shuffle each time; the counter keeps every shuffle in a game different.
function nextShuffle(s, list) {
  s.shuffles += 1;
  return shuffled(list, `${s.seed}:${s.shuffles}`);
}

function clone(s) {
  return {
    ...s,
    players: s.players.map((p) => ({ ...p, hand: { ...p.hand } })),
    deck: s.deck.slice(),
    discard: s.discard.slice(),
    buildDeck: s.buildDeck.slice(),
    market: s.market.slice(),
    events: s.events.slice(),
    pending: s.pending.map((x) => ({ ...x })),
    offer: s.offer ? { ...s.offer } : null,
    log: s.log.slice(-6),
  };
}

export function newGame({ names, seed = 'waystone' }) {
  const n = names.length;
  if (n < MIN_PLAYERS || n > MAX_PLAYERS) fail(`Waystone needs ${MIN_PLAYERS} or ${MAX_PLAYERS} players`);
  const s = {
    seed: String(seed), shuffles: 0, names: names.slice(), turn: 0, turns: 0, phase: 'play',
    players: names.map(() => ({ hand: emptyHand(), trails: 1, hamlets: 1, towns: 0, capitals: 0, guards: 0 })),
    deck: [], discard: [], buildDeck: [], market: [], events: [], eventsUsed: 0, capitals: CAPITALS,
    trailBanner: null, guardBanner: null, pending: [], offer: null,
    traded: false, banked: false, winner: null, log: [], lastEvent: null,
  };
  const res = [];
  for (const r of RESOURCES) for (let i = 0; i < RESOURCE_COUNTS[r]; i += 1) res.push(r);
  s.deck = nextShuffle(s, res);
  // Each player starts with one Hamlet and one Trail, taken out of the building deck.
  const build = [];
  for (const [k, c] of Object.entries(BUILDING_COUNTS)) {
    const left = k === 'trail' || k === 'hamlet' ? c - n : c;
    for (let i = 0; i < left; i += 1) build.push(k);
  }
  s.buildDeck = nextShuffle(s, build);
  s.market = s.buildDeck.splice(0, MARKET_SIZE);
  s.events = nextShuffle(s, EVENTS);
  for (let k = 0; k < 2; k += 1) for (let p = 0; p < n; p += 1) drawTo(s, p, 1);
  beginTurn(s);
  return s;
}

// Draw `count` resource cards for a player; the discard turns into a new deck when the deck runs out.
function drawTo(s, seat, count) {
  for (let i = 0; i < count; i += 1) {
    if (!s.deck.length) {
      if (!s.discard.length) return;
      s.deck = nextShuffle(s, s.discard);
      s.discard = [];
    }
    s.players[seat].hand[s.deck.pop()] += 1;
  }
}

function spend(s, seat, cost) {
  const hand = s.players[seat].hand;
  for (const [r, k] of Object.entries(cost)) { hand[r] -= k; for (let i = 0; i < k; i += 1) s.discard.push(r); }
}

export const canPay = (hand, cost) => Object.entries(cost).every(([r, k]) => hand[r] >= k);

export function points(s, seat) {
  const p = s.players[seat];
  return p.hamlets * POINTS.hamlet + p.towns * POINTS.town + p.capitals * POINTS.capital
    + (s.trailBanner === seat ? BANNER_POINTS : 0) + (s.guardBanner === seat ? BANNER_POINTS : 0);
}

export const bankRate = (p) => (p.trails >= 1 ? Math.max(1, 5 - p.trails) : 0);

// Harvest: everyone draws one; the player whose turn it is draws one more per Town and two more per Capital.
function beginTurn(s) {
  s.traded = false; s.banked = false; s.offer = null;
  const n = s.players.length;
  for (let k = 0; k < n; k += 1) drawTo(s, (s.turn + k) % n, 1);
  const p = s.players[s.turn];
  drawTo(s, s.turn, p.towns + 2 * p.capitals);
  checkWin(s);
}

function checkWin(s) {
  if (s.phase === 'play' && !s.pending.length && points(s, s.turn) >= TARGET) { s.phase = 'over'; s.winner = s.turn; }
}

// A banner moves to whoever has strictly more than its holder (the first to reach the threshold takes it).
function updateBanner(s, key, field, at) {
  const holder = s[key];
  const need = holder === null ? at : s.players[holder][field] + 1;
  const seat = s.turn;
  if (seat !== holder && s.players[seat][field] >= need) s[key] = seat;
}

function refillMarket(s, index) {
  s.market.splice(index, 1);
  if (s.buildDeck.length) s.market.push(s.buildDeck.shift());
}

function drawEvent(s) {
  if (!s.events.length) s.events = nextShuffle(s, EVENTS);
  const e = s.events.pop();
  s.lastEvent = e;
  const n = s.players.length;
  const order = Array.from({ length: n }, (_, k) => (s.turn + k) % n);
  if (e === 'harvest') order.forEach((p) => drawTo(s, p, 1));
  else if (e === 'fair') drawTo(s, s.turn, 2);
  else if (e === 'grant') {
    const low = Math.min(...order.map((p) => points(s, p)));
    order.filter((p) => points(s, p) === low).forEach((p) => drawTo(s, p, 2));
  } else if (e === 'alms') {
    const vp = order.map((p) => points(s, p));
    const hi = Math.max(...vp), lo = Math.min(...vp);
    if (hi > lo) {
      const to = order[vp.indexOf(lo)];
      for (const p of order) if (points(s, p) === hi && handSize(s.players[p].hand) > 0) s.pending.push({ seat: p, kind: 'give', to, count: 1 });
    }
  } else if (e === 'bandits') {
    for (const p of order) {
      const size = handSize(s.players[p].hand);
      if (size > handLimit(s.players[p])) s.pending.push({ seat: p, kind: 'discard', count: Math.floor(size / 2) });
    }
  }
  return e;
}

// Whose decision it is: an event answer first, then the target of an open offer, then the player whose turn it is.
export function currentSeat(s) {
  if (s.pending.length) return s.pending[0].seat;
  if (s.offer) return s.offer.to;
  return s.turn;
}

// Builds the player whose turn it is can make right now (market index for deck cards).
export function buildOptions(s) {
  const seat = s.turn;
  const p = s.players[seat];
  const out = [];
  const seen = new Set();
  s.market.forEach((kind, i) => {
    if (seen.has(kind)) return;
    if (!canPay(p.hand, COSTS[kind])) return;
    if (kind === 'town' && p.hamlets < 1) return;
    seen.add(kind);
    out.push({ type: 'build', kind, at: i });
  });
  if (s.capitals > 0 && p.towns > 0 && canPay(p.hand, COSTS.capital)) out.push({ type: 'build', kind: 'capital' });
  return out;
}

// Every legal move for the seat to act. A give is listed once per resource. A discard is listed as one move, `auto`
// (drop the most plentiful cards); a player may instead send any `cards` of the right total, which apply checks.
export function legalMoves(s) {
  if (s.phase !== 'play') return [];
  const seat = currentSeat(s);
  const p = s.players[seat];
  if (s.pending.length) {
    const job = s.pending[0];
    if (job.kind === 'give') return RESOURCES.filter((r) => p.hand[r] > 0).map((r) => ({ type: 'give', cards: { [r]: 1 } }));
    return [{ type: 'discard', auto: true }];
  }
  if (s.offer) {
    const moves = [{ type: 'decline' }];
    if (p.hand[s.offer.take] > 0 && s.players[s.offer.from].hand[s.offer.give] > 0) moves.unshift({ type: 'accept' });
    return moves;
  }
  const moves = buildOptions(s);
  if (!s.banked) {
    const rate = bankRate(p);
    if (rate) for (const g of RESOURCES) if (p.hand[g] >= rate) for (const t of RESOURCES) if (t !== g && bankHas(s, t)) moves.push({ type: 'bank', give: g, take: t });
  }
  if (!s.traded) {
    for (let o = 0; o < s.players.length; o += 1) {
      if (o === seat || handSize(s.players[o].hand) === 0) continue;
      for (const g of RESOURCES) if (p.hand[g] > 0) for (const t of RESOURCES) if (t !== g) moves.push({ type: 'offer', to: o, give: g, take: t });
    }
  }
  moves.push({ type: 'end' });
  return moves;
}

const bankHas = (s, r) => s.discard.includes(r) || s.deck.includes(r);

// The default discard: drop the most plentiful cards first, keeping a spread of types.
export function autoDiscard(s, seat, count) {
  const hand = { ...s.players[seat].hand };
  const out = emptyHand();
  for (let i = 0; i < count; i += 1) {
    let best = null;
    for (const r of RESOURCES) if (hand[r] > 0 && (best === null || hand[r] > hand[best])) best = r;
    hand[best] -= 1; out[best] += 1;
  }
  return out;
}

function takeFromBank(s, r) {
  const i = s.discard.lastIndexOf(r);
  if (i >= 0) { s.discard.splice(i, 1); return; }
  const j = s.deck.lastIndexOf(r);
  s.deck.splice(j, 1);
}

function cardsOk(hand, cards, count) {
  let total = 0;
  for (const [r, k] of Object.entries(cards || {})) {
    if (!RESOURCES.includes(r) || !Number.isInteger(k) || k < 0 || k > hand[r]) return false;
    total += k;
  }
  return total === count;
}

const say = (s, text) => { s.log.push(text); if (s.log.length > 6) s.log.shift(); };
const NAME = { trail: 'a Trail', hamlet: 'a Hamlet', town: 'a Town', capital: 'a Capital', guard: 'a Guard' };

export function apply(state, move) {
  if (state.phase !== 'play') fail('The game is over');
  const s = clone(state);
  const seat = currentSeat(s);
  const p = s.players[seat];
  const who = s.names[seat];
  if (!move || typeof move.type !== 'string') fail('Unknown move');

  if (s.pending.length) {
    const job = s.pending[0];
    if (job.kind === 'discard') {
      const cards = move.auto ? autoDiscard(s, seat, job.count) : move.cards;
      if (move.type !== 'discard' || !cardsOk(p.hand, cards, job.count)) fail(`Choose ${job.count} cards to discard`);
      spend(s, seat, cards);
      say(s, `${who} discarded ${job.count}.`);
    } else {
      if (move.type !== 'give' || !cardsOk(p.hand, move.cards, job.count)) fail('Choose a card to give');
      for (const [r, k] of Object.entries(move.cards)) { p.hand[r] -= k; s.players[job.to].hand[r] += k; }
      say(s, `${who} gave a card to ${s.names[job.to]}.`);
    }
    s.pending.shift();
    checkWin(s);
    return s;
  }

  if (s.offer) {
    const o = s.offer;
    if (move.type === 'accept') {
      if (p.hand[o.take] < 1) fail(`You have no ${o.take} to give`);
      if (s.players[o.from].hand[o.give] < 1) fail('That offer can no longer be kept');
      const from = s.players[o.from];
      from.hand[o.give] -= 1; p.hand[o.give] += 1;
      p.hand[o.take] -= 1; from.hand[o.take] += 1;
      drawTo(s, seat, 1);
      say(s, `${who} swapped ${o.take} for ${s.names[o.from]}'s ${o.give} and drew a bonus card.`);
    } else if (move.type === 'decline') {
      say(s, `${who} turned down the swap.`);
    } else fail('Accept or decline the offer');
    s.offer = null;
    return s;
  }

  if (move.type === 'end') {
    s.turn = (s.turn + 1) % s.players.length;
    s.turns += 1;
    if (s.turns >= TURN_CAP) { s.phase = 'over'; s.winner = leader(s); return s; }
    beginTurn(s);
    return s;
  }
  if (move.type === 'build') {
    const kind = move.kind;
    if (!COSTS[kind]) fail('Unknown building');
    if (!canPay(p.hand, COSTS[kind])) fail(`Not enough cards for ${NAME[kind]}`);
    if (kind === 'capital') {
      if (s.capitals < 1) fail('No Capitals are left');
      if (p.towns < 1) fail('A Capital goes on one of your Towns');
      s.capitals -= 1; p.towns -= 1; p.capitals += 1;
    } else {
      const at = Number.isInteger(move.at) && s.market[move.at] === kind ? move.at : s.market.indexOf(kind);
      if (at < 0) fail(`No ${kind} in the market`);
      if (kind === 'town') { if (p.hamlets < 1) fail('A Town goes on one of your Hamlets'); p.hamlets -= 1; p.towns += 1; }
      else if (kind === 'hamlet') p.hamlets += 1;
      else if (kind === 'trail') p.trails += 1;
      else if (kind === 'guard') p.guards += 1;
      refillMarket(s, at);
    }
    spend(s, seat, COSTS[kind]);
    updateBanner(s, 'trailBanner', 'trails', TRAIL_BANNER_AT);
    updateBanner(s, 'guardBanner', 'guards', GUARD_BANNER_AT);
    say(s, `${who} built ${NAME[kind]}.`);
    if (kind === 'hamlet') drawEvent(s);
    else s.lastEvent = null;
    checkWin(s);
    return s;
  }
  if (move.type === 'bank') {
    if (s.banked) fail('One bank trade per turn');
    const rate = bankRate(p);
    if (!rate || !RESOURCES.includes(move.give) || !RESOURCES.includes(move.take) || move.give === move.take) fail('Pick two different cards');
    if (p.hand[move.give] < rate) fail(`The bank wants ${rate} ${move.give}`);
    if (!bankHas(s, move.take)) fail(`No ${move.take} left anywhere`);
    spend(s, seat, { [move.give]: rate });
    takeFromBank(s, move.take);
    p.hand[move.take] += 1;
    s.banked = true;
    say(s, `${who} traded ${rate} ${move.give} to the bank for 1 ${move.take}.`);
    return s;
  }
  if (move.type === 'offer') {
    if (s.traded) fail('One swap per turn');
    const to = move.to;
    if (!Number.isInteger(to) || to === seat || !s.players[to]) fail('Pick another player');
    if (!RESOURCES.includes(move.give) || !RESOURCES.includes(move.take) || move.give === move.take) fail('Pick two different cards');
    if (p.hand[move.give] < 1) fail(`You have no ${move.give}`);
    if (handSize(s.players[to].hand) === 0) fail(`${s.names[to]} has no cards`);
    s.traded = true;
    s.offer = { from: seat, to, give: move.give, take: move.take };
    say(s, `${who} offered ${s.names[to]} 1 ${move.give} for 1 ${move.take}.`);
    return s;
  }
  return fail('That move is not allowed now');
}

function leader(s) {
  let best = 0;
  for (let i = 1; i < s.players.length; i += 1) if (points(s, i) > points(s, best)) best = i;
  return best;
}

// What every player may see: hand sizes, tableaux, the market and the piles' sizes. No card in a hand, no deck order.
export function publicView(s) {
  return {
    names: s.names.slice(), turn: s.turn, phase: s.phase, winner: s.winner,
    players: s.players.map((p, i) => ({ cards: handSize(p.hand), trails: p.trails, hamlets: p.hamlets, towns: p.towns, capitals: p.capitals, guards: p.guards, points: points(s, i) })),
    market: s.market.slice(), deck: s.deck.length, discard: s.discard.length, buildDeck: s.buildDeck.length, capitals: s.capitals,
    trailBanner: s.trailBanner, guardBanner: s.guardBanner, offer: s.offer ? { ...s.offer } : null,
    pending: s.pending.map((x) => ({ ...x })), lastEvent: s.lastEvent, log: s.log.slice(),
  };
}

// Every resource card is somewhere: a hand, the deck or the discard. Tests use this.
export function cardCount(s) {
  const total = emptyHand();
  for (const p of s.players) for (const r of RESOURCES) total[r] += p.hand[r];
  for (const r of [...s.deck, ...s.discard]) total[r] += 1;
  return total;
}
