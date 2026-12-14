// Cribbage engine (two players, six cards each). Pure: no DOM, no Math.random, no Date. Every shuffle is seeded from the
// game's seed, so a saved game and a test replay exactly. State is plain JSON (savedGame stores it after every move).
// Rules are in RULES.md. Seat 0 is the first human; seat 1 is the computer or the second human.
import { standardDeck, shuffle, createRng, hashSeed, rankValue } from './card-table/cards.js';

export const TARGET = 121;
export const LIMIT = 31;

export class InvalidMove extends Error {
  constructor(message) {
    super(message);
    this.name = 'InvalidMove';
  }
}

// Counting value: ace 1, two to ten face value, jack queen king 10. Order for pairs and runs: ace low, king high.
export const pips = (card) => Math.min(10, rankValue(card));
export const order = (card) => rankValue(card);

const other = (seat) => 1 - seat;
const names = (cards) => cards.map((c) => c.rank + (c.suit === 'spades' ? '♠' : c.suit === 'hearts' ? '♥' : c.suit === 'clubs' ? '♣' : '♦')).join(' ');

// All the subsets of an array, as arrays of indexes, of exactly size k.
function* choose(n, k, start = 0, acc = []) {
  if (acc.length === k) { yield acc.slice(); return; }
  for (let i = start; i < n; i += 1) { acc.push(i); yield* choose(n, k, i + 1, acc); acc.pop(); }
}

// ---------- the show ----------

// Scores a four-card hand (or crib) with the starter. Returns { total, items }, each item { kind, label, cards: [ids], points }.
// A crib flush needs all five cards of one suit; a hand flush needs the four hand cards (five if the starter matches too).
export function scoreHand(hand, starter, { crib = false } = {}) {
  const all = [...hand, starter];
  const items = [];

  for (let k = 2; k <= 5; k += 1) {
    for (const idx of choose(all.length, k)) {
      const cs = idx.map((i) => all[i]);
      if (cs.reduce((n, c) => n + pips(c), 0) === 15) items.push({ kind: 'fifteen', label: 'Fifteen', cards: cs.map((c) => c.id), points: 2 });
    }
  }
  for (const [i, j] of choose(all.length, 2)) {
    if (all[i].rank === all[j].rank) items.push({ kind: 'pair', label: 'Pair', cards: [all[i].id, all[j].id], points: 2 });
  }
  // Runs: only the longest length that exists counts, and every way of making it counts (so a double run is two runs).
  for (let len = 5; len >= 3; len -= 1) {
    const found = [];
    for (const idx of choose(all.length, len)) {
      const cs = idx.map((i) => all[i]).sort((a, b) => order(a) - order(b));
      if (cs.every((c, n) => n === 0 || order(c) === order(cs[n - 1]) + 1)) found.push(cs);
    }
    if (found.length) {
      for (const cs of found) items.push({ kind: 'run', label: `Run of ${len}`, cards: cs.map((c) => c.id), points: len });
      break;
    }
  }
  const suit = hand[0].suit;
  if (hand.every((c) => c.suit === suit)) {
    if (starter.suit === suit) items.push({ kind: 'flush', label: 'Flush of five', cards: all.map((c) => c.id), points: 5 });
    else if (!crib) items.push({ kind: 'flush', label: 'Flush of four', cards: hand.map((c) => c.id), points: 4 });
  }
  const nob = hand.find((c) => c.rank === 'J' && c.suit === starter.suit);
  if (nob) items.push({ kind: 'nobs', label: 'His nobs', cards: [nob.id, starter.id], points: 1 });
  return { total: items.reduce((n, it) => n + it.points, 0), items };
}

// ---------- the play ----------

