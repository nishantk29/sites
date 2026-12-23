import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { TO, total, fromTotals } from '../pages/money.mjs';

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
