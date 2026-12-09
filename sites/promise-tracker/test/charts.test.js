import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { hbar, monthTicks, scoreBar, historyIsThin, monthlyProgress, progressOverTime, statusBar, statusBarData, topicBreakdown, topicRows } from '../src/charts.js';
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
    expect(rows.at(-1).asOf).toBe('2026-11-23');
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
  it('progress chart fills its column with real-size text, and has a title and table fallback', () => {
    const rows = monthlyProgress(mamdani);
    const { svg, table } = progressOverTime(rows);
    expect(svg).toContain('<svg class="pchart__plot" width="100%" height="200"');
    expect(svg).not.toMatch(/viewBox/);
    expect(svg).toMatch(/<rect class="st-[a-z_]+" x="[\d.]+%" y="[\d.]+" width="[\d.]+%"/);
    expect(svg).toMatch(/<title id="[^"]+">Promises with progress, by month\. At the end of Nov 2026: Done 4, Working on it 55/);
    expect(table).toContain('<th scope="row">Nov 2026</th><td>4</td><td>55</td><td>2</td><td>1</td>');
    expect(svg).not.toMatch(/style=/);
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
    const t = topicBreakdown(rows.slice(0, 3), { label: 'Promises by topic' });
    expect(t.svg).toContain('<ul class="hbars" aria-label="Promises by topic">');
    expect(t.svg).toContain(`<span class="hbars__label">${rows[0].label}</span>`);
    expect(t.table).toContain('<th scope="col">Working on it</th>');
  });
});

describe('bars', () => {
  it('a bar fills the column: segments are percentages of the full width', () => {
    const svg = hbar([{ cls: 'st-kept', value: 1 }, { cls: 'st-broken', value: 3 }], 4);
    expect(svg).toContain('width="100%"');
    expect(svg).toContain('<rect class="st-kept" x="0%" y="0" width="25%"');
    expect(svg).toContain('<rect class="st-broken" x="25%" y="0" width="75%"');
  });
  it('the score bar is a full-width track with the score as a share of 10', () => {
    expect(scoreBar(5.6)).toContain('<rect class="c-inkfill" x="0" y="0" width="56%"');
    expect(scoreBar(null)).not.toContain('c-inkfill');
  });
});

describe('month labels', () => {
  const months = (y0, n) => Array.from({ length: n }, (_, i) => {
    const y = y0 + Math.floor(i / 12); const m = (i % 12) + 1;
    return { label: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1], asOf: `${y}-${String(m).padStart(2, '0')}-28` };
  });

  it('short spans label every month, with the year on the first', () => {
    expect(monthTicks(months(2026, 5)).map((t) => t.text)).toEqual(['2026', 'Feb', 'Mar', 'Apr', 'May']);
  });
  it('a year labels every third month, with the year on January', () => {
    expect(monthTicks(months(2026, 11)).map((t) => t.text)).toEqual(['2026', 'Apr', 'Jul', 'Oct']);
  });
  it('a four-year term is labelled by year only, so labels never overlap', () => {
    expect(monthTicks(months(2022, 48)).map((t) => t.text)).toEqual(['2022', '2023', '2024', '2025']);
  });
  it('an eight-year term marks every other year as optional, so narrow charts can hide it', () => {
    const t = monthTicks(months(2014, 96));
    expect(t.map((x) => x.text)).toEqual(['2014', '2015', '2016', '2017', '2018', '2019', '2020', '2021']);
    expect(t.filter((x) => x.alt).map((x) => x.text)).toEqual(['2015', '2017', '2019', '2021']);
  });
  it('labels are at least three months apart', () => {
    for (const n of [6, 12, 30, 48, 96]) {
      const t = monthTicks(months(2022, n));
      for (let k = 1; k < t.length; k++) expect(t[k].i - t[k - 1].i).toBeGreaterThanOrEqual(n <= 6 ? 1 : 3);
    }
  });
});