// Points for the card just laid. seq is every card laid since the count last restarted, with the new card last.
// Returns items { kind, label, cards, points }. "One for last" is not here: it belongs to the end of a round.
export function scorePlay(seq) {
  const items = [];
  const count = seq.reduce((n, c) => n + pips(c), 0);
  if (count === 15) items.push({ kind: 'fifteen', label: 'Fifteen', cards: [seq.at(-1).id], points: 2 });
  if (count === LIMIT) items.push({ kind: 'thirty-one', label: 'Thirty-one', cards: [seq.at(-1).id], points: 2 });
  let same = 1;
  while (same < seq.length && seq[seq.length - 1 - same].rank === seq.at(-1).rank) same += 1;
  if (same >= 2) {
    const label = same === 2 ? 'Pair' : same === 3 ? 'Pair royal' : 'Double pair royal';
    items.push({ kind: 'pair', label, cards: seq.slice(-same).map((c) => c.id), points: same === 2 ? 2 : same === 3 ? 6 : 12 });
  }
  for (let len = seq.length; len >= 3; len -= 1) {
    const tail = seq.slice(-len).map(order).sort((a, b) => a - b);
    if (tail.every((n, i) => i === 0 || n === tail[i - 1] + 1)) {
      items.push({ kind: 'run', label: `Run of ${len}`, cards: seq.slice(-len).map((c) => c.id), points: len });
      break;
    }
  }
  return items;
}

// ---------- state ----------

export const dealerOf = (game) => game.dealer;
export const nonDealerOf = (game) => other(game.dealer);
const sortHand = (hand) => hand.slice().sort((a, b) => order(a) - order(b) || a.suit.localeCompare(b.suit));

function startRound(seed, round, dealer, scores, back) {
  const deck = shuffle(standardDeck(), `${seed}:round${round}`);
  const nd = other(dealer);
  const hands = [[], []];
  for (let i = 0; i < 12; i += 1) hands[i % 2 === 0 ? nd : dealer].push(deck[i]);
  return {
    round, dealer, scores: scores.slice(), back: back.slice(),
    hands: hands.map(sortHand), kept: [[], []], crib: [], stock: deck.slice(12), starter: null,
    phase: 'discard', turn: nd, discarded: [false, false],
    count: 0, seq: [], laid: [], round31: 0,
    show: null, events: [], winner: null,
  };
}

export function newGame({ names: nameList = ['You', 'Computer'], seed = 'crib' } = {}) {
  const dealer = hashSeed(`${seed}:first`) % 2;
  const g = startRound(seed, 0, dealer, [0, 0], [0, 0]);
  return { seed, names: nameList.slice(0, 2), games: 0, ...g };
}

// Credits points one at a time so a win at 121 stops the count on the spot. The back peg trails the front one.
function award(g, seat, items) {
  g.events.push(...items.map((it) => ({ ...it, seat })));
  if (!items.length) return;
  g.back[seat] = g.scores[seat];
  for (const it of items) {
    if (g.winner !== null) return;
    g.scores[seat] = Math.min(TARGET, g.scores[seat] + it.points);
    if (g.scores[seat] >= TARGET) { g.winner = seat; g.phase = 'game-over'; }
  }
}

const canPlay = (g, seat) => g.hands[seat].some((c) => g.count + pips(c) <= LIMIT);
export const legalPlays = (g, seat) => (g.phase === 'play' && g.turn === seat ? g.hands[seat].filter((c) => g.count + pips(c) <= LIMIT) : []);

function endPlay(g) {
  g.phase = 'show';
  g.turn = null;
  g.count = 0;
  g.seq = [];
  enterShow(g, 0);
}

// Show steps: 0 the non-dealer's hand, 1 the dealer's hand, 2 the crib (which belongs to the dealer).
function enterShow(g, step) {
  const seat = step === 1 || step === 2 ? g.dealer : other(g.dealer);
  const cards = step === 2 ? g.crib : g.kept[seat];
  const result = scoreHand(cards, g.starter, { crib: step === 2 });
  g.show = { step, seat, cards: sortHand(cards), result, label: step === 2 ? 'the crib' : 'hand' };
  award(g, seat, result.items);
}

