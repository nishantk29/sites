// Solo daily and practice logic (public/js/daily.js). Every clock value is passed in, so nothing waits in real time.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import * as D from '../public/js/daily.js';
import { dailyPrompts } from '../public/js/engine.js';

const bank = JSON.parse(readFileSync('data/prompts.json', 'utf8'));
const DATE = '2026-12-12';
const T0 = Date.parse('2026-12-12T12:00:00Z');

function memory() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}

test('the daily is the same seven prompts for a date, and the session stores their ids', () => {
  const s = D.dailySession({ bank, date: DATE, now: T0 });
  assert.equal(s.ids.length, 7);
  assert.deepEqual(s.ids, dailyPrompts(bank.prompts, DATE).map((p) => p.id));
  assert.equal(s.phase, 'preview');
  assert.equal(s.deadlineAt, T0 + D.PREVIEW_MS);
});

test('preview ends into 25 seconds, counted from the preview deadline (a late tick cannot add time)', () => {
  let s = D.dailySession({ bank, date: DATE, now: T0 });
  s = D.tick(s, T0 + D.PREVIEW_MS, bank);
  assert.equal(s.phase, 'answer');
  assert.equal(s.deadlineAt, T0 + D.PREVIEW_MS + D.ANSWER_MS);
  assert.equal(D.secondsLeft(s, T0 + D.PREVIEW_MS).seconds, 25);
});

test('a valid typed answer is submitted at zero; an unconfirmed typo scores 0 at zero', () => {
  const s0 = D.dailySession({ bank, date: DATE, now: T0 });
  const prompt = D.promptAt(s0, bank);
  let s = D.tick(s0, T0 + D.PREVIEW_MS, bank);
  const end = s.deadlineAt;
  const sub = D.tick(s, end, bank, prompt.answers[0].a);
  assert.equal(sub.results.length, 1);
  assert.equal(sub.results[0].status, 'timeout');
  assert.equal(sub.results[0].points, POINTS[prompt.answers[0].tier]);
  // a typo that was never confirmed is a zero at the timer
  const typo = prompt.answers.find((e) => /^[a-z]{7,}$/i.test(e.a));
  const bad = D.tick(s, end, bank, typo.a.replace(/[^a-z]/gi, '').slice(0, -1));
  assert.equal(bad.results[0].points, 0);
  const blank = D.tick(s, end, bank, '');
  assert.equal(blank.results[0].points, 0);
});

const POINTS = { 1: 10, 2: 15, 3: 30, 4: 60, 5: 85, 6: 100 };

test('the typo confirm: No keeps the answer open, Yes scores the listed answer', () => {
  const s0 = D.dailySession({ bank, date: DATE, now: T0 });
  const prompt = D.promptAt(s0, bank);
  const listed = prompt.answers.find((e) => /^[a-z]{7,}$/i.test(e.a));
  const typed = listed.a.replace(/[^a-z]/gi, '').slice(0, -1); // one letter missing
  const c = D.checkTyped(prompt, typed);
  assert.equal(c.kind, 'suggest', 'one letter off must be a suggestion, never scored silently');
  // No: nothing is recorded, the player retypes
  const s = D.tick(D.tick(s0, T0 + D.PREVIEW_MS, bank), T0 + D.PREVIEW_MS, bank);
  assert.equal(s.results.length, 0);
  // Yes: the listed answer scores its tier
  const yes = D.record(s, D.confirmedEntry(prompt, typed, c.result));
  assert.equal(yes.results[0].status, 'match');
  assert.equal(yes.results[0].answer, listed.a);
  assert.equal(yes.results[0].tier, listed.tier);
});

test('pausing freezes the remaining time, and a reload cannot buy more', () => {
  let s = D.tick(D.dailySession({ bank, date: DATE, now: T0 }), T0 + D.PREVIEW_MS, bank);
  s = D.pause(s, T0 + D.PREVIEW_MS + 10000);
  assert.equal(s.paused, 15000);
  assert.equal(D.tick(s, T0 + D.PREVIEW_MS + 60000, bank).results.length, 0, 'paused clock does not run out');
  s = D.resume(s, T0 + D.PREVIEW_MS + 60000);
  assert.equal(D.secondsLeft(s, T0 + D.PREVIEW_MS + 60000).seconds, 15);
});

