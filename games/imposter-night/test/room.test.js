// The room reducer and what each socket may see. The Durable Object only wraps this, so the secrecy tests live here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newRoom, reduce, viewFor, broadcastPlan, socketsToDrop, MAX_PLAYERS } from '../public/js/room.js';

const rng = () => 0.37;
const line = [[100, 100], [300, 300], [500, 400]];
function lobby(n = 5) {
  const room = newRoom('ABCDEF', 'hostkey');
  const ids = [];
  const host = reduce(room, {}, { type: 'join', name: 'Host', hostKey: 'hostkey' }, 0, rng);
  ids.push(host.data.playerId);
  for (let i = 1; i < n; i++) ids.push(reduce(room, {}, { type: 'join', name: `P${i}` }, 0, rng).data.playerId);
  return { room, ids, host: ids[0] };
}
const go = (room, who, msg, now = 0) => reduce(room, { playerId: who }, msg, now, rng);
function started(n = 5) {
  const t = lobby(n);
  assert.ok(go(t.room, t.host, { type: 'start' }, 1000).ok);
  return t;
}

test('joining: names are cleaned and unique, the room fills at 10, and a wrong host key is refused', () => {
  const room = newRoom('ABCDEF', 'k');
  assert.match(reduce(room, {}, { type: 'join', name: '   ' }).error, /name/);
  assert.match(reduce(room, {}, { type: 'join', name: 'X', hostKey: 'bad' }).error, /does not match/);
  const a = reduce(room, {}, { type: 'join', name: '  Sam   Lee  ', hostKey: 'k' });
  assert.equal(room.players[0].name, 'Sam Lee'); assert.equal(a.data.host, true);
  assert.match(reduce(room, {}, { type: 'join', name: 'sam lee' }).error, /already has that name/);
  for (let i = 1; i < MAX_PLAYERS; i++) assert.ok(reduce(room, {}, { type: 'join', name: `p${i}` }).ok);
  assert.match(reduce(room, {}, { type: 'join', name: 'late' }).error, /full/);
});

test('the Host rejoining with the key gets a fresh token instead of a second seat', () => {
  const { room } = lobby(4);
  const before = room.players[0].token;
  const again = reduce(room, {}, { type: 'join', name: 'Host', hostKey: 'hostkey' }, 0, () => 0.9);
  assert.equal(room.players.length, 4); assert.notEqual(again.data.token, before);
});

test('only the Host can change settings, kick or start; the game needs 4 players', () => {
  const { room, ids } = lobby(3);
  assert.match(go(room, ids[1], { type: 'settings', turns: 3 }).error, /Only the Host/);
  assert.match(go(room, ids[1], { type: 'start' }).error, /Only the Host/);
  assert.match(go(room, ids[0], { type: 'start' }).error, /at least 4/);
  assert.ok(go(room, ids[0], { type: 'settings', turns: 3, seconds: 30, category: 'Food' }).ok);
  assert.deepEqual(room.settings, { turns: 3, seconds: 30, category: 'Food' });
  go(room, ids[0], { type: 'settings', turns: 99, seconds: 1, category: null });
  assert.deepEqual(room.settings, { turns: 3, seconds: 30, category: null });
  assert.ok(go(room, ids[0], { type: 'kick', id: ids[2] }).ok);
  assert.equal(room.players.length, 2);
  assert.match(go(room, ids[0], { type: 'kick', id: ids[0] }).error, /No such player/);
});

test('starting deals the game and locks the lobby', () => {
  const { room, ids, host } = started(5);
  assert.equal(room.phase, 'play'); assert.equal(room.game.phase, 'reveal');
  assert.match(go(room, host, { type: 'start' }).error, /already started/);
  assert.match(go(room, host, { type: 'settings', turns: 1 }).error, /already started/);
  assert.match(reduce(room, {}, { type: 'join', name: 'Late' }).error, /already started/);
  assert.match(go(room, ids[1], { type: 'kick', id: ids[2] }).error, /Only the Host/);
  assert.match(go(room, host, { type: 'kick', id: ids[2] }).error, /before the game/);
});

test('secrecy: no socket that is not crew ever gets the word before the result, and the imposter is never named early', () => {
  const { room, ids } = started(6);
  const word = room.game.word, imp = room.game.imposter;
  const sockets = [...ids.map((id) => ({ ws: id, playerId: id })), { ws: 'anon', playerId: undefined }];
  const connected = new Set(ids);
  const check = () => {
    const plan = broadcastPlan(room, sockets, connected, 5);
    assert.equal(plan.length, ids.length, 'a socket that has not joined gets nothing');
    for (const { ws, msgs } of plan) {
      const json = JSON.stringify(msgs);
      if (room.game.phase === 'result') continue;
      if (ws === imp) assert.ok(!json.includes(`"${word}"`) && !json.includes('"word"'), `imposter socket leaks the word in ${room.game.phase}`);
      else assert.ok(json.includes(`"word":"${word}"`));
      assert.ok(!json.includes('"imposter":'), 'the imposter is not named');
    }
  };
  check();
  for (const id of ids) assert.ok(go(room, id, { type: 'ready' }, 1000).ok);
  check();
  while (room.game.phase === 'draw') { const cur = room.game.order[room.game.turn]; assert.ok(go(room, cur, { type: 'stroke', points: line }, 1000).ok); check(); }
  for (const id of ids) assert.ok(go(room, id, { type: 'vote', target: ids.find((x) => x !== id && x !== imp) }, 1000).ok);
  check();
  assert.equal(room.game.phase, 'result');
  for (const { msgs } of broadcastPlan(room, sockets, connected, 5)) assert.equal(msgs[0].game.word, word);
});

