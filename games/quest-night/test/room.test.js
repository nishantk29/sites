import test from 'node:test';
import assert from 'node:assert/strict';
import { newRoom, reduce, viewForPlayer } from '../public/js/room.js';
import { ROLES, QUEST_SIZES, MAX_PLAYERS } from '../public/js/rules.js';

const seeded = (seed) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };

function table(n, settings = { merlin: true }, seed = 1) {
  const rng = seeded(seed);
  const room = newRoom('ABCDEF', 'hk');
  const ids = [];
  for (let i = 0; i < n; i++) {
    const r = reduce(room, { anon: true }, { type: 'join', name: `P${i}`, hostKey: i === 0 ? 'hk' : undefined }, rng);
    assert.ok(r.ok, r.error);
    ids.push(r.data.playerId);
  }
  const host = { playerId: ids[0] };
  assert.ok(reduce(room, host, { type: 'settings', settings }).ok);
  assert.ok(reduce(room, host, { type: 'start' }, rng).ok);
  for (const id of ids) reduce(room, { playerId: id }, { type: 'ready' });
  assert.equal(room.phase, 'propose');
  return { room, ids, rng, host };
}
const act = (room, id, msg) => reduce(room, { playerId: id }, msg);
const must = (r) => { assert.ok(r.ok, r.error); return r; };
const leader = (room) => viewForPlayer(room, room.players[0].id).game.leader;
const side = (room, id) => ROLES[room.game.roles[id]].side;

function proposeAndVote(room, ids, team, approve) {
  must(act(room, leader(room), { type: 'propose', team }));
  for (const id of ids) must(act(room, id, { type: 'vote', approve: approve(id) }));
}

test('first player with the host key becomes host; others cannot', () => {
  const room = newRoom('ABCDEF', 'hk');
  const a = reduce(room, {}, { type: 'join', name: 'A', hostKey: 'hk' }).data.playerId;
  const b = reduce(room, {}, { type: 'join', name: 'B', hostKey: 'hk' }).data.playerId;
  assert.equal(room.players.find((p) => p.id === a).host, true);
  assert.equal(room.players.find((p) => p.id === b).host, false);
  assert.ok(reduce(room, { playerId: b }, { type: 'start' }).error);
  assert.ok(reduce(room, {}, { type: 'join', name: 'a' }).error, 'duplicate names refused');
});

test('cannot start under 5, roles dealt for every table size', () => {
  for (let n = 4; n <= 10; n++) {
    const room = newRoom('ABCDEF', 'hk');
    const ids = [];
    for (let i = 0; i < n; i++) ids.push(reduce(room, {}, { type: 'join', name: `P${i}`, hostKey: i ? undefined : 'hk' }).data.playerId);
    const r = reduce(room, { playerId: ids[0] }, { type: 'start' }, seeded(n));
    if (n < 5) { assert.ok(r.error); continue; }
    assert.ok(r.ok);
    assert.equal(Object.keys(room.game.roles).length, n);
    assert.deepEqual(room.game.sizes, QUEST_SIZES[n]);
  }
});

test('leader must pick exactly the quest size', () => {
  const { room, ids } = table(5);
  const L = leader(room);
  assert.ok(act(room, L, { type: 'propose', team: ids.slice(0, 3) }).error);
  const other = ids.find((x) => x !== L);
  assert.ok(act(room, other, { type: 'propose', team: ids.slice(0, 2) }).error, 'only the leader');
  must(act(room, L, { type: 'pick', id: ids[0] }));
  must(act(room, L, { type: 'pick', id: ids[1] }));
  assert.ok(act(room, L, { type: 'pick', id: ids[2] }).error, 'over size');
  must(act(room, L, { type: 'propose' }));
  assert.equal(room.phase, 'vote');
});

test('rejected proposal passes leadership on; five rejects hand Evil the game', () => {
  const { room, ids } = table(5);
  room.rulesVersion = 2; // the older rule, which rooms made under it keep
  for (let k = 1; k <= 5; k++) {
    const before = leader(room);
    proposeAndVote(room, ids, ids.slice(0, 2), () => false);
    if (k < 5) { assert.equal(room.phase, 'propose'); assert.notEqual(leader(room), before); assert.equal(room.game.rejects, k); }
  }
  assert.equal(room.phase, 'over');
  assert.equal(room.game.winner, 'evil');
  assert.equal(room.game.reason, 'rejects');
});

test('eight days: every rejected party costs one, a quest does not give them back, the eighth is Evil’s', () => {
  const { room, ids } = table(5);
  const view = () => viewForPlayer(room, ids[0]).game;
  assert.deepEqual([view().days, view().rejects, view().maxRejects], [true, 0, 8]);
  for (let k = 0; k < 6; k++) proposeAndVote(room, ids, ids.slice(0, 2), () => false);
  assert.equal(room.phase, 'propose', 'six in a row no longer ends it');
  proposeAndVote(room, ids, ids.slice(0, 2), () => true);
  for (const id of room.game.team) must(act(room, id, { type: 'play', card: 'success' }));
  assert.equal(view().rejects, 6, 'days never come back');
  proposeAndVote(room, ids, ids.slice(0, view().sizes[1]), () => false);
  assert.equal(room.phase, 'propose');
  proposeAndVote(room, ids, ids.slice(0, view().sizes[1]), () => false);
  assert.equal(room.phase, 'over');
  assert.deepEqual([room.game.winner, room.game.reason], ['evil', 'rejects']);
});

