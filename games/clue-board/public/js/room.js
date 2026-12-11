// Clue Board, room mode: the pure room reducer and the per-viewer projections. No DOM, no network.
// Rules come from engine.js. This file decides who may do what and what each socket is allowed to see.
// Secrecy: the board with every answer lives only in room.game on the server. A phone gets viewOf(game, 'player'),
// the host gets the current answer only, a TV screen gets the player view.
import * as E from './engine.js';
import { clean, deal } from './content.js';

export const MIN_UNITS = 2;
export const MAX_PLAYERS = E.MAX_UNITS;
export const MAX_TEAMS = 4;
export const TAKEOVER_MS = 15000; // how long the Host's phone must be gone before a player may take over
const NAME_MAX = 20;

const ok = (data = {}) => ({ ok: true, data });
const err = (error) => ({ error });
const byId = (room, id) => room.players.find((p) => p.id === id);
const cleanName = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);
const randToken = (rng) => Array.from({ length: 16 }, () => Math.floor(rng() * 256).toString(16).padStart(2, '0')).join('');
export const cryptoRng = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;

export function newRoom(code, hostKey) {
  return { code, hostKey, phase: 'lobby', players: [], nextId: 1, settings: { mode: 'players', teams: 2, rounds: 2 }, seen: {}, game: null, updated: 0 };
}

// The scoring unit a player belongs to: themselves, or their team. Someone watching until the next game has none.
export const unitFor = (room, p) => (!p || p.host || p.waiting ? null : room.settings.mode === 'teams' ? `t${p.team}` : p.id);
const hostOf = (room) => room.players.find((p) => p.host);

function playerUnits(room) {
  const seated = room.players.filter((p) => !p.host && !p.waiting);
  if (room.settings.mode === 'players') return seated.map((p) => ({ id: p.id, name: p.name }));
  const used = [...new Set(seated.map((p) => p.team))].sort();
  return used.map((t) => ({ id: `t${t}`, name: `Team ${t}` }));
}

function start(room, msg, rng) {
  const rounds = msg.rounds === 1 ? 1 : 2;
  const units = playerUnits(room);
  if (units.length < MIN_UNITS) return err(room.settings.mode === 'teams' ? 'You need players on at least two teams.' : `You need at least ${MIN_UNITS} players.`);
  const content = clean(msg.content);
  const dealt = deal(content.categories, content.finals, { rounds, seed: Math.floor(rng() * 4294967296) });
  if (dealt.error) return err(dealt.error);
  const seed = Math.floor(rng() * 4294967296);
  room.settings.rounds = rounds;
  room.game = E.createGame({ units, boards: dealt.boards, final: dealt.final, seed, startUnit: Math.floor(rng() * units.length) });
  room.phase = 'play';
  return ok();
}

