import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nextSeatName } from '../public/js/engine.js';

const rd = (f) => readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8');
const app = rd('js/app.js'), css = rd('styles.css');

test('nextSeatName never duplicates an existing name after remove + add', () => {
  assert.equal(nextSeatName(['Seat 1', 'Seat 3', 'Seat 4', 'Seat 5', 'Seat 6']), 'Seat 7');
  assert.equal(nextSeatName(['Seat 1', 'Seat 2', 'Seat 3', 'Seat 4', 'Seat 5', 'Seat 6']), 'Seat 7');
  assert.equal(nextSeatName(['a', 'b', 'c', 'd', 'e']), 'Seat 6');
});

test('card pop-in and after-lines animate only when the step changes, not on every tap', () => {
  assert.match(app, /fresh \? ' pop' : ''/);
  assert.match(app, /freshAfter \? '' : ' still'/);
  assert.match(css, /\.lines\.after:not\(\.still\) \.line\{animation/);
});

test('long unbroken names wrap in lines, timeline and FAQ text', () => {
  for (const sel of ['\\.line', '\\.tl div', '\\.faq p']) assert.match(css, new RegExp(`${sel}\\{overflow-wrap:anywhere`));
});

test('timer expiry does not rebuild an open sheet', () => {
  assert.match(app, /if \(!U\.sheet\) render\(\)/);
});

test('timer stops when the game is no longer in the discussion step', () => {
  assert.match(app, /describeStep\(S\.game\)\.id === 'day-discuss'\)\) \{ U\.t\.running = false; return; \}/);
});

test('npm test script uses an explicit file glob (works on Node 22)', () => {
  assert.match(readFileSync(new URL('../package.json', import.meta.url), 'utf8'), /node --test test\/\*\.test\.js/);
});

test('afterKey tolerates steps without a choice array (dawn, over)', async () => {
  const E = await import('../public/js/engine.js');
  let g = E.createGame({ names: ['a', 'b', 'c', 'd', 'e', 'f'] });
  const kinds = new Set();
  for (let i = 0; i < 300 && g.step.k !== 'over'; i++) {
    kinds.add(g.step.k);
    if (g.step.choice === undefined) assert.equal((g.step.choice || []).join(), '');
    const v = E.describeStep(g);
    if (v.input && !v.ready) g = E.apply(g, { type: 'choose', ids: v.input.options.filter((o) => !o.disabled).slice(0, v.input.count).map((o) => o.id) });
    else if (v.id === 'day-vote') g = E.apply(g, { type: 'vote', result: 'eliminate', votes: 0 });
    else g = E.apply(g, { type: 'next' });
  }
  assert.ok(kinds.has('dawn'), 'walk should reach a step with no choice');
  assert.match(app, /\(g\.step\.choice \|\| \[\]\)\.join\(\)/);
});
