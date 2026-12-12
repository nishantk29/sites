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
  for (const plant of Object.values(data.cases)) for (const mk of ['pjm', 'ercot']) {
    const c = plant[mk];
    const ids = [...c.capex, ...c.fom, c.vom, c.hr, c.cf, c.net].filter(Boolean);
    for (const id of ids) assert.ok(data.figures[id], `missing figure ${id}`);
  }
  for (const id of Object.values(data.defaults)) assert.ok(data.figures[id], id);
});

test('no em dash and no company names anywhere in the data', () => {
  assert.ok(!raw.includes('—'), 'em dash found');
  const labels = figs.map((f) => `${f.label} ${f.source} ${f.note ?? ''} ${f.basis ?? ''}`).join('\n');
  assert.ok(!/NRG|LS Power|Jack County|Entergy|Dominion Energy|NV Energy/.test(labels), 'company name in a label');
});
