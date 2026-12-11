// Bluff Dice as a room: everyone plays on their own phone, and each phone sees only its own cup.
// The server runs this file (src/worker.js) and so do the tests. The rules themselves are in rules.js.
import { makeRoom } from '../rooms/core.js';
import { MAX_PLAYERS, MIN_PLAYERS, calza, challenge, continueRound, createGame, nextLivingId, placeBid } from './rules.js';

const fail = (r) => ({ error: r.error || 'That move didn’t go through. Try again.' });

// One phone's view of the table. Other cups show only how many dice they hold, until a call shows them all.
export function viewGame(state, playerId) {
  const counts = {};
  for (const p of state.players) counts[p.id] = state.dice[p.id].length;
  const seated = state.players.some((p) => p.id === playerId);
  return {
    players: state.players,
    counts,
    mine: seated ? state.dice[playerId].slice() : null,
    turn: state.turn,
    bid: state.bid,
    phase: state.phase,
    reveal: state.reveal,
    winnerId: state.winnerId,
    round: state.round,
    palifico: state.palifico ?? null,
    // At the end every cup is on the table.
    cups: state.phase === 'done' ? Object.fromEntries(state.players.map((p) => [p.id, state.dice[p.id].slice()])) : null,
  };
}

// A player who leaves mid-game loses their cup. If that leaves one cup, its owner wins.
export function leaveGame(state, id) {
  if (!state.players.some((p) => p.id === id)) return { state };
  const next = structuredClone(state);
  next.dice[id] = [];
  const alive = next.players.filter((p) => next.dice[p.id].length > 0);
  if (next.phase !== 'done' && alive.length <= 1) {
    next.phase = 'done';
    next.winnerId = alive[0]?.id ?? null;
    next.turn = null;
    next.bid = null;
    next.reveal = null;
    return { state: next };
  }
  if (next.phase === 'bid') {
    if (next.bid?.playerId === id) next.bid = null; // nobody can call a bid whose cup is gone
    if (next.turn === id) next.turn = nextLivingId(next, id);
  }
  return { state: next };
}

export const room = makeRoom({
  min: MIN_PLAYERS,
  max: MAX_PLAYERS,
  roundWord: 'game',
  start({ players, rng }) {
    const dealt = createGame(players, rng);
    return dealt.ok ? { state: dealt.state } : { error: dealt.error };
  },
  act(state, action, { rng }) {
    if (action.type === 'bid') {
      const r = placeBid(state, action.by, Number(action.qty), Number(action.face));
      return r.ok ? { state: r.state } : fail(r);
    }
    if (action.type === 'call') {
      const r = challenge(state, action.by);
      return r.ok ? { state: r.state } : fail(r);
    }
    if (action.type === 'calza') {
      const r = calza(state, action.by);
      return r.ok ? { state: r.state } : fail(r);
    }
    if (action.type === 'continue') {
      if (state.phase !== 'reveal') return { state }; // two phones pressed Continue; the first one counted
      const r = continueRound(state, rng);
      if (!r.ok) return fail(r);
      const points = r.state.phase === 'done' && r.state.winnerId ? { [r.state.winnerId]: 1 } : undefined;
      return { state: r.state, points };
    }
    return { error: 'That move is not part of Bluff Dice.' };
  },
  view: (state, playerId) => viewGame(state, playerId),
  isOver: (state) => state.phase === 'done',
  // The last cup left wins, so a leave that ends the game gives its winner the point, as Continue would.
  leave(state, id) {
    const r = leaveGame(state, id);
    const points = state.phase !== 'done' && r.state.phase === 'done' && r.state.winnerId ? { [r.state.winnerId]: 1 } : undefined;
    return { state: r.state, points };
  },
});
