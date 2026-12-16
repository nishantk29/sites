// Hearts engine. Pure: no DOM, no Math.random. Every shuffle is seeded from the game's seed, so a saved game replays
// exactly. State is plain JSON (savedGame stores it after every move). Rules are in RULES.md.
import { standardDeck, shuffle, SUITS } from './card-table/cards.js';
import { deal, nextSeat } from './card-table/piles.js';

export const TARGET = 100;
export const PLAYERS = 4;
export const MOON = 26;
export const DIRECTIONS = ['left', 'right', 'across', 'hold'];

export class InvalidMove extends Error {
  constructor(message) {
    super(message);
    this.name = 'InvalidMove';
  }
}

// Ace high. Used for who wins a trick and for sorting a hand.
const RANK_ORDER = { 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 7: 7, 8: 8, 9: 9, 10: 10, J: 11, Q: 12, K: 13, A: 14 };
export const rankOf = (card) => RANK_ORDER[card.rank];
// Suits alternate black and red in a sorted hand so neighbouring groups are easy to tell apart.
const SUIT_ORDER = { clubs: 0, diamonds: 1, spades: 2, hearts: 3 };

export const isQueenOfSpades = (card) => card.rank === 'Q' && card.suit === 'spades';
export const isHeart = (card) => card.suit === 'hearts';
export const isPointCard = (card) => isHeart(card) || isQueenOfSpades(card);

// Penalty points a card carries: each heart 1, the queen of spades 13, everything else 0. A full deck holds 26.
export function points(card) {
  if (isHeart(card)) return 1;
  return isQueenOfSpades(card) ? 13 : 0;
}

export const sumPoints = (cards) => cards.reduce((sum, card) => sum + points(card), 0);

export function sortHand(hand) {
  return hand.slice().sort((a, b) => SUIT_ORDER[a.suit] - SUIT_ORDER[b.suit] || rankOf(a) - rankOf(b));
}

// Pass direction for a hand number: left, right, across, then hold (no pass), and round again.
export function passDirection(round) {
  return DIRECTIONS[(round - 1) % DIRECTIONS.length];
}

// Who a seat's three cards go to. Left is the next seat clockwise.
export function passTarget(seat, direction) {
  if (direction === 'left') return nextSeat(PLAYERS, seat, { direction: 1 });
  if (direction === 'right') return nextSeat(PLAYERS, seat, { direction: -1 });
  if (direction === 'across') return (seat + 2) % PLAYERS;
  return seat;
}

const holder = (hands, id) => hands.findIndex((hand) => hand.some((card) => card.id === id));

function startHand(seed, round) {
  const { hands } = deal(shuffle(standardDeck(), `${seed}:deal${round}`), { players: PLAYERS, perHand: 13 });
  const sorted = hands.map(sortHand);
  const direction = passDirection(round);
  const base = {
    hands: sorted,
    direction,
    passes: [null, null, null, null],
    trick: [],
    lastTrick: null,
    taken: [[], [], [], []],
    log: [],
    broken: false,
    trickNo: 0,
    last: null,
  };
  if (direction === 'hold') {
    const leader = holder(sorted, '2C');
    return { ...base, phase: 'play', leader, turn: leader };
  }
  return { ...base, phase: 'pass', leader: null, turn: 0 };
}

export function newGame({ names, seed }) {
  if (!Array.isArray(names) || names.length !== PLAYERS) throw new RangeError('Hearts needs exactly 4 players');
  const game = String(seed);
  return {
    names: names.map((name) => String(name)),
    seed: game,
    round: 1,
    moves: 0,
    scores: names.map(() => 0),
    winner: null,
    ...startHand(game, 1),
  };
}

// The cards a seat may play now. Follow suit if you can. The first trick starts with the 2 of clubs and carries no points
// unless you hold nothing else. Hearts cannot lead until a heart has been played, unless you hold only hearts.
export function legalPlays(state, seat = state.turn) {
  if (state.phase !== 'play') return [];
  const hand = state.hands[seat];
  const first = state.trickNo === 0;
  if (!state.trick.length) {
    if (first) return hand.filter((card) => card.id === '2C');
    if (!state.broken) {
      const safe = hand.filter((card) => !isHeart(card));
      if (safe.length) return safe;
    }
    return hand.slice();
  }
  const led = state.trick[0].card.suit;
  const follow = hand.filter((card) => card.suit === led);
  if (follow.length) return follow;
  if (first) {
    const clean = hand.filter((card) => !isPointCard(card));
    if (clean.length) return clean;
  }
  return hand.slice();
}

// Every move the seat to act may make now. A pass is any three cards, so it is checked in apply rather than listed.
export function legalMoves(state) {
  if (state.phase === 'round-over') return [{ type: 'nextRound' }];
  if (state.phase !== 'play') return [];
  return legalPlays(state).map((card) => ({ type: 'play', id: card.id }));
}

function copy(state) {
  return structuredClone(state);
}

