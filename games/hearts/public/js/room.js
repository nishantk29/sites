// Hearts in a room: what the server needs to know about the game (packages/rooms, "Seats"). The rules are engine.js and
// the computers ai.js, the same as on one phone. The server runs this; a phone never loads it.
import { seatsRoom } from '../rooms/seats.js';
import { viewFor } from './card-table/curtain.js';
import { newGame, apply, publicView, botMove, InvalidMove } from './engine.js';
import { computerMove, budget } from './ai.js';

// What one seat may see: the public table, its own hand, and the cards it passed and was passed. The seed (which would
// give away every deal), the other hands and the other passes never leave the server.
export function seatView(state, seat) {
  const mine = seat !== null;
  const own = viewFor({ hands: state.hands, stock: [], discard: [], curtain: null }, seat ?? -1);
  return {
    ...publicView(state),
    leader: state.leader,
    winner: state.winner,
    last: state.last,
    hand: own.you.hand,
    passed: mine ? state.passes[seat] : null,
    received: mine && state.received ? state.received[seat] : null,
  };
}

export const room = seatsRoom({
  seats: 4,
  newGame, apply, InvalidMove,
  moves: { passCards: ['ids'], play: ['id'] },
  open: ['play'],
  together: (s) => (s.phase === 'pass' ? `pass${s.round}` : null),
  chosen: (s, seat) => s.passes[seat] !== null,
  handOver: (s) => s.phase === 'round-over',
  nextHand: { type: 'nextRound' },
  over: (s) => s.phase === 'game-over',
  // A Worker's clock stands still while it computes, so the search is limited by its iteration count alone.
  computer: (s, level) => computerMove(s, level, { iterations: budget(level).iterations, maxMillis: Infinity }),
  fallback: botMove,
  view: seatView,
  // The same pace as on one phone: a finished trick stays up a little longer.
  pace: (s) => (s.phase === 'play' && !s.trick.length && s.lastTrick ? 1400 : 900),
});