// reduce(room, { playerId }, msg, rng) -> { ok, data } | { error }. Mutates the room.
// actor.connected (ids with an open socket) and actor.now come from the Worker; they decide when a player may take over as Host.
export function reduce(room, actor, msg, rng = cryptoRng) {
  room.seen ||= {}; // rooms made before takeover existed
  const me = actor.playerId ? byId(room, actor.playerId) : null;
  const isHost = !!me?.host;
  const hostOnly = () => (isHost ? null : err('Only the Host can do that.'));
  const g = room.game;

  if (msg.type === 'join') {
    const name = cleanName(msg.name);
    if (!name) return err('Type your name to join.');
    if (msg.hostKey) {
      if (msg.hostKey !== room.hostKey) return err('This device isn’t the Host of that room.');
      // The device that made the room gets its own seat back, even if someone took over as Host meanwhile.
      // Rooms made before takeover existed have no creator mark, so fall back to the Host.
      const existing = room.players.find((p) => p.creator) || (room.players.some((p) => 'creator' in p) ? null : hostOf(room));
      if (existing) { existing.token = randToken(rng); existing.creator = true; return ok({ playerId: existing.id, token: existing.token, host: !!existing.host }); }
    }
    if (!msg.hostKey && room.players.filter((p) => !p.host).length >= MAX_PLAYERS) return err('This room is full.');
    if (room.players.some((p) => p.name.toLowerCase() === name.toLowerCase())) return err('Someone already has that name. Add a letter.');
    const host = !!msg.hostKey && !hostOf(room);
    const p = { id: `p${room.nextId++}`, name, token: randToken(rng), host, team: 1 };
    if (msg.hostKey) p.creator = true;
    if (room.phase !== 'lobby' && !host) p.waiting = true; // joined mid-game: watch now, play from the next game
    room.players.push(p);
    return ok({ playerId: p.id, token: p.token, host: p.host, waiting: !!p.waiting });
  }
  if (!me) return err('Join the room first.');
  const connected = actor.connected || new Set();
  const now = actor.now ?? Date.now();

  switch (msg.type) {
    case 'settings': {
      const no = hostOnly(); if (no) return no;
      if (room.phase !== 'lobby') return err('That game has already started. Ask the Host to start a new one.');
      if (msg.mode === 'players' || msg.mode === 'teams') room.settings.mode = msg.mode;
      if (Number.isInteger(msg.teams) && msg.teams >= 2 && msg.teams <= MAX_TEAMS) room.settings.teams = msg.teams;
      for (const p of room.players) if (p.team > room.settings.teams) p.team = 1;
      return ok();
    }
    case 'team': {
      if (room.phase !== 'lobby' || room.settings.mode !== 'teams') return err('This game isn’t using teams.');
      const target = isHost && msg.id ? byId(room, msg.id) : me;
      if (!target || target.host || !Number.isInteger(msg.team) || msg.team < 1 || msg.team > room.settings.teams) return err('Pick a team.');
      target.team = msg.team;
      return ok();
    }
    case 'kick': {
      const no = hostOnly(); if (no) return no;
      const i = room.players.findIndex((p) => p.id === msg.id && !p.host);
      if (i < 0) return err('That player isn’t in the room.');
      if (room.phase !== 'lobby' && !room.players[i].waiting) return err('You can only remove players before the game starts.');
      room.players.splice(i, 1); delete room.seen[msg.id];
      return ok({ removed: msg.id });
    }
    case 'leave': {
      // The final scores keep phase 'play' until the Host goes back to the lobby, but the game has ended by then.
      if (room.phase !== 'lobby' && !me.waiting && !me.host && g?.phase !== 'over') return err('You can leave once this game ends. Your score stays on the board until then.');
      room.players.splice(room.players.indexOf(me), 1); delete room.seen[me.id];
      if (me.host) {
        const next = room.players.find((p) => connected.has(p.id) && !p.waiting) || room.players.find((p) => !p.waiting) || room.players[0];
        if (next) makeHost(room, next);
      }
      return ok({ removed: me.id });
    }
    case 'handover': {
      const no = hostOnly(); if (no) return no;
      const to = byId(room, msg.id);
      if (!to || to === me) return err('Pick another player.');
      makeHost(room, to);
      return ok();
    }
    case 'claimHost': {
      const h = hostOf(room);
      if (h === me) return ok();
      if (h && connected.has(h.id)) return err('The Host is still here.');
      if (h && now - (room.seen[h.id] || 0) < TAKEOVER_MS) return err('Give the Host a few seconds to come back.');
      makeHost(room, me);
      return ok();
    }
    case 'start': {
      const no = hostOnly(); if (no) return no;
      if (room.phase !== 'lobby') return err('That game has already started. Ask the Host to start a new one.');
      return start(room, msg, rng);
    }
    case 'again': {
      const no = hostOnly(); if (no) return no;
      room.game = null; room.phase = 'lobby';
      for (const p of room.players) delete p.waiting;
      return ok();
    }
    default: break;
  }
  if (!g) return err('The game hasn’t started yet.');
  if (me.waiting) return err('You’re in. You play from the next game.');

  const myUnit = unitFor(room, me);
  const run = (action) => { const r = E.play(room.game, action); if (r.error) return err(r.error); room.game = r.state; return ok(); };
  const controls = isHost || (myUnit && myUnit === g.control);

  switch (msg.type) {
    case 'pick': if (!controls) return err('Only the player in control can pick a clue.'); return run({ type: 'PICK', col: msg.col, row: msg.row });
    case 'dd_wager': if (!controls) return err('Only the player in control can wager on this clue.'); return run({ type: 'DD_WAGER', wager: msg.wager });
    case 'buzz': {
      if (isHost) return err('The Host does not buzz in.');
      return run({ type: 'BUZZ', unit: myUnit });
    }
    case 'final_wager': {
      const unit = isHost ? msg.unit : myUnit;
      // In a room, a wager the Host sets for a player is an override, which every screen is shown. On one phone the
      // phone is the Host and each player types their own wager on it, so that stays secret.
      return run({ type: 'FINAL_WAGER', unit, wager: msg.wager, override: isHost && room.code !== 'LOCAL' });
    }
    default: break;
  }
  const no = hostOnly(); if (no) return no;
  const map = {
    open: () => ({ type: 'OPEN' }), judge: () => ({ type: 'JUDGE', correct: msg.correct, out: unitsWithoutBuzzer(room) }), reveal: () => ({ type: 'REVEAL' }),
    next: () => ({ type: 'NEXT' }), final_force: () => ({ type: 'FINAL_FORCE' }), final_judging: () => ({ type: 'FINAL_JUDGING' }),
    final_judge: () => ({ type: 'FINAL_JUDGE', correct: msg.correct }), undo: () => ({ type: 'UNDO' }),
    adjust: () => ({ type: 'ADJUST', unit: msg.unit, delta: msg.delta }), end: () => ({ type: 'END' }),
  };
  return map[msg.type] ? run(map[msg.type]()) : err('Unknown move.');
}

