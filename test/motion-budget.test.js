// Motion budget (Nishant, 2026-10-29): presses are snappy (100-150ms, never scaled) and nothing runs over 400ms.
// Replaces the old "--dur-scale is 2" expectation: --dur-scale is removed, so what is written is what is seen.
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
  const m = /:is\(\.badge,\.name,\.tag,\.num,\.cta\)\{transition:opacity (\d+)ms[^,]*,transform (\d+)ms[^;]*;transition-delay:calc\(var\(--i,0\)\*(\d+)ms/.exec(css);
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

test('--dur-scale is gone everywhere (public/, src/, sw.js, pwa-install.js)', () => {
  assert.deepEqual(mb.durScaleUses(fileURLToPath(new URL('..', import.meta.url))), []);
});

test('every animation plays once: no infinite or repeating animation in CSS or JS', () => {
  assert.deepEqual(mb.loops(mb.cssSources(pub), pub), []);
});

test('motion is transform and opacity only (keyframes and transitions)', () => {
  assert.deepEqual(mb.nonCompositor(mb.cssSources(pub)), []);
});

test('reduced motion is respected: there is a prefers-reduced-motion: reduce block', () => {
  assert.ok(mb.cssSources(pub).some(({ css }) => /prefers-reduced-motion:\s*reduce/.test(css)));
});

test('the new scans catch violations (verified red)', () => {
  const src = (css) => [{ file: 'x.css', css }];
  assert.equal(mb.loops(src('.a{animation:x 300ms infinite}'), pub).length, 1);
  assert.equal(mb.loops(src('.a{animation-iteration-count:3}'), pub).length, 1);
  assert.equal(mb.loops(src('.a{animation:x 300ms ease 1 both}'), pub).length, 0);
  assert.equal(mb.nonCompositor(src('@keyframes k{from{height:0}to{height:10px}}')).length, 1);
  assert.equal(mb.nonCompositor(src('.a{transition:background-color 120ms,transform 120ms}')).length, 1);
  assert.equal(mb.nonCompositor(src('.a{transition:all 120ms}')).length, 1);
  assert.equal(mb.nonCompositor(src('.a{transition:transform 120ms,opacity 120ms}')).length, 0);
  assert.equal(mb.timings(src('.a{transition:opacity 401ms}')).rows.filter((r) => r.ms > mb.CAP).length, 1);
});
