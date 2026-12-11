// Last Letter rooms: typed words, the server's clock, automatic Already said, challenges, passing, joining and
// leaving. Runs the room rules in Node, with no network.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { act, leaveGame, letters, room, settings, startGame, viewGame, ROOM_DEFAULT_TIMER } from '../public/js/room.js';
import { CATEGORIES, LIVES } from '../public/js/engine.js';

const P = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: ['Ana', 'Ben', 'Cal', 'Dee'][i] }));
const rng = () => 0; // starting letter A
function game(n = 3, s = { category: 'Animals', timer: 15 }, now = 1000) {
  return startGame({ players: P(n), settings: s, rng, now }).state;
}
const play = (state, by, word, now = 2000) => act(state, { type: 'word', by, word, seq: state.seq }, { now });

test('settings: a category from the list and 10, 15, 20 or 30 seconds', () => {
  const d = { category: CATEGORIES[0], timer: ROOM_DEFAULT_TIMER };
  assert.deepEqual(settings(d, { category: 'Food', timer: 30 }), { category: 'Food', timer: 30 });
  assert.match(settings(d, { timer: 5 }).error, /10, 15, 20 or 30/);
  assert.match(settings(d, { category: 'Cars' }).error, /category/);
});

test('start: three lives each, a starting letter, the first player has the clock', () => {
  const s = game();
  assert.equal(s.letter, 'A');
  assert.equal(s.players.every((p) => p.lives === LIVES), true);
  assert.equal(s.turn, 0);
  assert.equal(s.deadline, 1000 + 15000);
  assert.match(startGame({ players: P(1), settings: {}, rng, now: 0 }).error, /at least 2/);
});

test('a word must be yours to play, start with the letter, and not have been said', () => {
  let s = game();
  assert.match(play(s, 'p1', 'Ant').error, /your turn/);
  assert.match(play(s, 'p0', 'Bear').error, /start with A/);
  assert.match(play(s, 'p0', 'a').error, /Type a word/);
  s = play(s, 'p0', '  Aardvark ').state;
  assert.equal(s.letter, 'K');
  assert.equal(s.turn, 1);
  assert.deepEqual(s.words, [{ name: 'Ana', word: 'Aardvark' }]);
  s = play(s, 'p1', 'Koala').state;
  s = play(s, 'p2', 'Antelope').state;
  s = play(s, 'p0', 'Elk').state;
  assert.match(play(s, 'p1', 'koala!').error, /already said/);
  assert.equal(play(s, 'p1', 'Kingfisher').state.letter, 'R');
});

test('accents and spaces: the first and last letters are the letters, not the marks', () => {
  assert.equal(letters('Éland'), 'ELAND');
  let s = game(2, { category: 'Places', timer: 15 });
  s = play(s, 'p0', 'Ålesund').state; // Å counts as A
  assert.equal(s.letter, 'D');
  s = play(s, 'p1', 'Des Moines').state;
  assert.equal(s.letter, 'S');
});

test('a word is refused once the clock has run out, and Time\'s up only counts after the deadline', () => {
  const s = game();
  assert.match(act(s, { type: 'word', by: 'p0', word: 'Ant', seq: s.seq }, { now: s.deadline + 1500 }).error, /Time is up/);
  assert.ok(act(s, { type: 'word', by: 'p0', word: 'Ant', seq: s.seq }, { now: s.deadline + 500 }).state, 'a word just after zero still counts');
  assert.match(act(s, { type: 'timeout', by: 'p1', seq: s.seq }, { now: s.deadline - 1 }).error, /still time/);
  // Another phone's Time's up inside the slack is refused, so a word sent at zero still lands.
  assert.match(act(s, { type: 'timeout', by: 'p1', seq: s.seq }, { now: s.deadline + 100 }).error, /still time/);
  const t = act(s, { type: 'timeout', by: 'p1', seq: s.seq }, { now: s.deadline + 1000 }).state;
  assert.equal(t.players[0].lives, 2);
  assert.equal(t.turn, 1);
  assert.equal(t.letter, 'A', 'the letter stays after a lost life');
  assert.equal(t.deadline, s.deadline + 1000 + 15000);
  // a second phone's report for the same turn does nothing
  assert.deepEqual(act(t, { type: 'timeout', by: 'p2', seq: s.seq }, { now: s.deadline + 1010 }).state, t);
});

test('passing costs a life and moves the turn on', () => {
  const s = game();
  assert.match(act(s, { type: 'pass', by: 'p1', seq: s.seq }, { now: 2000 }).error, /your turn/);
  const t = act(s, { type: 'pass', by: 'p0', seq: s.seq }, { now: 2000 }).state;
  assert.equal(t.players[0].lives, 2);
  assert.equal(t.turn, 1);
  assert.equal(t.last.type, 'passed');
});

