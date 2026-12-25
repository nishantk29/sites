// The pieces on the front page. cannon-es isn't installed for the unit suite, so these read the source and the built file.
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import test from 'node:test';
import { SCORE } from '../tools/play/src/score.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('the pieces load after the page, and never for reduced motion, a data saver or software-drawn 3D', () => {
  const app = read('public/js/app.js');
  assert.doesNotMatch(read('public/index.html'), /pieces\.js/);
  assert.match(app, /afterLoad\(putPieces\)/); assert.match(app, /prefers-reduced-motion: reduce\)'\)\.matches \|\| navigator\.connection\?\.saveData\) return/); assert.match(app, /if \(lively\) import\('\/js\/pieces\.js'\)/);
});

test('the pieces are taken away before home is drawn again or a game starts', () => {
  assert.match(read('public/js/app.js'), /function putPieces\(\) \{\n {2}stopPieces\?\.\(\)/);
  assert.match(read('public/js/app.js'), /async function openGame\(id\) \{\n {2}stopPieces\?\.\(\); stopPieces = null;/);
});

test('the built file has its licences, stays out of the offline list, and is small enough to load behind the page', () => {
  assert.ok(statSync(new URL('../public/js/pieces.js', import.meta.url)).size < 900_000);
  assert.match(read('public/js/pieces-licences.txt'), /== three[\s\S]*MIT[\s\S]*== cannon-es[\s\S]*MIT/);
  assert.doesNotMatch(read('public/sw.js'), /pieces\.js/);
});

test('the page still scrolls under a thumb that starts on the pieces', () => {
  assert.match(read('public/styles.css'), /\.ar-live\{[^}]*touch-action:pan-y/);
});

test('the hidden score is a closed wall', () => {
  for (const row of SCORE) assert.equal(row.length, SCORE[0].length);
  assert.ok(SCORE.every((row) => row.startsWith('.') && row.endsWith('.')));
});