function exchange(state) {
  const incoming = [[], [], [], []];
  for (let seat = 0; seat < PLAYERS; seat += 1) {
    const ids = new Set(state.passes[seat]);
    const target = passTarget(seat, state.direction);
    incoming[target].push(...state.hands[seat].filter((card) => ids.has(card.id)));
    state.hands[seat] = state.hands[seat].filter((card) => !ids.has(card.id));
  }
  for (let seat = 0; seat < PLAYERS; seat += 1) state.hands[seat] = sortHand(state.hands[seat].concat(incoming[seat]));
  state.received = incoming.map((cards) => cards.slice());
  state.phase = 'play';
  state.leader = holder(state.hands, '2C');
  state.turn = state.leader;
  return state;
}

function finishHand(state) {
  const raw = state.taken.map(sumPoints);
  const shooter = raw.findIndex((p) => p === MOON);
  const gain = shooter >= 0 ? raw.map((_, seat) => (seat === shooter ? 0 : MOON)) : raw;
  state.scores = state.scores.map((score, seat) => score + gain[seat]);
  state.last = { round: state.round, raw, gain, moon: shooter >= 0 ? shooter : null };
  const over = Math.max(...state.scores) >= TARGET;
  const low = Math.min(...state.scores);
  const lowest = state.scores.filter((s) => s === low).length;
  // The game ends when someone reaches 100 and one player holds the lowest score. A tie for lowest plays another hand.
  if (over && lowest === 1) {
    state.phase = 'game-over';
    state.winner = state.scores.indexOf(low);
  } else {
    state.phase = 'round-over';
  }
  return state;
}

function finishTrick(state) {
  const led = state.trick[0].card.suit;
  let best = state.trick[0];
  for (const play of state.trick.slice(1)) {
    if (play.card.suit === led && rankOf(play.card) > rankOf(best.card)) best = play;
  }
  const cards = state.trick.map((p) => p.card);
  // A plain record of every finished trick ([seat, card id] in play order); the computer reads it to learn who is out of a suit.
  state.log = (state.log || []).concat([state.trick.map((p) => [p.seat, p.card.id])]);
  state.taken[best.seat].push(...cards);
  state.lastTrick = { plays: state.trick, winner: best.seat, points: sumPoints(cards) };
  state.trick = [];
  state.trickNo += 1;
  state.leader = best.seat;
  state.turn = best.seat;
  if (state.trickNo === 13) return finishHand(state);
  return state;
}

export function apply(state, move) {
  if (!move || typeof move.type !== 'string') throw new InvalidMove('that is not a move');
  if (state.phase === 'game-over') throw new InvalidMove('the game is over');

  if (move.type === 'nextRound') {
    if (state.phase !== 'round-over') throw new InvalidMove('the hand is still on');
    const round = state.round + 1;
    return { ...state, round, moves: state.moves + 1, received: undefined, ...startHand(state.seed, round) };
  }

  const next = copy(state);
  const seat = next.turn;
  const hand = next.hands[seat];

  if (move.type === 'passCards') {
    if (next.phase !== 'pass') throw new InvalidMove('there is no passing this hand');
    const ids = Array.isArray(move.ids) ? move.ids : [];
    if (ids.length !== 3 || new Set(ids).size !== 3) throw new InvalidMove('pick exactly three cards to pass');
    if (!ids.every((id) => hand.some((card) => card.id === id))) throw new InvalidMove('you can only pass cards from your hand');
    next.passes[seat] = ids.slice();
    next.moves += 1;
    if (next.passes.every(Boolean)) return exchange(next);
    next.turn = nextSeat(PLAYERS, seat);
    return next;
  }

  if (move.type === 'play') {
    if (next.phase !== 'play') throw new InvalidMove('it is not time to play a card');
    const at = hand.findIndex((card) => card.id === move.id);
    if (at < 0) throw new InvalidMove('that card is not in your hand');
    const card = hand[at];
    if (!legalPlays(state, seat).some((c) => c.id === card.id)) throw new InvalidMove(whyNot(state, seat, card));
    hand.splice(at, 1);
    next.trick.push({ seat, card });
    if (isHeart(card)) next.broken = true;
    next.moves += 1;
    if (next.trick.length === PLAYERS) return finishTrick(next);
    next.turn = nextSeat(PLAYERS, seat);
    return next;
  }

  throw new InvalidMove('unknown move');
}

// A plain reason for a refused card, shown under the hand.
function whyNot(state, seat, card) {
  if (state.trickNo === 0 && !state.trick.length) return 'the 2 of clubs leads the first trick';
  if (!state.trick.length) return 'hearts cannot lead until a heart has been played';
  const led = state.trick[0].card.suit;
  if (card.suit !== led && state.hands[seat].some((c) => c.suit === led)) return `you must follow ${led}`;
  return 'no points on the first trick unless you hold nothing else';
}

// What may be on screen while the phone is with someone else: names, counts, the table. No hand.
export function publicView(state) {
  return {
    phase: state.phase,
    round: state.round,
    names: state.names,
    turn: state.turn,
    scores: state.scores,
    counts: state.hands.map((hand) => hand.length),
    trick: state.trick,
    lastTrick: state.lastTrick,
    broken: state.broken,
    direction: state.direction,
    trickNo: state.trickNo,
    taken: state.taken.map(sumPoints),
  };
}

