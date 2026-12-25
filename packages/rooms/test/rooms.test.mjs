import assert from 'node:assert/strict';
import test from 'node:test';
import { makeRoom, TAKEOVER_MS } from '../public/rooms/core.js';
import { makeHarness } from './harness.mjs';

// A tiny game: everyone gets a secret number, and on your turn you guess the next player's.
const secretGame = (extra = {}) => makeRoom({
  min: 2, max: 4, defaults: { rounds: 1 },
  settings: (cur, input) => (input.rounds === 1 || input.rounds === 2 ? { ...cur, rounds: input.rounds } : { error: 'Pick 1 or 2 rounds.' }),
  start: ({ players, rng }) => ({ state: { order: players.map((p) => p.id), secret: Object.fromEntries(players.map((p) => [p.id, Math.floor(rng() * 1000)])), turn: 0, done: false } }),
  act: (s, a) => {
    if (a.type !== 'pass') return { error: 'Unknown move.' };
    if (s.order[s.turn] !== a.by) return { error: 'Not your turn.' };
    const turn = s.turn + 1;
    return { state: { ...s, turn, done: turn >= s.order.length }, points: { [a.by]: 1 } };
  },
  view: (s, id) => ({ turn: s.order[s.turn] ?? null, mine: id ? s.secret[id] : null, done: s.done }),
  isOver: (s) => s.done,
  ...extra,
});

async function table(game = secretGame()) {
  const H = makeHarness(game);
  await H.init();
  const host = H.phone(); await host.say({ type: 'hello', join: 'Ana', hostKey: 'key' });
  const ben = H.phone(); await ben.say({ type: 'hello', join: 'Ben' });
  return { H, host, ben };
}

test('joining: host and players get seats, names must differ, the room fills up', async () => {
  const { H, host, ben } = await table();
  assert.equal(host.last('joined').host, true);
  assert.equal(ben.last('joined').host, false);
  assert.deepEqual(host.last().lobby.players.map((p) => p.name), ['Ana', 'Ben']);
  const dup = H.phone(); await dup.say({ type: 'hello', join: ' ben ' });
  assert.match(dup.last('error').error, /already has that name/);
  for (const n of ['Cal', 'Dee']) await H.phone().say({ type: 'hello', join: n });
  const late = H.phone(); await late.say({ type: 'hello', join: 'Eve' });
  assert.match(late.last('error').error, /full/);
});

test('each phone sees only its own secret', async () => {
  const { H, host, ben } = await table();
  await host.say({ type: 'start' });
  const a = host.last().game.mine, b = ben.last().game.mine;
  const secret = H.room.game.secret;
  assert.equal(a, secret[host.last('joined').playerId]);
  assert.equal(b, secret[ben.last('joined').playerId]);
  assert.ok(!JSON.stringify(ben.all()).includes(`"${host.last('joined').playerId}":${a}`), 'no secret map reaches a phone');
});

test('only the Host may start, change settings or remove a player', async () => {
  const { host, ben } = await table();
  await ben.say({ type: 'start' });
  assert.match(ben.last('error').error, /Only the Host/);
  await ben.say({ type: 'settings', settings: { rounds: 2 } });
  assert.match(ben.last('error').error, /Only the Host/);
  await host.say({ type: 'settings', settings: { rounds: 2 } });
  assert.equal(ben.last().lobby.settings.rounds, 2);
  await host.say({ type: 'kick', id: ben.last('joined').playerId });
  assert.equal(ben.last('fatal').clear, true);
  assert.equal(host.last().lobby.players.length, 1);
});

test('a phone that slept rejoins with its token and keeps its seat, even after the room hibernates', async () => {
  const { H, host, ben } = await table();
  await host.say({ type: 'start' });
  const { playerId, token } = ben.last('joined');
  await ben.drop();
  assert.equal(host.last().lobby.players.find((p) => p.id === playerId).connected, false);
  await H.hibernate();
  const back = H.phone(); await back.say({ type: 'hello', playerId, token });
  assert.equal(back.last().me.id, playerId);
  assert.equal(back.last().game.mine, H.room.game.secret[playerId]);
  const thief = H.phone(); await thief.say({ type: 'hello', playerId, token: 'wrong' });
  assert.ok(thief.last('fatal'));
});