// After a card is laid, work out who plays next, saying "go" and restarting the count by the book.
function afterPlay(g, seat, scored31) {
  const bothEmpty = !g.hands[0].length && !g.hands[1].length;
  const opp = other(seat);
  if (g.winner !== null) return;
  if (bothEmpty) {
    if (!scored31) award(g, seat, [{ kind: 'last', label: 'One for last', cards: [], points: 1 }]);
    if (g.winner === null) endPlay(g);
    return;
  }
  if (scored31) { restart(g, seat); return; }
  if (g.hands[opp].length && canPlay(g, opp)) { g.turn = opp; return; }
  if (g.hands[opp].length) g.events.push({ kind: 'go', label: 'Go', cards: [], points: 0, seat: opp });
  if (g.hands[seat].length && canPlay(g, seat)) { g.turn = seat; return; }
  // Neither can play: one for last, and the count starts again.
  award(g, seat, [{ kind: 'last', label: 'One for last', cards: [], points: 1 }]);
  if (g.winner === null) restart(g, seat);
}

// The count restarts; the player who did not lay the last card leads (or whoever still has cards).
function restart(g, last) {
  g.count = 0;
  g.seq = [];
  g.round31 += 1;
  const lead = other(last);
  g.turn = g.hands[lead].length ? lead : last;
}

// ---------- moves ----------

// Moves: { type: 'discard', ids: [a, b] } for g.turn, { type: 'play', id }, { type: 'next' } to leave the show.
export function apply(game, move) {
  const g = structuredClone(game);
  g.events = [];
  if (g.phase === 'game-over' && move.type !== 'next') throw new InvalidMove('The game is over.');

  if (move.type === 'discard') {
    if (g.phase !== 'discard') throw new InvalidMove('It is not time to discard.');
    const seat = g.turn;
    const ids = move.ids || [];
    if (ids.length !== 2 || ids[0] === ids[1]) throw new InvalidMove('Choose two cards for the crib.');
    const cards = ids.map((id) => g.hands[seat].find((c) => c.id === id));
    if (cards.some((c) => !c)) throw new InvalidMove('Those cards are not in your hand.');
    g.hands[seat] = g.hands[seat].filter((c) => !ids.includes(c.id));
    g.kept[seat] = g.hands[seat].slice();
    g.crib.push(...cards);
    g.discarded[seat] = true;
    if (g.discarded[other(seat)]) {
      g.starter = g.stock[hashSeed(`${g.seed}:cut${g.round}`) % g.stock.length];
      g.phase = 'play';
      g.turn = other(g.dealer);
      if (g.starter.rank === 'J') award(g, g.dealer, [{ kind: 'heels', label: 'Two for his heels', cards: [g.starter.id], points: 2 }]);
    } else {
      g.turn = other(seat);
    }
    return g;
  }

  if (move.type === 'play') {
    if (g.phase !== 'play') throw new InvalidMove('It is not time to play a card.');
    const seat = g.turn;
    const card = g.hands[seat].find((c) => c.id === move.id);
    if (!card) throw new InvalidMove('That card is not in your hand.');
    if (g.count + pips(card) > LIMIT) throw new InvalidMove(`That would take the count over ${LIMIT}.`);
    g.hands[seat] = g.hands[seat].filter((c) => c.id !== card.id);
    g.seq.push(card);
    g.laid.push({ seat, card, round: g.round31 });
    g.count += pips(card);
    const items = scorePlay(g.seq);
    award(g, seat, items);
    afterPlay(g, seat, g.count === LIMIT);
    return g;
  }

  if (move.type === 'next') {
    if (g.phase === 'show' || (g.phase === 'game-over' && g.show)) {
      if (g.phase === 'game-over') return g;
      if (g.show.step < 2) { enterShow(g, g.show.step + 1); return g; }
      const dealer = other(g.dealer);
      const fresh = startRound(g.seed, g.round + 1, dealer, g.scores, g.back);
      return { seed: g.seed, names: g.names, games: g.games, ...fresh };
    }
    throw new InvalidMove('Nothing to continue.');
  }
  throw new InvalidMove('Unknown move.');
}

// ---------- the computer ----------

