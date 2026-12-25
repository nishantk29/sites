// Front Room's room: one shared room (packages/rooms) that can run any game in the pack. The Host picks the game in the
// lobby; the server holds it and each phone is sent only its own view. Two things are added to the shared room rules:
// a TV makes the room without sitting in it, so the first phone in becomes the Host; and games here run on a clock, so
// the server calls tick() when a game's `until` passes.
import { makeRoom, cryptoRng } from '../rooms/core.js';
import { clamp } from './games/util.js';
import { game as lines } from './games/lines.js';
import { game as hands } from './games/hands.js';
import { game as words } from './games/words.js';

export const GAMES = { lines, hands, words };
export const GAME_LIST = Object.values(GAMES).map((g) => ({ id: g.id, name: g.name, min: g.min, max: g.max }));
export const MAX_PLAYERS = 8;

const base = makeRoom({
  min: 2, max: MAX_PLAYERS,
  roundWord: 'game',
  defaults: { game: 'lines', rounds: 2 },
  settings(current, input) {
    const next = { ...current };
    if (input.game !== undefined) { if (!GAMES[input.game]) return { error: 'Pick a game from the list.' }; next.game = input.game; }
    if (input.rounds !== undefined) next.rounds = clamp(input.rounds | 0, 1, 3);
    return next;
  },
  start({ players, settings, rng, now }) {
    const g = GAMES[settings.game];
    if (players.length < g.min) return { error: `${g.name} needs at least ${g.min} players.` };
    if (players.length > g.max) return { error: `${g.name} takes up to ${g.max} players.` };
    return { state: g.start({ players, settings, rng, now }) };
  },
  act: (state, action, ctx) => GAMES[state.id].act(state, action, ctx),
  view: (state, playerId, ctx) => GAMES[state.id].view(state, playerId, ctx),
  isOver: (state) => GAMES[state.id].isOver(state),
  lateJoin: (state, player, ctx) => GAMES[state.id].join(state, player, ctx),
  leave: (state, id, ctx) => GAMES[state.id].leave(state, id, ctx),
});

// Every change bumps a counter, so a screen can tell a new state from a repeat of the last one.
const bump = (r) => { if (r.game) r.game = { ...r.game, n: (r.game.n || 0) + 1 }; };

export const room = {
  ...base,

  reduce(r, actor, msg, now = Date.now(), rng = cryptoRng) {
    const res = base.reduce(r, actor, msg, now, rng);
    if (res.error) return res;
    // The TV made this room and sits in no seat, so nobody joined with the host key: the first phone in hosts.
    if (r.players.length && !r.players.some((p) => p.host)) {
      r.players[0].host = true;
      if (msg.type === 'join' && res.data?.playerId === r.players[0].id) res.data.host = true;
    }
    bump(r);
    return res;
  },

  // When the game's clock has run out, move it on. Returns true when the room changed.
  tick(r, now = Date.now(), rng = cryptoRng) {
    let moved = false;
    for (let i = 0; i < 6 && r.game && r.game.until != null && now >= r.game.until; i++) {
      r.game = GAMES[r.game.id].tick(r.game, { now, rng });
      bump(r);
      moved = true;
    }
    return moved;
  },

  deadline: (r) => r.game?.until ?? null,

  // What a TV is sent: the lobby as any phone sees it, and the game's open view.
  screenFor(r, connected = new Set(), now = Date.now(), { lean = false } = {}) {
    const v = base.viewFor(r, null, connected, now);
    return { ...v, game: r.game ? GAMES[r.game.id].screen(r.game, { now, lean }) : null };
  },
};
