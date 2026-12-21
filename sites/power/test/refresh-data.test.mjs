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

test('the ATB slice gives one value per figure, and they are the values in inputs.json', async () => {
  const picked = pickAtb(await atbRows());
  assert.deepEqual(picked.map((p) => p.id), ATB_FIGURES.map((f) => f.id));
  const d = data();
  for (const p of picked) assert.equal(d.figures[p.id].value, p.value, p.id);
  assert.equal(picked.find((p) => p.id === 'fom.nuc.us.atb').year, 2030, 'large nuclear has no value before 2030');
});

test('the Henry Hub pick is next year from the outlook, and it is the value in inputs.json', () => {
  const gas = pickGas(fixture('steo-sample.txt'));
  assert.deepEqual([gas.year, gas.issued], ['2027', '2026-12-08']);
  assert.equal(data().figures['gas.henryhub'].value, gas.value);
});

test('applying the same files changes no value, and only moves the two automatic sources', async () => {
  const d = data(); const before = data();
  const changed = apply(d, recorded(), { atb: pickAtb(await atbRows()), atbMeta: META, gas: pickGas(fixture('steo-sample.txt')), today: '2027-08-15' });
  assert.deepEqual(changed, []);
  for (const [k, s] of Object.entries(d.sources)) assert.equal(s.checked, s.how === 'automatic' ? '2027-08-15' : before.sources[k].checked, k);
});

test('a missing row, a changed unit, an out-of-range value and a jump of more than half each stop the run', async () => {
  const rows = await atbRows();
  assert.throws(() => pickAtb(rows.filter((r) => r.technology !== 'Nuclear')), /expected exactly one ATB row/);
  assert.throws(() => pickAtb(rows.map((r) => (r.core_metric_parameter === 'Fixed O&M' ? { ...r, units: '$/MW-yr' } : r))), /units/);
  assert.throws(() => pickAtb(rows.map((r) => (r.core_metric_parameter === 'CF' ? { ...r, value: '4' } : r))), /outside/);
  const atb = pickAtb(rows).map((p) => (p.id === 'fom.wind.us.atb' ? { ...p, value: p.value * 2 } : p));
  assert.throws(() => apply(data(), recorded(), { atb, atbMeta: META, today: '2027-08-15' }), /more than 50 percent/);
  await assert.rejects(readAtbRows(['not,the,right,columns', 'x,y,z,w']), /expected columns/);
  assert.throws(() => pickGas('{"series_id":"STEO.OTHER.A"}'), /no Henry Hub/);
});
