// Hearts played together: turns what the room sends into the state the table already draws. Loaded only when someone
// hosts or joins a game (or opens a room link), so the game on one phone never pays for it.
// The table always has "you" in seat 0, so the seats are turned round to put this phone's player there.
export { seatTable } from '../rooms/seats-ui.js';
export { codeFromLink } from '../rooms/client.js';

// What room.js seatView() sends, as an engine-shaped state seen from my seat. Other hands are never sent, so they are empty.
export function toLocal(view) {
  const t = view.table;
  const me = view.seat ?? 0;
  const seat = (s) => (s === null || s === undefined ? s : (s - me + 4) % 4);
  const turnRound = (list) => list.map((_, i) => list[(i + me) % 4]);
  const plays = (list) => list.map((p) => ({ seat: seat(p.seat), card: p.card }));
  const gone = new Set(t.phase === 'pass' ? t.passed || view.mine?.ids || [] : []); // passed already, waiting for the others
  return {
    phase: t.phase, round: t.round, direction: t.direction, trickNo: t.trickNo, broken: t.broken,
    turn: seat(t.turn), winner: seat(t.winner),
    scores: turnRound(t.scores), points: turnRound(t.taken),
    trick: plays(t.trick),
    lastTrick: t.lastTrick && { ...t.lastTrick, winner: seat(t.lastTrick.winner), plays: plays(t.lastTrick.plays) },
    last: t.last && { ...t.last, raw: turnRound(t.last.raw), gain: turnRound(t.last.gain), moon: seat(t.last.moon) },
    hands: [t.hand.filter((c) => !gone.has(c.id)), [], [], []],
    received: t.received ? [t.received] : null,
  };
}

// Who sits where, from my seat: the names, and what to say about a seat nobody is holding a phone for.
export function toSeats(view, players) {
  const me = view.seat ?? 0;
  const here = new Map(players.map((p) => [p.id, p.connected]));
  const order = [0, 1, 2, 3].map((i) => (i + me) % 4);
  return {
    names: order.map((s, i) => (i === 0 && view.seat !== null ? 'You' : view.names[s])),
    tags: order.map((s) => (view.seats[s] === null ? 'computer' : here.get(view.seats[s]) ? '' : 'away')),
    waiting: view.waiting.map((s) => (s - me + 4) % 4),
  };
}

// The table as it will be once the room agrees, so a tapped card moves at once.
export function predict(game, move) {
  if (move.type === 'passCards') return { ...game, hands: [game.hands[0].filter((c) => !move.ids.includes(c.id)), [], [], []] };
  if (move.type !== 'play') return game;
  const card = game.hands[0].find((c) => c.id === move.id);
  const trick = [...game.trick, { seat: 0, card }];
  return { ...game, trick, turn: trick.length < 4 ? 1 : null, broken: game.broken || card.suit === 'hearts', hands: [game.hands[0].filter((c) => c !== card), [], [], []] };
}
