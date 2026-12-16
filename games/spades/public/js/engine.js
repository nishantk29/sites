// Spades engine. Pure: no DOM, no Math.random, no Date. Every shuffle is seeded from the game's seed, so a saved game and a
// test replay exactly. State is plain JSON (savedGame stores it after every move). Rules are in RULES.md.
//
// Seats run clockwise 0 to 3. Partners sit opposite: seats 0 and 2 are team 0, seats 1 and 3 are team 1.
// Computer players read only their own hand and what is public (bids, the trick, cards already played, tricks won).
import { standardDeck, shuffle, SUITS } from './card-table/cards.js';
import { deal } from './card-table/piles.js';

export const TARGET = 500;
export const LOSE_AT = -200;
export const BAG_LIMIT = 10;
export const BAG_PENALTY = 100;
export const NIL_BONUS = 100;
export const SEATS = 4;
export const HAND = 13;

export class InvalidMove extends Error {
  constructor(message) {
    super(message);
    this.name = 'InvalidMove';
  }
}

// High to low strength. Spades are trumps; the cards module has the ace low, so Spades keeps its own order.
const ORDER = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
export const strength = (card) => ORDER.indexOf(card.rank);

export const teamOf = (seat) => seat % 2;
export const partnerOf = (seat) => (seat + 2) % 4;
const next = (seat) => (seat + 1) % SEATS;

// Hands show spades first, then alternating colours so neighbouring suits are easy to tell apart, high to low.
const SHOW = ['spades', 'hearts', 'clubs', 'diamonds'];
export function sortHand(hand) {
  return hand.slice().sort((a, b) => SHOW.indexOf(a.suit) - SHOW.indexOf(b.suit) || strength(b) - strength(a));
}

// The dealer rotates every hand; the player on the dealer's left bids first and leads first.
export const dealerFor = (hand) => (hand + 2) % SEATS;

function startHand(seed, hand) {
  const dealer = dealerFor(hand);
  const { hands } = deal(shuffle(standardDeck(), `${seed}:hand${hand}`), { players: SEATS, perHand: HAND });
  const first = next(dealer);
  return {
    hand,
    dealer,
    hands: hands.map(sortHand),
    bids: [null, null, null, null],
    turn: first,
    lead: first,
    trick: [],
    trickNo: 0,
    broken: false,
    taken: [0, 0, 0, 0],
    played: [],
    log: [],
    lastTrick: null,
    summary: null,
  };
}

export function newGame({ names, seed }) {
  if (!Array.isArray(names) || names.length !== SEATS) throw new RangeError('Spades needs exactly 4 players');
  const game = String(seed);
  return {
    names: names.map((name) => String(name)),
    seed: game,
    moves: 0,
    phase: 'bid',
    scores: [0, 0],
    bags: [0, 0],
    history: [],
    winner: null,
    ...startHand(game, 1),
  };
}

// ---------- playing a card ----------

// The cards the player to act may play. Follow suit if you can. Spades cannot lead until broken, unless that is all you hold.
export function legalPlays(state, seat = state.turn) {
  if (state.phase !== 'play') return [];
  const hand = state.hands[seat];
  if (!state.trick.length) {
    if (state.broken) return hand.slice();
    const rest = hand.filter((c) => c.suit !== 'spades');
    return rest.length ? rest : hand.slice();
  }
  const led = state.trick[0].card.suit;
  const follow = hand.filter((c) => c.suit === led);
  return follow.length ? follow : hand.slice();
}

// Who is winning a (partial or full) trick: the highest spade, or else the highest card of the suit led.
export function trickWinner(trick) {
  const led = trick[0].card.suit;
  let best = trick[0];
  for (const play of trick.slice(1)) {
    const a = play.card;
    const b = best.card;
    const beats = a.suit === b.suit ? strength(a) > strength(b) : a.suit === 'spades' && b.suit !== 'spades';
    // a card that is neither spades nor the suit led never wins
    if (beats && (a.suit === 'spades' || a.suit === led)) best = play;
  }
  return best.seat;
}

