// Re-asserts every published figure against the value recorded from its cited source table (test/source-values.json).
// The excerpt holds numbers, table names, locations and URLs only. If a source value changes, update both files together.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(fs.readFileSync(path.join(here, '../public/data/inputs.json'), 'utf8'));
const excerpt = JSON.parse(fs.readFileSync(path.join(here, 'source-values.json'), 'utf8'));
const published = Object.entries(data.figures).map(([id, f]) => ({ ...f, id })).filter((f) => f.kind === 'published' && f.value !== null);

test('every published figure has a recorded source value, table and location', () => {
  for (const f of published) {
    const e = excerpt.figures[f.id];
    assert.ok(e, `${f.id} has no entry in source-values.json`);
    assert.ok(e.source && e.where && /^https:\/\//.test(e.url), `${f.id} entry lacks source, location or url`);
  }
});

test('every published figure equals the value read from its source', () => {
  for (const f of published) assert.equal(f.value, excerpt.figures[f.id].value, `${f.id} shows ${f.value}, source says ${excerpt.figures[f.id].value}`);
});

test('a figure links to the same URL its source value was read from', () => {
  for (const f of published) assert.equal(f.url, excerpt.figures[f.id].url, `${f.id} url`);
});

test('no entry is left behind for a figure that no longer exists', () => {
  for (const id of Object.keys(excerpt.figures)) assert.ok(data.figures[id], `${id} is in source-values.json but not in inputs.json`);
});

test('PJM combined cycle regional capital costs are the EIA multi-shaft Table 4 values', () => {
  const v = (id) => data.figures[id].value;
  assert.deepEqual(['pjme', 'pjmw', 'pjmc', 'pjmd'].map((r) => v(`capex.ccgt.${r}.eia`)), [1138, 1002, 1262, 1044]);
  assert.deepEqual(['pjme', 'pjmw', 'pjmc', 'pjmd'].map((r) => v(`capex.ccgt.${r}.t4`)), [1196, 1055, 1325, 1098]);
  for (const r of ['pjme', 'pjmw', 'pjmc', 'pjmd']) assert.match(data.figures[`capex.ccgt.${r}.eia`].label, /multi-shaft/);
  for (const r of ['pjme', 'pjmw', 'pjmc', 'pjmd']) assert.match(data.figures[`capex.ccgt.${r}.t4`].label, /single-shaft/);
});

test('the Lazard link is not the dead address', () => {
  for (const [id, f] of Object.entries(data.figures)) assert.ok(!(f.url ?? '').includes('sdvdrvc5'), `${id} still uses the dead Lazard link`);
});

test('a combined cycle capital cost and its variable O&M use the same plant configuration', () => {
  for (const [mk, c] of Object.entries(data.cases.ccgt).filter(([k]) => k in data.markets)) {
    const single = c.capex.some((id) => /single-shaft/.test(data.figures[id].label));
    const multi = c.capex.some((id) => /multi-shaft/.test(data.figures[id].label));
    if (single) assert.match(data.figures[c.vom].label, /single-shaft/, `${mk} variable O&M`);
    if (multi && !single) assert.match(data.figures[c.vom].label, /multi-shaft/, `${mk} variable O&M`);
  }
});

test('a capacity factor derived from a Lazard range is that range midpoint', () => {
  for (const [id, e] of Object.entries(excerpt.derived)) assert.equal(data.figures[id].value, e.value, id);
  assert.equal((55 + 30) / 2, excerpt.derived['cf.wind.us'].value);
  assert.equal((55 + 45) / 2, excerpt.derived['cf.woff.us'].value);
  assert.equal((94 + 89) / 2, excerpt.derived['cf.nuc.us'].value);
});
