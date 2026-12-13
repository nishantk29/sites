import assert from 'node:assert/strict';
import test from 'node:test';
import { shareText, generate } from '../public/js/engine.js';

test('share text is spoiler-free: no suspect or room names, no grid', () => {
  const p = generate('daily:2026-12-13');
  const text = shareText({ date: '2026-12-13', mode: 'daily', difficulty: p.difficulty, seconds: 254, checks: 2, streak: 4 });
  for (const n of p.names) assert.ok(!text.includes(n), n);
  for (const r of p.roomNames) assert.ok(!text.includes(r), r);
  assert.match(text, /^Whodunit grid 2026-12-13/);
  assert.match(text, /4:14 · 2 checks/);
  assert.match(text, /^Whodunit grid 2026-12-13\n(Direct|Linked|Counting) ·/m);
  assert.match(text, /Streak: 4 days/);
});

test('practice share text has no streak line', () => {
  const text = shareText({ date: '2026-12-13', mode: 'practice', difficulty: 'counting', seconds: 60, checks: 1, streak: 9 });
  assert.match(text, /practice/);
  assert.doesNotMatch(text, /Streak/);
});
