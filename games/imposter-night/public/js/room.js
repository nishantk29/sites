// Imposter Night, room mode: the pure room reducer and the per-viewer projections. No DOM, no network.
// The rules come from engine.js. This file decides who may do what and what each socket may see.
// Secrecy: the word lives only in room.game on the server. A phone gets E.viewFor(game, itsPlayerId).
import * as E from './engine.js';

export const MIN_PLAYERS = E.MIN_PLAYERS;
export const MAX_PLAYERS = E.MAX_PLAYERS;
const NAME_MAX = 16;

const ok = (data = {}) => ({ ok: true, data });
const err = (error) => ({ error });
const byId = (room, id) => room.players.find((p) => p.id === id);
const cleanName = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);
const randToken = (rng) => Array.from({ length: 16 }, () => Math.floor(rng() * 256).toString(16).padStart(2, '0')).join('');
export const cryptoRng = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;

export function newRoom(code, hostKey) {
  return { code, hostKey, phase: 'lobby', players: [], nextId: 1, settings: { ...E.DEFAULTS }, scores: {}, game: null, updated: 0 };
}

// reduce(room, { playerId }, msg, now, rng) -> { ok, data } | { error }. Mutates the room.
export function reduce(room, actor, msg, now = Date.now(), rng = cryptoRng) {
  if (msg.type === 'join') {
    const name = cleanName(msg.name);
    if (!name) return err('Type a name to join.');
    if (msg.hostKey) {
      if (msg.hostKey !== room.hostKey) return err('That host key does not match.');
      const existing = room.players.find((p) => p.host);
      if (existing) { existing.token = randToken(rng); return ok({ playerId: existing.id, token: existing.token, host: true }); }
    }
    if (room.phase !== 'lobby') return err('This game already started. You can join when this round ends.');
    if (room.players.length >= MAX_PLAYERS) return err(`This room is full. A game takes up to ${MAX_PLAYERS} players.`);
    if (room.players.some((p) => p.name.toLowerCase() === name.toLowerCase())) return err('Someone already has that name. Pick a different one.');
    const p = { id: `p${room.nextId++}`, name, token: randToken(rng), host: !!msg.hostKey };
    room.players.push(p);
    room.scores[p.id] = 0;
    return ok({ playerId: p.id, token: p.token, host: p.host });
  }
  const me = actor.playerId ? byId(room, actor.playerId) : null;
  if (!me) return err('Join the room first.');
  const hostOnly = () => (me.host ? null : err('Only the Host can do that.'));

  switch (msg.type) {
    case 'settings': {
      const no = hostOnly(); if (no) return no;
      if (room.phase !== 'lobby') return err('The game already started.');
      if (E.TURN_CHOICES.includes(msg.turns)) room.settings.turns = msg.turns;
      if (E.SECOND_CHOICES.includes(msg.seconds)) room.settings.seconds = msg.seconds;
      if (msg.category === null || typeof msg.category === 'string') room.settings.category = msg.category || null;
      return ok();
    }
    case 'kick': {
      const no = hostOnly(); if (no) return no;
      if (room.phase !== 'lobby') return err('You can only remove players before the game starts.');
      const i = room.players.findIndex((p) => p.id === msg.id && !p.host);
      if (i < 0) return err('No such player.');
      delete room.scores[room.players[i].id];
      room.players.splice(i, 1);
      return ok();
    }
    case 'start': {
      const no = hostOnly(); if (no) return no;
      if (room.phase !== 'lobby') return err('The game already started.');
      const r = E.createGame({ players: room.players, rng, settings: room.settings, now, autoStart: true });
      if (r.error) return err(r.error);
      room.game = r.state; room.phase = 'play';
      return ok();
    }
    case 'again': {
      const no = hostOnly(); if (no) return no;
      if (room.game?.phase !== 'result') return err('The round is not over.');
      room.game = null; room.phase = 'lobby';
      return ok();
    }
    default: break;
  }
  if (!room.game) return err('The game has not started.');
  if (msg.type === 'force') { const no = hostOnly(); if (no) return no; }
  const action = { type: msg.type, by: me.id, points: msg.points, shape: msg.shape, x: msg.x, y: msg.y, size: msg.size, target: msg.target, text: msg.text };
  const was = room.game.phase;
  const r = E.act(room.game, action, now);
  if (r.error) return err(r.error);
  room.game = r.state;
  if (was !== 'result' && r.state.phase === 'result') for (const [id, n] of Object.entries(r.state.result.points)) room.scores[id] = (room.scores[id] || 0) + n;
  return ok();
}

// ---- projections ----------------------------------------------------------
export function viewFor(room, who, connected = new Set(), now = Date.now()) {
  const me = who.playerId ? byId(room, who.playerId) : null;
  return {
    type: 'state', now, phase: room.phase,
    lobby: {
      code: room.code, settings: { ...room.settings },
      players: room.players.map((p) => ({ id: p.id, name: p.name, host: !!p.host, connected: connected.has(p.id), score: room.scores[p.id] || 0 })),
    },
    me: me ? { id: me.id, name: me.name, host: !!me.host } : null,
    game: room.game && me ? E.viewFor(room.game, me.id) : null,
  };
}

export function broadcastPlan(room, sockets, connected, now = Date.now()) {
  return sockets.filter((s) => s.playerId).map((s) => ({ ws: s.ws, msgs: [viewFor(room, s, connected, now)] }));
}

export function socketsToDrop(sockets, playerId, exceptWs = null) {
  return sockets.filter((s) => s.playerId === playerId && s.ws !== exceptWs).map((s) => s.ws);
}
