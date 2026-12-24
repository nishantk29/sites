// The pieces on the front page. cannon-es isn't installed for the unit suite, so these read the source and the built file.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SIDE, KEEPER, FORWARD, ready } from '../tools/play/src/team.js';

const rd = (p) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const app = rd('public/app.js');

test('the pieces load after the page, and never for reduced motion, a data saver or software-drawn 3D', () => {
  assert.doesNotMatch(rd('public/index.html'), /night\.js/, 'not a script tag: it would hold up the page');
  assert.match(app, /if \(!calm\(\) && still\.clientHeight > 90 && quick\(\)\) import\('\/js\/night\.js'\)/);
  assert.match(app, /prefers-reduced-motion: reduce/); assert.match(app, /dataset\.motion === 'reduce'/); assert.match(app, /saveData/); assert.match(app, /swiftshader\|llvmpipe/);
});

test('the built file is there with its licences, and small enough to load behind the page', () => {
  assert.ok(fs.statSync(new URL('../public/js/night.js', import.meta.url)).size < 900_000);
  assert.match(rd('public/js/night-licences.txt'), /== three[\s\S]*MIT[\s\S]*== cannon-es[\s\S]*MIT/);
});

test('the page still scrolls under a thumb that starts on the pieces', () => {
  assert.match(rd('public/styles.css'), /\.stage-live\{[^}]*touch-action:pan-y/);
});

test('the hidden side is eleven: a keeper, four, four and two', () => {
  const lines = new Map(); SIDE.forEach(([x]) => lines.set(x, (lines.get(x) || 0) + 1));
  assert.deepEqual([...lines.values()], [1, 4, 4, 2]);
  assert.equal(SIDE[KEEPER][0], Math.min(...SIDE.map(([x]) => x))); assert.equal(SIDE[FORWARD][0], Math.max(...SIDE.map(([x]) => x)));
});

test('it comes out only when both pawns have been stood back up', () => {
  const game = (yellow, blue) => ({ find: (id) => ({ stood: id === 'yellow' ? yellow : blue }) });
  assert.equal(ready(game(false, true)), false); assert.equal(ready(game(true, true)), true);
});