test('a tie rejects; votes are hidden until everyone votes', () => {
  const { room, ids } = table(6);
  must(act(room, leader(room), { type: 'propose', team: ids.slice(0, 2) }));
  must(act(room, ids[0], { type: 'vote', approve: true }));
  assert.ok(act(room, ids[0], { type: 'vote', approve: false }).error, 'no double vote');
  const v = viewForPlayer(room, ids[1]);
  assert.deepEqual(v.game.voted, [ids[0]]);
  assert.equal(JSON.stringify(v).includes('"approve":true'), false);
  for (const id of ids.slice(1)) must(act(room, id, { type: 'vote', approve: ids.indexOf(id) < 3 }));
  assert.equal(room.game.lastVote.passed, false);
  assert.equal(room.game.lastVote.approve.length, 3);
});

test('good cannot sabotage; one sabotage fails a normal quest', () => {
  const { room, ids } = table(5);
  const good = ids.filter((id) => side(room, id) === 'good');
  const evil = ids.filter((id) => side(room, id) === 'evil');
  proposeAndVote(room, ids, [good[0], evil[0]], () => true);
  assert.equal(room.phase, 'quest');
  assert.ok(act(room, good[1], { type: 'play', sabotage: false }).error, 'not on the team');
  // A Loyal Sabotage is accepted silently and counts as Success (no error toast to give them away).
  must(act(room, good[0], { type: 'play', sabotage: true }));
  assert.equal(room.game.cards[good[0]], false);
  must(act(room, evil[0], { type: 'play', sabotage: true }));
  assert.deepEqual(room.game.results, ['fail']);
  assert.equal(room.game.lastQuest.fails, 1);
  assert.equal(room.game.rejects, 0);
});

test('quest 4 at 7 players survives one sabotage', () => {
  const { room, ids } = table(7);
  const good = ids.filter((id) => side(room, id) === 'good');
  const evil = ids.filter((id) => side(room, id) === 'evil');
  const runQuest = (team, sab) => { proposeAndVote(room, ids, team, () => true); for (const id of team) must(act(room, id, { type: 'play', sabotage: sab.includes(id) })); };
  runQuest(good.slice(0, 2), []);
  runQuest([...good.slice(0, 2), evil[0]], [evil[0]]);
  runQuest(good.slice(0, 3), []); // quest sizes at 7: 2,3,3,4,4
  assert.deepEqual(room.game.results, ['success', 'fail', 'success']);
  runQuest([...good.slice(0, 3), evil[0]], [evil[0]]);
  assert.equal(room.game.results[3], 'success', 'one sabotage is not enough on quest 4');
  assert.equal(room.phase, 'assassin');
});

test('assassin: naming the Watcher wins for Evil, missing wins for the Companions', () => {
  for (const hit of [true, false]) {
    const { room, ids } = table(5, { merlin: true }, hit ? 3 : 4);
    const good = ids.filter((id) => side(room, id) === 'good');
    const sizes = room.game.sizes;
    for (let q = 0; q < 3; q++) {
      const team = good.slice(0, sizes[q]);
      proposeAndVote(room, ids, team, () => true);
      for (const id of team) must(act(room, id, { type: 'play', sabotage: false }));
    }
    assert.equal(room.phase, 'assassin');
    const assassin = ids.find((id) => room.game.roles[id] === 'assassin');
    const merlin = ids.find((id) => room.game.roles[id] === 'merlin');
    const servant = ids.find((id) => room.game.roles[id] === 'servant');
    assert.ok(act(room, servant, { type: 'strike', id: merlin }).error, 'only the assassin strikes');
    must(act(room, assassin, { type: 'strike', id: hit ? merlin : servant }));
    assert.equal(room.game.winner, hit ? 'evil' : 'good');
    assert.equal(viewForPlayer(room, ids[0]).game.roles[merlin].id, 'merlin', 'roles revealed at the end');
  }
});

test('without the Watcher, three successes end the game for the Companions', () => {
  const { room, ids } = table(5, { merlin: false });
  const good = ids.filter((id) => side(room, id) === 'good');
  for (let q = 0; q < 3; q++) {
    const team = good.slice(0, room.game.sizes[q]);
    proposeAndVote(room, ids, team, () => true);
    for (const id of team) must(act(room, id, { type: 'play', sabotage: false }));
  }
  assert.equal(room.phase, 'over');
  assert.equal(room.game.winner, 'good');
});

