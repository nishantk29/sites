import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TITLES } from '../public/js/titles.js';
import { GENRES, MOODS } from '../public/js/recommend.js';

test('the sample list has at least 300 titles, both movies and shows', () => {
  assert.ok(TITLES.length >= 300, `only ${TITLES.length}`);
  assert.ok(TITLES.filter((t) => t.type === 'movie').length >= 100);
  assert.ok(TITLES.filter((t) => t.type === 'show').length >= 100);
});

test('every title is complete and uses the fixed genre and mood lists', () => {
  const ids = new Set();
  for (const t of TITLES) {
    assert.ok(!ids.has(t.id), `duplicate id ${t.id}`); ids.add(t.id);
    assert.ok(t.title.trim() && t.title === t.title.trim(), t.id);
    assert.ok(Number.isInteger(t.year) && t.year >= 1930 && t.year <= 2026, `${t.title} year ${t.year}`);
    assert.ok(['movie', 'show'].includes(t.type));
    assert.ok(t.genres.length >= 1 && t.genres.length <= 3, `${t.title} genres`);
    for (const g of t.genres) assert.ok(GENRES.includes(g), `${t.title}: genre ${g}`);
    assert.ok(t.moods.length >= 1 && t.moods.length <= 2, `${t.title} moods`);
    for (const m of t.moods) assert.ok(MOODS.includes(m), `${t.title}: mood ${m}`);
    assert.ok(t.blurb.length >= 30 && t.blurb.length <= 200, `${t.title} blurb length ${t.blurb.length}`);
    assert.ok(/[.]$/.test(t.blurb), `${t.title} blurb ends with a full stop`);
  }
});

test('no title and year pair repeats, and descriptions are not copies of each other', () => {
  const pairs = TITLES.map((t) => `${t.type}|${t.title}|${t.year}`);
  assert.equal(new Set(pairs).size, pairs.length);
  assert.equal(new Set(TITLES.map((t) => t.blurb)).size, TITLES.length);
});

test('no em dashes in the data, and every mood has enough titles to fill a list', () => {
  for (const t of TITLES) assert.ok(!/—/.test(`${t.title}${t.blurb}`), t.title);
  for (const m of MOODS) assert.ok(TITLES.filter((t) => t.moods.includes(m)).length >= 60, m);
});
