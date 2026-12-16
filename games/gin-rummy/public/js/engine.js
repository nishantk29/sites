// Gin Rummy engine. Pure: no DOM, no Math.random, no Date. Every shuffle is seeded from the game's seed, so a saved game and a
// test replay exactly. State is plain JSON (savedGame stores it after every move). Rules are in RULES.md.
//
// Two seats, 0 and 1. The computer reads only its own hand and what is public (the discard pile, who picked up which card).
import { standardDeck, shuffle, rankValue, createRng } from './card-table/cards.js';

export const TARGET = 100;
export const HAND = 10;
export const KNOCK_MAX = 10;
export const GIN_BONUS = 25;
export const UNDERCUT_BONUS = 25;
export const GAME_BONUS = 100;
export const LINE_BONUS = 20;
export const STOCK_STOP = 2; // the hand is a draw when the stock is down to this many after a discard

export class InvalidMove extends Error {
  constructor(message) {
    super(message);
    this.name = 'InvalidMove';
  }
}

// Ace is 1 (low only), face cards 10, the rest their number.
export const points = (card) => Math.min(10, rankValue(card));
export const sum = (cards) => cards.reduce((n, c) => n + points(c), 0);

const SHOW = ['spades', 'hearts', 'clubs', 'diamonds'];
export function sortHand(hand) {
  return hand.slice().sort((a, b) => SHOW.indexOf(a.suit) - SHOW.indexOf(b.suit) || rankValue(a) - rankValue(b));
}

// ---------- melds ----------

// Every possible meld in a set of cards: sets of 3 or 4 of a rank, runs of 3 or more in a suit (ace low).
function candidates(cards) {
  const out = [];
  const byRank = new Map();
  const bySuit = new Map();
  for (const c of cards) {
    (byRank.get(c.rank) ?? byRank.set(c.rank, []).get(c.rank)).push(c);
    (bySuit.get(c.suit) ?? bySuit.set(c.suit, []).get(c.suit)).push(c);
  }
  for (const group of byRank.values()) {
    if (group.length >= 3) {
      out.push(group.slice());
      if (group.length === 4) for (let skip = 0; skip < 4; skip += 1) out.push(group.filter((_, i) => i !== skip));
    }
  }
  for (const group of bySuit.values()) {
    const s = group.slice().sort((a, b) => rankValue(a) - rankValue(b));
    for (let i = 0; i < s.length; i += 1) {
      let j = i;
      while (j + 1 < s.length && rankValue(s[j + 1]) === rankValue(s[j]) + 1) j += 1;
      for (let a = i; a <= j; a += 1) for (let b = a + 2; b <= j; b += 1) out.push(s.slice(a, b + 1));
      i = j;
    }
  }
  return out;
}

// The arrangement with the least deadwood: { melds, deadwood, total }. Ties go to the first one found, which is stable.
export function bestMelds(cards) {
  const list = candidates(cards);
  const index = new Map(cards.map((c, i) => [c.id, i]));
  const masks = list.map((m) => m.reduce((bits, c) => bits | (1 << index.get(c.id)), 0));
  const all = (1 << cards.length) - 1;
  let best = { total: Infinity, chosen: [] };
  const cardValue = cards.map(points);
  const dead = (used) => { let n = 0; for (let i = 0; i < cards.length; i += 1) if (!(used & (1 << i))) n += cardValue[i]; return n; };
  const walk = (from, used, chosen) => {
    const total = dead(used);
    if (total < best.total) best = { total, chosen: chosen.slice() };
    if (total === 0 || used === all) return;
    for (let k = from; k < list.length; k += 1) {
      if (masks[k] & used) continue;
      chosen.push(k);
      walk(k + 1, used | masks[k], chosen);
      chosen.pop();
    }
  };
  walk(0, 0, []);
  const melds = best.chosen.map((k) => list[k].slice().sort((a, b) => rankValue(a) - rankValue(b) || a.suit.localeCompare(b.suit)));
  const inMeld = new Set(melds.flat().map((c) => c.id));
  const deadwood = cards.filter((c) => !inMeld.has(c.id));
  return { melds, deadwood, total: sum(deadwood) };
}