// ---------- scoring a hand ----------

// What one team earns from one hand. Pagat's rules, plus the bag counter kept as its own number.
export function scoreTeam({ bids, taken, team, bags }) {
  const mine = [team, team + 2];
  const nils = mine.filter((s) => bids[s] === 0);
  const bidders = mine.filter((s) => bids[s] > 0);
  const contract = bidders.reduce((sum, s) => sum + bids[s], 0);
  // Tricks that count towards the contract are the non-Nil bidder's. A Nil bidder's tricks never help the partner's bid.
  const counted = bidders.reduce((sum, s) => sum + taken[s], 0);
  const nilTricks = nils.reduce((sum, s) => sum + taken[s], 0);
  let points = 0;
  let over = 0;
  if (contract > 0) {
    if (counted >= contract) {
      over = counted - contract;
      points = contract * 10 + over;
    } else {
      points = -contract * 10;
    }
  }
  const nilResults = nils.map((s) => ({ seat: s, made: taken[s] === 0, points: taken[s] === 0 ? NIL_BONUS : -NIL_BONUS }));
  const nilPoints = nilResults.reduce((sum, r) => sum + r.points, 0);
  // Overtricks, and every trick a failed Nil bidder took, are bags.
  const newBags = over + nilResults.filter((r) => !r.made).reduce((sum, r) => sum + taken[r.seat], 0);
  let total = bags + newBags;
  let penalty = 0;
  while (total >= BAG_LIMIT) {
    total -= BAG_LIMIT;
    penalty += BAG_PENALTY;
  }
  return {
    team, contract, counted, made: contract > 0 ? counted >= contract : null, points, over, nilResults, nilPoints,
    tricks: taken[team] + taken[team + 2], newBags, bags: total, penalty,
    gain: points + nilPoints - penalty,
  };
}

// After a hand: a team on 500 or more wins, a team on -200 or less loses. When both sides cross the same line in the same hand
// the higher score wins; an exact tie means one more hand is played. A side at 500 beats a side at -200.
export function gameWinner(scores) {
  const [a, b] = scores;
  const hi = [a >= TARGET, b >= TARGET];
  if (hi[0] || hi[1]) {
    if (hi[0] && hi[1]) return a === b ? null : a > b ? 0 : 1;
    return hi[0] ? 0 : 1;
  }
  const lo = [a <= LOSE_AT, b <= LOSE_AT];
  if (lo[0] || lo[1]) {
    if (lo[0] && lo[1]) return a === b ? null : a > b ? 0 : 1;
    return lo[0] ? 1 : 0;
  }
  return null;
}

function endHand(state) {
  const results = [0, 1].map((team) => scoreTeam({ bids: state.bids, taken: state.taken, team, bags: state.bags[team] }));
  results.forEach((r) => {
    state.scores[r.team] += r.gain;
    state.bags[r.team] = r.bags;
  });
  state.summary = { hand: state.hand, bids: state.bids.slice(), taken: state.taken.slice(), teams: results, scores: state.scores.slice() };
  state.history = state.history.concat([{ hand: state.hand, gain: results.map((r) => r.gain), scores: state.scores.slice() }]);
  const winner = gameWinner(state.scores);
  state.phase = winner === null ? 'hand-over' : 'game-over';
  state.winner = winner;
  return state;
}

// ---------- moves ----------

function copy(state) {
  return {
    ...state,
    hands: state.hands.map((hand) => hand.slice()),
    bids: state.bids.slice(),
    trick: state.trick.slice(),
    taken: state.taken.slice(),
    played: state.played.slice(),
    scores: state.scores.slice(),
    bags: state.bags.slice(),
  };
}

