// Seat order for every party game: the host moves a player up or down the seats.
// Pure functions, no DOM and no network, so the same rules run in the room (server) and on each phone.
// Seats are 0-based indexes into the player list. A seat order is an array of player ids in seat order.

// Returns a new order with the player moved one seat up (dir -1) or down (dir +1).
// Moving the first player up, or the last down, changes nothing: the order is returned unchanged.
export function moveSeat(order, id, dir) {
  if (dir !== -1 && dir !== 1) throw new RangeError('dir must be -1 or 1');
  const i = order.indexOf(id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= order.length) return order.slice();
  const next = order.slice();
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

// Returns the seat number (0-based) of a player, or -1 if they are not seated.
export function seatOf(order, id) {
  return order.indexOf(id);
}

// Checks that a proposed order is a full, valid order of exactly the players in the room:
// every player once, nobody extra, nobody missing. Used before the room accepts a new order.
export function isValidOrder(order, playerIds) {
  if (!Array.isArray(order) || order.length !== playerIds.length) return false;
  const want = new Set(playerIds);
  const seen = new Set(order);
  return seen.size === order.length && order.every((id) => want.has(id));
}

// Order that a game uses when no host has set one: the join order, as each game already does.
export function joinOrder(playerIds) {
  return playerIds.slice();
}
