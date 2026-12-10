// Two Truths in a room: the lie and the votes stay secret until the answer shows, votes score themselves,
// and people can join, leave and drop out without the game getting stuck.
import assert from 'node:assert/strict';
import test from 'node:test';
import { room } from '../public/js/room.js';

const seq = (...values) => { let i = 0; return () => values[i++ % values.length]; };

function seated(n = 3) {
  const r = room.newRoom('ABCDEF', 'key');
  const ids = [];
  for (let i = 0; i < n; i++) {
    const out = room.reduce(r, {}, { type: 'join', name: `P${i}`, hostKey: i === 0 ? 'key' : undefined }, 0, seq(0.3));
    ids.push(out.data.playerId);
  }
  return { r, ids, all: new Set(ids) };
}

const say = (t, id, msg, now = 0) => room.reduce(t.r, { playerId: id, connected: t.all }, msg, now, seq(0.4, 0.6, 0.1, 0.9));
const look = (t, id, now = 0) => room.viewFor(t.r, { playerId: id }, t.all, now);

function started(n = 3, settings) {
  const t = seated(n);
  if (settings) assert.equal(say(t, t.ids[0], { type: 'settings', settings }).ok, true);
  assert.equal(say(t, t.ids[0], { type: 'start' }).ok, true);
  return t;
}

// Ready to vote, with the storyteller's statements told and the lie marked.
function told(t, lie = 1, statements = ['I have met a king', 'I can juggle', 'I have been to Peru']) {
  const teller = t.r.game.teller;
  assert.equal(say(t, teller, { type: 'tell', lie, statements }).ok, true);
  return teller;
}

test('settings: the Host picks the time and the rotations; others cannot', () => {
  const t = seated();
  assert.match(say(t, t.ids[1], { type: 'settings', settings: { seconds: 60 } }).error, /Only the Host/);
  assert.match(say(t, t.ids[0], { type: 'settings', settings: { seconds: 45 } }).error, /1 minute/);
  assert.match(say(t, t.ids[0], { type: 'settings', settings: { rotations: 3 } }).error, /once or twice/);
  assert.equal(say(t, t.ids[0], { type: 'settings', settings: { seconds: 60, rotations: 2 } }).ok, true);
  assert.equal(say(t, t.ids[0], { type: 'start' }).ok, true);
  assert.equal(look(t, t.ids[1]).game.total, 6);
  assert.equal(look(t, t.ids[1]).game.seconds, 60);
});

test('it needs three players, and the first storyteller is the first to join', () => {
  const t = seated(2);
  assert.match(say(t, t.ids[0], { type: 'start' }).error, /at least 3/);
  const u = started(3);
  assert.equal(u.r.game.teller, u.ids[0]);
  assert.equal(look(u, u.ids[2]).game.tellerName, 'P0');
  assert.ok(look(u, u.ids[2]).game.prompt.text);
});

test('only the storyteller skips the prompt or starts the timer, and must mark the lie', () => {
  const t = started();
  const before = t.r.game.prompt;
  assert.match(say(t, t.ids[1], { type: 'skip' }).error, /Only the storyteller/);
  assert.equal(say(t, t.ids[0], { type: 'skip' }).ok, true);
  assert.notEqual(t.r.game.prompt, before);
  assert.match(say(t, t.ids[1], { type: 'tell', lie: 0 }).error, /Only the storyteller/);
  assert.match(say(t, t.ids[0], { type: 'tell', lie: 5 }).error, /which statement/);
  assert.equal(say(t, t.ids[0], { type: 'tell', lie: 2 }, 1000).ok, true);
  assert.equal(t.r.game.deadline, 1000 + 90000);
  assert.deepEqual(t.r.game.statements, ['', '', '']);
});

test('the lie shows only on the storyteller’s phone until the answer', () => {
  const t = started();
  told(t, 1);
  assert.equal(look(t, t.ids[0]).game.lie, 1);
  for (const id of [t.ids[1], t.ids[2]]) {
    const v = look(t, id).game;
    assert.equal(v.lie, null);
    assert.equal(v.statements[0], 'I have met a king');
    assert.equal(JSON.stringify(v).includes('"lie":1'), false);
  }
});

