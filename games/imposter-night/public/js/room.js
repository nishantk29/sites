// Imposter Night in a room: everyone on their own phone. The shared room rules (join, Host, take over, late joiners,
// play again) come from ../rooms/core.js; this file hands them the game, whose rules live in engine.js.
// Secrecy: the word lives only in the game state on the server. A phone gets E.viewFor(game, itsPlayerId), and someone
// who joined mid-round gets the view with no player, which has neither the word nor the imposter.
import { makeRoom } from '../rooms/core.js';
import * as E from './engine.js';

export const MIN_PLAYERS = E.MIN_PLAYERS;
export const MAX_PLAYERS = E.MAX_PLAYERS;

// The fields a move may carry. Anything else in a message, such as `by`, is dropped; the seat comes from the socket.
const MOVE = ['points', 'shape', 'x', 'y', 'size', 'target', 'text'];

const base = makeRoom({
  min: MIN_PLAYERS,
  max: MAX_PLAYERS,
  defaults: { ...E.DEFAULTS },
  settings(cur, input) {
    const next = { ...cur };
    if (E.TURN_CHOICES.includes(input.turns)) next.turns = input.turns;
    if (E.SECOND_CHOICES.includes(input.seconds)) next.seconds = input.seconds;
    if (input.category === null || typeof input.category === 'string') next.category = input.category || null;
    return next;
  },
  start({ players, settings, rng, now }) {
    return E.createGame({ players, rng, settings, now, autoStart: true });
  },
  act(state, action, { now }) {
    if (action.type === 'force' && !action.host) return { error: 'Only the Host can do that.' };
    const move = { type: action.type, by: action.by };
    for (const k of MOVE) if (k in action) move[k] = action[k];
    const r = E.act(state, move, now);
    if (r.error) return r;
    const ended = state.phase !== 'result' && r.state.phase === 'result';
    return ended ? { state: r.state, points: r.state.result.points } : { state: r.state };
  },
  view: (state, playerId) => E.viewFor(state, playerId),
  isOver: (state) => state.phase === 'result',
  lateJoin: 'next',
});

// Rooms made before the shared room rules have no `seen`, `round` or room maker. Fill them in, so a room that was open
// when this version went live keeps working.
function upgrade(room) {
  if (room && !room.seen) {
    room.seen = {};
    room.round = room.round || 0;
    const h = room.players.find((p) => p.host);
    if (h) h.creator = true;
  }
  return room;
}

export const room = {
  ...base,
  reduce: (r, ...rest) => base.reduce(upgrade(r), ...rest),
  rejoin: (r, ...rest) => base.rejoin(upgrade(r), ...rest),
  viewFor: (r, ...rest) => base.viewFor(upgrade(r), ...rest),
  broadcastPlan: (r, ...rest) => base.broadcastPlan(upgrade(r), ...rest),
  socketsToDrop: (r, ...rest) => base.socketsToDrop(upgrade(r), ...rest),
};
