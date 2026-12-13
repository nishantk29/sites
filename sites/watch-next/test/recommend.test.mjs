import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recommend, shareText, searchTitles, moodsFromGenres, joinList, MOODS } from '../public/js/recommend.js';
import { TITLES } from '../public/js/titles.js';

const T = (id, title, genres, moods = [], extra = {}) => ({ id, title, year: 2000, type: 'movie', genres, moods, blurb: 'x', ...extra });
const heat = T('heat', 'Heat', ['Crime', 'Drama', 'Thriller'], ['tense']);
const pool = [
  heat,
  T('casino', 'Casino', ['Crime', 'Drama'], ['tense']),
  T('se7en', 'Se7en', ['Crime', 'Mystery', 'Thriller'], ['tense']),
  T('shrek', 'Shrek', ['Animation', 'Comedy', 'Fantasy'], ['funny']),
  T('up', 'Up', ['Animation', 'Family'], ['cozy']),
  T('airplane', 'Airplane', ['Comedy'], ['funny']),
  T('show1', 'Show One', ['Crime', 'Drama'], ['tense'], { type: 'show' }),
];

test('no likes, no picks', () => assert.deepEqual(recommend({ likes: [], candidates: pool }), []));

test('ranks by shared genres and never returns a like', () => {
  const r = recommend({ likes: [heat], candidates: pool });
  assert.ok(!r.some((x) => x.item.id === 'heat'));
  assert.ok(['casino', 'se7en'].includes(r[0].item.id));
  assert.ok(r.findIndex((x) => x.item.id === 'airplane') === -1 || r.findIndex((x) => x.item.id === 'airplane') > 2);
});

test('reasons: the exact wording, at most two', () => {
  const r = recommend({ likes: [heat], candidates: pool, mood: 'tense' });
  const casino = r.find((x) => x.item.id === 'casino');
  assert.equal(casino.reasons[0], 'Shares Crime and Drama with Heat');
  assert.equal(casino.reasons[1], 'Fits your tense mood');
  for (const x of r) { assert.ok(x.reasons.length >= 1 && x.reasons.length <= 2); }
});

test('mood changes the order', () => {
  const likes = [T('a', 'A', ['Comedy', 'Crime'], ['funny'])];
  const cands = [T('c1', 'Crimey', ['Crime', 'Drama'], ['tense']), T('c2', 'Laughs', ['Comedy', 'Family'], ['funny'])];
  assert.equal(recommend({ likes, candidates: cands, mood: 'tense' })[0].item.id, 'c1');
  assert.equal(recommend({ likes, candidates: cands, mood: 'funny' })[0].item.id, 'c2');
});

test('type filter', () => {
  const r = recommend({ likes: [heat], candidates: pool, type: 'show' });
  assert.deepEqual(r.map((x) => x.item.id), ['show1']);
});

test('hiding a title removes it and pushes similar ones down', () => {
  const likes = [T('l', 'Like', ['Crime', 'Comedy'], ['funny'])];
  const cands = [T('crime1', 'Crime One', ['Crime', 'Comedy', 'Drama']), T('crime2', 'Crime Two', ['Crime', 'Comedy', 'Drama']), T('com1', 'Comedy One', ['Comedy', 'Family'])];
  const before = recommend({ likes, candidates: cands }).map((x) => x.item.id);
  const after = recommend({ likes, candidates: cands, hidden: ['crime1'] }).map((x) => x.item.id);
  assert.ok(!after.includes('crime1'));
  assert.ok(before.indexOf('crime2') < before.indexOf('com1'), 'crime two led before');
  assert.ok(after.indexOf('com1') < after.indexOf('crime2'), 'hiding crime one drops its lookalike below the comedy');
});

test('stable: same input, same order; ties break on title', () => {
  const likes = [T('l', 'L', ['Drama'])];
  const cands = [T('2', 'Bravo', ['Drama']), T('1', 'Alpha', ['Drama'])];
  assert.deepEqual(recommend({ likes, candidates: cands }).map((x) => x.item.title), ['Alpha', 'Bravo']);
  assert.deepEqual(recommend({ likes, candidates: cands }), recommend({ likes, candidates: [...cands].reverse() }));
});

test('rating nudges, and a rating adds a reason when there is room', () => {
  const likes = [T('l', 'L', ['Drama'])];
  const cands = [T('lo', 'Low', ['Drama'], [], { rating: 5 }), T('hi', 'High', ['Drama'], [], { rating: 8.4 })];
  const r = recommend({ likes, candidates: cands });
  assert.equal(r[0].item.id, 'hi');
  assert.equal(r[0].reasons[1], 'Well rated (8.4 out of 10)');
});

test('titles with nothing in common are not picks', () => {
  const r = recommend({ likes: [T('l', 'L', ['Western'], ['epic'])], candidates: [T('x', 'X', ['Animation'], ['cozy'])] });
  assert.deepEqual(r, []);
});

test('limit, and duplicate ids count once', () => {
  const cands = Array.from({ length: 30 }, (_, i) => T(`t${i % 20}`, `T${i % 20}`, ['Drama']));
  assert.equal(recommend({ likes: [T('l', 'L', ['Drama'])], candidates: cands, limit: 5 }).length, 5);
  assert.equal(recommend({ likes: [T('l', 'L', ['Drama'])], candidates: cands, limit: 50 }).length, 20);
});

test('moodsFromGenres and joinList', () => {
  assert.deepEqual(moodsFromGenres(['Comedy', 'Crime']), ['funny', 'tense']);
  assert.equal(joinList(['A']), 'A');
  assert.equal(joinList(['A', 'B']), 'A and B');
  assert.equal(joinList(['A', 'B', 'C']), 'A, B and C');
});

test('shareText', () => {
  const picks = recommend({ likes: [heat], candidates: pool, limit: 2 });
  const s = shareText({ likes: [heat], picks, mood: 'tense', type: 'movie' });
  assert.match(s, /^My Watch Next picks \(tense mood, movies\)/);
  assert.match(s, /Because I like Heat\./);
  assert.match(s, /\n1\. .* \(2000, movie\): Shares/);
});

test('searchTitles finds by start, word and accent-free text', () => {
  const t = [T('a', 'Amélie', ['Comedy']), T('b', 'The Heat', ['Comedy']), T('c', 'Heat', ['Crime'])];
  assert.deepEqual(searchTitles(t, 'amel').map((x) => x.id), ['a']);
  assert.deepEqual(searchTitles(t, 'heat').map((x) => x.id), ['c', 'b']);
  assert.deepEqual(searchTitles(t, ''), []);
  assert.deepEqual(searchTitles(t, 'heat', { exclude: ['c'] }).map((x) => x.id), ['b']);
});

test('on the real sample list: every mood returns picks for a crime fan, and sources differ by mood', () => {
  const likes = TITLES.filter((t) => ['Heat', 'Se7en'].includes(t.title));
  const ids = {};
  for (const mood of MOODS) {
    const r = recommend({ likes, candidates: TITLES, mood });
    assert.equal(r.length, 12, mood);
    ids[mood] = r[0].item.id;
  }
  assert.notEqual(ids.tense, ids.cozy);
  const first = recommend({ likes, candidates: TITLES, mood: 'tense' })[0];
  assert.ok(first.reasons[0].startsWith('Shares '));
});
