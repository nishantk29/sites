import assert from 'node:assert/strict';
import test from 'node:test';
import { shareText, generate } from '../public/js/engine.js';

test('share text is spoiler-free: no suspect or room names', () => {
  const p = generate('daily:2026-12-13');
  const text = shareText({ date: '2026-12-13', mode: 'daily', level: p.level, seconds: 254, wrong: 2, hints: 1, streak: 4 });
  for (const n of p.names) assert.ok(!new RegExp(`\\b${n}\\b`).test(text), n);
  for (const r of p.roomNames) assert.ok(!text.includes(r), r);
  assert.match(text, /^False Alibi 2026-12-13\nMedium · 4:14 · 2 wrong guesses · 1 hint/);
  assert.match(text, /Streak: 4 days/);
});

test('practice share text has no streak line', () => {
  const text = shareText({ date: '2026-12-13', mode: 'practice', level: 'hard', seconds: 60, streak: 9 });
  assert.match(text, /practice/);
  assert.doesNotMatch(text, /Streak/);
});
