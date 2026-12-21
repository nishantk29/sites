// Imposter Night in a room. The shared room rules (packages/rooms, tested there) run this game through room.js; the
// Durable Object only wraps them, so the secrecy and scoring tests live here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { room, MAX_PLAYERS } from '../public/js/room.js';

const rng = () => 0.37;
const line = [[100, 100], [300, 300], [500, 400]];
function lobby(n = 5) {
  const r = room.newRoom('ABCDEF', 'hostkey');
  const ids = [];
  ids.push(room.reduce(r, {}, { type: 'join', name: 'Host', hostKey: 'hostkey' }, 0, rng).data.playerId);
  for (let i = 1; i < n; i++) ids.push(room.reduce(r, {}, { type: 'join', name: `P${i}` }, 0, rng).data.playerId);
  return { r, ids, host: ids[0] };
}
const go = (r, who, msg, now = 0) => room.reduce(r, { playerId: who }, msg, now, rng);
function started(n = 5) {
  const t = lobby(n);
  assert.ok(go(t.r, t.host, { type: 'start' }, 1000).ok);
  return t;
}
const allReady = (r, ids) => { for (const id of ids) assert.ok(go(r, id, { type: 'ready' }, 1000).ok); };

test('joining: names are cleaned and unique, and the room fills at 10', () => {
  const r = room.newRoom('ABCDEF', 'k');
  assert.match(room.reduce(r, {}, { type: 'join', name: '   ' }).error, /name/);
  assert.match(room.reduce(r, {}, { type: 'join', name: 'X', hostKey: 'bad' }).error, /does not match/);
  const a = room.reduce(r, {}, { type: 'join', name: '  Sam   Lee  ', hostKey: 'k' });
  assert.equal(r.players[0].name, 'Sam Lee'); assert.equal(a.data.host, true);
  assert.match(room.reduce(r, {}, { type: 'join', name: 'sam lee' }).error, /already has that name/);
  for (let i = 1; i < MAX_PLAYERS; i++) assert.ok(room.reduce(r, {}, { type: 'join', name: `p${i}` }).ok);
  assert.match(room.reduce(r, {}, { type: 'join', name: 'late' }).error, /full/);
});

test('only the Host can change settings, remove players or start; the game needs 4 players', () => {
  const { r, ids } = lobby(3);
  assert.match(go(r, ids[1], { type: 'settings', settings: { turns: 3 } }).error, /Only the Host/);
  assert.match(go(r, ids[1], { type: 'start' }).error, /Only the Host/);
  assert.match(go(r, ids[0], { type: 'start' }).error, /at least 4/);
  assert.ok(go(r, ids[0], { type: 'settings', settings: { turns: 3, seconds: 30, category: 'Food' } }).ok);
  assert.deepEqual(r.settings, { turns: 3, seconds: 30, category: 'Food', target: 5 });
  go(r, ids[0], { type: 'settings', settings: { turns: 99, seconds: 1, category: null } });
  assert.deepEqual(r.settings, { turns: 3, seconds: 30, category: null, target: 5 }, 'turns and seconds outside the choices are ignored');
  assert.ok(go(r, ids[0], { type: 'kick', id: ids[2] }).ok);
  assert.equal(r.players.length, 2);
});

test('starting deals the game; mid-round removals wait for the next round', () => {
  const { r, ids, host } = started(5);
  assert.equal(r.phase, 'play'); assert.equal(r.game.phase, 'reveal');
  assert.match(go(r, host, { type: 'start' }).error, /Finish this round/);
  assert.match(go(r, ids[1], { type: 'kick', id: ids[2] }).error, /Only the Host/);
  assert.match(go(r, host, { type: 'kick', id: ids[2] }).error, /between rounds/);
});