test('a challenge takes the word back: its player loses a life and the next player gets the old letter', () => {
  let s = play(game(), 'p0', 'Axolotl').state;
  assert.equal(s.letter, 'L');
  const key = s.lastWord.key;
  assert.match(act(s, { type: 'challenge', by: 'p0', word: key }, { now: 3000 }).error, /own word/);
  const v = viewGame(s, 'p2');
  assert.equal(v.challenge.word, 'Axolotl');
  assert.equal(viewGame(s, 'p0').challenge, null, 'you cannot challenge your own word');
  s = act(s, { type: 'challenge', by: 'p2', word: key }, { now: 3000 }).state;
  assert.equal(s.players[0].lives, 2);
  assert.equal(s.letter, 'A');
  assert.equal(s.turn, 1);
  assert.deepEqual(s.words, []);
  assert.equal(s.last.type, 'challenged');
  assert.equal(s.deadline, 3000 + 15000);
  assert.ok(play(s, 'p1', 'Axolotl').state, 'the word was never said, so it can be said again');
  assert.match(act(s, { type: 'challenge', by: 'p2', word: key }, { now: 3000 }).error, /no longer/);
});

test('a challenge is only open until the next turn ends', () => {
  let s = play(game(), 'p0', 'Ant').state;
  const key = s.lastWord.key;
  s = play(s, 'p1', 'Tiger').state;
  assert.match(act(s, { type: 'challenge', by: 'p2', word: key }, { now: 3000 }).error, /no longer/);
  s = act(s, { type: 'pass', by: 'p2', seq: s.seq }, { now: 3000 }).state;
  assert.equal(viewGame(s, 'p0').challenge, null);
});

test('a player who is out sees the game but cannot challenge', () => {
  let s = play(game(), 'p0', 'Ant').state;
  const key = s.lastWord.key;
  s = { ...s, players: s.players.map((p) => (p.id === 'p2' ? { ...p, lives: 0 } : p)) };
  assert.equal(viewGame(s, 'p2').challenge, null, 'no challenge offered to an out player');
  assert.equal(viewGame(s, 'p2').turnName, 'Ben', 'they still see whose turn it is');
  assert.match(act(s, { type: 'challenge', by: 'p2', word: key }, { now: 3000 }).error, /You are out, so you cannot challenge\./);
  assert.ok(viewGame(s, 'p1').challenge, 'a player with lives can still challenge');
  assert.equal(act(s, { type: 'challenge', by: 'p1', word: key }, { now: 3000 }).state.players[0].lives, 2);
});

test('through the room: an out player gets the refusal, not a challenge', () => {
  const r = room.newRoom('ABCDEF', 'key');
  const ids = ['Ana', 'Ben', 'Cal'].map((name, i) => room.reduce(r, {}, { type: 'join', name, hostKey: i ? undefined : 'key' }, 0, rng).data.playerId);
  const all = new Set(ids);
  const say = (id, msg, now = 1000) => room.reduce(r, { playerId: id, connected: all }, msg, now, rng);
  assert.equal(say(ids[0], { type: 'start' }).ok, true);
  r.game.players[2].lives = 0; // Cal is out
  assert.equal(say(ids[0], { type: 'word', word: 'Ant', seq: r.game.seq }).ok, true);
  const key = r.game.lastWord.key;
  assert.equal(room.viewFor(r, { playerId: ids[2] }, all, 1000).game.challenge, null);
  assert.match(say(ids[2], { type: 'challenge', word: key }).error, /You are out, so you cannot challenge\./);
});

test('through the room: the Host changes settings mid-game; the game keeps its clock and the next game uses them', () => {
  const r = room.newRoom('ABCDEF', 'key');
  const ids = ['Ana', 'Ben'].map((name, i) => room.reduce(r, {}, { type: 'join', name, hostKey: i ? undefined : 'key' }, 0, rng).data.playerId);
  const all = new Set(ids);
  const say = (id, msg, now = 1000) => room.reduce(r, { playerId: id, connected: all }, msg, now, rng);
  assert.equal(say(ids[0], { type: 'start' }).ok, true);
  assert.match(say(ids[1], { type: 'settings', settings: { timer: 30 } }).error, /Only the Host/);
  assert.equal(say(ids[0], { type: 'settings', settings: { timer: 30, category: 'Food' } }).ok, true);
  assert.equal(r.game.timer, ROOM_DEFAULT_TIMER, 'the game in progress keeps its turn length');
  assert.equal(r.game.category, CATEGORIES[0]);
  assert.equal(r.settings.timer, 30);
  assert.equal(room.viewFor(r, { playerId: ids[1] }, all, 1000).lobby.settingsMidGame, true);
  while (r.game.status === 'playing') assert.equal(say(ids[r.game.turn], { type: 'pass', seq: r.game.seq }).ok, true);
  assert.equal(say(ids[0], { type: 'start' }).ok, true);
  assert.equal(r.game.timer, 30);
  assert.equal(r.game.category, 'Food');
});

test('the last player with lives wins', () => {
  let s = game(2);
  for (const tail of ['bc', 'de']) {
    s = act(s, { type: 'pass', by: 'p0', seq: s.seq }, { now: 2000 }).state;
    s = play(s, 'p1', s.letter + tail).state;
  }
  assert.equal(s.players[0].lives, 1);
  s = act(s, { type: 'pass', by: 'p0', seq: s.seq }, { now: 2000 }).state;
  assert.equal(s.status, 'over');
  assert.equal(viewGame(s, 'p0').winner, 'Ben');
  assert.match(act(s, { type: 'pass', by: 'p1', seq: s.seq }, { now: 2000 }).error, /over/);
});