// Units on the board that nobody can buzz for any more: a player who took over as Host keeps their score but no longer
// buzzes. The engine reveals a clue once everyone who can still buzz has missed it.
function unitsWithoutBuzzer(room) {
  const live = new Set(room.players.map((p) => unitFor(room, p)).filter(Boolean));
  return room.game.units.map((u) => u.id).filter((id) => !live.has(id));
}

// Make `to` the Host. The Host judges and doesn't play, so mid-game the old Host watches until the next game.
// The new Host's own score (or team) stays on the board.
function makeHost(room, to) {
  for (const p of room.players) if (p.host) { p.host = false; if (room.phase !== 'lobby') p.waiting = true; }
  to.host = true; delete to.waiting;
}

// ---- projections ----------------------------------------------------------
// The lobby part of every view. The field names match packages/rooms, so the shared room bar and code card work here.
function lobbyOf(room, connected, now) {
  const h = hostOf(room);
  return {
    code: room.code, settings: { ...room.settings }, roundWord: 'game',
    players: room.players.map((p) => ({ id: p.id, name: p.name, host: !!p.host, team: p.team, waiting: !!p.waiting, connected: connected.has(p.id) })),
    hostAway: h && !connected.has(h.id) ? Math.max(0, TAKEOVER_MS - (now - ((room.seen || {})[h.id] || 0))) : null,
  };
}

// One socket's whole picture. role: 'host' | 'player' | 'screen'.
export function viewFor(room, who, connected = new Set(), now = Date.now()) {
  const me = who.playerId ? byId(room, who.playerId) : null;
  const role = who.screen ? 'screen' : me?.host ? 'host' : 'player';
  const unit = me ? unitFor(room, me) : null;
  return {
    type: 'state', now, role, phase: room.phase, lobby: lobbyOf(room, connected, now),
    me: me ? { id: me.id, name: me.name, host: !!me.host, team: me.team, unit, waiting: !!me.waiting } : null,
    game: room.game ? E.viewOf(room.game, role, unit) : null,
  };
}

export function broadcastPlan(room, sockets, connected, now = Date.now()) {
  return sockets.filter((s) => s.playerId || s.screen).map((s) => ({ ws: s.ws, msgs: [viewFor(room, s, connected, now)] }));
}

export function socketsToDrop(sockets, playerId, exceptWs = null) {
  return sockets.filter((s) => s.playerId === playerId && s.ws !== exceptWs).map((s) => s.ws);
}