// A rough value for the two cards in a crib: what they tend to score with whatever else lands there.
function cribValue(a, b) {
  let v = 0;
  const pa = pips(a); const pb = pips(b);
  if (a.rank === b.rank) v += 2.2;
  if (pa + pb === 15) v += 2;
  if (pa === 5 || pb === 5) v += 1.2;
  const gap = Math.abs(order(a) - order(b));
  if (gap === 1) v += 0.9; else if (gap === 2) v += 0.5;
  if (a.suit === b.suit) v += 0.25;
  if (pa === 10 && pb === 10 && a.rank !== b.rank) v -= 0.1;
  if (a.rank === 'K' || b.rank === 'K') v -= 0.3;
  if (a.rank === 'J' || b.rank === 'J') v += 0.15;
  return v;
}

// Picks the two cards to put in the crib: the best four to keep, averaged over every starter that could come up,
// plus the crib's expected worth if it is your crib and minus it if it is theirs.
export function chooseDiscard(hand, isDealer) {
  const unseen = standardDeck().filter((c) => !hand.some((h) => h.id === c.id));
  let best = null;
  for (const [i, j] of choose(hand.length, 2)) {
    const keep = hand.filter((_, n) => n !== i && n !== j);
    let sum = 0;
    for (const s of unseen) sum += scoreHand(keep, s).total;
    const value = sum / unseen.length + (isDealer ? 1 : -1) * cribValue(hand[i], hand[j]);
    if (!best || value > best.value + 1e-9) best = { value, ids: [hand[i].id, hand[j].id] };
  }
  return best.ids;
}

// A card to lay: take points now, avoid leaving a count the other player can score on, and lead low.
export function choosePlay(g) {
  const seat = g.turn;
  const legal = legalPlays(g, seat);
  let best = null;
  for (const card of legal) {
    const seq = [...g.seq, card];
    const pts = scorePlay(seq).reduce((n, it) => n + it.points, 0);
    const c = g.count + pips(card);
    let risk = 0;
    if (c === 5) risk = 1.1; else if (c === 10) risk = 0.35; else if (c === 14) risk = 0.35; else if (c === 21) risk = 0.7;
    if (seq.length >= 2 && seq.at(-1).rank === seq.at(-2).rank) risk += 0.3; // the third card of a pair royal is theirs to find
    const lead = g.seq.length === 0 ? (pips(card) === 5 ? 1.2 : pips(card) === 10 ? 0.5 : 0) : 0;
    const keepHigh = card.rank === '5' ? 0.15 : 0; // fives are the best cards to hold for a fifteen
    const value = pts * 2 - risk - lead - keepHigh + pips(card) * 0.01;
    if (!best || value > best.value + 1e-9) best = { value, id: card.id };
  }
  return best.id;
}

// The next move for the computer (g.turn), or null when it is a person's turn to continue.
export function botMove(g) {
  if (g.phase === 'discard') return { type: 'discard', ids: chooseDiscard(g.hands[g.turn], g.turn === g.dealer) };
  if (g.phase === 'play') return { type: 'play', id: choosePlay(g) };
  return null;
}

// A baseline player for tests: legal moves chosen at random from a seeded generator.
export function randomMove(g, rng) {
  if (g.phase === 'discard') {
    const hand = g.hands[g.turn];
    const a = Math.floor(rng() * hand.length);
    let b = Math.floor(rng() * (hand.length - 1));
    if (b >= a) b += 1;
    return { type: 'discard', ids: [hand[a].id, hand[b].id] };
  }
  const legal = legalPlays(g, g.turn);
  return { type: 'play', id: legal[Math.floor(rng() * legal.length)].id };
}

// Plays a whole game between two policies (functions of the state) and returns the finished state.
export function playGame(seed, policies) {
  let g = newGame({ seed });
  for (let n = 0; n < 5000 && g.phase !== 'game-over'; n += 1) {
    if (g.phase === 'show') g = apply(g, { type: 'next' });
    else g = apply(g, policies[g.turn](g));
  }
  return g;
}

export { createRng, names as describeCards };
