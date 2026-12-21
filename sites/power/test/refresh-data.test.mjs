// The yearly refresh script, run against small cuts of the real files (test/fixtures): a slice of the NLR ATB 2025 v2.0.0
// summary CSV and the Henry Hub line of the EIA STEO bulk file issued 2026-12-08. No network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ATB_FIGURES, splitCsv, readAtbRows, pickAtb, pickGas, apply } from '../scripts/refresh-data.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const fixture = (f) => fs.readFileSync(path.join(here, 'fixtures', f), 'utf8');
const data = () => JSON.parse(fs.readFileSync(path.join(here, '../public/data/inputs.json'), 'utf8'));
const recorded = () => JSON.parse(fs.readFileSync(path.join(here, 'source-values.json'), 'utf8'));
const atbRows = () => readAtbRows(fixture('atb-sample.csv').split('\n'));
const META = { edition: 2025, version: 'v2.0.0', date: '2026-11-13' };

test('a CSV record with quoted commas and doubled quotes splits into its fields', () => {
  assert.deepEqual(splitCsv('a,"b, c","d ""e""",'), ['a', 'b, c', 'd "e"', '']);
});

// The values in the fixtures themselves. A later refresh changes inputs.json, not these files, so the test still passes after it.
const IN_FIXTURE = { 'fom.wind.us.atb': 40.74, 'cf.wind.us': 44.1, 'fom.woff.us.atb': 87.03, 'cf.woff.us': 46.4, 'fom.nuc.us.atb': 143.91, 'cf.nuc.us': 93 };

test('the ATB slice gives one value per figure', async () => {
  const picked = pickAtb(await atbRows());
  assert.deepEqual(picked.map((p) => p.id), ATB_FIGURES.map((f) => f.id));
  assert.deepEqual(Object.fromEntries(picked.map((p) => [p.id, p.value])), IN_FIXTURE);
  assert.equal(picked.find((p) => p.id === 'fom.nuc.us.atb').year, 2030, 'large nuclear has no value before 2030');
});

test('the Henry Hub pick is next year from the outlook', () => {
  const gas = pickGas(fixture('steo-sample.txt'));
  assert.deepEqual([gas.value, gas.year, gas.issued], [2.91, '2027', '2026-12-08']);
});

// Data with the fixture's values in it, whatever inputs.json holds today.
const seeded = () => { const d = data(); for (const [id, v] of Object.entries(IN_FIXTURE)) d.figures[id].value = v; d.figures['gas.henryhub'].value = 2.91; return d; };

test('applying the same files changes no value, and only moves the two automatic sources', async () => {
  const d = seeded(); const before = seeded();
  const changed = apply(d, recorded(), { atb: pickAtb(await atbRows()), atbMeta: META, gas: pickGas(fixture('steo-sample.txt')), today: '2027-08-15' });
  assert.deepEqual(changed, []);
  for (const [k, s] of Object.entries(d.sources)) assert.equal(s.checked, s.how === 'automatic' ? '2027-08-15' : before.sources[k].checked, k);
});

test('a changed value is written with its source, link and date, and reported', async () => {
  const d = seeded(); d.figures['cf.wind.us'].value = 40;
  const changed = apply(d, recorded(), { atb: pickAtb(await atbRows()), atbMeta: META, today: '2027-08-15' });
  assert.deepEqual(changed, ['cf.wind.us']);
  const f = d.figures['cf.wind.us'];
  assert.deepEqual([f.value, f.url, f.date, f.kind], [44.1, 'https://atb.nlr.gov/electricity/2025/data', '2026-11-13', 'published']);
});

test('a missing row, a changed unit, an out-of-range value and a jump of more than half each stop the run', async () => {
  const rows = await atbRows();
  assert.throws(() => pickAtb(rows.filter((r) => r.technology !== 'Nuclear')), /expected exactly one ATB row/);
  assert.throws(() => pickAtb(rows.map((r) => (r.core_metric_parameter === 'Fixed O&M' ? { ...r, units: '$/MW-yr' } : r))), /units/);
  assert.throws(() => pickAtb(rows.map((r) => (r.core_metric_parameter === 'CF' ? { ...r, value: '4' } : r))), /outside/);
  const atb = pickAtb(rows).map((p) => (p.id === 'fom.wind.us.atb' ? { ...p, value: p.value * 2 } : p));
  assert.throws(() => apply(seeded(), recorded(), { atb, atbMeta: META, today: '2027-08-15' }), /more than 50 percent/);
  await assert.rejects(readAtbRows(['not,the,right,columns', 'x,y,z,w']), /expected columns/);
  assert.throws(() => pickGas('{"series_id":"STEO.OTHER.A"}'), /no Henry Hub/);
});
