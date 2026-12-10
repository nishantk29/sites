// Shared room rules for every Game Night game: who is in the room, who hosts, who may do what, and what each
// phone may see. No DOM, no network: the Worker runs it on the server and tests run it in Node.
//
// A game describes itself once with makeRoom(spec):
//   spec.min, spec.max            player counts
//   spec.defaults                 lobby settings
//   spec.settings(current, input) -> new settings, or { error }      (optional; host only; lobby only unless:)
//   spec.settingsMidGame          true lets the Host change settings during play (the Host menu's Settings). The room,
//                                 its code and every seat stay; the game in progress is untouched, and the new settings
//                                 apply from the next round (spec.start reads them). Every phone sees them at once, with
//                                 lobby.settingsFrom, the round they apply from.
//   spec.start({ players, settings, rng, now }) -> { state } | { error }
//   spec.act(state, action, { now, rng }) -> { state, points? } | { error }   action.by is the player's id
//   spec.view(state, playerId, { now }) -> what that phone may see; playerId is null for someone sitting out
//   spec.isOver(state) -> true when the round has ended (then the Host may start again)
//   spec.lateJoin                 'next' (default: sit out until the next round) or
//                                 (state, player, { now, rng }) -> { state } | { error } to seat them now
//   spec.leave(state, playerId)   -> { state, points? } | { error }; lets a player leave or be removed mid-round.
//                                 points work as in act, so a game a leave ends can still give its winner the point.
//                                 Once a round is over (isOver), anyone may leave and spec.leave is not called.
//   spec.roundWord                what one go is called on screen: 'round' (default) or, say, 'game'
//
// Secrecy: room.game lives only on the server. A phone only ever gets spec.view(game, itsOwnId).
// Packages: this file is copied into every game from packages/rooms. Edit it there and run `npm run sync-kit`.

export const NAME_MAX = 16;
export const TAKEOVER_MS = 15000; // how long the Host's phone must be gone before someone else may take over

const ok = (data = {}) => ({ ok: true, data });
const err = (error) => ({ error });
export const cleanName = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);
export const cryptoRng = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
const randToken = (rng) => Array.from({ length: 16 }, () => Math.floor(rng() * 256).toString(16).padStart(2, '0')).join('');