test('late join: someone who arrives mid-round sits out, sees no secrets, and plays the next round', async () => {
  const { H, host, ben } = await table();
  await host.say({ type: 'start' });
  const cal = H.phone(); await cal.say({ type: 'hello', join: 'Cal' });
  assert.equal(cal.last().me.waiting, true);
  assert.equal(cal.last().game.mine, null);
  await cal.say({ type: 'pass' });
  assert.match(cal.last('error').error, /next round/);
  await host.say({ type: 'start' });
  assert.match(host.last('error').error, /Finish this round/);
  for (const p of [host, ben]) { const turn = host.last().game.turn; if (turn === p.last('joined').playerId) await p.say({ type: 'pass' }); }
  for (const p of [host, ben]) { const turn = host.last().game.turn; if (turn === p.last('joined').playerId) await p.say({ type: 'pass' }); }
  assert.equal(host.last().over, true);
  await host.say({ type: 'start' });
  assert.equal(cal.last().me.waiting, false);
  assert.equal(typeof cal.last().game.mine, 'number');
  assert.equal(H.room.game.order.length, 3);
});

test('late join a game can seat at once when it says how', async () => {
  const game = secretGame({ lateJoin: (s, p) => ({ state: { ...s, order: [...s.order, p.id], secret: { ...s.secret, [p.id]: 7 } } }) });
  const { H, host } = await table(game);
  await host.say({ type: 'start' });
  const cal = H.phone(); await cal.say({ type: 'hello', join: 'Cal' });
  assert.equal(cal.last().me.waiting, false);
  assert.equal(cal.last().game.mine, 7);
});

test('the host leaves: someone can take over after a short wait, and a Host who leaves hands over', async (t) => {
  const { H, host, ben } = await table();
  t.mock.timers.enable({ apis: ['Date'], now: 1_000_000 });
  await host.drop();
  assert.ok(ben.last().lobby.hostAway > 0);
  await ben.say({ type: 'claimHost' });
  assert.match(ben.last('error').error, /few seconds/);
  t.mock.timers.tick(TAKEOVER_MS + 1);
  await ben.say({ type: 'claimHost' });
  assert.equal(ben.last().me.host, true);
  // The old Host comes back: same seat, no longer Host. The room creator's key gets their own seat, not Ben's.
  const back = H.phone(); await back.say({ type: 'hello', join: 'Ana', hostKey: 'key' });
  assert.equal(back.last('joined').host, false);
  assert.notEqual(back.last('joined').playerId, ben.last('joined').playerId);
  // Ben leaves on purpose: the Host role passes to someone connected.
  await ben.say({ type: 'leave' });
  assert.equal(back.last().me.host, true);
});

test('pings get a pong, junk and oversized messages are ignored', async () => {
  const { H, host } = await table();
  await host.say('ping');
  assert.equal(host.all().at(-1), 'pong');
  await host.say('not json');
  await host.say(JSON.stringify({ type: 'x', pad: 'x'.repeat(20000) }));
  assert.match(host.last('error').error, /too big/);
  assert.ok(H.room);
});

test('players can leave mid-round only when the game allows it', async () => {
  const { host, ben } = await table();
  await host.say({ type: 'start' });
  await ben.say({ type: 'leave' });
  assert.match(ben.last('error').error, /between rounds/);
  const game = secretGame({ leave: (s, id) => ({ state: { ...s, order: s.order.filter((x) => x !== id) } }) });
  const t2 = await table(game);
  await t2.host.say({ type: 'start' });
  await t2.ben.say({ type: 'leave' });
  assert.equal(t2.host.last().lobby.players.length, 1);
  assert.equal(t2.H.room.game.order.length, 1);
});

test('a finished round counts as between rounds: players can leave or be removed, and are not dealt in again', async () => {
  const { H, host, ben } = await table();
  const cal = H.phone(); await cal.say({ type: 'hello', join: 'Cal' });
  await host.say({ type: 'start' });
  assert.equal(ben.last().me.canLeave, false, 'mid-round, a game with no leave hook says so');
  for (const p of [host, ben, cal]) await p.say({ type: 'pass' });
  assert.equal(ben.last().over, true);
  assert.equal(ben.last().me.canLeave, true);
  await ben.say({ type: 'leave' });
  assert.deepEqual(host.last().lobby.players.map((p) => p.name), ['Ana', 'Cal']);
  await host.say({ type: 'kick', id: cal.last('joined').playerId });
  assert.deepEqual(host.last().lobby.players.map((p) => p.name), ['Ana']);
  const dee = H.phone(); await dee.say({ type: 'hello', join: 'Dee' });
  await host.say({ type: 'start' });
  assert.deepEqual(H.room.game.order, [host.last('joined').playerId, dee.last('joined').playerId]);
});

