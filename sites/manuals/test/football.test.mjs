// The hidden manual: it opens from a search, and gets out of the way of a real one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PANELS, SECONDS, draw } from '../public/ink/how-football.js';
import { isFootball } from '../src/football.js';
import worker from '../src/worker.js';

const get = async (path) => (await worker.fetch(new Request(`https://manuals.example${path}`), {})).text();

test('the football has twelve pentagons and twenty hexagons, and starts and ends laid out', () => {
  assert.deepEqual([5, 6].map((n) => PANELS.filter((p) => p.rim.length === n).length), [12, 20]);
  assert.equal(draw(0, 0).path, draw(1, 0).path);
  assert.ok(SECONDS <= 6);
});

test('a search for Arsenal opens the hidden manual, and the real search is one link away', async () => {
  assert.ok(['arsenal', 'Arsenal FC', 'The Gunners', 'invincibles'].every(isFootball));
  assert.ok(!['arsenal m4', 'sony', ''].some(isFootball));
  const html = await get('/search?q=Arsenal');
  assert.match(html, /unbeaten/);
  assert.match(html, /noindex/);
  assert.doesNotMatch(await get('/'), /unbeaten/);
  assert.match(html, /href="\/search\?q=arsenal&amp;only=manuals"/);
});
