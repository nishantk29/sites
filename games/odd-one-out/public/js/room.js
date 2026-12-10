// Odd One Out, online rooms: the pure room reducer and the per-player view. No DOM, no network.
// Rules come from engine.js. This file decides who may do what and what each phone is allowed to see.
// Secrecy: until the answers are in, a phone gets the four items and its own pick, never where the odd one is,
// never anyone else's pick, and never the reasons or likes.
import * as E from './engine.js';

const NAME_MAX = 20;
const ok = (data = {}) => ({ ok: true, data });
const err = (error) => ({ error });
const byId = (room, id) => room.players.find((p) => p.id === id);
const cleanName = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);
const randToken = (rng) => Array.from({ length: 16 }, () => Math.floor(rng() * 256).toString(16).padStart(2, '0')).join('');

export function newRoom(code, hostKey) {
  return { code, hostKey, phase: 'lobby', players: [], nextId: 1, settings: { rounds: E.ROUNDS_DEFAULT }, game: null, updated: 0 };
}

// reduce(room, { playerId }, msg, { rng, now }) -> { ok, data } | { error }. Changes the room in place.
export function reduce(room, actor, msg, { rng = E.cryptoRng, now = Date.now() } = {}) {
  const me = actor.playerId ? byId(room, actor.playerId) : null;
  const hostOnly = () => (me?.host ? null : err('Only the Host can do that.'));
  const g = room.game;

  if (msg.type === 'join') {
    const name = cleanName(msg.name);
    if (!name) return err('Type a name to join.');
    if (msg.hostKey) {
      if (msg.hostKey !== room.hostKey) return err('That host key does not match.');
      const existing = room.players.find((p) => p.host);
      if (existing) { existing.token = randToken(rng); return ok({ playerId: existing.id, token: existing.token, host: true }); }
    }
    if (room.phase !== 'lobby') return err('This game already started.');
    if (room.players.length >= E.MAX_PLAYERS) return err('This room is full.');
    if (room.players.some((p) => p.name.toLowerCase() === name.toLowerCase())) return err('Someone already has that name.');
    const p = { id: `p${room.nextId++}`, name, token: randToken(rng), host: !!msg.hostKey };
    room.players.push(p);
    return ok({ playerId: p.id, token: p.token, host: p.host });
  }
  if (!me) return err('Join the room first.');

  switch (msg.type) {
    case 'settings': {
      const no = hostOnly(); if (no) return no;
      if (room.phase !== 'lobby') return err('The game already started.');
      if (msg.rounds !== undefined) room.settings.rounds = E.clampRounds(msg.rounds);
      return ok();
    }
    case 'kick': {
      const no = hostOnly(); if (no) return no;
      if (room.phase !== 'lobby') return err('You can only remove players before the game starts.');
      const i = room.players.findIndex((p) => p.id === msg.id && !p.host);
      if (i < 0) return err('No such player.');
      room.players.splice(i, 1);
      return ok();
    }
    case 'start': {
      const no = hostOnly(); if (no) return no;
      if (room.phase !== 'lobby') return err('The game already started.');
      if (room.players.length < E.MIN_PLAYERS) return err(`You need at least ${E.MIN_PLAYERS} players.`);
      const game = E.createGame({ players: room.players, rounds: room.settings.rounds, rng });
      if (game.error) return err(game.error);
      game.startedAt = now;
      room.game = game; room.phase = 'play';
      return ok();
    }
    case 'again': {
      const no = hostOnly(); if (no) return no;
      room.game = null; room.phase = 'lobby';
      return ok();
    }
    default: break;
  }
  if (!g) return err('The game has not started.');

  const run = (r) => (r.error ? err(r.error) : ok());
  switch (msg.type) {
    case 'answer': return run(E.answer(g, me.id, msg.pick, now - g.startedAt));
    case 'reason': return run(E.setReason(g, me.id, msg.text));
    case 'like': return run(E.like(g, me.id, msg.key));
    default: break;
  }
  const no = hostOnly(); if (no) return no;
  switch (msg.type) {
    case 'reveal': return run(E.revealNow(g));
    case 'finish': return run(E.finishRound(g));
    case 'next': { const r = E.next(g); if (!r.error && g.phase === 'pick') g.startedAt = now; return run(r); }
    default: return err('Unknown move.');
  }
}

// ---- views ----------------------------------------------------------------
function gameView(room, me) {
  const g = room.game;
  const r = E.roundOf(g);
  const v = {
    phase: g.phase, round: g.round + 1, rounds: g.rounds.length, items: r.items,
    answered: g.players.filter((p) => g.answers[p.id]).map((p) => p.id),
    myPick: g.answers[me.id] ? g.answers[me.id].pick : null,
    standings: E.standings(g),
  };
  if (g.phase === 'discuss') {
    v.odd = r.odd; v.why = r.why;
    v.picks = g.players.map((p) => ({ id: p.id, name: p.name, pick: g.answers[p.id] ? g.answers[p.id].pick : null }));
    v.reasons = Object.keys(g.reasons).map((id) => ({ key: g.reasons[id].key, text: g.reasons[id].text, mine: id === me.id, liked: g.likes[me.id] === id }));
  }
  if (g.phase === 'result' || g.phase === 'final') v.last = g.last;
  return v;
}

export function viewFor(room, who, connected = new Set()) {
  const me = who.playerId ? byId(room, who.playerId) : null;
  return {
    type: 'state', phase: room.phase,
    lobby: { code: room.code, settings: { ...room.settings }, players: room.players.map((p) => ({ id: p.id, name: p.name, host: !!p.host, connected: connected.has(p.id) })) },
    me: me ? { id: me.id, name: me.name, host: !!me.host } : null,
    game: room.game && me ? gameView(room, me) : null,
  };
}

export function broadcastPlan(room, sockets, connected) {
  return sockets.filter((s) => s.playerId).map((s) => ({ ws: s.ws, msgs: [viewFor(room, s, connected)] }));
}

export function socketsToDrop(sockets, playerId, exceptWs = null) {
  return sockets.filter((s) => s.playerId === playerId && s.ws !== exceptWs).map((s) => s.ws);
}
