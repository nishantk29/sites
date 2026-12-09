export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 4;
export const START_DICE = 5;

const FACE = ['', 'one', 'two', 'three', 'four', 'five', 'six'];

export function faceWord(qty, face) {
  const word = FACE[face] || String(face);
  if (qty === 1) return word;
  return face === 1 ? 'ones' : `${word}s`;
}

export function rosterProblem(players) {
  if (!Array.isArray(players)) return 'Add the players first.';
  if (players.length < MIN_PLAYERS) return 'You need at least 2 players.';
  if (players.length > MAX_PLAYERS) return 'This table seats 4 at most.';
  const ids = new Set();
  const names = new Set();
  for (const player of players) {
    const name = String(player?.name || '').trim();
    if (!name) return 'Every seat needs a name.';
    if (ids.has(player.id)) return 'Two seats share an id.';
    ids.add(player.id);
    const key = name.toLowerCase();
    if (names.has(key)) return 'Two players have the same name. Change one of them.';
    names.add(key);
  }
  return '';
}

function roll(rng) {
  return 1 + Math.floor(rng() * 6);
}

export function makeState({ players, dice, turn, bid = null, round = 1, phase = 'bid', reveal = null, winnerId = null, log = [] }) {
  return {
    players: players.map((player) => ({ id: player.id, name: player.name })),
    dice,
    turn,
    bid,
    phase,
    reveal,
    winnerId,
    round,
    log,
  };
}

export function createGame(players, rng) {
  const problem = rosterProblem(players);
  if (problem) return { ok: false, error: problem };
  const dice = {};
  for (const player of players) dice[player.id] = Array.from({ length: START_DICE }, () => roll(rng));
  const starter = players[Math.floor(rng() * players.length)].id;
  return {
    ok: true,
    state: makeState({ players, dice, turn: starter }),
  };
}

export function totalDice(state) {
  return state.players.reduce((sum, player) => sum + state.dice[player.id].length, 0);
}

export function livingIds(state) {
  return state.players.filter((player) => state.dice[player.id].length > 0).map((player) => player.id);
}

export function nextLivingId(state, afterId) {
  const ids = state.players.map((player) => player.id);
  let index = ids.indexOf(afterId);
  for (let step = 0; step < ids.length; step += 1) {
    index = (index + 1) % ids.length;
    if (state.dice[ids[index]].length > 0) return ids[index];
  }
  return null;
}

export function countFace(state, face) {
  let count = 0;
  for (const player of state.players) {
    for (const die of state.dice[player.id]) {
      if (die === face || (face !== 1 && die === 1)) count += 1;
    }
  }
  return count;
}

export function bidLegal(state, qty, face) {
  if (!state || state.phase !== 'bid') return false;
  if (!Number.isInteger(qty) || !Number.isInteger(face)) return false;
  if (face < 1 || face > 6) return false;
  const total = totalDice(state);
  if (qty < 1 || qty > total) return false;
  const previous = state.bid;
  if (!previous) return true;
  if (previous.face !== 1 && face !== 1) {
    return qty > previous.qty || (qty === previous.qty && face > previous.face);
  }
  if (previous.face === 1 && face === 1) return qty > previous.qty;
  if (face === 1) return qty >= Math.ceil(previous.qty / 2);
  return qty >= previous.qty * 2 + 1;
}

export function suggestedBid(state) {
  const total = totalDice(state);
  let best = null;
  for (let qty = 1; qty <= total; qty += 1) {
    for (let face = 1; face <= 6; face += 1) {
      if (!bidLegal(state, qty, face)) continue;
      if (!best || qty < best.qty || (qty === best.qty && face < best.face)) best = { qty, face };
    }
  }
  return best;
}

function snapshot(state) {
  const cups = {};
  for (const player of state.players) cups[player.id] = state.dice[player.id].slice();
  return cups;
}

export function placeBid(state, playerId, qty, face) {
  if (state.phase !== 'bid') return { ok: false, error: 'You can’t bid right now.' };
  if (state.turn !== playerId) return { ok: false, error: 'It’s not your turn.' };
  if (!bidLegal(state, qty, face)) return { ok: false, error: 'Bid higher than the last bid.' };
  const next = structuredClone(state);
  next.bid = { qty, face, playerId };
  next.turn = nextLivingId(next, playerId);
  next.log = next.log.concat({ type: 'bid', playerId, qty, face });
  return { ok: true, state: next };
}

export function challenge(state, playerId) {
  if (state.phase !== 'bid') return { ok: false, error: 'There is nothing to call right now.' };
  if (state.turn !== playerId) return { ok: false, error: 'It’s not your turn.' };
  if (!state.bid) return { ok: false, error: 'Nobody has bid yet. Make the first bid.' };
  if (state.bid.playerId === playerId) return { ok: false, error: 'You can’t call your own bid.' };
  const actual = countFace(state, state.bid.face);
  const bidTrue = actual >= state.bid.qty;
  const loserId = bidTrue ? playerId : state.bid.playerId;
  const next = structuredClone(state);
  next.phase = 'reveal';
  next.reveal = {
    actual,
    bid: { ...state.bid },
    challengerId: playerId,
    bidTrue,
    loserId,
    cups: snapshot(state),
  };
  next.log = next.log.concat({ type: 'challenge', playerId, actual, bidTrue, loserId });
  return { ok: true, state: next };
}

export function continueRound(state, rng) {
  if (state.phase !== 'reveal' || !state.reveal) return { ok: false, error: 'There’s no call to settle.' };
  const next = structuredClone(state);
  const loserId = next.reveal.loserId;
  next.dice[loserId] = next.dice[loserId].slice(0, -1);
  const alive = next.players.filter((player) => next.dice[player.id].length > 0);
  next.log = next.log.concat({ type: 'loss', playerId: loserId, left: next.dice[loserId].length });
  next.reveal = null;
  next.bid = null;
  if (alive.length <= 1) {
    next.phase = 'done';
    next.winnerId = alive[0] ? alive[0].id : null;
    next.turn = null;
    return { ok: true, state: next };
  }
  for (const player of alive) {
    next.dice[player.id] = next.dice[player.id].map(() => roll(rng));
  }
  next.phase = 'bid';
  next.turn = nextLivingId(next, loserId);
  next.round += 1;
  return { ok: true, state: next };
}
