// Seats: a turn-based game with a fixed number of seats, played by people on their own phones with computers in the
// empty ones. It wraps makeRoom (core.js), so codes, joining, tokens and the Host work as in every other room game, and
// adds what a card table needs:
//   - every phone is dealt in to a seat; a computer plays each empty one, and the seat of anyone who has been away for GRACE_MS
//   - moves are checked by the game's own engine, on the server; duplicates and moves made on an old screen are ignored
//   - phases where everyone chooses at once (passing cards), and a "next hand" everyone taps
//   - the Host is whoever made the room, or the first person still here while that phone is away
// No DOM, no network and no clock of its own: src/rooms/seats-worker.js asks wake() when to come back and calls tick().
//
// The engine's state is plain JSON with a `turn` (the seat to act) and pure moves.
//
// The game's part (public/js/room.js):
//   seatsRoom({
//     seats: 4,                          // or (players, settings) => how many seats this game has
//     maxPlayers: 4,                     // people; defaults to seats
//     newGame({ names, seed }), apply(state, move),   // the engine; apply throws (InvalidMove) on a bad move
//     InvalidMove,                       // the engine's own refusal; anything else it throws is a bug
//     moves: { play: ['id'] },           // the moves a phone may send, and the only fields that are read from them
//     turn: (state) => state.turn,
//     together: (state) => null,         // a string naming a phase in which every seat chooses at once, else null
//     chosen: (state, seat) => false,    // in such a phase: has the engine already taken this seat's choice?
//     handOver: (state) => false, nextHand: { type: 'nextRound' },
//     over: (state) => false,
//     open: ['play'],                    // moves every phone is told in full (a played card); others are told by type only
//     computer(state, level), fallback(state),        // a move for the seat to act; fallback is the simple player
//     view(state, seat),                 // what one seat may see; seat is null for someone watching. NEVER the seed.
//     pace: (state) => 900,              // ms a computer waits before it plays
//   })
// Copied from packages/rooms; edit it there and run `npm run sync-kit`.
import { makeRoom, cleanName, TAKEOVER_MS } from './core.js';

export const GRACE_MS = 20000;  // away this long and a computer plays for them
export const READY_MS = 20000;  // after the first "next hand" tap, the hand is dealt even if someone has not tapped
export const COMPUTER_NAMES = ['Ada', 'Bo', 'Cy', 'Di', 'Eli', 'Flo'];
export const LEVELS = ['easy', 'medium', 'hard'];

// 128 random bits. The '~' tells card-table's createRng to use all of them (a plain seed is hashed to 32 bits, few enough
// for someone to try every deal until one matches their own hand).
export const strongSeed = (rng) => `~${Array.from({ length: 16 }, () => Math.floor(rng() * 256).toString(16).padStart(2, '0')).join('')}`;

const err = (error) => ({ error });

