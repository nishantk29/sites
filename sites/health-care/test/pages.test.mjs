import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { TO, total, fromTotals } from '../pages/money.mjs';
import { SCENARIOS, settle, totals } from '../pages/visit.mjs';
import { youPay } from '../pages/paying.mjs';

const pub = new URL('../public/', import.meta.url);
const pages = readdirSync(pub, { recursive: true }).filter((f) => f.endsWith('.html'));
const read = (f) => readFileSync(new URL(f, pub), 'utf8');

test('the money picture adds up to the published 2024 totals (billions)', () => {
  assert.ok(Math.abs(total - 5278.6) < 1, `total ${total}`);
  const published = [1644.6, 1118.0, 962.7, 556.6, 996.8];
  fromTotals.forEach((v, i) => assert.ok(Math.abs(v - published[i]) < 1, `payer ${i}: ${v}`));
  const hospitals = TO[0][1].reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(hospitals - 1634.7) < 1);
});

test('every link to this site goes to a page and an anchor that exist', () => {
  for (const file of pages) {
    for (const [, path, hash] of read(file).matchAll(/href="(\/[^"#]*)(?:#([^"]+))?"/g)) {
      const target = path.endsWith('/') ? `${path.slice(1)}index.html` : path.slice(1);
      assert.ok(existsSync(new URL(target, pub)), `${file}: ${path}`);
      if (hash) assert.ok(read(target).includes(`id="${hash}"`), `${file}: ${path}#${hash}`);
    }
  }
});

test('no page repeats an id', () => {
  for (const file of pages) {
    const ids = [...read(file).matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(ids).size, ids.length, file);
  }
});

test('the worked example adds up in every situation', () => {
  for (const [k] of SCENARIOS) {
    for (const r of settle(k)) assert.equal(r.you + r.plan + r.off, r.billed, k);
  }
  assert.equal(totals('new').you, 2110);
  assert.equal(totals('new').plan, 620);
  assert.equal(totals('met').you, 546);
  assert.equal(totals('none').you, totals('none').billed);
});

test('the example year of care follows its stated plan', () => {
  assert.equal(youPay(1000), 1000);
  assert.equal(youPay(6000), 2764);
  assert.equal(youPay(40000), 6000);
});

test('every section page names the United States in its main heading', () => {
  for (const path of ['', 'visit/', 'paying/', 'care/', 'drugs/', 'rules/', 'training/', 'fields/', 'words/']) {
    const html = readFileSync(new URL(`../public/${path}index.html`, import.meta.url), 'utf8');
    assert.match(html.match(/<h1>(.*?)<\/h1>/s)[1], /\bUS\b|United States/, `/${path}`);
  }
});
