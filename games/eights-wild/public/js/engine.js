// Eights Wild engine. Pure: no DOM, no Math.random. Every shuffle is seeded from the game's seed, so a saved game
// replays exactly. State is plain JSON (savedGame stores it after every move). Rules are in RULES.md.
import { standardDeck, shuffle, SUITS } from './card-table/cards.js';
import { deal, draw, topCard, recycleDiscard, nextSeat } from './card-table/piles.js';

export const TARGET = 100;
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 6;

export class InvalidMove extends Error {
  constructor(message) {
    super(message);
    this.name = 'InvalidMove';
  }
}

export function handSize(players) {
  return players === 2 ? 7 : 5;
}

// Points left in a hand when a round ends. Eights are worth the most, face cards 10, aces 1, the rest their pips.
export function points(card) {
  if (card.rank === '8') return 50;
  if (card.rank === 'J' || card.rank === 'Q' || card.rank === 'K') return 10;
  if (card.rank === 'A') return 1;
  return Number(card.rank);
}

export function handPoints(hand) {
  return hand.reduce((sum, card) => sum + points(card), 0);
}

function startRound(names, seed, round) {
  const n = names.length;
  const { hands, rest } = deal(shuffle(standardDeck(), `${seed}:deal${round}`), { players: n, perHand: handSize(n) });
  // The top of the stock is its last card. The first card turned up starts the discard. A starting eight is buried at the
  // bottom of the stock and the next card is turned instead, so the first player always has a real card to match.
  const pool = rest.slice();
  while (topCard(pool).rank === '8') pool.unshift(pool.pop());
  const starter = topCard(pool);
  return {
    hands,
    stock: pool.slice(0, -1),
    discard: [starter],
    suit: starter.suit,
    turn: (round - 1) % n,
    passes: 0,
    voids: names.map(() => []),
  };
}

export function newGame({ names, seed }) {
  if (!Array.isArray(names) || names.length < MIN_PLAYERS || names.length > MAX_PLAYERS) {
    throw new RangeError('Eights Wild needs 2 to 6 players');
  }
  const game = String(seed);
  return {
    names: names.map((name) => String(name)),
    seed: game,
    round: 1,
    moves: 0,
    phase: 'play',
    scores: names.map(() => 0),
    last: null,
    winner: null,
    ...startRound(names, game, 1),
  };
}

export function playable(card, state) {
  const top = topCard(state.discard);
  return card.rank === '8' || card.suit === state.suit || card.rank === top.rank;
}

export function playableCards(state, seat = state.turn) {
  return state.hands[seat].filter((card) => playable(card, state));
}

// A draw needs a card on the stock, or a discard that can be turned back into one (the top card stays put).
function canDraw(state) {
  return state.stock.length > 0 || state.discard.length > 1;
}

function copy(state) {
  return {
    ...state,
    hands: state.hands.map((hand) => hand.slice()),
    stock: state.stock.slice(),
    discard: state.discard.slice(),
    scores: state.scores.slice(),
    voids: (state.voids || state.hands.map(() => [])).map((v) => v.slice()),
  };
}

function refillStock(state) {
  if (state.stock.length || state.discard.length <= 1) return state;
  const seed = `${state.seed}:r${state.round}:m${state.moves}`;
  const { stock, discard } = recycleDiscard({ stock: state.stock, discard: state.discard, seed });
  return { ...state, stock, discard };
}

// Every move the player to act may make right now. An eight is listed once per suit.
export function legalMoves(state) {
  if (state.phase === 'round-over') return [{ type: 'nextRound' }];
  if (state.phase !== 'play') return [];
  const seat = state.turn;
  const moves = [];
  for (const card of playableCards(state, seat)) {
    if (card.rank === '8') for (const suit of SUITS) moves.push({ type: 'play', id: card.id, suit });
    else moves.push({ type: 'play', id: card.id });
  }
  if (moves.length) return moves;
  return [canDraw(refillStock(state)) ? { type: 'draw' } : { type: 'pass' }];
}

function endRound(state, reason, seat) {
  const n = state.names.length;
  let winner = seat;
  if (reason === 'blocked') {
    // Nobody can play or draw. The lowest hand wins the round; ties go to the lower seat.
    winner = 0;
    for (let s = 1; s < n; s += 1) {
      if (handPoints(state.hands[s]) < handPoints(state.hands[winner])) winner = s;
    }
  }
  let gain = 0;
  for (let s = 0; s < n; s += 1) if (s !== winner) gain += handPoints(state.hands[s]);
  state.scores[winner] += gain;
  state.last = { round: state.round, winner, gain, reason, left: state.hands.map(handPoints) };
  state.phase = state.scores[winner] >= TARGET ? 'game-over' : 'round-over';
  if (state.phase === 'game-over') {
    state.winner = state.scores.indexOf(Math.max(...state.scores));
  }
  return state;
}