export const deadwoodOf = (cards) => bestMelds(cards).total;

// A card can be added to a meld if it makes a set of 4, or extends a run at either end (ace low: no K-A).
export function fitsMeld(meld, card) {
  if (meld.some((c) => c.id === card.id)) return false;
  if (meld[0].rank === meld[1].rank) return meld.length < 4 && card.rank === meld[0].rank;
  if (card.suit !== meld[0].suit) return false;
  const lo = rankValue(meld[0]);
  const hi = rankValue(meld[meld.length - 1]);
  const v = rankValue(card);
  return v === lo - 1 || v === hi + 1;
}

const addToMeld = (meld, card) => (meld[0].rank === meld[1].rank ? [...meld, card] : [...meld, card].sort((a, b) => rankValue(a) - rankValue(b)));

// ---------- state ----------

const other = (seat) => 1 - seat;

function deal(seed, deals, dealer, names) {
  const deck = shuffle(standardDeck(), `${seed}:deal${deals}`);
  const first = other(dealer);
  const hands = [[], []];
  hands[first] = deck.slice(0, HAND);
  hands[dealer] = deck.slice(HAND, HAND * 2);
  return {
    seed, names, deals, dealer,
    hands: hands.map(sortHand),
    upcard: deck[HAND * 2],
    stock: deck.slice(HAND * 2 + 1),
    discard: [],
    picked: [[], []], // public: ids each seat took from the discard pile
    declined: [[], []], // public: ids of discard-pile cards each seat could have taken and left
    phase: 'offer',
    turn: first,
    passed: 0,
    stockOnly: false,
    from: null, // the card taken from the discard pile this turn, which cannot be thrown straight back
    layoff: null,
    summary: null,
  };
}

export function newGame({ names = ['You', 'Computer'], seed = 'gin', dealer = 1 } = {}) {
  if (!Array.isArray(names) || names.length !== 2) throw new RangeError('Gin Rummy is for two players');
  const g = deal(seed, 1, dealer, names);
  return { ...g, scores: [0, 0], handsWon: [0, 0], final: null };
}

const clone = (g) => structuredClone(g);
const active = (g) => ['offer', 'draw', 'discard', 'layoff'].includes(g.phase);

// ---------- moves ----------