test('a reload on a saved answer clock sees the same deadline', () => {
  const s = D.tick(D.dailySession({ bank, date: DATE, now: T0 }), T0 + D.PREVIEW_MS, bank);
  const reloaded = JSON.parse(JSON.stringify(s));
  assert.equal(D.secondsLeft(reloaded, T0 + D.PREVIEW_MS + 5000).seconds, 20);
});

test('next after seven prompts is done; before that it starts a preview', () => {
  let s = D.dailySession({ bank, date: DATE, now: T0 });
  for (let i = 0; i < 7; i++) {
    s = D.record(s, D.entryFor(D.promptAt(s, bank), ''));
    s = D.next(s, T0);
  }
  assert.equal(s.phase, 'done');
  assert.equal(s.results.length, 7);
});

test('a save from another UTC day is dropped, not resumed', () => {
  const saved = JSON.parse(JSON.stringify(D.dailySession({ bank, date: '2026-12-11', now: T0 })));
  assert.equal(D.resumable(saved, DATE), null);
  assert.ok(D.resumable(saved, '2026-12-11'));
  assert.equal(D.resumable({ ...saved, mode: 'practice' }, '2026-12-11'), null);
});

test('the share text has the score and tier symbols, and no answers or prompts', () => {
  let s = D.dailySession({ bank, date: DATE, now: T0 });
  const answers = [];
  for (let i = 0; i < 7; i++) {
    const p = D.promptAt(s, bank);
    const e = D.entryFor(p, p.answers[i].a, { status: 'match', answer: p.answers[i].a, tier: p.answers[i].tier, points: 10 * (i + 1) });
    answers.push(p.answers[i].a, p.text);
    s = D.next(D.record(s, e), T0);
  }
  const text = D.shareText({ mode: 'daily', date: DATE, results: s.results });
  assert.match(text, /^Rare answer 2026-12-12: \d+ points/);
  assert.equal(text.split('\n')[1].split(' ').length, 7);
  for (const a of answers) assert.ok(!text.includes(a), `share leaks: ${a}`);
  assert.ok(!/krillion/i.test(text));
});

test('the played record is kept per UTC date and holds no answers', () => {
  const store = memory();
  let s = D.dailySession({ bank, date: DATE, now: T0 });
  for (let i = 0; i < 7; i++) s = D.next(D.record(s, D.entryFor(D.promptAt(s, bank), '')), T0);
  assert.equal(D.writePlayed(store, s), true);
  const rec = D.readPlayed(store, DATE);
  assert.equal(rec.total, 0);
  assert.equal(rec.tiers.length, 7);
  assert.equal(D.readPlayed(store, '2026-12-13'), null);
  assert.equal(D.dayKey(DATE), 'rare-answer:daily:2026-12-12');
  assert.ok(!JSON.stringify(rec).includes('typed'));
});

test('practice draws seven different prompts and is not a daily', () => {
  const s = D.practiceSession({ bank, now: T0, rnd: () => 0.5 });
  assert.equal(new Set(s.ids).size, 7);
  assert.equal(s.mode, 'practice');
  assert.equal(s.date, null);
});

test('results show a tier name beside each prompt, and "Not in our list" for unlisted answers', () => {
  const names = [1, 2, 3, 4, 5, 6].map((t) => D.tierLabel(t));
  assert.deepEqual(names, ['Very common', 'Common', 'Uncommon', 'Rare', 'Very rare', 'Extremely rare']);
  assert.equal(D.tierLabel(3, true), 'Not in our list');
  assert.equal(D.tierLabel(0), 'No answer');
  const rec = D.playedRecord({ date: DATE, results: [{ tier: 3, points: 30, status: 'unlisted' }, { tier: 4, points: 60, status: 'match' }] });
  assert.deepEqual(rec.unlisted, [true, false]);
});
