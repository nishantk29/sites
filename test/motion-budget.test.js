// Motion budget (Nishant, 2026-10-29): presses are snappy (100-150ms, never scaled) and nothing runs over 400ms.
// Replaces the old "--dur-scale is 2" expectation: --dur-scale is 1, so what is written is what is seen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import * as mb from './kit/motion-budget.mjs';
import { rd } from './lib.mjs';

const pub = fileURLToPath(new URL('../public', import.meta.url));

test('no animation or transition resolves above 400ms (duration, and delay + duration)', () => {
  assert.deepEqual(mb.overBudget(pub), []);
  const { rows } = mb.timings(mb.cssSources(pub));
  assert.ok(rows.length > 20, 'the scan found the stylesheets');
  const unknown = rows.filter((r) => r.ms == null).map((r) => r.value);
  assert.deepEqual(unknown, [], 'every timing resolves (the card stagger is checked below for the last card)');
});

test('the card stagger ends by 400ms for every card on the shelf', () => {
  const css = rd('public/styles.css');
  const m = /:is\(\.badge,\.name,\.tag,\.num,\.cta\)\{transition:opacity calc\((\d+)ms[^,]*,transform calc\((\d+)ms[^;]*;transition-delay:calc\(var\(--i,0\)\*(\d+)ms/.exec(css);
  assert.ok(m);
  const cards = (rd('public/games.js').match(/visible:\s*true/g) || []).length;
  assert.ok(cards >= 4);
  assert.ok(Math.max(+m[1], +m[2]) + (cards - 1) * +m[3] <= mb.CAP, `last card ends at ${Math.max(+m[1], +m[2]) + (cards - 1) * +m[3]}ms`);
});

test('press feedback is 100-150ms, not scaled, scale .97; search rows highlight instead of scaling', () => {
  assert.deepEqual(mb.pressProblems(mb.cssSources(pub), { rowSelectors: ['.results li'] }), []);
  assert.match(rd('public/styles.css'), /\.card\.press\{--sc:var\(--f-press-scale\)\}/);
});

test('JS motion stays within 400ms', () => {
  assert.deepEqual(mb.jsOverBudget(pub, 1), []);
});

test('the scans catch violations (verified red)', () => {
  const src = (css) => [{ file: 'x.css', css }];
  assert.equal(mb.timings(src(':root{--s:2;--t:calc(300ms * var(--s))}.a{animation:x var(--t) ease 0s}')).rows[0].ms, 600);
  assert.equal(mb.timings(src('.a{animation:x 300ms ease 200ms}')).rows[0].end, 500);
  assert.ok(mb.pressProblems(src(':root{--s:2;--f-press:calc(120ms * var(--s));--f-press-scale:.97}.b:active{transition-duration:var(--f-press)}')).some((x) => /scaled/.test(x)));
  assert.ok(mb.pressProblems(src(':root{--f-press:120ms;--f-press-scale:.97}.b:active{transition-duration:var(--f-press);transform:translateY(5px) scale(.98)}')).length);
});