function advance(state) {
  state.turn = nextSeat(state.names.length, state.turn);
  return state;
}

export function apply(state, move) {
  if (!move || typeof move.type !== 'string') throw new InvalidMove('that is not a move');
  if (state.phase === 'game-over') throw new InvalidMove('the game is over');
  if (move.type === 'nextRound') {
    if (state.phase !== 'round-over') throw new InvalidMove('the round is still on');
    const round = state.round + 1;
    return { ...state, round, moves: state.moves + 1, phase: 'play', last: null, ...startRound(state.names, state.seed, round) };
  }
  if (state.phase !== 'play') throw new InvalidMove('the round is over');

  const next = copy(state);
  const seat = next.turn;
  const hand = next.hands[seat];
  const n = next.names.length;

  if (move.type === 'play') {
    const at = hand.findIndex((card) => card.id === move.id);
    if (at < 0) throw new InvalidMove('that card is not in your hand');
    const card = hand[at];
    if (!playable(card, next)) throw new InvalidMove(`${card.rank} does not match the ${next.suit} or the top card`);
    if (card.rank === '8') {
      if (!SUITS.includes(move.suit)) throw new InvalidMove('choose a suit for the eight');
      next.suit = move.suit;
    } else {
      next.suit = card.suit;
    }
    // A seat that plays the suit or rank it once could not match must have drawn that card: forget that clue.
    next.voids[seat] = next.voids[seat].filter((v) => card.rank === '8' || (card.suit !== v.suit && card.rank !== v.rank));
    hand.splice(at, 1);
    next.discard.push(card);
    next.passes = 0;
    next.moves += 1;
    if (!hand.length) return endRound(next, 'emptied', seat);
    return advance(next);
  }

  if (move.type === 'draw') {
    if (playableCards(next, seat).length) throw new InvalidMove('you have a card to play');
    const filled = refillStock(next);
    next.stock = filled.stock;
    next.discard = filled.discard;
    if (!next.stock.length) throw new InvalidMove('nothing left to draw');
    // Drawing proves the seat held no eight, no card of the live suit and none of the top rank: the computer uses it.
    next.voids[seat].push({ suit: state.suit, rank: topCard(state.discard).rank });
    const { drawn, rest } = draw(next.stock, 1);
    next.stock = rest;
    hand.push(drawn[0]);
    next.passes = 0;
    next.moves += 1;
    return advance(next);
  }

  if (move.type === 'pass') {
    if (playableCards(next, seat).length || canDraw(refillStock(next))) {
      throw new InvalidMove('you must play or draw');
    }
    next.passes += 1;
    next.moves += 1;
    if (next.passes >= n) return endRound(next, 'blocked', seat);
    return advance(next);
  }

  throw new InvalidMove('unknown move');
}

// What a player may see while the phone is with someone else: names, counts and the top card. No hand, no stock order.
export function publicView(state) {
  return {
    phase: state.phase,
    round: state.round,
    names: state.names,
    turn: state.turn,
    suit: state.suit,
    scores: state.scores,
    counts: state.hands.map((hand) => hand.length),
    stockCount: state.stock.length,
    top: topCard(state.discard),
  };
}

// The computer opponent. Deterministic: it dumps its highest non-eight, keeps eights for last, and names the suit it holds most.
export function botMove(state) {
  const moves = legalMoves(state);
  const plays = moves.filter((m) => m.type === 'play');
  if (!plays.length) return moves[0];
  const hand = state.hands[state.turn];
  const card = (id) => hand.find((c) => c.id === id);
  const normal = plays.filter((m) => card(m.id).rank !== '8');
  if (normal.length) {
    let best = normal[0];
    for (const m of normal.slice(1)) if (points(card(m.id)) > points(card(best.id))) best = m;
    return { type: 'play', id: best.id };
  }
  const eight = plays[0];
  let suit = SUITS[0];
  let count = -1;
  for (const s of SUITS) {
    const held = hand.filter((c) => c.suit === s).length;
    if (held > count) {
      suit = s;
      count = held;
    }
  }
  return { type: 'play', id: eight.id, suit };
}

export function cardCount(state) {
  return state.hands.reduce((t, h) => t + h.length, 0) + state.stock.length + state.discard.length;
}