// Every move the player to act may make now.
export function legalMoves(state) {
  if (state.phase === 'bid') return Array.from({ length: HAND + 1 }, (_, bid) => ({ type: 'bid', bid }));
  if (state.phase === 'play') return legalPlays(state).map((c) => ({ type: 'play', id: c.id }));
  if (state.phase === 'hand-over') return [{ type: 'nextHand' }];
  return [];
}

export function apply(state, move) {
  if (!move || typeof move.type !== 'string') throw new InvalidMove('that is not a move');
  if (state.phase === 'game-over') throw new InvalidMove('the game is over');

  if (move.type === 'nextHand') {
    if (state.phase !== 'hand-over') throw new InvalidMove('the hand is still on');
    const hand = state.hand + 1;
    return { ...state, moves: state.moves + 1, phase: 'bid', ...startHand(state.seed, hand), hand };
  }

  if (move.type === 'bid') {
    if (state.phase !== 'bid') throw new InvalidMove('bidding is over');
    if (!Number.isInteger(move.bid) || move.bid < 0 || move.bid > HAND) throw new InvalidMove('a bid is 0 (Nil) to 13');
    const nextState = copy(state);
    nextState.bids[nextState.turn] = move.bid;
    nextState.moves += 1;
    if (nextState.bids.every((b) => b !== null)) {
      nextState.phase = 'play';
      nextState.turn = nextState.lead;
    } else {
      nextState.turn = next(nextState.turn);
    }
    return nextState;
  }

  if (move.type === 'play') {
    if (state.phase !== 'play') throw new InvalidMove('there is no card to play now');
    const nextState = copy(state);
    const seat = nextState.turn;
    const card = nextState.hands[seat].find((c) => c.id === move.id);
    if (!card) throw new InvalidMove('that card is not in your hand');
    if (!legalPlays(state).some((c) => c.id === card.id)) {
      if (state.trick.length) throw new InvalidMove(`follow suit: play a ${state.trick[0].card.suit.slice(0, -1)} card`);
      throw new InvalidMove('spades are not broken yet: lead another suit');
    }
    nextState.hands[seat] = nextState.hands[seat].filter((c) => c.id !== card.id);
    nextState.trick.push({ seat, card });
    nextState.played.push(card.id);
    nextState.moves += 1;
    if (card.suit === 'spades') nextState.broken = true;
    if (nextState.trick.length < SEATS) {
      nextState.turn = next(seat);
      return nextState;
    }
    const winner = trickWinner(nextState.trick);
    // Every finished trick as [seat, card id] in play order; the computer reads it to learn who is out of a suit.
    nextState.log = (state.log || []).concat([nextState.trick.map((p) => [p.seat, p.card.id])]);
    nextState.taken[winner] += 1;
    nextState.lastTrick = { cards: nextState.trick.slice(), winner, number: nextState.trickNo + 1 };
    nextState.trick = [];
    nextState.trickNo += 1;
    nextState.turn = winner;
    nextState.lead = winner;
    if (nextState.trickNo === HAND) return endHand(nextState);
    return nextState;
  }

  throw new InvalidMove('unknown move');
}

// What may be shown while the phone is with someone else: names, bids, counts and the table. No hand.
export function publicView(state) {
  return {
    phase: state.phase,
    hand: state.hand,
    dealer: state.dealer,
    names: state.names,
    turn: state.turn,
    bids: state.bids,
    taken: state.taken,
    scores: state.scores,
    bags: state.bags,
    counts: state.hands.map((hand) => hand.length),
    trick: state.trick,
    broken: state.broken,
    lastTrick: state.lastTrick,
  };
}

// ---------- the computer players ----------

