import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeTitle, IMAGE_BASE } from '../public/js/normalize.js';

const genres = new Map([[80, 'Crime'], [18, 'Drama'], [10759, 'Action & Adventure']]);

test('maps a movie result to the shared shape', () => {
  const out = normalizeTitle({ id: 949, title: 'Heat', release_date: '1995-12-15', genre_ids: [80, 18], vote_average: 8.2, poster_path: '/abc.jpg' }, 'movie', genres);
  assert.deepEqual(out, {
    id: 'movie:949', type: 'movie', title: 'Heat', year: 1995, genres: ['Crime', 'Drama'],
    rating: 8.2, poster: `${IMAGE_BASE}/abc.jpg`,
  });
});

test('uses the name and first air date for shows', () => {
  const out = normalizeTitle({ id: 1, name: 'Mare', first_air_date: '2021-04-18', genre_ids: [80] }, 'tv', genres);
  assert.equal(out.title, 'Mare');
  assert.equal(out.year, 2021);
  assert.equal(out.id, 'tv:1');
});

test('drops results with no title or an unknown kind', () => {
  assert.equal(normalizeTitle({ id: 2, title: '   ' }, 'movie', genres), null);
  assert.equal(normalizeTitle({ id: 3, title: 'X' }, 'person', genres), null);
  assert.equal(normalizeTitle(null, 'movie', genres), null);
});

test('unknown genre ids are dropped, not guessed', () => {
  const out = normalizeTitle({ id: 4, title: 'Y', genre_ids: [99999, 18] }, 'movie', genres);
  assert.deepEqual(out.genres, ['Drama']);
});

test('a zero rating means no rating, and odd poster paths are ignored', () => {
  const out = normalizeTitle({ id: 5, title: 'Z', vote_average: 0, poster_path: 'https://evil.example/x.jpg' }, 'movie', genres);
  assert.equal(out.rating, null);
  assert.equal(out.poster, null);
});

test('a missing or malformed date gives no year', () => {
  assert.equal(normalizeTitle({ id: 6, title: 'W', release_date: '' }, 'movie', genres).year, null);
});
