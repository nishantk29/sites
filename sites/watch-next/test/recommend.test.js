import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recommend, MOODS } from '../public/js/recommend.js';

const t = (id, title, genres, extra = {}) => ({ id, type: 'movie', title, year: 2000, genres, rating: null, poster: null, ...extra });
const heat = t('movie:1', 'Heat', ['Crime', 'Drama', 'Thriller']);
const mare = t('tv:2', 'Mare of Easttown', ['Crime', 'Drama', 'Mystery'], { type: 'tv' });
const cozy = t('movie:3', 'Paddington 2', ['Comedy', 'Family']);
const scary = t('movie:4', 'Get Out', ['Horror', 'Thriller']);
const romance = t('movie:5', 'Before Sunrise', ['Romance', 'Drama']);

test('titles that share genres with what you like rank first', () => {
  const picks = recommend({ likes: [heat], candidates: [cozy, scary, mare] });
  assert.equal(picks[0].id, 'tv:2');
  assert.ok(picks[0].reasons[0].includes('Heat'), picks[0].reasons.join('; '));
});

test('a liked title is never recommended back', () => {
  const picks = recommend({ likes: [heat], candidates: [heat, mare] });
  assert.deepEqual(picks.map((p) => p.id), ['tv:2']);
});

test('a mood lifts titles that fit it when taste is otherwise equal', () => {
  const tense = recommend({ candidates: [romance, scary], mood: 'tense' });
  assert.equal(tense[0].id, 'movie:4');
  assert.ok(tense[0].reasons.some((r) => r.includes('tense')));
});

test('type filter keeps only movies or only shows', () => {
  assert.ok(recommend({ candidates: [heat, mare], type: 'tv' }).every((p) => p.type === 'tv'));
  assert.ok(recommend({ candidates: [heat, mare], type: 'movie' }).every((p) => p.type === 'movie'));
});

test('with no likes and no mood, higher ratings come first and unrated titles stay in the middle', () => {
  const good = t('movie:6', 'Good', ['Drama'], { rating: 8.2 });
  const meh = t('movie:7', 'Meh', ['Drama'], { rating: 4.0 });
  const unrated = t('movie:8', 'Unrated', ['Drama']);
  const order = recommend({ candidates: [meh, unrated, good] }).map((p) => p.title);
  assert.deepEqual(order, ['Good', 'Unrated', 'Meh']);
});

test('limit is respected and ties sort by title, so output is stable', () => {
  const a = t('movie:9', 'Alpha', ['Drama']);
  const b = t('movie:10', 'Beta', ['Drama']);
  const picks = recommend({ candidates: [b, a], limit: 1 });
  assert.equal(picks.length, 1);
  assert.equal(picks[0].title, 'Alpha');
});

test('an unknown mood falls back to any mood instead of throwing', () => {
  assert.doesNotThrow(() => recommend({ candidates: [heat], mood: 'nonsense' }));
  assert.ok(Object.hasOwn(MOODS, 'any'));
});

test('reasons stay short: at most two', () => {
  const rated = t('movie:11', 'Rated', ['Crime', 'Thriller', 'Drama'], { rating: 9 });
  const [pick] = recommend({ likes: [heat], candidates: [rated], mood: 'tense' });
  assert.ok(pick.reasons.length <= 2);
});
