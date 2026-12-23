import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ACTION_WEIGHT_SHARE_CAP, dateOfDay, dayOfTerm, formatScore, inferredScope, inferredStage, promiseScore, SCOPE_WEIGHT, STAGE_CREDIT, stagedScore, statusAsOf, termLength } from '../src/score.js';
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

  it('reproduces the published Mamdani numbers (4.7 on day 327 of 1,461); actions still do not count', () => {
    // As published on 2026-11-23, rebuilt from the status history; later readings must not rewrite it.
    const s = promiseScore(mamdani, { asOf: '2026-11-23' });
    expect(s.counts).toEqual({ kept: 4, in_progress: 55, stalled: 2, broken: 1, not_started: 21 });
    expect(s.day).toBe(327);
    expect(s.full).toBe(1461);
    expect(s.w).toBeCloseTo(327 / 1461, 6);
    expect(s.score).toBe(4.7);
    expect(formatScore(s)).toBe('4.7');
    expect(mamdani.items.filter((i) => i.id === 'act-citi-bike-member-cap' || i.id === 'act-empire-bin-rollout')).toHaveLength(2);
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

describe('stagedScore', () => {
  it('maps stages and scope defaults', () => {
    expect(inferredStage('kept')).toBe('in_effect');
    expect(inferredStage('in_progress')).toBe('rolling_out');
    expect(inferredStage('stalled')).toBe('announced');
    expect(inferredStage('not_started')).toBe('none');
    expect(inferredStage('broken')).toBe('none');
    expect(STAGE_CREDIT.announced).toBe(0.15);
    expect(STAGE_CREDIT.funded).toBe(0.4);
    expect(STAGE_CREDIT.rolling_out).toBe(0.7);
    expect(STAGE_CREDIT.in_effect).toBe(1);
    expect(SCOPE_WEIGHT.narrow).toBe(1);
    expect(SCOPE_WEIGHT.major).toBe(2);
    expect(SCOPE_WEIGHT.citywide).toBe(3);
    expect(inferredScope({ id: 'a', section: 'platform' }, { featured: ['a'] })).toBe('citywide');
    expect(inferredScope({ id: 'b', section: 'action' })).toBe('narrow');
    expect(inferredScope({ id: 'c', section: 'platform' })).toBe('major');
    expect(inferredScope({ id: 'd', section: 'action', scope: 'citywide' })).toBe('citywide');
  });

  it('kept citywide = 10, announced citywide = 1.5, none = 0, broken stays in the denominator at 0 credit', () => {
    const items = [
      item('kept', 'platform', { id: 'a', scope: 'citywide' }),
      item('kept', 'platform', { id: 'b', scope: 'citywide' }),
      item('kept', 'platform', { id: 'c', scope: 'citywide' }),
      item('kept', 'platform', { id: 'd', scope: 'citywide' }),
      item('kept', 'platform', { id: 'e', scope: 'citywide' }),
    ];
    expect(stagedScore(pol(items)).score).toBe(10);
    const announced = items.map((it, i) => ({ ...it, status: i === 0 ? 'kept' : 'in_progress', stage: i === 0 ? 'in_effect' : 'announced', scope: 'citywide' }));
    // 3 + 4*3*0.15 = 3 + 1.8 = 4.8, den 15, 10*4.8/15 = 3.2
    expect(stagedScore(pol(announced)).score).toBe(3.2);
    const withBroken = [...items, item('broken', 'platform', { id: 'f', scope: 'citywide' })];
    // num 15, den 18, 10*15/18 = 8.333 → 8.3
    expect(stagedScore(pol(withBroken)).score).toBe(8.3);
  });

  it('caps action weight at 25% of promise weight so announcements cannot inflate the score unboundedly', () => {
    const promises = Array.from({ length: 5 }, () => item('kept', 'platform', { scope: 'citywide' })); // Wp = 15
    const actions = Array.from({ length: 40 }, () => item('kept', 'action', { scope: 'citywide' })); // Wa = 120, cap = 3.75
    const s = stagedScore(pol([...promises, ...actions]));
    expect(s.actionCap).toBeCloseTo(15 * ACTION_WEIGHT_SHARE_CAP, 6);
    expect(s.actionScale).toBeCloseTo((15 * ACTION_WEIGHT_SHARE_CAP) / 120, 6);
    expect(s.score).toBe(10); // all in effect, cap does not change a unanimous 10
    // Five announced citywide promises (reviewed, 15% credit) plus many done
    // actions would be ~9.1 without the cap and 3.2 with it.
    const announced = Array.from({ length: 5 }, () => item('in_progress', 'platform', { scope: 'citywide', stage: 'announced' }));
    const padded = stagedScore(pol([...announced, ...actions]));
    expect(padded.reviewed).toBe(5);
    expect(padded.score).toBe(3.2);
    expect(padded.score).toBeLessThan(5);
  });

  it('actions alone, or fewer than 5 reviewed promises, are not enough data', () => {
    expect(stagedScore(pol(Array.from({ length: 20 }, () => item('kept', 'action')))).score).toBeNull();
    const four = [item('kept'), item('kept'), item('kept'), item('kept')];
    expect(stagedScore(pol(four)).reason).toBe('not-enough-data');
  });

  it('uses the same rules for every politician and keeps the old Mamdani score computable', () => {
    expect(promiseScore(mamdani, { asOf: '2026-11-23' }).score).toBe(4.7);
    const a = stagedScore(mamdani);
    const clone = { ...mamdani, id: 'someone-else', name: 'Other Official' };
    expect(stagedScore(clone).score).toBe(a.score);
    expect(a.score).not.toBeNull();
    expect(a.reviewed).toBeGreaterThanOrEqual(5);
    const citi = a.rows.find((r) => r.id === 'act-citi-bike-member-cap');
    const bins = a.rows.find((r) => r.id === 'act-empire-bin-rollout');
    expect(citi.stage).toBe('announced');
    expect(citi.credit).toBe(0.15);
    expect(citi.scope).toBe('major');
    expect(bins.stage).toBe('rolling_out');
    expect(bins.credit).toBe(0.7);
    expect(bins.scope).toBe('citywide');
  });
});