test('three failed quests win for Evil', () => {
  const { room, ids } = table(5);
  const evil = ids.filter((id) => side(room, id) === 'evil');
  const good = ids.filter((id) => side(room, id) === 'good');
  for (let q = 0; q < 3; q++) {
    const team = [evil[0], ...good].slice(0, room.game.sizes[q]);
    proposeAndVote(room, ids, team, () => true);
    for (const id of team) must(act(room, id, { type: 'play', sabotage: id === evil[0] }));
  }
  assert.equal(room.game.winner, 'evil');
  assert.equal(room.game.reason, 'quests');
});

test('secrecy: a player view holds only their own role and their own knowledge', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const { room, ids } = table(10, { merlin: true, percival: true, morgana: true, mordred: true }, seed);
    for (const id of ids) {
      const v = viewForPlayer(room, id);
      const s = JSON.stringify(v);
      assert.equal(v.me.role.id, room.game.roles[id]);
      assert.equal(v.game.roles, undefined);
      assert.equal(s.includes('token'), false);
      assert.equal(s.includes('hk'), false, 'host key never sent');
      // no other player's role name anywhere
      for (const other of ids) if (other !== id && room.game.roles[other] !== room.game.roles[id]) {
        assert.equal(s.includes(`"${room.game.roles[other]}"`) && !v.game.roleSet.includes(room.game.roles[other]), false);
      }
      for (const k of v.me.sees) assert.ok(['evil', 'merlin?'].includes(k.tag));
    }
  }
});

test('secrecy: quest cards never leave the room', () => {
  const { room, ids } = table(5);
  proposeAndVote(room, ids, ids.slice(0, 2), () => true);
  must(act(room, ids[0], { type: 'play', sabotage: false }));
  const v = viewForPlayer(room, ids[2]);
  assert.deepEqual(v.game.played, [ids[0]]);
  assert.equal(/"cards":\{/.test(JSON.stringify(v)), false);
});

test('play again keeps the table and returns to the lobby', () => {
  const { room, ids, host } = table(5);
  for (let k = 0; k < 8; k++) proposeAndVote(room, ids, ids.slice(0, 2), () => false);
  must(reduce(room, host, { type: 'again' }));
  assert.equal(room.phase, 'lobby');
  assert.equal(room.players.length, 5);
});

test('close: only the host can close the room, and it flags the room for the Worker to wipe', () => {
  const { room, ids, host } = table(5);
  assert.equal(act(room, ids[1], { type: 'close' }).error, 'Only the host can do that.');
  assert.ok(!room.closed);
  must(reduce(room, host, { type: 'close' }));
  assert.equal(room.closed, true);
});

test('pick with on: a duplicate tap leaves the player picked; off removes; the old toggle still works without on', () => {
  const { room, ids } = table(5);
  const L = leader(room); const p = ids.find((x) => x !== L);
  must(act(room, L, { type: 'pick', id: p, on: true }));
  must(act(room, L, { type: 'pick', id: p, on: true }));
  assert.deepEqual(room.game.team, [p], 'a second on:true does not undo the first');
  must(act(room, L, { type: 'pick', id: p, on: false }));
  must(act(room, L, { type: 'pick', id: p, on: false }));
  assert.deepEqual(room.game.team, [], 'off twice is still off');
  must(act(room, L, { type: 'pick', id: p }));
  assert.deepEqual(room.game.team, [p], 'no on: picks');
  must(act(room, L, { type: 'pick', id: p }));
  assert.deepEqual(room.game.team, [], 'no on: toggles back off');
});

test('pick with on:true still respects the quest size', () => {
  const { room, ids } = table(5);
  const L = leader(room); const size = room.game.sizes[room.game.quest];
  for (const p of ids.slice(0, size)) must(act(room, L, { type: 'pick', id: p, on: true }));
  assert.ok(act(room, L, { type: 'pick', id: ids.at(-1), on: true }).error, 'a full party refuses another on:true');
  assert.equal(room.game.team.length, size);
});

test('play again: the table never seats more than MAX_PLAYERS; the rest keep watching', () => {
  // Found by the 2026-12-03 audit: every watcher became a seat, so the next Start failed on the player cap.
  const room = newRoom('ABCDEF', 'hk');
  const ids = Array.from({ length: 5 }, (_, i) => reduce(room, {}, { type: 'join', name: 'P' + i, hostKey: i ? undefined : 'hk' }).data.playerId);
  assert.ok(reduce(room, { playerId: ids[0] }, { type: 'start' }).ok);
  for (let i = 0; i < 9; i++) reduce(room, {}, { type: 'join', name: 'Late' + i });
  room.phase = 'over';
  assert.ok(reduce(room, { playerId: ids[0] }, { type: 'again' }).ok);
  assert.equal(room.players.filter((p) => !p.watch).length, MAX_PLAYERS);
  assert.equal(room.players.filter((p) => p.watch).length, room.players.length - MAX_PLAYERS);
});