// Moves: { type: 'take' } and { type: 'pass' } on the first offer; { type: 'draw', from: 'stock' | 'discard' };
// { type: 'discard', id } or { type: 'knock', id }; { type: 'layoff', id, meld } and { type: 'done' }; { type: 'nextHand' }.
export function apply(game, move) {
  const g = clone(game);
  const seat = g.turn;
  const fail = (m) => { throw new InvalidMove(m); };
  const topDiscard = () => g.discard[g.discard.length - 1];
  if (move.type === 'nextHand') {
    if (g.phase !== 'hand-over') fail('The hand is not over yet.');
    return nextHand(g);
  }
  if (!active(g)) fail('The hand is over.');

  if (g.phase === 'offer') {
    if (move.type === 'take') {
      g.hands[seat] = sortHand([...g.hands[seat], g.upcard]);
      g.picked[seat].push(g.upcard.id);
      g.from = g.upcard.id;
      g.upcard = null;
      g.phase = 'discard';
      return g;
    }
    if (move.type !== 'pass') fail('Take the first card or pass.');
    (g.declined ??= [[], []])[seat].push(g.upcard.id);
    g.passed += 1;
    if (g.passed === 1) { g.turn = other(seat); return g; }
    g.discard.push(g.upcard);
    g.upcard = null;
    g.turn = other(g.dealer);
    g.phase = 'draw';
    g.stockOnly = true;
    return g;
  }

  if (g.phase === 'draw') {
    if (move.type !== 'draw') fail('Draw a card first.');
    if (move.from === 'discard') {
      if (g.stockOnly) fail('Both players passed the first card, so draw from the stock.');
      const c = g.discard.pop();
      if (!c) fail('The discard pile is empty.');
      g.hands[seat] = sortHand([...g.hands[seat], c]);
      g.picked[seat].push(c.id);
      g.from = c.id;
    } else if (move.from === 'stock') {
      const top = topDiscard();
      if (top && !g.stockOnly) (g.declined ??= [[], []])[seat].push(top.id);
      const c = g.stock.pop();
      g.hands[seat] = sortHand([...g.hands[seat], c]);
      g.from = null;
    } else fail('Draw from the stock or the discard pile.');
    g.stockOnly = false;
    g.phase = 'discard';
    return g;
  }

  if (g.phase === 'discard') {
    if (move.type !== 'discard' && move.type !== 'knock') fail('Discard a card.');
    const card = g.hands[seat].find((c) => c.id === move.id);
    if (!card) fail('That card is not in your hand.');
    if (card.id === g.from) fail('You cannot throw back the card you just took from the discard pile.');
    const rest = g.hands[seat].filter((c) => c.id !== card.id);
    if (move.type === 'discard') {
      g.hands[seat] = rest;
      g.discard.push(card);
      g.from = null;
      if (g.stock.length <= STOCK_STOP) {
        g.phase = 'hand-over';
        g.summary = { kind: 'draw', discarder: seat };
        return g;
      }
      g.turn = other(seat);
      g.phase = 'draw';
      return g;
    }
    const mine = bestMelds(rest);
    if (mine.total > KNOCK_MAX) fail(`You can knock with ${KNOCK_MAX} or less deadwood. That would leave ${mine.total}.`);
    g.hands[seat] = rest;
    g.from = null;
    const theirs = bestMelds(g.hands[other(seat)]);
    g.layoff = { knocker: seat, gin: mine.total === 0, melds: mine.melds, deadwood: mine.deadwood, defMelds: theirs.melds, defDead: theirs.deadwood, laid: [] };
    if (mine.total === 0) return finish(g);
    g.phase = 'layoff';
    g.turn = other(seat);
    return g;
  }

  // layoff: the defender adds deadwood cards to the knocker's melds, one at a time, then says done
  if (move.type === 'done') return finish(g);
  if (move.type !== 'layoff') fail('Lay off a card or finish.');
  const lo = g.layoff;
  const card = lo.defDead.find((c) => c.id === move.id);
  if (!card) fail('Only cards that are not in a meld can be laid off.');
  const meld = lo.melds[move.meld];
  if (!meld || !fitsMeld(meld, card)) fail('That card does not fit there.');
  lo.melds[move.meld] = addToMeld(meld, card);
  lo.defDead = lo.defDead.filter((c) => c.id !== card.id);
  lo.laid.push(card);
  return g;
}

// Where each deadwood card can be laid off: [{ card, melds: [index] }]
export function layoffOptions(g) {
  if (g.phase !== 'layoff') return [];
  return g.layoff.defDead.map((card) => ({ card, melds: g.layoff.melds.flatMap((m, i) => (fitsMeld(m, card) ? [i] : [])) })).filter((o) => o.melds.length);
}

function finish(g) {
  const lo = g.layoff;
  const k = lo.knocker;
  const d = other(k);
  const kd = sum(lo.deadwood);
  const dd = sum(lo.defDead);
  let kind;
  let winner;
  let gain;
  let bonus;
  if (lo.gin) { kind = 'gin'; winner = k; bonus = GIN_BONUS; gain = GIN_BONUS + dd; }
  else if (kd < dd) { kind = 'knock'; winner = k; bonus = 0; gain = dd - kd; }
  else { kind = 'undercut'; winner = d; bonus = UNDERCUT_BONUS; gain = kd - dd + UNDERCUT_BONUS; }
  g.scores[winner] += gain;
  g.handsWon[winner] += 1;
  g.summary = { kind, knocker: k, winner, gain, bonus, kd, dd, melds: lo.melds, deadwood: lo.deadwood, defMelds: lo.defMelds, defDead: lo.defDead, laid: lo.laid };
  g.phase = 'hand-over';
  g.layoff = null;
  if (g.scores[winner] >= TARGET) g.final = finalTally(g, winner);
  return g;
}

