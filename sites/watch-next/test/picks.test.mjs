import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPicks, normalize, shareText, searchLocal, moodsFromGenres, joinList, reasonsFor, LIVE_ID } from '../public/js/picks.js';
import { DEMO, demoRelated, searchDemo } from '../public/js/demo.js';

const T = (id, title, genres = ['Crime'], type = 'movie') => ({ id, title, year: 2000, type, genres, blurb: 'x' });
const heat = T('m1', 'Heat', ['Crime', 'Drama', 'Thriller']);
const src = (like, ...items) => ({ kind: 'related', like, items });

test('normalize maps a Trakt record: ids, genres as names, rating only with enough votes', () => {
  const t = normalize({ title: 'Heat', year: 1995, overview: 'A plain overview.', genres: ['crime', 'science-fiction', 'nonsense'], rating: 7.94, votes: 9000, ids: { trakt: 42 } }, 'movie');
  assert.deepEqual(t, { id: 'm42', title: 'Heat', year: 1995, type: 'movie', genres: ['Crime', 'Science Fiction'], blurb: 'A plain overview.', rating: 7.9 });
  assert.equal(normalize({ title: 'X', ids: { trakt: 1 }, rating: 9, votes: 3 }, 'show').rating, null);
  assert.equal(normalize({ title: 'No id' }, 'movie'), null);
  assert.ok(LIVE_ID.test('s123') && !LIVE_ID.test('../1'));
});

test('buildPicks keeps Trakt order inside a list and interleaves lists', () => {
  const a = T('m1', 'A1'), b = T('m2', 'B1'), a2 = T('m3', 'A2'), b2 = T('m4', 'B2');
  const out = buildPicks({ sources: [src(heat, a, a2), src(T('m9', 'Like B'), b, b2)] });
  assert.deepEqual(out.map((p) => p.item.id), ['m1', 'm2', 'm3', 'm4']);
});

test('likes, watched, hidden, type and mood filters remove titles', () => {
  const items = [heat, T('m2', 'Funny One', ['Comedy']), T('m3', 'Show', ['Crime'], 'show'), T('m4', 'Seen', ['Crime']), T('m5', 'Hid', ['Crime']), T('m6', 'Keep', ['Crime'])];
  const base = { sources: [src(T('m99', 'Like', ['Crime']), ...items)] };
  assert.deepEqual(buildPicks({ ...base, likes: [heat], watched: ['m4'], hidden: ['m5'] }).map((p) => p.item.id), ['m2', 'm3', 'm6']);
  assert.deepEqual(buildPicks({ ...base, type: 'show' }).map((p) => p.item.id), ['m3']);
  assert.deepEqual(buildPicks({ ...base, mood: 'funny' }).map((p) => p.item.id), ['m2']);
  assert.deepEqual(buildPicks({ ...base, mood: 'tense', hidden: [T('m6', 'Keep')] }).map((p) => p.item.id), ['m1', 'm3', 'm4', 'm5']);
});

test('hiding removes a pick and the rest keep their order', () => {
  const items = ['a', 'b', 'c', 'd'].map((x, i) => T(`m${i + 1}`, x));
  const before = buildPicks({ sources: [src(heat, ...items)] }).map((p) => p.item.id);
  const after = buildPicks({ sources: [src(heat, ...items)], hidden: [items[1]] }).map((p) => p.item.id);
  assert.deepEqual(before, ['m1', 'm2', 'm3', 'm4']);
  assert.deepEqual(after, ['m1', 'm3', 'm4']);
});

test('reasons: at most two, plain wording', () => {
  const casino = T('m2', 'Casino', ['Crime', 'Drama']);
  const [p] = buildPicks({ sources: [src(heat, casino)] });
  assert.deepEqual(p.reasons, ['Trakt lists it as related to Heat', 'Shares Crime and Drama with Heat']);
  const rec = buildPicks({ sources: [{ kind: 'rec', items: [T('m3', 'Rec', ['Animation'])] }], mood: 'cozy' })[0];
  assert.deepEqual(rec.reasons, ['Picked for you by Trakt', 'Fits your cozy mood']);
  assert.equal(buildPicks({ sources: [{ kind: 'trending', items: [T('m3', 'Hot')] }] })[0].reasons[0], 'Trending on Trakt right now');
  assert.equal(buildPicks({ sources: [{ kind: 'demo', like: heat, items: [T('m3', 'Demo')] }] })[0].reasons[0], 'Similar to Heat');
  const twice = buildPicks({ sources: [src(heat, casino), src(T('m8', 'Other', ['Comedy']), casino)] })[0];
  assert.equal(twice.reasons.length, 2);
  assert.ok(reasonsFor(casino, [src(heat)], 'any').length <= 2);
});

test('limit', () => {
  const items = Array.from({ length: 30 }, (_, i) => T(`m${i + 1}`, `T${i}`));
  assert.equal(buildPicks({ sources: [src(heat, ...items)], limit: 5 }).length, 5);
});

test('moods from genres, joinList, shareText', () => {
  assert.deepEqual(moodsFromGenres(['Comedy', 'Crime']), ['funny', 'tense']);
  assert.equal(joinList(['A', 'B', 'C']), 'A, B and C');
  const picks = buildPicks({ sources: [src(heat, T('m2', 'Casino', ['Crime']))] });
  const s = shareText({ likes: [heat], picks, mood: 'tense', type: 'movie' });
  assert.match(s, /^My Watch Next picks \(tense mood, movies\)\nBecause I like Heat\./);
  assert.match(s, /1\. Casino \(2000, movie\): Trakt lists it as related to Heat/);
});

test('local search finds by start, word and without accents', () => {
  const t = [T('a', 'Amélie'), T('b', 'The Heat'), T('c', 'Heat')];
  assert.deepEqual(searchLocal(t, 'amel').map((x) => x.id), ['a']);
  assert.deepEqual(searchLocal(t, 'heat').map((x) => x.id), ['c', 'b']);
  assert.deepEqual(searchLocal(t, 'heat', { exclude: ['c'] }).map((x) => x.id), ['b']);
});

test('the demo list is about 30 unique titles and its related list shares genres', () => {
  assert.ok(DEMO.length >= 28 && DEMO.length <= 40);
  assert.equal(new Set(DEMO.map((t) => t.id)).size, DEMO.length);
  for (const t of DEMO) assert.ok(t.genres.length >= 1 && t.blurb.length > 20 && !/—/.test(t.blurb), t.title);
  const heatDemo = searchDemo('heat')[0];
  assert.equal(heatDemo.title, 'Heat');
  const rel = demoRelated(heatDemo);
  assert.ok(rel.length >= 3 && rel.every((t) => t.genres.some((g) => heatDemo.genres.includes(g))) && !rel.some((t) => t.id === heatDemo.id));
});
