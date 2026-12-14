// Pass-the-phone. The game calls openCurtain(state, seat) when the phone goes to someone. While the curtain is up,
// viewFor() returns only the name of the next player and counts: no card, no id, no face. The next player lowers it
// with lowerCurtain(). Hands are shown only to the seat that is looking, and only with the curtain down.
import { cardName } from './cards.js';

export function openCurtain(state, seat, name = `Player ${seat + 1}`) {
  return { ...state, curtain: { seat, name: String(name) } };
}

export function lowerCurtain(state) {
  return { ...state, curtain: null };
}

// state shape used here: { hands: [[card...], ...], stock: [card...], discard: [card...], curtain: null | { seat, name } }
export function viewFor(state, viewer) {
  const counts = {
    hands: state.hands.map((h) => h.length),
    stock: state.stock.length,
    discard: state.discard.length,
  };
  if (state.curtain) {
    return { curtain: { seat: state.curtain.seat, name: state.curtain.name }, counts };
  }
  const top = state.discard.length ? state.discard[state.discard.length - 1] : null;
  return {
    curtain: null,
    you: { seat: viewer, hand: state.hands[viewer] ?? [] },
    counts,
    discardTop: top ? { id: top.id, label: cardName(top) } : null,
  };
}
