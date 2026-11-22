import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { compareChart, gauge, historyIsThin, monthlyProgress, progressOverTime, statusBar, statusBarData, topicBreakdown, topicRows } from '../src/charts.js';
import { promiseScore } from '../src/score.js';
import { ROOT } from './helpers.js';

const mamdani = JSON.parse(readFileSync(join(ROOT, 'data', 'politicians', 'zohran-mamdani.json'), 'utf8'));

describe('statusBar data', () => {
  it('splits 1000 units by count, skipping empty statuses', () => {
    const d = statusBarData({ kept: 1, in_progress: 2, stalled: 0, broken: 1, not_started: 0 });
    expect(d.total).toBe(4);
    expect(d.segments.map((s) => s.status)).toEqual(['kept', 'in_progress', 'broken']);
    expect(d.segments.reduce((a, s) => a + s.width, 0)).toBeCloseTo(1000);
    expect(d.segments[1].x).toBeCloseTo(250);
  });
  it('empty counts give no segments and a plain track', () => {
    expect(statusBarData({}).segments).toEqual([]);
    expect(statusBar({}).svg).toContain('nothing yet');
  });
  it('renders accessible SVG with plain labels and a legend, no inline styles', () => {
    const { svg, legend } = statusBar({ kept: 4, in_progress: 55, stalled: 2, broken: 1, not_started: 21 });
    expect(svg).toMatch(/role="img"/);
    expect(svg).toMatch(/<title id="[^"]+">[^<]*Done 4, Working on it 55, Stuck 2, Broken 1, Not started 21/);
    expect(legend).toContain('Working on it <b>55</b>');
    expect(svg + legend).not.toMatch(/style=/);
  });
});

describe('monthlyProgress', () => {
  it('has one row per month from term start to the review date, ending at the current counts', () => {
    const rows = monthlyProgress(mamdani);
    expect(rows.map((r) => r.label)).toEqual(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov']);
    expect(rows.at(-1).asOf).toBe('2026-11-22');
    const { counts } = promiseScore(mamdani);
    const last = rows.at(-1);
    expect([last.kept, last.in_progress, last.stalled, last.broken]).toEqual([counts.kept, counts.in_progress, counts.stalled, counts.broken]);
    for (let i = 1; i < rows.length; i++) {
      const sum = (r) => r.kept + r.in_progress + r.stalled + r.broken;
      expect(sum(rows[i])).toBeGreaterThanOrEqual(sum(rows[i - 1]));
    }
  });
  it('uses history when present', () => {
    const p = { termStart: '2026-01-01', reviewedThrough: '2026-03-10', items: [
      { section: 'platform', status: 'kept', dates: { lastUpdated: '2026-03-01' }, history: [{ date: '2026-01-20', status: 'in_progress' }, { date: '2026-03-01', status: 'kept' }] },
      { section: 'action', status: 'kept', dates: { lastUpdated: '2026-01-05' } },
    ] };
    const rows = monthlyProgress(p);
    expect(rows.map((r) => [r.label, r.kept, r.in_progress])).toEqual([['Jan', 0, 1], ['Feb', 0, 1], ['Mar', 1, 0]]);
    expect(historyIsThin(p)).toBe(false);
  });
  it('flags thin history for the real data (no step-by-step history yet)', () => {
    expect(historyIsThin(mamdani)).toBe(true);
  });
  it('progress chart has a title and table fallback, and a narrow variant', () => {
    const rows = monthlyProgress(mamdani);
    const wide = progressOverTime(rows); const narrow = progressOverTime(rows, { narrow: true });
    expect(wide.svg).toMatch(/viewBox="0 0 640 /);
    expect(narrow.svg).toMatch(/viewBox="0 0 360 /);
    expect(wide.svg).toMatch(/<title id="[^"]+">Promises with progress, by month\. At the end of Nov: Done 4, Working on it 55/);
    expect(wide.table).toContain('<th scope="row">Nov</th><td>4</td><td>55</td><td>2</td><td>1</td>');
  });
});

describe('topicRows', () => {
  it('counts promise-type items per topic, biggest first, with topic labels', () => {
    const rows = topicRows(mamdani);
    const promises = mamdani.items.filter((i) => i.section !== 'action');
    const housing = rows.find((r) => r.id === 'housing');
    expect(housing.label).toBe(mamdani.topics.find((t) => t.id === 'housing').label);
    expect(Object.values(housing.counts).reduce((a, b) => a + b, 0)).toBe(promises.filter((i) => i.topics.includes('housing')).length);
    const totals = rows.map((r) => Object.values(r.counts).reduce((a, b) => a + b, 0));
    expect([...totals].sort((a, b) => b - a)).toEqual(totals);
    const t = topicBreakdown(rows.slice(0, 3));
    expect(t.svg).toMatch(/role="img"/);
    expect(t.table).toContain('<th scope="col">Working on it</th>');
  });
});

describe('gauge and compare', () => {
  it('gauge states the score in its title, and handles no score', () => {
    expect(gauge(4.7)).toContain('Promise score: 4.7 out of 10');
    expect(gauge(null)).toContain('not enough data yet');
    expect(gauge(4.7)).not.toMatch(/gradient/i);
  });
  it('compare chart shows a dashed placeholder for people without data', () => {
    const svg = compareChart([{ name: 'A', score: 4.7 }, { name: 'B', score: null, note: 'Not gathered yet' }]);
    expect(svg).toContain('A 4.7; B not gathered yet');
    expect(svg).toContain('class="c-dash"');
  });
});
