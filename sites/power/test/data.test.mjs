// Every number on the page comes from public/data/inputs.json, and every one must say where it came from.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const raw = fs.readFileSync(path.join(here, '../public/data/inputs.json'), 'utf8');
const data = JSON.parse(raw);
const figs = Object.values(data.figures);

test('every figure with a value has a unit, source name, https link, date and kind', () => {
  for (const f of figs.filter((x) => x.value !== null)) {
    assert.equal(typeof f.value, 'number', f.id);
    for (const k of ['unit', 'source', 'url', 'date', 'kind', 'label']) assert.ok(f[k], `${f.id} lacks ${k}`);
    assert.match(f.url, /^https:\/\//, f.id);
    assert.match(f.date, /^\d{4}-\d{2}(-\d{2})?$/, `${f.id} date`);
    assert.ok(['published', 'my calculation', 'estimate'].includes(f.kind), `${f.id} kind ${f.kind}`);
  }
});

test('an estimate or a calculation says what it was derived from', () => {
  for (const f of figs.filter((x) => x.kind === 'estimate')) assert.ok(f.basis && f.basis.length > 20, `${f.id} needs a basis`);
  for (const f of figs.filter((x) => x.kind === 'my calculation')) assert.ok(f.formula, `${f.id} needs a formula`);
});

test('a missing figure is null and says what was searched', () => {
  for (const f of figs.filter((x) => x.value === null)) {
    assert.equal(f.kind, 'not found', f.id);
    assert.ok(f.searched, `${f.id} needs a note on what was searched`);
  }
});

test('every id used by a case exists', () => {
  for (const plant of Object.values(data.cases)) for (const mk of Object.keys(data.markets)) {
    const c = plant[mk];
    assert.ok(c, `${mk} missing a case`);
    const ids = [...c.capex, ...c.fom, c.vom, c.hr, c.cf, c.net, c.lead].filter(Boolean);
    for (const id of ids) assert.ok(data.figures[id], `missing figure ${id}`);
  }
  for (const id of Object.values(data.defaults)) assert.ok(data.figures[id], id);
  for (const byPlant of Object.values(data.adders ?? {})) for (const id of Object.values(byPlant)) assert.ok(data.figures[id], id);
});

test('every market has a name and a figure set for every plant, with a lead time', () => {
  for (const [mk, m] of Object.entries(data.markets)) assert.ok(m.name, mk);
  for (const [plant, pc] of Object.entries(data.cases)) for (const mk of Object.keys(data.markets)) {
    const c = pc[mk];
    // A market with no regional capital cost is allowed: the page shows No sourced figure for it.
    assert.ok(c.fom.length > 0, `${plant} ${mk} has no fixed O&M`);
    assert.ok(c.cf, `${plant} ${mk} has no capacity factor`);
    assert.ok(c.lead, `${plant} ${mk} has no lead time`);
    assert.equal(c.hr === null, !pc.gas, `${plant} ${mk} heat rate must match gas`);
  }
});

test('a US national figure is labelled as national in its label', () => {
  for (const f of figs.filter((x) => x.id.includes('.us.'))) assert.match(f.label, /US/, f.id);
});

test('the breakeven total computes for every plant and market', async () => {
  const { breakeven, midpoint } = await import('../public/js/calc.js');
  const val = (id) => data.figures[id].value;
  const gas = val(data.defaults.gas);
  const rate = val(data.defaults.rate) / 100;
  const life = val(data.defaults.life);
  const mid = (ids) => { const v = ids.map(val); return midpoint(Math.min(...v), Math.max(...v)); };
  for (const [plant, pc] of Object.entries(data.cases)) for (const mk of Object.keys(data.markets)) {
    const c = pc[mk];
    if (c.capex.length === 0) continue; // No sourced figure: nothing to compute.
    const be = breakeven({
      capex: mid(c.capex), fom: mid(c.fom), vom: val(c.vom), heatRate: c.hr ? val(c.hr) / 1000 : 0,
      gas: pc.gas ? gas : 0, cf: val(c.cf) / 100, r: rate, n: life,
    });
    assert.ok(Number.isFinite(be) && be > 0, `${plant} ${mk} breakeven ${be}`);
  }
});

test('no em dash and no company names anywhere in the data', () => {
  assert.ok(!raw.includes('—'), 'em dash found');
  const labels = figs.map((f) => `${f.label} ${f.source} ${f.note ?? ''} ${f.basis ?? ''}`).join('\n');
  assert.ok(!/NRG|LS Power|Jack County|Entergy|Dominion Energy|NV Energy/.test(labels), 'company name in a label');
});

test('no market shows a figure without its own source, date and label', () => {
  for (const [plant, pc] of Object.entries(data.cases)) for (const [mk, c] of Object.entries(pc).filter(([k]) => k in data.markets)) {
    for (const id of c.capex) {
      const f = data.figures[id];
      assert.ok(f && f.value !== null, `${plant} ${mk} capital cost ${id} has no value`);
      assert.ok(!id.includes('.us.'), `${plant} ${mk} uses a US national capital cost ${id} as if it were the market's`);
      assert.ok(f.source && f.url && f.date && f.tag, `${plant} ${mk} ${id} lacks source, url, date or label`);
    }
    for (const id of [...c.fom, c.vom, c.cf, c.lead, c.hr].filter(Boolean)) {
      const f = data.figures[id];
      assert.ok(f && f.value !== null && f.source && f.url && f.date && f.tag, `${plant} ${mk} ${id} lacks source, url, date or label`);
      if (id.includes('.us.') || f.kind === 'my calculation') assert.ok(/US|national/i.test(f.label) || f.formula, `${id} is not labelled as US`);
    }
  }
});

test('the calculator covers the eight markets, and only MISO lists a grid connection cost', () => {
  assert.deepEqual(Object.keys(data.markets), ['pjm', 'ercot', 'miso', 'caiso', 'nyiso', 'isone', 'spp', 'serc']);
  assert.deepEqual(Object.keys(data.adders), ['miso']);
  for (const id of Object.values(data.adders.miso)) assert.equal(data.figures[id].unit, '$/kW', id);
  // outside PJM and ERCOT every build cost is an EIA regional figure, and running costs are the national ones
  for (const mk of ['miso', 'caiso', 'nyiso', 'isone', 'spp', 'serc']) for (const [plant, pc] of Object.entries(data.cases)) {
    for (const id of pc[mk].capex) assert.match(data.figures[id].source, /^EIA/, `${plant} ${mk} ${id}`);
    assert.deepEqual(pc[mk].fom, pc.ercot.fom.filter((id) => !/\.(tre|pjm)\./.test(id)), `${plant} ${mk} fixed running cost`);
  }
});