// ---------- the computer players ----------
// Deterministic: the same state always gives the same move (the seeded deal is the only randomness). Cards tie-break by id.

const byId = (a, b) => (a.id < b.id ? -1 : 1);

// Pass the cards most likely to cost points: the queen of spades, high spades that could catch it, high hearts, and the
// lone high cards of short suits (passing them makes a void, which lets you dump points later).
function passScore(card, hand) {
  const suitCount = hand.filter((c) => c.suit === card.suit).length;
  const r = rankOf(card);
  let score = r;
  if (isQueenOfSpades(card)) score += 200;
  else if (card.suit === 'spades' && r > 12) score += suitCount <= 4 ? 150 : 0;
  else if (card.suit === 'spades' && r < 12 && hand.some(isQueenOfSpades)) score -= 20;
  if (isHeart(card)) score += r >= 10 ? 60 : 20;
  if (card.suit !== 'hearts' && card.suit !== 'spades' && suitCount <= 3) score += (4 - suitCount) * 12;
  if (card.id === '2C') score -= 50;
  return score;
}

export function botPass(state, seat = state.turn) {
  const hand = state.hands[seat];
  return hand
    .slice()
    .sort((a, b) => passScore(b, hand) - passScore(a, hand) || byId(a, b))
    .slice(0, 3)
    .map((card) => card.id);
}

function currentWinner(trick) {
  const led = trick[0].card.suit;
  return trick.reduce((best, p) => (p.card.suit === led && rankOf(p.card) > rankOf(best.card) ? p : best), trick[0]);
}

function qosPlayed(state) {
  return state.taken.some((cards) => cards.some(isQueenOfSpades)) || state.trick.some((p) => isQueenOfSpades(p.card));
}

export function botPlay(state, seat = state.turn) {
  const legal = legalPlays(state, seat);
  if (legal.length === 1) return legal[0].id;
  const hand = state.hands[seat];
  const lowest = (cards) => cards.slice().sort((a, b) => rankOf(a) - rankOf(b) || byId(a, b))[0];
  const highest = (cards) => cards.slice().sort((a, b) => rankOf(b) - rankOf(a) || byId(a, b))[0];

  if (!state.trick.length) {
    // Lead low. Do not lead spades while the queen is out and a high spade or the queen sits in your hand; lead short suits
    // first to run out of them.
    const risky = (card) => card.suit === 'spades' && !qosPlayed(state) && hand.some((c) => c.suit === 'spades' && rankOf(c) >= 12);
    const pool = legal.filter((card) => !risky(card));
    const choices = pool.length ? pool : legal;
    const score = (card) => rankOf(card) * 3 + (isHeart(card) ? 8 : 0) + hand.filter((c) => c.suit === card.suit).length;
    return choices.slice().sort((a, b) => score(a) - score(b) || byId(a, b))[0].id;
  }

  const led = state.trick[0].card.suit;
  if (legal[0].suit === led) {
    const win = currentWinner(state.trick);
    const last = state.trick.length === PLAYERS - 1;
    const trickPoints = sumPoints(state.trick.map((p) => p.card));
    const under = legal.filter((card) => rankOf(card) < rankOf(win.card) && !isQueenOfSpades(card));
    // The queen is only safe when a higher spade is already winning and we are last, or the winning card is an ace and
    // the queen cannot be beaten into our pile by anyone left.
    const safeQueen = legal.find((card) => isQueenOfSpades(card) && rankOf(win.card) > 12 && win.card.suit === 'spades' && last);
    if (safeQueen) return safeQueen.id;
    if (under.length) return highest(under).id;
    // Forced to win (or the queen is all that ducks). Win as cheaply as we can; the last player with a clean trick may go high.
    const noQueen = legal.filter((card) => !isQueenOfSpades(card));
    const pool = noQueen.length ? noQueen : legal;
    if (last && trickPoints === 0) return highest(pool).id;
    return lowest(pool).id;
  }

  // Void in the suit led: dump the queen of spades, then the highest heart, then the highest danger card.
  const score = (card) => {
    if (isQueenOfSpades(card)) return 1000;
    if (isHeart(card)) return 500 + rankOf(card);
    if (card.suit === 'spades' && rankOf(card) > 12 && !qosPlayed(state)) return 400 + rankOf(card);
    const shortBy = 5 - hand.filter((c) => c.suit === card.suit).length;
    return rankOf(card) * 2 + Math.max(0, shortBy) * 3;
  };
  return legal.slice().sort((a, b) => score(b) - score(a) || byId(a, b))[0].id;
}

export function botMove(state) {
  if (state.phase === 'pass') return { type: 'passCards', ids: botPass(state) };
  if (state.phase === 'round-over') return { type: 'nextRound' };
  return { type: 'play', id: botPlay(state) };
}

export function cardCount(state) {
  return state.hands.reduce((t, h) => t + h.length, 0) + state.taken.reduce((t, c) => t + c.length, 0) + state.trick.length;
}

export { SUITS };