// Game over: 100 bonus for the winner (200 if the other side never scored) and 20 per hand won for each. The line bonuses
// do not count towards the 100.
export function finalTally(g, winner) {
  const loser = other(winner);
  const shutout = g.scores[loser] === 0;
  const parts = [0, 1].map((s) => ({ hands: g.handsWon[s], line: g.handsWon[s] * LINE_BONUS, game: s === winner ? (shutout ? GAME_BONUS * 2 : GAME_BONUS) : 0, score: g.scores[s] }));
  const totals = parts.map((p) => p.score + p.line + p.game);
  return { winner, shutout, parts, totals, margin: Math.abs(totals[0] - totals[1]) };
}

function nextHand(g) {
  if (g.final) throw new InvalidMove('The game is over.');
  const s = g.summary;
  // the winner of a hand deals the next; a drawn hand is dealt again by the same dealer
  const dealer = s.kind === 'draw' ? g.dealer : s.winner;
  return { ...deal(g.seed, g.deals + 1, dealer, g.names), scores: g.scores, handsWon: g.handsWon, final: null };
}

export const handPhase = (g) => (g.final ? 'game-over' : g.phase);

// ---------- what a player may do ----------

// Every discard that is allowed to be thrown, and the deadwood left by each. Used by the UI (knock button, hint) and the computer.
export function discardChoices(g, seat = g.turn) {
  return g.hands[seat].filter((c) => c.id !== g.from).map((card) => {
    const rest = g.hands[seat].filter((c) => c.id !== card.id);
    return { card, rest, deadwood: deadwoodOf(rest) };
  });
}

export function legalMoves(g) {
  if (g.final || g.phase === 'hand-over') return g.phase === 'hand-over' && !g.final ? [{ type: 'nextHand' }] : [];
  if (g.phase === 'offer') return [{ type: 'take' }, { type: 'pass' }];
  if (g.phase === 'draw') return [{ type: 'draw', from: 'stock' }, ...(g.stockOnly || !g.discard.length ? [] : [{ type: 'draw', from: 'discard' }])];
  if (g.phase === 'discard') {
    return discardChoices(g).flatMap((c) => [{ type: 'discard', id: c.card.id }, ...(c.deadwood <= KNOCK_MAX ? [{ type: 'knock', id: c.card.id }] : [])]);
  }
  return [...layoffOptions(g).flatMap((o) => o.melds.map((meld) => ({ type: 'layoff', id: o.card.id, meld }))), { type: 'done' }];
}

// ---------- the computer ----------

// How promising a 10-card hand is: less deadwood is better, and loose cards that sit next to each other (a pair, or two of a
// suit within one gap) count as halfway to a meld. A card whose partners are mostly gone from play counts for less.
function potential(deadwood, seen) {
  let n = 0;
  for (let i = 0; i < deadwood.length; i += 1) {
    for (let j = i + 1; j < deadwood.length; j += 1) {
      const a = deadwood[i];
      const b = deadwood[j];
      if (a.rank === b.rank) n += seen.rank[a.rank] >= 3 ? 0.4 : 1;
      else if (a.suit === b.suit && Math.abs(rankValue(a) - rankValue(b)) <= 2) n += Math.abs(rankValue(a) - rankValue(b)) === 1 ? 1 : 0.6;
    }
  }
  return n;
}