test('voting opens at the end of the clock, or sooner when someone taps Ready to vote', () => {
  const t = started();
  told(t);
  assert.match(say(t, t.ids[1], { type: 'vote', pick: 0 }, 5000).error, /Voting opens/);
  assert.equal(look(t, t.ids[1], 5000).game.voting, false);
  assert.equal(look(t, t.ids[1], 90001).game.voting, true);
  assert.equal(say(t, t.ids[2], { type: 'ready' }, 6000).ok, true);
  assert.equal(say(t, t.ids[1], { type: 'vote', pick: 0 }, 6000).ok, true);
  assert.match(say(t, t.ids[0], { type: 'vote', pick: 0 }, 6000).error, /does not vote/);
});

test('each phone sees only its own vote and who has voted, then everything at the answer', () => {
  const t = started(4);
  told(t, 1);
  say(t, t.ids[1], { type: 'ready' });
  say(t, t.ids[1], { type: 'vote', pick: 1 });
  say(t, t.ids[2], { type: 'vote', pick: 0 });
  const v = look(t, t.ids[3]).game;
  assert.equal(v.myVote, null);
  assert.deepEqual(v.voted.sort(), [t.ids[1], t.ids[2]].sort());
  assert.equal(v.votes, null);
  assert.equal(look(t, t.ids[2]).game.myVote, 0);
  // The last vote shows the answer and scores it.
  say(t, t.ids[3], { type: 'vote', pick: 2 });
  const r = look(t, t.ids[3]).game;
  assert.equal(r.phase, 'reveal');
  assert.equal(r.lie, 1);
  assert.deepEqual(r.result.right, [t.ids[1]]);
  assert.deepEqual(r.result.gained, { [t.ids[0]]: 2, [t.ids[1]]: 1, [t.ids[2]]: 0, [t.ids[3]]: 0 });
});

test('a player may change their vote until the answer shows', () => {
  const t = started(4);
  told(t, 0);
  say(t, t.ids[1], { type: 'ready' });
  say(t, t.ids[1], { type: 'vote', pick: 2 });
  say(t, t.ids[1], { type: 'vote', pick: 0 });
  assert.equal(t.r.game.votes[t.ids[1]], 0);
});

test('the storyteller or the Host can show the answer without waiting for a missing vote', () => {
  const t = started(4);
  // Play round 1 through, so P1 tells and the Host (P0) guesses.
  told(t, 0);
  say(t, t.ids[1], { type: 'ready' });
  for (const id of t.ids.slice(1)) say(t, id, { type: 'vote', pick: 1 });
  say(t, t.ids[1], { type: 'next', round: 1 });
  assert.equal(t.r.game.teller, t.ids[1]);
  told(t, 2);
  assert.match(say(t, t.ids[1], { type: 'reveal' }).error, /Wait for the vote/);
  say(t, t.ids[2], { type: 'ready' });
  say(t, t.ids[2], { type: 'vote', pick: 2 });
  assert.match(say(t, t.ids[3], { type: 'reveal' }).error, /storyteller or the Host/);
  assert.equal(say(t, t.ids[0], { type: 'reveal' }).ok, true);
  assert.equal(t.r.game.phase, 'reveal');
  // Non-voters score nothing either way.
  assert.equal(t.r.game.result.gained[t.ids[1]], 0);
  assert.equal(t.r.game.result.gained[t.ids[2]], 1);
});

test('everyone tells once per rotation, then the game ends with standings and a winner line', () => {
  const t = started(3);
  const tellers = [];
  for (let round = 1; round <= 3; round++) {
    const teller = told(t, 0);
    tellers.push(teller);
    say(t, t.ids[0], { type: 'ready' });
    for (const id of t.ids) if (id !== teller) say(t, id, { type: 'vote', pick: 1 });
    assert.equal(t.r.game.phase, 'reveal');
    assert.equal(say(t, t.ids[2], { type: 'next', round }).ok, true);
    // A second tap on the same round does nothing.
    say(t, t.ids[1], { type: 'next', round });
  }
  assert.deepEqual(tellers, t.ids);
  const v = look(t, t.ids[1]);
  assert.equal(v.over, true);
  assert.equal(v.game.standings[0].score, 2);
  assert.match(v.game.winner, /tie for the win with 2 points/);
  assert.equal(say(t, t.ids[0], { type: 'start' }).ok, true);
  assert.equal(t.r.game.round, 1);
});

