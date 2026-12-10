import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const sample = JSON.parse(fs.readFileSync('public/data/sample.json', 'utf8'));

test('every sample title has the fields the ranker reads', () => {
  assert.ok(sample.length >= 20);
  for (const s of sample) {
    assert.match(s.id, /^sample:(movie|tv):[a-z0-9-]+$/);
    assert.ok(['movie', 'tv'].includes(s.type), s.id);
    assert.ok(s.title.trim(), s.id);
    assert.ok(Array.isArray(s.genres) && s.genres.length > 0, s.id);
  }
});

test('sample ids are unique and the sample has no ratings or posters', () => {
  assert.equal(new Set(sample.map((s) => s.id)).size, sample.length);
  assert.ok(sample.every((s) => s.rating === null && s.poster === null));
});