test('someone who joins mid-round sits out with no word and no role, then plays the next round', () => {
  const { r, ids, host } = started(4);
  const late = room.reduce(r, {}, { type: 'join', name: 'Late' }, 1000, rng);
  assert.ok(late.ok); assert.equal(late.data.waiting, true);
  const v = room.viewFor(r, { playerId: late.data.playerId }, new Set(ids), 1000);
  assert.equal(v.me.waiting, true); assert.equal(v.game.role, null);
  assert.ok(!('word' in v.game), 'a late joiner never sees the word');
  assert.equal(v.game.players.length, 4, 'and is not dealt into this round');
  assert.match(go(r, late.data.playerId, { type: 'vote', target: ids[1] }, 1000).error, /next round/);
  assert.ok(go(r, host, { type: 'force' }, 1000).ok);
  assert.ok(go(r, host, { type: 'lobby' }).ok); // the Host ends the round early
  assert.ok(go(r, host, { type: 'start' }, 2000).ok);
  assert.equal(r.game.players.length, 5);
});

test('secrecy: no socket that is not crew ever gets the word before the result, and the imposter is never named early', () => {
  const { r, ids } = started(6);
  const word = r.game.word, imp = r.game.imposter;
  const sockets = [...ids.map((id) => ({ ws: id, playerId: id })), { ws: 'anon', playerId: undefined }];
  const connected = new Set(ids);
  const check = () => {
    const plan = room.broadcastPlan(r, sockets, connected, 5);
    assert.equal(plan.length, ids.length, 'a socket that has not joined gets nothing');
    for (const { ws, msgs } of plan) {
      const json = JSON.stringify(msgs);
      if (r.game.phase === 'result') continue;
      if (ws === imp) assert.ok(!json.includes(`"${word}"`) && !json.includes('"word"'), `imposter socket leaks the word in ${r.game.phase}`);
      else assert.ok(json.includes(`"word":"${word}"`));
      assert.ok(!json.includes('"imposter":'), 'the imposter is not named');
    }
  };
  check();
  allReady(r, ids);
  check();
  while (r.game.phase === 'draw') { const cur = r.game.order[r.game.turn]; assert.ok(go(r, cur, { type: 'stroke', points: line }, 1000).ok); check(); }
  for (const id of ids) assert.ok(go(r, id, { type: 'vote', target: ids.find((x) => x !== id && x !== imp) }, 1000).ok);
  check();
  assert.equal(r.game.phase, 'result');
  for (const { msgs } of room.broadcastPlan(r, sockets, connected, 5)) assert.equal(msgs[0].game.word, word);
});

test('a player cannot act as someone else: the acting seat comes from the socket, not the message', () => {
  const { r, ids } = started(4);
  allReady(r, ids);
  const cur = r.game.order[0], other = ids.find((x) => x !== cur);
  assert.match(go(r, other, { type: 'stroke', by: cur, points: line }, 1000).error, /not your turn/);
  assert.ok(go(r, cur, { type: 'stroke', by: other, points: line }, 1000).ok);
  assert.equal(r.game.marks[0].by, cur);
});

test('a full online round: scores add up in the room, and the Host starts another round', () => {
  const { r, ids, host } = started(4);
  const imp = r.game.imposter, word = r.game.word;
  allReady(r, ids);
  while (r.game.phase === 'draw') go(r, r.game.order[r.game.turn], { type: 'shape', shape: 'star', x: 500, y: 500, size: 'small' }, 1000);
  for (const id of ids) go(r, id, { type: 'vote', target: id === imp ? ids.find((x) => x !== imp) : imp }, 1000);
  assert.equal(r.game.phase, 'guess');
  assert.match(go(r, ids.find((x) => x !== imp), { type: 'guess', text: word }).error, /Only the imposter/);
  assert.ok(go(r, imp, { type: 'guess', text: 'wrong answer' }).ok);
  assert.equal(r.game.result.winner, 'crew');
  for (const id of ids) assert.equal(r.scores[id], id === imp ? 0 : 3);
  const v = room.viewFor(r, { playerId: host }, new Set(ids), 7);
  assert.equal(v.now, 7); assert.equal(v.over, true); assert.equal(v.lobby.players.find((p) => p.id === imp).score, 0);
  assert.match(go(r, ids.find((x) => x !== host), { type: 'start' }).error, /Only the Host/);
  assert.ok(go(r, host, { type: 'start' }, 5000).ok, 'Play again');
  assert.equal(r.game.phase, 'reveal'); assert.equal(r.round, 2);
  for (const id of ids) assert.equal(r.scores[id], id === imp ? 0 : 3, 'scores carry over');
});

