import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { dateOfDay, dayOfTerm, formatScore, promiseScore, statusAsOf, termLength } from '../src/score.js';
import { ROOT } from './helpers.js';

const mamdani = JSON.parse(readFileSync(join(ROOT, 'data', 'politicians', 'zohran-mamdani.json'), 'utf8'));

let n = 0;
const item = (status, section = 'platform', extra = {}) => ({ id: `i${++n}`, section, status, topics: ['t'], dates: { lastUpdated: '2026-03-01', ...(extra.dates || {}) }, ...extra });
const pol = (items, extra = {}) => ({ id: 'x', termStart: '2026-01-01', termEnd: '2029-12-31', reviewedThrough: '2026-11-22', items, ...extra });

describe('term arithmetic', () => {
  it('counts the first day as day 1', () => {
    expect(dayOfTerm('2026-01-01', '2026-01-01')).toBe(1);
    expect(dayOfTerm('2026-01-01', '2026-11-22')).toBe(326);
    expect(termLength('2026-01-01', '2029-12-31')).toBe(1461);
    expect(dateOfDay('2022-01-01', 326)).toBe('2022-11-22');
  });
});

describe('promiseScore', () => {
  it('zero items: no score', () => {
    const s = promiseScore(pol([]));
    expect(s.score).toBeNull();
    expect(s.reason).toBe('no-denominator');
    expect(s.total).toBe(0);
  });

  it('fewer than 5 reviewed promise-type items: not enough data', () => {
    const items = [item('kept'), item('kept'), item('in_progress'), item('broken'), ...Array.from({ length: 10 }, () => item('not_started'))];
    const s = promiseScore(pol(items));
    expect(s.reviewed).toBe(4);
    expect(s.score).toBeNull();
    expect(s.reason).toBe('not-enough-data');
    expect(formatScore(s)).toBe('Not enough data yet');
  });

  it('actions never count', () => {
    const items = [...Array.from({ length: 20 }, () => item('kept', 'action')), item('kept')];
    const s = promiseScore(pol(items));
    expect(s.total).toBe(1);
    expect(s.score).toBeNull();
  });

  it('all not started on day 1: tiny weight, no score', () => {
    const items = Array.from({ length: 10 }, () => item('not_started', 'platform', { dates: { lastUpdated: '2026-01-01' } }));
    const s = promiseScore(pol(items, { reviewedThrough: '2026-01-01' }));
    expect(s.day).toBe(1);
    expect(s.w).toBeCloseTo(1 / 1461, 6);
    expect(s.den).toBeGreaterThan(0);
    expect(s.score).toBeNull();
    expect(s.reason).toBe('not-enough-data');
  });

  it('at term end not started counts fully (w = 1)', () => {
    const items = [...Array.from({ length: 5 }, () => item('kept')), ...Array.from({ length: 5 }, () => item('broken')), ...Array.from({ length: 10 }, () => item('not_started'))];
    const s = promiseScore(pol(items, { reviewedThrough: '2029-12-31' }));
    expect(s.day).toBe(1461);
    expect(s.w).toBe(1);
    expect(s.score).toBe(2.5);
    // past the end, w stays capped at 1
    expect(promiseScore(pol(items, { reviewedThrough: '2030-06-01' })).w).toBe(1);
  });

  it('reproduces the published Mamdani numbers (4.7 on day 326 of 1,461)', () => {
    const s = promiseScore(mamdani);
    expect(s.counts).toEqual({ kept: 4, in_progress: 55, stalled: 2, broken: 1, not_started: 21 });
    expect(s.day).toBe(326);
    expect(s.full).toBe(1461);
    expect(s.w).toBeCloseTo(0.223, 3);
    expect(s.score).toBe(4.7);
    expect(formatScore(s)).toBe('4.7');
  });

  it('reads status as of a date from history', () => {
    const a = item('kept', 'platform', { history: [{ date: '2026-02-01', status: 'in_progress' }, { date: '2026-06-01', status: 'kept' }] });
    const b = item('in_progress', 'platform', { dates: { lastUpdated: '2026-05-01' } }); // no history: one entry at lastUpdated
    const c = item('in_progress', 'promise', { dates: { promised: '2026-04-01', lastUpdated: '2026-04-15' } });
    expect(statusAsOf(a, '2026-01-15')).toBe('not_started');
    expect(statusAsOf(a, '2026-03-01')).toBe('in_progress');
    expect(statusAsOf(a, '2026-06-01')).toBe('kept');
    expect(statusAsOf(b, '2026-03-01')).toBe('not_started');
    expect(statusAsOf(c, '2026-03-01')).toBeNull(); // promised later: left out
    expect(statusAsOf(c, '2026-04-05')).toBe('not_started');
    expect(statusAsOf(c, '2026-04-20')).toBe('in_progress');

    const items = [a, b, c, ...Array.from({ length: 5 }, () => item('kept', 'platform', { history: [{ date: '2026-02-15', status: 'kept' }] }))];
    const march = promiseScore(pol(items), { asOf: '2026-03-01' });
    expect(march.counts).toEqual({ kept: 5, in_progress: 1, stalled: 0, broken: 0, not_started: 1 });
    expect(march.total).toBe(7); // c excluded
    const w = dayOfTerm('2026-01-01', '2026-03-01') / 1461;
    expect(march.score).toBe(Math.round((10 * 5.5) / (6 + w) * 10) / 10);
    const now = promiseScore(pol(items));
    expect(now.counts).toEqual({ kept: 6, in_progress: 2, stalled: 0, broken: 0, not_started: 0 });
  });
});