test('someone who joins during a vote votes from the next round, the vote doesn’t wait for them, and they get a turn to tell', () => {
  const t = started(3);
  told(t, 0);
  const out = room.reduce(t.r, {}, { type: 'join', name: 'Late' }, 0, seq(0.5));
  assert.equal(out.data.waiting, false);
  const late = out.data.playerId;
  t.all.add(late);
  say(t, t.ids[1], { type: 'ready' });
  assert.match(say(t, late, { type: 'vote', pick: 0 }).error, /next round/);
  assert.equal(look(t, late).game.total, 4);
  assert.equal(t.r.game.queue.at(-1), late);
  for (const id of t.ids.slice(1)) say(t, id, { type: 'vote', pick: 0 });
  assert.equal(t.r.game.phase, 'reveal', 'the answer shows once everyone who heard the questions has voted');
  assert.ok(!t.r.game.result.wrong.includes(late) && !t.r.game.result.right.includes(late));
  say(t, t.ids[0], { type: 'next', round: t.r.game.round });
  assert.ok(look(t, late).game.guessers.includes(late), 'a guesser from the next round');
});

test('if the storyteller leaves, the next storyteller starts; a vote waiting on a leaver shows the answer', () => {
  const u = started(4);
  told(u, 0);
  say(u, u.ids[1], { type: 'ready' });
  say(u, u.ids[1], { type: 'vote', pick: 0 });
  say(u, u.ids[2], { type: 'vote', pick: 1 });
  assert.equal(say(u, u.ids[0], { type: 'kick', id: u.ids[3] }).ok, true);
  assert.equal(u.r.game.phase, 'reveal');
  const w = started(3);
  assert.equal(say(w, w.ids[0], { type: 'leave' }).ok, true);
  w.all.delete(w.ids[0]);
  assert.equal(w.r.game.teller, w.ids[1]);
  assert.equal(w.r.game.phase, 'write');
  assert.equal(w.r.players.find((p) => p.host).id, w.ids[1]);
});

test('a game down to one player ends', () => {
  const t = started(3);
  say(t, t.ids[0], { type: 'kick', id: t.ids[1] });
  say(t, t.ids[0], { type: 'kick', id: t.ids[2] });
  assert.equal(t.r.game.phase, 'done');
});

test('the stored game is plain data, so the room server can keep it', () => {
  const t = started(3);
  told(t, 1);
  say(t, t.ids[1], { type: 'ready' });
  say(t, t.ids[1], { type: 'vote', pick: 1 });
  assert.deepEqual(JSON.parse(JSON.stringify(t.r)), t.r);
});

test('settings mid-game: the Host changes them in the same room; the game in progress keeps its clock, the next game uses them', () => {
  const t = started(3, { seconds: 120, rotations: 2 });
  const seats = t.r.players.map((p) => `${p.id}:${p.token}`);
  assert.match(say(t, t.ids[1], { type: 'settings', settings: { seconds: 60 } }).error, /Only the Host/);
  const out = say(t, t.ids[0], { type: 'settings', settings: { seconds: 60, rotations: 1 } });
  assert.equal(out.ok, true);
  assert.deepEqual(t.r.players.map((p) => `${p.id}:${p.token}`), seats, 'same seats, same room');
  assert.equal(t.r.game.seconds, 120, 'the game in progress keeps its time');
  assert.equal(t.r.game.queue.length + t.r.game.round, 6, 'and its rotations');
  for (const id of t.ids) assert.equal(look(t, id).lobby.settings.seconds, 60, 'every phone sees the new settings');
  assert.equal(look(t, t.ids[1]).lobby.settingsFrom, 2);
  assert.match(say(t, t.ids[0], { type: 'settings', settings: { seconds: 45 } }).error, /1 minute/, 'values are still checked');
  // the next game (after the last round) starts with them
  t.r.game = { ...t.r.game, phase: 'done' };
  t.r.phase = 'play';
  assert.equal(say(t, t.ids[0], { type: 'start' }).ok, true);
  assert.equal(t.r.game.seconds, 60);
  assert.equal(t.r.game.queue.length + t.r.game.round, 3);
});