test('force moves a stuck table along, and only for the Host', () => {
  const { r, ids, host } = started(4);
  assert.match(go(r, ids[1], { type: 'force' }).error, /Only the Host/);
  assert.ok(go(r, host, { type: 'force' }, 1000).ok);
  assert.equal(r.game.phase, 'draw');
});

test('a timeout moves a stalled turn along for any player once time is up', () => {
  const { r, ids } = started(4);
  allReady(r, ids); // deadline 21000
  const watcher = ids.find((x) => x !== r.game.order[0]);
  assert.match(go(r, watcher, { type: 'timeout' }, 20000).error, /still time/);
  assert.ok(go(r, watcher, { type: 'timeout' }, 21000).ok);
  assert.equal(r.game.marks[0].kind, 'skip'); assert.equal(r.game.turn, 1);
});

test('when the Host’s phone is away, another player can take over after a short wait', () => {
  const { r, ids, host } = started(4);
  const others = new Set(ids.slice(1));
  r.seen[host] = 10000;
  assert.match(room.reduce(r, { playerId: ids[1], connected: others }, { type: 'claimHost' }, 12000, rng).error, /few seconds/);
  assert.ok(room.reduce(r, { playerId: ids[1], connected: others }, { type: 'claimHost' }, 26000, rng).ok);
  assert.equal(r.players.find((p) => p.host).id, ids[1]);
  assert.ok(go(r, ids[1], { type: 'force' }, 26000).ok, 'the new Host can move the table along');
  const back = room.reduce(r, {}, { type: 'join', name: 'Host', hostKey: 'hostkey' }, 27000, rng);
  assert.equal(back.data.playerId, host, 'the room’s maker gets their own seat back');
});

test('unknown players and unstarted games are refused', () => {
  const { r, ids } = lobby(4);
  assert.match(room.reduce(r, { playerId: 'zzz' }, { type: 'ready' }).error, /Join the game first/);
  assert.match(go(r, ids[1], { type: 'ready' }).error, /not started/);
});

test('a room made before the shared room rules keeps working', () => {
  const r = room.newRoom('ABCDEF', 'hostkey');
  delete r.seen; delete r.round;
  r.players.push({ id: 'p1', name: 'Host', token: 't1', host: true }, { id: 'p2', name: 'Bo', token: 't2', host: false });
  r.scores = { p1: 0, p2: 0 }; r.nextId = 3;
  assert.equal(room.rejoin(r, 'p2', 't2').id, 'p2');
  assert.deepEqual(r.seen, {});
  assert.equal(room.reduce(r, {}, { type: 'join', name: 'Host', hostKey: 'hostkey' }, 0, rng).data.playerId, 'p1');
  assert.notEqual(room.viewFor(r, { playerId: 'p2' }, new Set(['p2']), 0).lobby.hostAway, null, 'the Host shows as away');
});

test('the views mark who is connected, and a removed seat drops only its own sockets', () => {
  const { r, ids, host } = lobby(4);
  const v = room.viewFor(r, { playerId: ids[1] }, new Set([ids[0]]));
  assert.deepEqual(v.lobby.players.map((p) => p.connected), [true, false, false, false]);
  assert.deepEqual(v.me, { id: ids[1], name: 'P1', host: false, waiting: false, canLeave: true });
  assert.equal(v.game, null);
  assert.ok(go(r, host, { type: 'kick', id: ids[1] }).ok);
  const socks = [{ ws: 'a', playerId: ids[1] }, { ws: 'b', playerId: ids[2] }, { ws: 'c', playerId: ids[1] }];
  assert.deepEqual(room.socketsToDrop(r, socks), ['a', 'c']);
});