test('a leave that ends the game can give the winner the point', async () => {
  const game = secretGame({ leave: (s, id) => ({ state: { ...s, done: true }, points: { [s.order.find((x) => x !== id)]: 1, [id]: 5 } }) });
  const { host, ben } = await table(game);
  await host.say({ type: 'start' });
  await ben.say({ type: 'leave' });
  const me = host.last().lobby.players[0];
  assert.equal(me.name, 'Ana');
  assert.equal(me.score, 1);
});

// The Host menu's Settings (docs/design-standard.md, "Play helpers"; Nishant, 2026-12-10): a game that opts in with
// settingsMidGame lets the Host change settings during play without making a new room. Same code, same seats, the round
// in progress keeps its settings, the next round starts with the new ones, and every phone sees them at once.
test('settings mid-game: same room and seats, every phone sees them, the next round uses them', async () => {
  let dealt = null;
  const game = secretGame({ settingsMidGame: true, start: ({ players, settings, rng }) => {
    dealt = settings.rounds;
    return { state: { order: players.map((p) => p.id), secret: Object.fromEntries(players.map((p) => [p.id, Math.floor(rng() * 1000)])), turn: 0, done: false, rounds: settings.rounds } };
  } });
  const { H, host, ben } = await table(game);
  await host.say({ type: 'start' });
  const code = H.room.code, seats = H.room.players.map((p) => `${p.id}:${p.token}`);
  assert.equal(dealt, 1);
  await ben.say({ type: 'settings', settings: { rounds: 2 } });
  assert.match(ben.last('error').error, /Only the Host/);
  await host.say({ type: 'settings', settings: { rounds: 2 } });
  assert.equal(H.room.code, code);
  assert.deepEqual(H.room.players.map((p) => `${p.id}:${p.token}`), seats, 'nobody loses their seat');
  assert.equal(H.room.game.rounds, 1, 'the round being played keeps its settings');
  for (const phone of [host, ben]) {
    assert.equal(phone.last().lobby.settings.rounds, 2, 'every phone sees the change at once');
    assert.equal(phone.last().lobby.settingsFrom, 2);
  }
  await host.say({ type: 'settings', settings: { rounds: 7 } });
  assert.match(host.last('error').error, /Pick 1 or 2/, 'the game still checks the values');
  await host.say({ type: 'pass' }); await ben.say({ type: 'pass' });
  await host.say({ type: 'start' });
  assert.equal(dealt, 2, 'the next round starts with the new settings');
  assert.equal(host.last().lobby.settingsFrom, null);
  assert.equal(H.room.code, code);
});

test('settings mid-game stay refused for a game that has not opted in', async () => {
  const { host } = await table();
  await host.say({ type: 'start' });
  await host.say({ type: 'settings', settings: { rounds: 2 } });
  assert.match(host.last('error').error, /between rounds/);
  assert.equal(host.last().lobby.settingsMidGame, false);
});

test('the shown join link can break after a slash or "=", never inside the room code', async () => {
  const { linkParts } = await import('../public/rooms/views.js');
  assert.deepEqual(linkParts('https://a.example.com/#/play/ABCDEF'), ['a.example.com/', '#/', 'play/', 'ABCDEF']);
  assert.deepEqual(linkParts('https://a.example.com/?room=ABCDEF'), ['a.example.com/', '?room=', 'ABCDEF']);
});

test('the lobby keeps the players on a small phone\'s first screen, as plain rows', async () => {
  const { readFile } = await import('node:fs/promises');
  const css = await readFile(new URL('../public/rooms/rooms.css', import.meta.url), 'utf8');
  const rule = (sel) => css.match(new RegExp(`(?:^|\\n)\\s*${sel.replace(/[.]/g, '\\.')}\\{([^}]*)\\}`))?.[1] || '';
  assert.match(rule('.rm-player'), /border:0;border-bottom:1px/);
  assert.match(rule('.rm-prefs'), /border:0/);
  assert.doesNotMatch(rule('.rm-badge'), /background|border/);
  const upright = css.slice(css.indexOf('(orientation:portrait)'));
  assert.match(upright, /\.rm-code \.rm-qr\{grid-column:2/, 'the QR is beside the code');
});

test('making or joining a room goes back to the top, so the lobby opens on its code and not part way down', async () => {
  const { readFile } = await import('node:fs/promises');
  const js = await readFile(new URL('../public/rooms/views.js', import.meta.url), 'utf8');
  assert.match(js, /toTop\(\); onSubmit\(n\)/);
  assert.match(js, /toTop\(\);\s+onSubmit\(c, n\)/);
});