export function makeRoom(spec) {
  const min = spec.min ?? 2, max = spec.max ?? 12, word = spec.roundWord || 'round';
  const isOver = (g) => (spec.isOver ? !!spec.isOver(g) : false);
  const byId = (room, id) => room.players.find((p) => p.id === id);
  const host = (room) => room.players.find((p) => p.host);
  const seated = (room) => room.players.filter((p) => !p.waiting);

  function newRoom(code, hostKey) {
    return { code, hostKey, phase: 'lobby', players: [], nextId: 1, settings: { ...(spec.defaults || {}) }, settingsFrom: null, scores: {}, seen: {}, game: null, round: 0, updated: 0 };
  }

  function addPlayer(room, name, isHost, rng, waiting = false) {
    const p = { id: `p${room.nextId++}`, name, token: randToken(rng), host: isHost };
    if (waiting) p.waiting = true;
    room.players.push(p);
    room.scores[p.id] = room.scores[p.id] || 0;
    return p;
  }

  // Hand the Host role to the first player whose phone is connected, else the first player. Used when the Host leaves.
  function passHost(room, connected) {
    for (const p of room.players) p.host = false;
    const next = room.players.find((p) => connected.has(p.id)) || room.players[0];
    if (next) next.host = true;
  }

  // A seated player in a round still being played. The result screen keeps phase 'play' until the Host moves on,
  // but that round is over, so it counts as between rounds.
  const midRound = (room, p) => room.phase === 'play' && !!room.game && !p.waiting && !isOver(room.game);
  function addPoints(room, points, skip = null) {
    if (points) for (const [id, n] of Object.entries(points)) if (id !== skip && id in room.scores) room.scores[id] += n;
  }

  function removePlayer(room, id, connected, now, rng) {
    const i = room.players.findIndex((p) => p.id === id);
    if (i < 0) return err('No such player.');
    const p = room.players[i];
    if (midRound(room, p)) {
      if (!spec.leave) return err(`Players can leave between ${word}s.`);
      const r = spec.leave(room.game, id, { now, rng });
      if (r.error) return err(r.error);
      room.game = r.state;
      addPoints(room, r.points, id);
    }
    room.players.splice(i, 1);
    delete room.scores[id]; delete room.seen[id];
    if (p.host && room.players.length) passHost(room, connected);
    return ok({ removed: id });
  }

  // reduce(room, { playerId, connected }, msg, now, rng) -> { ok, data } | { error }. Mutates the room.
  // `connected` is the set of player ids with an open socket; the Worker passes it in.
  function reduce(room, actor, msg, now = Date.now(), rng = cryptoRng) {
    const connected = actor.connected || new Set();
    if (msg.type === 'join') {
      const name = cleanName(msg.name);
      if (!name) return err('Type a name to join.');
      if (msg.hostKey) {
        if (msg.hostKey !== room.hostKey) return err('That host key does not match.');
        // The phone that made the room gets its own seat back, never someone else's.
        const existing = room.players.find((p) => p.creator);
        if (existing) { existing.token = randToken(rng); return ok({ playerId: existing.id, token: existing.token, host: !!existing.host }); }
      }
      if (room.players.length >= max) return err('This room is full.');
      if (room.players.some((p) => p.name.toLowerCase() === name.toLowerCase())) return err('Someone already has that name. Add a letter.');
      let p;
      if (room.phase === 'lobby') p = addPlayer(room, name, !!msg.hostKey && !host(room), rng);
      else if (typeof spec.lateJoin === 'function') {
        p = addPlayer(room, name, false, rng);
        const r = spec.lateJoin(room.game, { id: p.id, name: p.name }, { now, rng });
        if (r.error) { room.players.pop(); delete room.scores[p.id]; room.nextId--; return err(r.error); }
        room.game = r.state;
      } else p = addPlayer(room, name, false, rng, true);
      if (msg.hostKey) p.creator = true;
      return ok({ playerId: p.id, token: p.token, host: !!p.host, waiting: !!p.waiting });
    }

    const me = actor.playerId ? byId(room, actor.playerId) : null;
    if (!me) return err('Join the game first.');
    const hostOnly = () => (me.host ? null : err('Only the Host can do that.'));

    switch (msg.type) {
      case 'settings': {
        const no = hostOnly(); if (no) return no;
        const playing = room.phase !== 'lobby';
        if (playing && !spec.settingsMidGame) return err(`Change settings between ${word}s.`);
        if (!spec.settings) return ok();
        const next = spec.settings({ ...room.settings }, msg.settings || {});
        if (next?.error) return err(next.error);
        room.settings = next;
        // mid-game: the round being played keeps its settings; the next one starts with these
        room.settingsFrom = playing ? room.round + 1 : null;
        return ok();
      }
      case 'kick': {
        const no = hostOnly(); if (no) return no;
        if (msg.id === me.id) return err('To leave, tap Leave game.');
        return removePlayer(room, msg.id, connected, now, rng);
      }
      case 'leave': return removePlayer(room, me.id, connected, now, rng);
      case 'handover': {
        const no = hostOnly(); if (no) return no;
        const to = byId(room, msg.id);
        if (!to || to.id === me.id) return err('Pick another player.');
        me.host = false; to.host = true;
        return ok();
      }
      case 'claimHost': {
        const h = host(room);
        if (h && h.id === me.id) return ok();
        if (h && connected.has(h.id)) return err('The Host is still here.');
        if (h && now - (room.seen[h.id] || 0) < TAKEOVER_MS) return err('Give the Host a few seconds to come back.');
        if (h) h.host = false;
        me.host = true;
        return ok();
      }
      case 'start': {
        const no = hostOnly(); if (no) return no;
        if (room.phase === 'play' && room.game && !isOver(room.game)) return err(`Finish this ${word} first.`);
        for (const p of room.players) delete p.waiting;
        if (room.players.length < min) return err(`You need at least ${min} players.`);
        const r = spec.start({ players: room.players.map((p) => ({ id: p.id, name: p.name })), settings: room.settings, rng, now });
        if (r.error) return err(r.error);
        room.game = r.state; room.phase = 'play'; room.round++;
        if (room.settingsFrom !== null && room.round >= room.settingsFrom) room.settingsFrom = null;
        return ok();
      }
      case 'lobby': {
        const no = hostOnly(); if (no) return no;
        room.game = null; room.phase = 'lobby';
        for (const p of room.players) delete p.waiting;
        return ok();
      }
      default: break;
    }

    if (room.phase !== 'play' || !room.game) return err('The game has not started.');
    if (me.waiting) return err(`You join in at the next ${word}.`);
    const { type, ...rest } = msg;
    const r = spec.act(room.game, { ...rest, type, by: me.id, host: !!me.host }, { now, rng });
    if (r.error) return err(r.error);
    room.game = r.state;
    addPoints(room, r.points);
    return ok();
  }

  // What one phone may see. `who` is { playerId } (null for a socket that has not joined yet).
  function viewFor(room, who, connected = new Set(), now = Date.now()) {
    const me = who?.playerId ? byId(room, who.playerId) : null;
    let game = null;
    if (room.game && me) game = spec.view(room.game, me.waiting ? null : me.id, { now });
    const h = host(room);
    return {
      type: 'state', now, phase: room.phase, round: room.round,
      lobby: {
        code: room.code, settings: { ...room.settings }, settingsFrom: room.settingsFrom ?? null, settingsMidGame: !!spec.settingsMidGame, min, max, roundWord: word,
        players: room.players.map((p) => ({ id: p.id, name: p.name, host: !!p.host, waiting: !!p.waiting, connected: connected.has(p.id), score: room.scores[p.id] || 0 })),
        hostAway: !!h && !connected.has(h.id) ? Math.max(0, TAKEOVER_MS - (now - (room.seen[h.id] || 0))) : null,
      },
      // canLeave: false only mid-round in a game that has no spec.leave, so a phone can hide a Leave the server would refuse.
      me: me ? { id: me.id, name: me.name, host: !!me.host, waiting: !!me.waiting, canLeave: !!spec.leave || !midRound(room, me) } : null,
      over: room.game ? isOver(room.game) : false,
      game,
    };
  }

  function broadcastPlan(room, sockets, connected, now = Date.now()) {
    return sockets.filter((s) => s.playerId).map((s) => ({ ws: s.ws, msgs: [viewFor(room, s, connected, now)] }));
  }

  // A player who leaves or is removed: close any other socket still signed in as them.
  function socketsToDrop(room, sockets) {
    const ids = new Set(room.players.map((p) => p.id));
    return sockets.filter((s) => s.playerId && !ids.has(s.playerId)).map((s) => s.ws);
  }

  // Rejoin with the saved token after a phone slept or reloaded.
  function rejoin(room, playerId, token) {
    const p = byId(room, playerId);
    return p && p.token === token ? p : null;
  }

  return { min, max, newRoom, reduce, viewFor, broadcastPlan, socketsToDrop, rejoin, seated };
}
