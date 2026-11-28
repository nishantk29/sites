import test from 'node:test';
import assert from 'node:assert/strict';
import * as engine from '../public/js/engine.js';
import { read, textFiles, walk } from './helpers.js';

// Code Breaker is play-anytime: no daily puzzle, no streaks, no countdowns, no lock on playing again.
const FORBIDDEN = /\bdaily\b|\bdailies\b|streak|countdown|count down|come back tomorrow|tomorrow'?s|today'?s (puzzle|code|case)|puzzle of the day|next (puzzle|case|code) (in|at)|new puzzle (in|at)|resets? (at|in|every)|midnight reset|once a day|one (puzzle|case) a day|\bcooldown\b|time remaining|time left/i;

test('no daily, streak or countdown wording anywhere in the shipped app', () => {
  for (const f of textFiles()) {
    const m = FORBIDDEN.exec(read(f));
    assert.equal(m, null, `${f} mentions "${m && m[0]}"`);
  }
});

test('the engine exposes no daily or streak mechanics', () => {
  for (const name of Object.keys(engine)) assert.ok(!/daily|streak|countdown|lock(out)?$|tomorrow|today/i.test(name), `engine export ${name}`);
  const src = read('public/js/engine.js');
  assert.ok(!/toDateString|getDate\(|getDay\(|dayOfYear|toISOString\(\)\.slice|Date\.UTC|setInterval|\bstreak/.test(src), 'no calendar seeding, no timers');
});

test('no timer tied to playing: the UI never shows a ticking clock', () => {
  const app = read('public/js/app.js');
  assert.ok(!/setInterval/.test(app));
  assert.ok(!/localeTimeString|toLocaleTimeString|hh:mm|\d{2}:\d{2}:\d{2}/i.test(app));
});

test('a finished case never blocks the next one: a new case is always one tap away', () => {
  const app = read('public/js/app.js');
  assert.match(app, /data-act="again"/);
  assert.match(app, /data-act="start"/);
  const result = /function renderResult\(\)[\s\S]*?\n\}/.exec(app)[0];
  assert.ok(!/data-act="again"[^>]*disabled/.test(result), 'the new case button is never disabled');
});

test('no persistent per-day or per-streak keys are written', () => {
  for (const f of walk('public/js', ['.js'])) {
    const keys = [...read(f).matchAll(/['"`](cb:[a-z-]+)['"`]/g)].map((m) => m[1]);
    for (const k of keys) assert.ok(['cb:recent', 'cb:game', 'cb:theme', 'cb:difficulty', 'cb:probe'].includes(k), `${f} writes ${k}`);
  }
});