test('a player cannot act as someone else: the acting seat comes from the socket, not the message', () => {
  const { room, ids } = started(4);
  for (const id of ids) go(room, id, { type: 'ready' }, 1000);
  const cur = room.game.order[0], other = ids.find((x) => x !== cur);
  assert.match(go(room, other, { type: 'stroke', by: cur, points: line }, 1000).error, /not your turn/);
  assert.ok(go(room, cur, { type: 'stroke', by: other, points: line }, 1000).ok);
  assert.equal(room.game.marks[0].by, cur);
});

test('a full online round: scores add up in the room, and the Host starts another round', () => {
  const { room, ids, host } = started(4);
  const imp = room.game.imposter, word = room.game.word;
  for (const id of ids) go(room, id, { type: 'ready' }, 1000);
  while (room.game.phase === 'draw') go(room, room.game.order[room.game.turn], { type: 'shape', shape: 'star', x: 500, y: 500, size: 'small' }, 1000);
  for (const id of ids) go(room, id, { type: 'vote', target: id === imp ? ids.find((x) => x !== imp) : imp }, 1000);
  assert.equal(room.game.phase, 'guess');
  assert.match(go(room, ids.find((x) => x !== imp), { type: 'guess', text: word }).error, /Only the imposter/);
  assert.ok(go(room, imp, { type: 'guess', text: 'wrong answer' }).ok);
  assert.equal(room.game.result.winner, 'crew');
  for (const id of ids) assert.equal(room.scores[id], id === imp ? 0 : 3);
  const v = viewFor(room, { playerId: host }, new Set(ids), 7);
  assert.equal(v.now, 7); assert.equal(v.lobby.players.find((p) => p.id === imp).score, 0);
  assert.match(go(room, ids.find((x) => x !== host), { type: 'again' }).error, /Only the Host/);
  assert.ok(go(room, host, { type: 'again' }).ok);
  assert.equal(room.phase, 'lobby'); assert.equal(room.game, null);
  assert.ok(go(room, host, { type: 'start' }, 5000).ok);
  assert.notEqual(room.game.turn, undefined);
  for (const id of ids) assert.equal(room.scores[id], id === imp ? 0 : 3, 'scores carry over');
});

test('again is only for a finished round, and force is only for the Host', () => {
  const { room, ids, host } = started(4);
  assert.match(go(room, host, { type: 'again' }).error, /not over/);
  assert.match(go(room, ids[1], { type: 'force' }).error, /Only the Host/);
  assert.ok(go(room, host, { type: 'force' }, 1000).ok);
  assert.equal(room.game.phase, 'draw');
});

test('a timeout moves a stalled turn along for any player once time is up', () => {
  const { room, ids } = started(4);
  for (const id of ids) go(room, id, { type: 'ready' }, 1000); // deadline 21000
  const spectator = ids.find((x) => x !== room.game.order[0]);
  assert.match(go(room, spectator, { type: 'timeout' }, 20000).error, /still time/);
  assert.ok(go(room, spectator, { type: 'timeout' }, 21000).ok);
  assert.equal(room.game.marks[0].kind, 'skip'); assert.equal(room.game.turn, 1);
});

test('unknown players and unstarted games are refused', () => {
  const { room, ids } = lobby(4);
  assert.match(reduce(room, { playerId: 'zzz' }, { type: 'ready' }).error, /Join the room first/);
  assert.match(go(room, ids[1], { type: 'ready' }).error, /not started/);
});

test('the views mark who is connected, and a removed seat drops only its own sockets', () => {
  const { room, ids } = lobby(4);
  const v = viewFor(room, { playerId: ids[1] }, new Set([ids[0]]));
  assert.deepEqual(v.lobby.players.map((p) => p.connected), [true, false, false, false]);
  assert.deepEqual(v.me, { id: ids[1], name: 'P1', host: false });
  assert.equal(v.game, null);
  const socks = [{ ws: 'a', playerId: ids[1] }, { ws: 'b', playerId: ids[2] }, { ws: 'c', playerId: ids[1] }];
  assert.deepEqual(socketsToDrop(socks, ids[1], 'c'), ['a']);
});