// Cards the player can see that are out of play: the discard pile (and the upcard).
function seenCards(g, seat) {
  const rank = {};
  for (const c of [...g.discard, ...(g.upcard ? [g.upcard] : [])]) rank[c.rank] = (rank[c.rank] || 0) + 1;
  return { rank, theirs: g.picked[other(seat)] };
}

function handScore(cards, seen) {
  const m = bestMelds(cards);
  return { total: m.total, score: m.total * 3 - potential(m.deadwood, seen), melds: m };
}

// The best discard: { card, deadwood, score }. Ranks by deadwood left, then how close the rest is to a meld, then the
// highest card, and avoids throwing what the other player has been collecting.
export function bestDiscard(g, seat = g.turn) {
  const seen = seenCards(g, seat);
  const picked = g.picked[other(seat)].map((id) => id);
  const pool = [...g.hands[seat], ...g.discard].filter((c) => picked.includes(c.id));
  const ranked = discardChoices(g, seat).map((c) => {
    const r = handScore(c.rest, seen);
    const danger = pool.some((p) => p.rank === c.card.rank || (p.suit === c.card.suit && Math.abs(rankValue(p) - rankValue(c.card)) === 1 && p.id !== c.card.id)) ? 1.5 : 0;
    return { card: c.card, deadwood: c.deadwood, score: r.score + danger };
  });
  ranked.sort((a, b) => a.score - b.score || points(b.card) - points(a.card) || a.card.id.localeCompare(b.card.id));
  return ranked[0];
}

// Knock when the stock is running down or the hand is already very close: a late knock with a few points left rarely gets undercut.
export function wantsToKnock(deadwood, stockLeft) {
  if (deadwood === 0) return true;
  if (deadwood <= 3) return true;
  if (deadwood <= 6) return stockLeft <= 26;
  return stockLeft <= 14;
}

function takesUpcard(g, seat, up) {
  const hand = g.hands[seat];
  const trial = { ...g, hands: g.hands.map((h, s) => (s === seat ? [...h, up] : h)), from: up.id };
  const pick = bestDiscard(trial, seat);
  if (pick.deadwood === 0) return true;
  const after = bestMelds([...hand, up].filter((c) => c.id !== pick.card.id));
  const inMeld = after.melds.some((m) => m.some((c) => c.id === up.id));
  return inMeld && after.total <= deadwoodOf(hand);
}

export function botMove(g) {
  const seat = g.turn;
  if (g.phase === 'offer') return { type: takesUpcard(g, seat, g.upcard) ? 'take' : 'pass' };
  if (g.phase === 'draw') {
    const up = g.discard[g.discard.length - 1];
    return { type: 'draw', from: !g.stockOnly && up && takesUpcard(g, seat, up) ? 'discard' : 'stock' };
  }
  if (g.phase === 'discard') {
    const choices = discardChoices(g, seat);
    const gin = choices.filter((c) => c.deadwood === 0).sort((a, b) => points(b.card) - points(a.card))[0];
    if (gin) return { type: 'knock', id: gin.card.id };
    const pick = bestDiscard(g, seat);
    if (pick.deadwood <= KNOCK_MAX && wantsToKnock(pick.deadwood, g.stock.length)) {
      const knock = choices.filter((c) => c.deadwood <= KNOCK_MAX).sort((a, b) => a.deadwood - b.deadwood || points(b.card) - points(a.card))[0];
      return { type: 'knock', id: knock.card.id };
    }
    return { type: 'discard', id: pick.card.id };
  }
  if (g.phase === 'layoff') {
    const opt = layoffOptions(g)[0];
    return opt ? { type: 'layoff', id: opt.card.id, meld: opt.melds[0] } : { type: 'done' };
  }
  return { type: 'nextHand' };
}

// A deliberately weak opponent for tests: any legal move, chosen by a seeded generator.
export function randomMove(g, rng) {
  const moves = legalMoves(g);
  return moves[Math.floor(rng() * moves.length)];
}

export { createRng };
