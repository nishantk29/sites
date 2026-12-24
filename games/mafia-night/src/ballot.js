// The day vote on players' own phones. It only helps the table count: the Host still says who is out (condemn),
// and pointing works as before. It is kept beside the room, not in it, so it is never an Undo step, never changes
// a saved game and never reaches the TV.

const keyOf = (room) => `${room.gameNo || 1}.${room.day}`;
const open = (room) => room.phase === 'day' && room.dayStage?.day === room.day && room.dayStage.stage === 'vote' && room.condemnedDay !== room.day;
const voters = (room) => room.players.filter((p) => p.alive && !p.offline && !p.open);
const current = (room, ballot) => (ballot?.key === keyOf(room) ? ballot : { key: keyOf(room), picks: {}, shown: false });

// What one phone sees. Nobody, the Host included, sees a pick before every voter is in or the Host shows them.
export function ballotFor(room, ballot, meId = null) {
  if (!open(room)) return null;
  const who = voters(room);
  if (!who.length) return null;
  const b = current(room, ballot);
  const cast = who.filter((p) => p.id in b.picks);
  const shown = b.shown || cast.length === who.length;
  return {
    cast: cast.length, total: who.length, shown,
    canVote: !shown && who.some((p) => p.id === meId),
    mine: (meId && b.picks[meId]) || null,
    picks: shown ? Object.fromEntries(cast.map((p) => [p.id, b.picks[p.id]])) : null,
  };
}

// One message from a phone. Returns { ballot } to store, or { error }.
export function ballotMove(room, ballot, att, msg) {
  if (!open(room)) return { error: 'The vote is not open.' };
  if (msg.type !== 'vote') {
    if (att.who !== 'host') return { error: 'Host only.' };
    return { ballot: msg.type === 'clearVotes' ? null : { ...current(room, ballot), shown: true } };
  }
  const me = voters(room).find((p) => p.id === att.playerId);
  if (!me) return { error: 'Only living players vote.' };
  if (msg.target !== 'none' && !room.players.some((p) => p.id === msg.target && p.alive && p.id !== me.id)) return { error: 'Pick a living player.' };
  if (ballotFor(room, ballot).shown) return { error: 'The votes are already showing.' };
  const b = current(room, ballot);
  return { ballot: { ...b, picks: { ...b.picks, [me.id]: msg.target } } };
}
export const BALLOT_MOVES = new Set(['vote', 'showVotes', 'clearVotes']);
