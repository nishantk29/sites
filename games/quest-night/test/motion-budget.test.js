// Motion budget (design review, 2026-10-29): presses are snappy (100-150ms, never scaled) and nothing runs over 400ms.
// Replaces the old "--dur-scale is 2" expectation: --dur-scale is removed, so what is written is what is seen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as mb from './kit/motion-budget.mjs';
import { errorPage } from '../src/error-page.js';

const pub = fileURLToPath(new URL('../public', import.meta.url));
const read = (f) => fs.readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8');

test('no animation or transition resolves above 400ms (duration, and delay + duration)', () => {
  assert.deepEqual(mb.overBudget(pub), []);
  const { rows } = mb.timings(mb.cssSources(pub));
  assert.ok(rows.length > 40, 'the scan found the stylesheets');
});

test('per-card delays: the quest cards and victory chips finish by 400ms', () => {
  const app = read('js/app.js');
  const step = /const step = Math\.min\((\d+), Math\.floor\((\d+) \/ Math\.max\(1, q\.size - 1\)\)\)/.exec(app);
  assert.ok(step && +step[2] <= 100, 'the whole stagger is at most 100ms');
  const fx = read('fx.css');
  const pop = /animation:qc-pop (\d+)ms/.exec(fx);
  assert.ok(+pop[1] + +step[2] <= mb.CAP);
  const ico = /calc\(var\(--i\) \* var\(--step\) \+ (\d+)ms\)/.exec(fx);
  assert.ok(+ico[1] + +step[2] <= mb.CAP);
  const vc = /animation:vc-chip (\d+)ms var\(--f-ease\) calc\(\((\d+)ms \+ var\(--i\) \* (\d+)ms\)\)/.exec(fx);
  assert.ok(vc && +vc[1] + +vc[2] + 8 * +vc[3] <= mb.CAP, 'eight role chips end by 400ms');
});

test('the error page fits the budget too (it has no CSS of its own; the scanned stylesheets cover it)', () => {
  const h = errorPage({ status: 404 });
  assert.doesNotMatch(h, /<style|style="/);
  const links = [...h.matchAll(/<link rel="stylesheet" href="\/([^"]+)"/g)].map((m) => m[1]);
  // signature.css is the kit footer's own face (copied by sync-kit); the game's stylesheets are the two above.
  assert.deepEqual(links.filter((l) => l !== 'signature.css'), ['family.css', 'styles.css', 'table.css']);
  const scanned = new Set(mb.cssSources(pub).map((s) => s.file));
  for (const l of links.filter((x) => x !== 'signature.css')) assert.ok(scanned.has(l), l + ' is in the budget scan');
});

test('press feedback is 100-150ms, not scaled, scale .97', () => {
  assert.deepEqual(mb.pressProblems(mb.cssSources(pub)), []);
  assert.match(read('family.css'), /--f-press:1[0-4]\dms;/);
  assert.doesNotMatch(read('styles.css'), /--t-press|--f-press:/, 'the game does not redefine the press timing');
});

test('JS motion stays within 400ms (dur() calls, Web Animations, carousel slide)', () => {
  assert.deepEqual(mb.jsOverBudget(pub, 1), []);
  const cfg = read('js/config-defaults.js');
  for (const k of ['SLIDE_MS', 'FADE_MS']) assert.ok(+new RegExp(`export const ${k} = (\\d+)`).exec(cfg)[1] <= mb.CAP, k);
  assert.match(read('js/fx.js'), /dur\(320 \+ Math\.random\(\) \* 80\)/);
});

test('the scans catch violations (verified red)', () => {
  const src = (css) => [{ file: 'x.css', css }];
  assert.equal(mb.timings(src(':root{--s:2;--t:calc(300ms * var(--s))}.a{animation:x var(--t) ease 0s}')).rows[0].ms, 600);
  assert.equal(mb.timings(src('.a{animation:x 300ms ease 200ms}')).rows[0].end, 500);
  assert.ok(mb.pressProblems(src(':root{--s:2;--f-press:calc(120ms * var(--s));--f-press-scale:.97}.b:active{transition-duration:var(--f-press)}')).some((x) => /scaled/.test(x)));
  assert.ok(mb.pressProblems(src(':root{--f-press:120ms;--f-press-scale:.97}.b:active{transition-duration:var(--f-press);transform:translateY(1px)}')).length);
  assert.ok(mb.jsOverBudget.length === 2);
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
