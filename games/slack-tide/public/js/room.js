// Slack Tide in a room: what the server needs to know (packages/rooms, "Seats"). The rules are engine.js, the computers
// ai.js. Everything on the table is open; the only secret is the bag, and publicView leaves it out.
import { seatsRoom } from '../rooms/seats.js';
import { newGame, apply, publicView, legalMoves, InvalidMove } from './engine.js';
import { computerMove } from './ai.js';

export const SIZES = [2, 3, 4];

const base = seatsRoom({
  seats: (players, settings) => Math.max(players.length, settings.seats || 2),
  maxPlayers: 4,
  newGame, apply, InvalidMove,
  moves: { take: ['current', 'cols'] },
  open: ['take'],
  over: (s) => s.phase === 'over',
  computer: (s, level) => computerMove(s, level),
  fallback: (s) => legalMoves(s)[0],
  view: publicView,
  // Slow enough to follow on the TV what a computer took and where it sank.
  pace: () => 2400,
});

export const room = {
  ...base,
  // The seats layer only has a computer level to set, so the table size is taken here.
  reduce(r, actor, msg, now, rng) {
    const size = msg.type === 'settings' ? msg.settings?.seats : undefined;
    if (size === undefined) return base.reduce(r, actor, msg, now, rng);
    if (!r.players.find((p) => p.id === actor.playerId)?.host) return { error: 'Only the Host can do that.' };
    if (r.phase !== 'lobby') return { error: 'Change settings between games.' };
    if (!SIZES.includes(size)) return { error: 'Pick two, three or four pools.' };
    r.settings = { ...r.settings, seats: size };
    return { ok: true, data: {} };
  },
};

// What the TV may see: the lobby and the open table. It holds no seat, so it can never move.
export function screenView(r, connected, now = Date.now()) {
  const g = r.game;
  return {
    ...base.viewFor(r, null, connected, now),
    game: g && { table: publicView(g.s), names: g.names, seats: g.seats, level: g.level, n: g.n },
  };
}
