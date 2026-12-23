// The turn clock. It never counts ticks: it keeps the wall-clock time the turn started and subtracts, so a phone that
// sleeps, a tab left in the background or a reload all show the right time when they come back. No DOM here.

export const newClock = (limit = 60000) => ({ limit, turn: null, since: null, held: 0, used: {}, passes: [] });

// Time spent on this turn. A clock that was set backwards never takes time away that was already counted.
export const elapsed = (c, now) => c.held + (c.since === null ? 0 : Math.max(0, now - c.since));

// What the face shows: time left (negative once over), or time spent when there is no limit.
export const face = (c, now) => (c.limit ? c.limit - elapsed(c, now) : elapsed(c, now));

export const running = (c) => c.since !== null;
export const start = (c, now) => (running(c) ? c : { ...c, since: now });
export const pause = (c, now) => (running(c) ? { ...c, held: elapsed(c, now), since: null } : c);

export const timeUsed = (c, id, now) => (c.used[id] ?? 0) + (c.turn === id ? elapsed(c, now) : 0);

// Ends this turn and starts the next player's.
export function pass(c, next, now) {
  const spent = elapsed(c, now);
  const from = c.turn;
  return {
    ...c, turn: next, held: 0, since: now,
    used: { ...c.used, [from]: (c.used[from] ?? 0) + spent },
    passes: [...c.passes, { id: from, spent }].slice(-200),
  };
}

// Takes back the last pass, paused, with that player's time as it was. The time since the mistaken tap goes to them too.
export function unpass(c, now) {
  const last = c.passes.at(-1);
  if (!last) return c;
  return {
    ...c, turn: last.id, since: null, held: last.spent + elapsed(c, now),
    used: { ...c.used, [last.id]: (c.used[last.id] ?? 0) - last.spent },
    passes: c.passes.slice(0, -1),
  };
}

// The player after id, in seat order; the first player when id is unknown.
export function after(players, id) {
  const i = players.findIndex((p) => p.id === id);
  return players[(i + 1) % players.length]?.id ?? null;
}

// m:ss, counting a part second up while time is left and down once over, so 0:00 shows only when the time is gone.
export function clockText(ms) {
  const over = ms <= -1000;
  const s = ms > 0 ? Math.ceil(ms / 1000) : Math.floor(-ms / 1000);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = String(s % 60).padStart(2, '0');
  return `${over ? '+' : ''}${h ? `${h}:${String(m).padStart(2, '0')}` : m}:${sec}`;
}