// A hand's likely tricks, counted the way players do: high spades, long spades, aces and kings in the side suits, and a
// short side suit as a chance to ruff once spades are long enough to spare.
export function estimateTricks(hand) {
  const bySuit = (suit) => hand.filter((c) => c.suit === suit);
  const has = (cards, rank) => cards.some((c) => c.rank === rank);
  const spades = bySuit('spades');
  const n = spades.length;
  let tricks = 0;
  if (has(spades, 'A')) tricks += 1;
  if (has(spades, 'K')) tricks += n >= 2 ? 0.9 : 0.4;
  if (has(spades, 'Q')) tricks += n >= 3 ? 0.7 : 0.25;
  if (has(spades, 'J') && n >= 4) tricks += 0.4;
  if (n >= 4) tricks += (n - 3) * 0.7;
  for (const suit of SUITS.filter((s) => s !== 'spades')) {
    const cards = bySuit(suit);
    const len = cards.length;
    if (has(cards, 'A')) tricks += 0.9;
    if (has(cards, 'K')) tricks += len >= 3 ? 0.7 : len === 2 ? 0.45 : 0.1;
    if (has(cards, 'Q') && has(cards, 'K') && len >= 3) tricks += 0.25;
    if (n >= 3) {
      if (len === 0) tricks += 1;
      else if (len === 1) tricks += 0.5;
    }
  }
  return tricks;
}

// A safe Nil hand: few spades, none high, and no long run of high cards anywhere.
function nilHand(hand) {
  const spades = hand.filter((c) => c.suit === 'spades');
  if (spades.some((c) => strength(c) >= ORDER.indexOf('9'))) return false;
  if (spades.length > 4) return false;
  const high = hand.filter((c) => c.suit !== 'spades' && strength(c) >= ORDER.indexOf('Q'));
  if (high.length > 1) return false;
  return estimateTricks(hand) < 1.3;
}

export function botBid(state, seat = state.turn) {
  const hand = state.hands[seat];
  const partnerBid = state.bids[partnerOf(seat)];
  const est = estimateTricks(hand);
  // A Nil only when the partner is not already on Nil, and only with a hand that can duck every trick.
  if (partnerBid !== 0 && nilHand(hand)) return 0;
  let bid = Math.max(1, Math.round(est));
  // Nil partner: cover it with a real bid.
  if (partnerBid === 0) bid = Math.max(bid, 3);
  // Keep the team's total sane: nobody bids a team past what the cards plausibly hold.
  if (partnerBid !== null && partnerBid > 0 && bid + partnerBid > 11) bid = Math.max(1, 11 - partnerBid);
  return Math.min(bid, 8);
}

const ofSuit = (cards, suit) => cards.filter((c) => c.suit === suit);
const lowest = (cards) => cards.reduce((a, b) => (strength(b) < strength(a) ? b : a));
const highest = (cards) => cards.reduce((a, b) => (strength(b) > strength(a) ? b : a));

// Cards not yet seen by this player: not played this hand, not in their own hand.
function unseen(state, hand) {
  const gone = new Set([...state.played, ...hand.map((c) => c.id), ...state.trick.map((p) => p.card.id)]);
  return standardDeck().filter((c) => !gone.has(c.id));
}

// True when no unseen card of the suit beats this one.
function isMaster(card, state, hand) {
  return !unseen(state, hand).some((c) => c.suit === card.suit && strength(c) > strength(card));
}

// Tricks the team still needs, counting only the non-Nil bidder's tricks.
function needed(state, seat) {
  const team = teamOf(seat);
  const mine = [team, team + 2];
  const contract = mine.filter((s) => state.bids[s] > 0).reduce((sum, s) => sum + state.bids[s], 0);
  const counted = mine.filter((s) => state.bids[s] > 0).reduce((sum, s) => sum + state.taken[s], 0);
  return contract - counted;
}

