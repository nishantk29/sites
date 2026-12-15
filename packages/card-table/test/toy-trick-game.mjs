// A toy hidden-information trick game for testing the search core: two players, 4 suits of ranks 1-10, 10 cards each, 20
// cards stay unseen. Follow suit if you can; the higher card of the led suit wins the trick, which wins the lead.
// Most tricks wins. Played cards are public.
import { createRng } from '../cards.js';

const SUITS = 4, RANKS = 10, HAND = 10;
export const ALL = [];
for (let s = 0; s < SUITS; s += 1) for (let r = 1; r <= RANKS; r += 1) ALL.push(s * 100 + r);
const suit = (c) => Math.floor(c / 100), rank = (c) => c % 100;

function shuffled(list, rng) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i -= 1) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export const toy = {
  initial(seed) {
    const d = shuffled(ALL, createRng(`toy-${seed}`));
    return { hands: [d.slice(0, HAND).sort((a, b) => a - b), d.slice(HAND, 2 * HAND).sort((a, b) => a - b)], lead: null, turn: 0, won: [0, 0], played: [] };
  },
  currentSeat: (s) => s.turn,
  isTerminal: (s) => s.hands[0].length === 0 && s.hands[1].length === 0,
  legalMoves(s, seat) {
    const hand = s.hands[seat];
    if (s.lead === null) return hand;
    const follow = hand.filter((c) => suit(c) === suit(s.lead));
    return follow.length ? follow : hand;
  },
  apply(s, card) {
    const hands = s.hands.map((h, i) => (i === s.turn ? h.filter((c) => c !== card) : h));
    const played = [...s.played, card];
    if (s.lead === null) return { ...s, hands, played, lead: card, turn: 1 - s.turn };
    const leader = 1 - s.turn;
    const winner = suit(card) === suit(s.lead) && rank(card) > rank(s.lead) ? s.turn : leader;
    const won = [...s.won];
    won[winner] += 1;
    return { hands, played, lead: null, turn: winner, won };
  },
  reward: (s, seat) => s.won[seat] / (s.won[0] + s.won[1] || 1), // share of tricks, so the search has a smooth signal
  // Re-deal the other hand from the cards this seat cannot see. Reads the real opponent hand only for its length.
  determinize(s, seat, rng) {
    const known = new Set([...s.hands[seat], ...s.played]);
    const unseen = ALL.filter((c) => !known.has(c));
    const opp = 1 - seat;
    const hands = [...s.hands];
    hands[opp] = shuffled(unseen, rng).slice(0, s.hands[opp].length).sort((a, b) => a - b);
    return { ...s, hands };
  },
};
