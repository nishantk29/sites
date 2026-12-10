// Brass Wallet rooms: the table plus who is allowed to do what over a socket. Pure, no network.
import { newTable, reduce, viewFor, seatById } from './table.js';

// A seated player can take over as host once the host phone has been gone this long.
export const TAKEOVER_MS = 15000;

export const newRoom = (code, hostKey) => newTable(code, hostKey);

/** Who a socket is. att: { who: 'host' } | { who: 'seat', seatId, token } | { who: null }. */
export function actorOf(att) { return att.who === 'host' ? { host: true } : att.who === 'seat' ? { host: false, seatId: att.seatId } : null; }

/** Handshake. Returns { att, reply } or { error, fatal? } or { lobby }. Mutates the room only for a join. */
export function hello(room, msg, rng, now) {
  if (msg.hostKey) {
    // A key that no longer matches means the host role moved to another phone (take over or hand over).
    if (msg.hostKey !== room.hostKey) return { error: 'Another phone is the Host of this table now. Ask the Host for an open seat.', fatal: true };
    return { att: { who: 'host' } };
  }
  if (msg.seatId) {
    const s = seatById(room, msg.seatId);
    if (!s || !s.token || s.token !== msg.token) return { error: 'Couldn’t rejoin the table. Join again with your name.', fatal: true };
    return { att: { who: 'seat', seatId: s.id, token: s.token } };
  }
  if (msg.join) {
    const res = reduce(room, { host: false }, { type: 'join', name: msg.join, seat: msg.seat, mid: msg.mid }, rng, now);
    if (res.error) return { error: res.error };
    if (res.data.dup) return { dup: true }; // the same join tapped twice: the first one already seated this socket
    return { att: { who: 'seat', seatId: res.data.seatId, token: res.data.token }, reply: { type: 'joined', ...res.data } };
  }
  return { lobby: { type: 'lobby', phase: room.phase, open: room.seats.filter((s) => s.open).map((s) => ({ id: s.id, name: s.name })), count: room.seats.length, started: room.phase !== 'setup' } };
}

/** A socket is stale when its seat is gone, was released, or changed hands. */
export const isStale = (room, att) => att.who === 'seat' && seatById(room, att.seatId)?.token !== att.token;

export const connectedSeats = (sockets) => new Set(sockets.filter((s) => s.who === 'seat').map((s) => s.seatId));

/** How long the Host phone has been gone, in ms, or null while a host socket is open. Old rooms with no record count as long gone. */
export const hostAway = (room, sockets, now) => (sockets.some((s) => s.who === 'host') ? null : Math.max(0, now - (room.hostLeft || 0)));

/** Can this socket take over as Host now? Returns { seatId } or { error }. */
export function canClaimHost(room, att, sockets, now) {
  if (att.who !== 'seat' || isStale(room, att)) return { error: 'Join the table first.' };
  const away = hostAway(room, sockets, now);
  if (away === null) return { error: 'The Host’s phone is still here.' };
  if (away < TAKEOVER_MS) return { error: 'Give the Host’s phone a few seconds to come back.' };
  return { seatId: att.seatId };
}

/** The take over bar on a player's own phone: 'none', 'wait' (the Host just dropped) or 'claim'. It shows in every phase,
 * game over included, so a table whose Host dropped can still start another game. away: ms the Host phone has been gone. */
export function takeoverBar(view, away) {
  if (!view || view.me?.host || away == null) return 'none';
  return away < TAKEOVER_MS ? 'wait' : 'claim';
}

/** What to send each open socket after a change: its own view and nothing else. sockets: [{ ws, who, seatId }]. */
export function broadcastPlan(room, sockets, now = Date.now()) {
  const connected = connectedSeats(sockets);
  const away = hostAway(room, sockets, now);
  return sockets.filter((s) => s.who === 'host' || (s.who === 'seat' && !isStale(room, s)))
    .map((s) => ({ ws: s.ws, msgs: [{ type: 'view', view: { ...viewFor(room, s.who === 'host' ? { host: true } : { seatId: s.seatId }, connected), hostAway: away } }] }));
}
export const socketsToDrop = (room, sockets) => sockets.filter((s) => s.who === 'seat' && isStale(room, s)).map((s) => s.ws);
