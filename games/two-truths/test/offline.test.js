import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';

const sw = readFileSync('public/sw.js', 'utf8');
const files = [...sw.match(/const FILES = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);

test('every file the service worker caches exists (the root is the index page)', () => {
  for (const f of files) {
    if (f === '/') continue;
    assert.ok(existsSync(`public${f}`), `missing public${f}`);
  }
});

test('every script module in public/js is cached, so the game works offline', () => {
  for (const name of readdirSync('public/js')) {
    assert.ok(files.includes(`/js/${name}`), `/js/${name} is not in FILES`);
  }
});

test('the cache version changed from the starter', () => {
  assert.doesNotMatch(sw, /two-truths-v1'/);
});
