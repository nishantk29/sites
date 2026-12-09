// Clue Board, room mode: the pure room reducer and the per-viewer projections. No DOM, no network.
// Rules come from engine.js. This file decides who may do what and what each socket is allowed to see.
// Secrecy: the board with every answer lives only in room.game on the server. A phone gets viewOf(game, 'player'),
// the host gets the current answer only, a TV screen gets the player view.
import * as E from './engine.js';
import { clean, deal } from './content.js';

export const MIN_UNITS = 2;
export const MAX_PLAYERS = E.MAX_UNITS;
export const MAX_TEAMS = 4;
const NAME_MAX = 20;

const ok = (data = {}) => ({ ok: true, data });
const err = (error) => ({ error });
const byId = (room, id) => room.players.find((p) => p.id === id);
const cleanName = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);
const randToken = (rng) => Array.from({ length: 16 }, () => Math.floor(rng() * 256).toString(16).padStart(2, '0')).join('');
export const cryptoRng = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;

export function newRoom(code, hostKey) {
  return { code, hostKey, phase: 'lobby', players: [], nextId: 1, settings: { mode: 'players', teams: 2, rounds: 2 }, game: null, updated: 0 };
}

// The scoring unit a player belongs to: themselves, or their team.
export const unitFor = (room, p) => (!p || p.host ? null : room.settings.mode === 'teams' ? `t${p.team}` : p.id);

function playerUnits(room) {
  const seated = room.players.filter((p) => !p.host);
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
export function reduce(room, actor, msg, rng = cryptoRng) {
  const me = actor.playerId ? byId(room, actor.playerId) : null;
  const isHost = !!me?.host;
  const hostOnly = () => (isHost ? null : err('Only the Host can do that.'));
  const g = room.game;

  if (msg.type === 'join') {
    const name = cleanName(msg.name);
    if (!name) return err('Type a name to join.');
    if (msg.hostKey) {
      if (msg.hostKey !== room.hostKey) return err('This device isn’t the Host of that room.');
      const existing = room.players.find((p) => p.host);
      if (existing) { existing.token = randToken(rng); return ok({ playerId: existing.id, token: existing.token, host: true }); }
    }
    if (room.phase !== 'lobby') return err('This game already started. You can join when the Host is back in the lobby.');
    if (!msg.hostKey && room.players.filter((p) => !p.host).length >= MAX_PLAYERS) return err(`This room is full. It holds ${MAX_PLAYERS} players.`);
    if (room.players.some((p) => p.name.toLowerCase() === name.toLowerCase())) return err('Someone already has that name. Pick a different one.');
    const p = { id: `p${room.nextId++}`, name, token: randToken(rng), host: !!msg.hostKey, team: 1 };
    room.players.push(p);
    return ok({ playerId: p.id, token: p.token, host: p.host });
  }
  if (!me) return err('Join the room first.');

  switch (msg.type) {
    case 'settings': {
      const no = hostOnly(); if (no) return no;
      if (room.phase !== 'lobby') return err('The game already started.');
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
      if (room.phase !== 'lobby') return err('You can only remove players before the game starts.');
      const i = room.players.findIndex((p) => p.id === msg.id && !p.host);
      if (i < 0) return err('That player isn’t in the room.');
      room.players.splice(i, 1);
      return ok();
    }
    case 'start': {
      const no = hostOnly(); if (no) return no;
      if (room.phase !== 'lobby') return err('The game already started.');
      return start(room, msg, rng);
    }
    case 'again': {
      const no = hostOnly(); if (no) return no;
      room.game = null; room.phase = 'lobby';
      return ok();
    }
    default: break;
  }
  if (!g) return err('The game hasn’t started yet.');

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
      return run({ type: 'FINAL_WAGER', unit, wager: msg.wager });
    }
    default: break;
  }
  const no = hostOnly(); if (no) return no;
  const map = {
    open: () => ({ type: 'OPEN' }), judge: () => ({ type: 'JUDGE', correct: msg.correct }), reveal: () => ({ type: 'REVEAL' }),
    next: () => ({ type: 'NEXT' }), final_force: () => ({ type: 'FINAL_FORCE' }), final_judging: () => ({ type: 'FINAL_JUDGING' }),
    final_judge: () => ({ type: 'FINAL_JUDGE', correct: msg.correct }), undo: () => ({ type: 'UNDO' }),
    adjust: () => ({ type: 'ADJUST', unit: msg.unit, delta: msg.delta }), end: () => ({ type: 'END' }),
  };
  return map[msg.type] ? run(map[msg.type]()) : err('Unknown move.');
}

// ---- projections ----------------------------------------------------------
function lobbyOf(room, connected) {
  return {
    code: room.code, settings: { ...room.settings },
    players: room.players.map((p) => ({ id: p.id, name: p.name, host: !!p.host, team: p.team, connected: connected.has(p.id) })),
  };
}

// One socket's whole picture. role: 'host' | 'player' | 'screen'.
export function viewFor(room, who, connected = new Set()) {
  const me = who.playerId ? byId(room, who.playerId) : null;
  const role = who.screen ? 'screen' : me?.host ? 'host' : 'player';
  const unit = me ? unitFor(room, me) : null;
  return {
    type: 'state', role, phase: room.phase, lobby: lobbyOf(room, connected),
    me: me ? { id: me.id, name: me.name, host: !!me.host, team: me.team, unit } : null,
    game: room.game ? E.viewOf(room.game, role, unit) : null,
  };
}

export function broadcastPlan(room, sockets, connected) {
  return sockets.filter((s) => s.playerId || s.screen).map((s) => ({ ws: s.ws, msgs: [viewFor(room, s, connected)] }));
}

export function socketsToDrop(sockets, playerId, exceptWs = null) {
  return sockets.filter((s) => s.playerId === playerId && s.ws !== exceptWs).map((s) => s.ws);
}