export function botPlay(state, seat = state.turn) {
  const hand = state.hands[seat];
  const legal = legalPlays(state, seat);
  if (legal.length === 1) return { type: 'play', id: legal[0].id };
  const mine = state.bids[seat];
  const partner = partnerOf(seat);
  const partnerNil = state.bids[partner] === 0;
  const need = needed(state, seat);
  const pick = (card) => ({ type: 'play', id: card.id });

  // ----- on Nil: never win a trick -----
  if (mine === 0 && state.taken[seat] === 0) {
    if (!state.trick.length) {
      const side = legal.filter((c) => c.suit !== 'spades');
      return pick(lowest(side.length ? side : legal));
    }
    const led = state.trick[0].card.suit;
    const win = trickWinner(state.trick);
    const winCard = state.trick.find((p) => p.seat === win).card;
    const follow = ofSuit(legal, led);
    if (follow.length) {
      const under = follow.filter((c) => winCard.suit === led && strength(c) < strength(winCard));
      return pick(under.length ? highest(under) : lowest(follow));
    }
    // void: shed the most dangerous card, a high non-spade first
    const side = legal.filter((c) => c.suit !== 'spades');
    if (side.length) return pick(highest(side));
    const under = legal.filter((c) => winCard.suit === 'spades' && strength(c) < strength(winCard));
    return pick(under.length ? highest(under) : lowest(legal));
  }

  // ----- leading -----
  if (!state.trick.length) {
    const side = legal.filter((c) => c.suit !== 'spades');
    // Cover a partner on Nil: lead the high cards early, so the partner never has to win them.
    const masters = side.filter((c) => isMaster(c, state, hand));
    if (need > 0 || partnerNil) {
      if (masters.length) return pick(highest(masters));
      const spadeMaster = legal.filter((c) => c.suit === 'spades' && isMaster(c, state, hand));
      if (spadeMaster.length && state.broken && need > 0) return pick(spadeMaster[0]);
    }
    if (!side.length) return pick(need > 0 ? highest(legal) : lowest(legal));
    // Out of tricks to chase (or nothing sure): lead small from the shortest suit, to run out and keep control.
    const lengths = SUITS.filter((s) => s !== 'spades').map((s) => ({ s, n: ofSuit(side, s).length })).filter((x) => x.n > 0);
    lengths.sort((a, b) => a.n - b.n || a.s.localeCompare(b.s));
    return pick(lowest(ofSuit(side, lengths[0].s)));
  }

  // ----- following -----
  const led = state.trick[0].card.suit;
  const win = trickWinner(state.trick);
  const winCard = state.trick.find((p) => p.seat === win).card;
  const beats = (c) => (c.suit === winCard.suit ? strength(c) > strength(winCard) : c.suit === 'spades');
  const winners = legal.filter(beats);
  const partnerWinning = win === partner;

  // Cover a Nil partner: if they are about to take the trick, go over them when we can.
  if (partnerNil && partnerWinning && state.taken[partner] === 0 && winners.length) return pick(lowest(winners));

  if (partnerWinning) {
    // Leave the partner's trick alone and throw the cheapest side card (a spade only when nothing else is legal).
    const side = legal.filter((c) => c.suit !== 'spades');
    return pick(lowest(side.length ? side : legal));
  }
  if (winners.length && need > 0) {
    // Win as cheaply as possible; with one more player to come, a master card is the safe winner.
    return pick(lowest(winners));
  }
  if (winners.length && need <= 0) {
    // The bid is made: more tricks are only bags. Duck when it is cheap to.
    const follow = ofSuit(legal, led);
    if (follow.length) return pick(lowest(follow));
  }
  // cannot (or need not) win: throw the least useful card, keeping spades and shedding from the longest side suit
  const side = legal.filter((c) => c.suit !== 'spades');
  const pool = side.length ? side : legal;
  const counts = SUITS.map((s) => ({ s, n: ofSuit(hand, s).length }));
  const longest = (c) => counts.find((x) => x.s === c.suit).n;
  return pick(pool.slice().sort((a, b) => longest(b) - longest(a) || strength(a) - strength(b))[0]);
}

export function botMove(state) {
  if (state.phase === 'bid') return { type: 'bid', bid: botBid(state) };
  if (state.phase === 'play') return botPlay(state);
  return legalMoves(state)[0];
}

export function cardCount(state) {
  return state.hands.reduce((t, h) => t + h.length, 0) + state.played.length;
}