export function seatsRoom(spec) {
  const turnOf = spec.turn || ((s) => s.turn);
  const together = (s) => (spec.together ? spec.together(s) : null);
  const chosen = spec.chosen || (() => false);
  const over = (s) => (spec.over ? !!spec.over(s) : false);
  const handOver = (s) => (spec.handOver ? !!spec.handOver(s) : false);
  const pace = spec.pace || (() => 900);
  const seatCount = (players, settings) => (typeof spec.seats === 'function' ? spec.seats(players, settings) : spec.seats);
  const max = spec.maxPlayers ?? spec.seats;

  // One name per decision. A phone sends back the name it saw, so a second tap, a resend after a dropped connection, or
  // a tap on a screen that is out of date never lands on the next decision.
  const stepOf = (g) => (over(g.s) ? 'over' : handOver(g.s) ? `next:${g.n}` : together(g.s) ? `all:${together(g.s)}` : `turn:${g.n}`);

  // The seats the game is waiting for.
  function pending(g) {
    if (over(g.s)) return [];
    if (handOver(g.s)) return g.seats.map((_, i) => i).filter((i) => !g.ready[i]);
    if (together(g.s)) return g.seats.map((_, i) => i).filter((i) => !chosen(g.s, i) && !g.queued[i]);
    return [turnOf(g.s)];
  }

  // `what` is public: which seat did what kind of thing. A played card is public too; a passed card never is, so only
  // moves the game lists in `open` carry their details.
  function step(g, move, seat, now) {
    const s = spec.apply(g.s, move);
    const open = (spec.open || []).includes(move.type);
    return { ...g, s, n: g.n + 1, at: now, said: { n: g.n + 1, seat, ...(open ? move : { type: move.type }) } };
  }

  // Choices made at once are applied in the engine's own order, each as soon as its turn comes.
  function drain(g, now) {
    let out = g;
    while (together(out.s) && out.queued[turnOf(out.s)]) {
      const seat = turnOf(out.s);
      const { [seat]: move, ...queued } = out.queued;
      out = step({ ...out, queued }, move, seat, now);
    }
    return together(out.s) ? out : { ...out, queued: {} };
  }

  // Would the engine take this move from this seat, whose turn it may not be yet?
  const check = (s, seat, move) => { spec.apply({ ...s, turn: seat }, move); };

  function act(g, action, { now }) {
    const seat = g.seats.indexOf(action.by);
    if (seat < 0) return err('You are watching this game.');
    if (action.step !== stepOf(g)) return { state: g }; // an old or repeated move: this phone just gets the table as it is now
    if (action.type === 'ready') {
      if (!handOver(g.s) || g.ready[seat]) return { state: g };
      return { state: { ...g, ready: { ...g.ready, [seat]: true }, readyAt: g.readyAt ?? now } };
    }
    const fields = spec.moves[action.type];
    if (!fields || handOver(g.s) || over(g.s)) return err('That is not a move.');
    const move = { type: action.type };
    for (const f of fields) if (action[f] !== undefined) move[f] = action[f];
    if (!pending(g).includes(seat)) return together(g.s) ? { state: g } : err('It is not your turn.');
    try {
      if (!together(g.s)) return { state: step(g, move, seat, now) };
      check(g.s, seat, move);
      return { state: drain({ ...g, queued: { ...g.queued, [seat]: move } }, now) };
    } catch (e) {
      if (!(e instanceof spec.InvalidMove)) throw e;
      return err(`Not allowed: ${e.message}.`);
    }
  }

  function computerMove(g, seat) {
    const s = { ...g.s, turn: seat };
    for (const pick of [() => spec.computer(s, g.level), () => spec.fallback(s)]) {
      try { const move = pick(); check(g.s, seat, move); return move; } catch (e) { console.error('computer move failed:', e?.message || e); }
    }
    return null;
  }

  // A person's name wins over a computer's: a computer called the same is renamed, so no two seats share a name.
  const seatPerson = (g, seat, id, name) => {
    const names = g.names.with(seat, name);
    g.seats.forEach((who, i) => { if (i !== seat && who === null && names[i].toLowerCase() === name.toLowerCase()) names[i] = nameFree(names); });
    return { ...g, seats: g.seats.with(seat, id), names };
  };
  const nameFree = (names) => COMPUTER_NAMES.find((c) => !names.some((n) => n.toLowerCase() === c.toLowerCase())) || 'Computer';

  const room = makeRoom({
    min: 1, max, roundWord: 'game',
    defaults: { level: 'hard' },
    settings: (cur, input) => (LEVELS.includes(input.level) ? { ...cur, level: input.level } : { error: 'Pick easy, medium or hard.' }),
    start({ players, settings, rng, now }) {
      const count = seatCount(players, settings);
      const names = players.map((p) => p.name);
      while (names.length < count) names.push(nameFree(names));
      const seats = names.map((_, i) => players[i]?.id ?? null);
      return { state: { s: spec.newGame({ names, seed: strongSeed(rng) }), seats, names, level: settings.level, n: 0, at: now, queued: {}, ready: {}, readyAt: null, said: null } };
    },
    act,
    isOver: (g) => over(g.s),
    // Someone who arrives mid-game takes a computer's seat, with the hand and score it has.
    lateJoin(g, p) {
      if (over(g.s)) return { state: g };
      const seat = g.seats.indexOf(null);
      if (seat < 0) return err('This room is full.');
      return { state: seatPerson(g, seat, p.id, p.name) };
    },
    // Someone who leaves for good: a computer plays on from their seat.
    leave(g, id) {
      const seat = g.seats.indexOf(id);
      return { state: seat < 0 ? g : { ...g, seats: g.seats.with(seat, null) } };
    },
    view(g, id) {
      const at = id ? g.seats.indexOf(id) : -1;
      const seat = at < 0 ? null : at;
      return {
        table: spec.view(g.s, seat), seat, names: g.names, seats: g.seats, level: g.level,
        step: stepOf(g), n: g.n, said: g.said, waiting: pending(g).filter((i) => !handOver(g.s) || g.seats[i] !== null), // computers are always ready
        mine: seat === null ? null : g.queued[seat] ?? null,
      };
    },
  });

  // ---- time: computers, people who are away, the Host ----

  const awaySince = (r, id) => r.seen[id] ?? null;

  // When each seat the game is waiting for should be played by the room, or null while a person who is here has it.
  // who = { connected, now }
  function due(r, seat, { connected }) {
    const g = r.game, id = g.seats[seat];
    if (handOver(g.s)) {
      if (id === null) return g.at;
      if (!connected.has(id)) return (awaySince(r, id) ?? g.at) + GRACE_MS;
      return g.readyAt === null ? null : g.readyAt + READY_MS;
    }
    const soon = g.at + pace(g.s);
    if (id === null) return soon;
    if (connected.has(id)) return null;
    return Math.max(soon, (awaySince(r, id) ?? g.at) + GRACE_MS);
  }

  // Who should be Host now: the person who made the room when they are here, else the Host if they are here or only just
  // left, else the first person who is here.
  function rightfulHost(r, { connected, now }) {
    const cur = r.players.find((p) => p.host);
    const maker = r.players.find((p) => p.creator && connected.has(p.id));
    if (maker) return maker;
    if (cur && (connected.has(cur.id) || now - (awaySince(r, cur.id) ?? now) < TAKEOVER_MS)) return cur;
    return r.players.find((p) => connected.has(p.id)) || cur || r.players[0] || null;
  }

  // The time (ms) of the next thing the room must do by itself, or null when it is waiting for people. With nobody here
  // the table simply stops where it is.
  function wake(r, who) {
    if (!who.connected.size) return null;
    const times = [];
    const cur = r.players.find((p) => p.host);
    if (cur && !who.connected.has(cur.id)) times.push((awaySince(r, cur.id) ?? who.now) + TAKEOVER_MS);
    if (r.phase === 'play' && r.game && !over(r.game.s)) {
      const dues = pending(r.game).map((seat) => due(r, seat, who));
      // The next hand needs everyone (and a tap from someone); any other move happens as soon as its own seat is due.
      if (handOver(r.game.s)) { if (r.game.readyAt !== null && !dues.includes(null)) times.push(Math.max(r.game.readyAt, ...dues)); }
      else times.push(...dues.filter((t) => t !== null));
    }
    return times.length ? Math.min(...times) : null;
  }

  // Do everything that is due. Returns true when the room changed.
  function tick(r, who) {
    let changed = false;
    const host = rightfulHost(r, who);
    if (host && !host.host) { for (const p of r.players) p.host = p === host; changed = true; }
    if (!who.connected.size || r.phase !== 'play' || !r.game || over(r.game.s)) return changed;

    const seats = pending(r.game).filter((seat) => { const t = due(r, seat, who); return t !== null && t <= who.now; });
    if (handOver(r.game.s)) {
      // Computers are always ready, but they never start a hand on their own: someone who is here has to tap.
      const tapped = r.game.readyAt !== null;
      if (tapped && seats.length === pending(r.game).length) { r.game = { ...step(r.game, spec.nextHand, null, who.now), ready: {}, readyAt: null }; return true; }
      return changed;
    }
    for (const seat of seats) {
      if (!pending(r.game).includes(seat)) continue;
      const move = computerMove(r.game, seat);
      if (!move) continue;
      r.game = together(r.game.s) ? drain({ ...r.game, queued: { ...r.game.queued, [seat]: move } }, who.now) : step(r.game, move, seat, who.now);
      changed = true;
      if (!together(r.game.s)) break; // one card at a time, so every phone sees each one
    }
    return changed;
  }

  // Keep "away since" in step with who is here. Returns true when it changed.
  function presence(r, { connected, since }) {
    let changed = false;
    for (const p of r.players) {
      if (connected.has(p.id)) { if (r.seen[p.id] != null) { delete r.seen[p.id]; changed = true; } } else if (r.seen[p.id] == null) { r.seen[p.id] = since(p.id); changed = true; }
    }
    return changed;
  }

  // Changing your name is the one extra thing a player may do in the lobby (the Host is in the room before typing one).
  function reduce(r, actor, msg, now, rng) {
    if (msg.type === 'rename') {
      const me = r.players.find((p) => p.id === actor.playerId);
      const name = cleanName(msg.name);
      if (!me) return err('Join the game first.');
      if (!name) return err('Type a name.');
      if (r.players.some((p) => p !== me && p.name.toLowerCase() === name.toLowerCase())) return err('Someone already has that name. Add a letter.');
      me.name = name;
      if (r.game) { const seat = r.game.seats.indexOf(me.id); if (seat >= 0) r.game = seatPerson(r.game, seat, me.id, name); }
      return { ok: true, data: {} };
    }
    return room.reduce(r, actor, msg, now, rng);
  }

  return { ...room, reduce, wake, tick, presence };
}