// RULES.md: players can leave, or the Host can remove them, between rounds. The result screen is between rounds.
test('leaving: refused mid-round (and the phone is told so), allowed on the result screen, and gone from the next round', () => {
  const { r, ids, host } = started(6);
  assert.match(go(r, ids[3], { type: 'leave' }).error, /between rounds/);
  assert.equal(room.viewFor(r, { playerId: ids[3] }, new Set(ids), 0).me.canLeave, false);
  r.game.phase = 'result';
  assert.equal(room.viewFor(r, { playerId: ids[3] }, new Set(ids), 0).me.canLeave, true);
  assert.ok(go(r, ids[3], { type: 'leave' }).ok);
  assert.ok(go(r, host, { type: 'kick', id: ids[4] }).ok);
  assert.ok(go(r, host, { type: 'start' }, 2000).ok);
  assert.deepEqual(r.game.players.map((p) => p.id).sort(), [...ids.slice(0, 3), ids[5]].sort());
});

test('the offline cache holds every file the pages and manifest point at', async () => {
  const { readFileSync } = await import('node:fs');
  const read = (f) => readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8');
  const files = read('sw.js').match(/const (?:FILES|PRECACHE) = \[([^\]]*)\]/)[1];
  const refs = [...JSON.parse(read('manifest.webmanifest')).icons.map((i) => i.src),
    ...[...read('index.html').matchAll(/(?:href|src)="(\/[^"#?]+\.[a-z0-9]+)"/g)].map((m) => m[1]), '/404.html'];
  for (const f of refs) assert.ok(files.includes(`'${f.startsWith('/') ? f : `/${f}`}'`), `${f} is precached`);
});

test('first to 5: the target is a Host setting, and starting after a won game starts again from 0', () => {
  const { r, ids, host } = lobby(4);
  assert.equal(r.settings.target, 5, 'first to 5 by default');
  assert.match(go(r, ids[1], { type: 'settings', settings: { target: 3 } }).error, /Only the Host/);
  assert.ok(go(r, host, { type: 'settings', settings: { target: 3 } }).ok);
  assert.equal(r.settings.target, 3);
  go(r, host, { type: 'settings', settings: { target: 4 } });
  assert.equal(r.settings.target, 3, 'only the offered targets');
  assert.ok(go(r, host, { type: 'start' }, 1000).ok);
  assert.equal(r.game.settings.target, 3);
  const imp = r.game.imposter;
  allReady(r, ids);
  while (r.game.phase === 'draw') go(r, r.game.order[r.game.turn], { type: 'shape', shape: 'star', x: 500, y: 500, size: 'small' }, 1000);
  for (const id of ids) go(r, id, { type: 'vote', target: id === imp ? ids.find((x) => x !== imp) : imp }, 1000);
  go(r, imp, { type: 'guess', text: 'wrong answer' });
  for (const id of ids) assert.equal(r.scores[id], id === imp ? 0 : 3);
  assert.ok(go(r, host, { type: 'start' }, 5000).ok);
  for (const id of ids) assert.equal(r.scores[id], 0, 'a won game ends: the next start is a new game');
  assert.equal(r.game.phase, 'reveal');
});

test('a room made before the target score plays to 5', () => {
  const { r, host } = lobby(4);
  delete r.settings.target;
  assert.ok(go(r, host, { type: 'start' }, 1000).ok);
  assert.equal(r.settings.target, 5);
  assert.equal(r.game.settings.target, 5);
});

test('settings mid-game: the Host can change them during a round; the round keeps its own, the next one uses the new', () => {
  const { r, ids, host } = started(4);
  const before = r.game.settings;
  assert.ok(go(r, host, { type: 'settings', settings: { turns: 3, seconds: 45, target: 10 } }, 2000).ok, 'allowed while playing');
  assert.equal(r.game.settings.turns, before.turns, 'the round in progress keeps its turns');
  assert.equal(r.game.settings.seconds, before.seconds, 'and its time');
  assert.equal(r.settingsFrom, r.round + 1, 'the new settings start with the next round');
  assert.match(go(r, ids[1], { type: 'settings', settings: { turns: 1 } }, 2000).error, /Only the Host/);
  assert.ok(go(r, host, { type: 'lobby' }, 2000).ok);
  assert.ok(go(r, host, { type: 'start' }, 3000).ok);
  assert.equal(r.game.settings.turns, 3, 'the next round uses the new turns');
  assert.equal(r.game.settings.target, 10);
  assert.equal(r.settingsFrom, null);
});