test('three players: an out player is skipped in the turn order', () => {
  let s = game(3);
  for (let i = 0; i < 3; i++) {
    s = act(s, { type: 'pass', by: 'p0', seq: s.seq }, { now: 2000 }).state; // Ana passes
    if (s.players[0].lives === 0) break;
    s = act(s, { type: 'pass', by: 'p1', seq: s.seq }, { now: 2000 }).state;
    s = act(s, { type: 'pass', by: 'p2', seq: s.seq }, { now: 2000 }).state;
  }
  assert.equal(s.players[0].lives, 0);
  assert.equal(s.turn, 1);
  s = act(s, { type: 'pass', by: 'p1', seq: s.seq }, { now: 2000 }).state;
  assert.equal(s.status, 'over');
  assert.equal(viewGame(s, null).winner, 'Cal');
});

test('leaving: the turn passes on, the leaver\'s word cannot be challenged, one player left wins', () => {
  let s = play(game(3), 'p0', 'Ant').state; // Ben's turn
  s = leaveGame(s, 'p0', 5000).state;
  assert.equal(s.lastWord, null);
  assert.equal(s.players.length, 2);
  assert.equal(s.players[s.turn].id, 'p1', 'still Ben\'s turn');
  s = leaveGame(s, 'p1', 6000).state;
  assert.equal(s.status, 'over');
  assert.equal(viewGame(s, 'p2').winner, 'Cal');

  let t = game(3); // Ana's turn
  t = leaveGame(t, 'p0', 7000).state;
  assert.equal(t.players[t.turn].id, 'p1');
  assert.equal(t.deadline, 7000 + 15000, 'a fresh clock for the next player');
  let u = play(game(3), 'p0', 'Ant').state; // Ben's turn; Ana (before him) leaves
  u = leaveGame(u, 'p0', 7000).state;
  assert.equal(u.players[u.turn].id, 'p1');
});

test('someone sitting out sees the game but has no challenge', () => {
  const s = play(game(), 'p0', 'Ant').state;
  const v = viewGame(s, null);
  assert.equal(v.challenge, null);
  assert.equal(v.turnName, 'Ben');
  assert.equal(v.letter, 'T');
});

test('through the room: the Host starts, late joiners wait for the next game, and a win scores a point', () => {
  const r = room.newRoom('ABCDEF', 'key');
  const ids = ['Ana', 'Ben'].map((name, i) => room.reduce(r, {}, { type: 'join', name, hostKey: i ? undefined : 'key' }, 0, rng).data.playerId);
  const all = new Set(ids);
  const say = (id, msg, now = 1000) => room.reduce(r, { playerId: id, connected: all }, msg, now, rng);
  assert.match(say(ids[0], { type: 'settings', settings: { timer: 5 } }).error, /10, 15, 20 or 30/);
  assert.equal(say(ids[0], { type: 'settings', settings: { timer: 20, category: 'Food' } }).ok, true);
  assert.equal(say(ids[0], { type: 'start' }).ok, true);
  assert.equal(r.game.timer, 20);
  assert.equal(r.game.category, 'Food');
  const late = room.reduce(r, {}, { type: 'join', name: 'Cal' }, 1000, rng).data;
  assert.equal(late.waiting, true);
  assert.equal(room.viewFor(r, { playerId: late.playerId }, all, 1000).game.turnName, 'Ana');
  for (let i = 0; i < 3; i++) {
    assert.equal(say(ids[0], { type: 'pass', seq: r.game.seq }).ok, true);
    if (r.game.status === 'over') break;
    assert.equal(say(ids[1], { type: 'word', word: `${r.game.letter}${'xyz'[i]}a`, seq: r.game.seq }).ok, true);
  }
  assert.equal(r.game.status, 'over');
  assert.equal(r.scores[ids[1]], 1);
  assert.equal(say(ids[0], { type: 'start' }).ok, true);
  assert.equal(r.game.players.length, 3, 'Cal plays the next game');
});

test('a win by forfeit scores the point in the room', () => {
  const r = room.newRoom('ABCDEF', 'key');
  const ids = ['Ana', 'Ben'].map((name, i) => room.reduce(r, {}, { type: 'join', name, hostKey: i ? undefined : 'key' }, 0, rng).data.playerId);
  const all = new Set(ids);
  assert.equal(room.reduce(r, { playerId: ids[0], connected: all }, { type: 'start' }, 1000, rng).ok, true);
  assert.equal(room.reduce(r, { playerId: ids[1], connected: all }, { type: 'leave' }, 2000, rng).ok, true);
  assert.equal(r.game.status, 'over');
  assert.equal(r.scores[ids[0]], 1);
});

test('phones wait out the clock slack before reporting Time\'s up', () => {
  const src = readFileSync(new URL('../public/js/online.js', import.meta.url), 'utf8');
  assert.match(src, /ms <= -CLOCK_SLACK/);
});

test('state is plain data', () => {
  const s = play(game(), 'p0', 'Ant').state;
  assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
});
