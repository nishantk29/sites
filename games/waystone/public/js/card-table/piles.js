// Piles, hands, the stock and discard, tricks, turn order and dealer rotation. Piles are arrays; the TOP of a pile is
// its LAST element. Every helper returns new arrays and leaves its input alone.
import { shuffle } from './cards.js';

function checkCount(n, name = 'count') {
  if (!Number.isInteger(n) || n < 0) throw new RangeError(`${name} must be a whole number of 0 or more`);
}

// Deal one card at a time round the table, as a person would. Returns the hands and what is left.
export function deal(cards, { players, perHand }) {
  checkCount(players, 'players');
  checkCount(perHand, 'perHand');
  if (players < 1) throw new RangeError('players must be 1 or more');
  if (players * perHand > cards.length) throw new RangeError('not enough cards to deal');
  const hands = Array.from({ length: players }, () => []);
  let next = 0;
  for (let round = 0; round < perHand; round += 1) {
    for (let seat = 0; seat < players; seat += 1) {
      hands[seat].push(cards[next]);
      next += 1;
    }
  }
  return { hands, rest: cards.slice(next) };
}

// Take n cards off the top. drawn[0] is the first card drawn.
export function draw(pile, n = 1) {
  checkCount(n, 'n');
  if (n > pile.length) throw new RangeError('not enough cards to draw');
  const cut = pile.length - n;
  return { drawn: pile.slice(cut).reverse(), rest: pile.slice(0, cut) };
}

export function topCard(pile) {
  return pile.length ? pile[pile.length - 1] : null;
}

export function putOnTop(pile, cards) {
  return pile.concat(cards);
}

export function removeById(pile, id) {
  const at = pile.findIndex((c) => c.id === id);
  if (at < 0) throw new RangeError(`no card ${id} in this pile`);
  return { card: pile[at], rest: pile.slice(0, at).concat(pile.slice(at + 1)) };
}

// When the stock runs out, shuffle everything in the discard except its top card into a new stock.
// The seed should change per recycle (for example the game's seed plus the move number) so the order stays deterministic.
export function recycleDiscard({ stock, discard, seed }) {
  if (stock.length) return { stock, discard };
  if (discard.length <= 1) return { stock, discard };
  const top = discard[discard.length - 1];
  return { stock: shuffle(discard.slice(0, -1), seed), discard: [top] };
}

// Trick: an ordered list of { seat, card }. better(a, b) is the game's rule, true when card a beats card b.
export function playToTrick(trick, seat, card) {
  return trick.concat([{ seat, card }]);
}

export function trickWinner(trick, better) {
  if (!trick.length) return null;
  let best = trick[0];
  for (const play of trick.slice(1)) {
    if (better(play.card, best.card)) best = play;
  }
  return best.seat;
}

// Seats are 0 to count-1. step is +1 (clockwise) or -1. skip is how many seats to pass over first (a Skip card is 1).
export function nextSeat(count, from, { direction = 1, skip = 0 } = {}) {
  if (!Number.isInteger(count) || count < 1) throw new RangeError('count must be 1 or more');
  if (direction !== 1 && direction !== -1) throw new RangeError('direction must be 1 or -1');
  const step = direction * (skip + 1);
  return (((from + step) % count) + count) % count;
}

export function turnOrder(count, first = 0, direction = 1) {
  const order = [];
  let seat = first;
  for (let i = 0; i < count; i += 1) {
    order.push(seat);
    seat = nextSeat(count, seat, { direction });
  }
  return order;
}

// The dealer moves one seat on each deal. The first player to act is the seat after the dealer.
export function nextDealer(count, dealer) {
  return nextSeat(count, dealer);
}

export function firstToAct(count, dealer, direction = 1) {
  return nextSeat(count, dealer, { direction });
}
