import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

const sw = readFileSync('public/sw.js', 'utf8');
const listed = new Set([...sw.split('const PRECACHE = [')[1].split('];')[0].matchAll(/'(\/[^']*)'/g)].map((m) => m[1]));

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

test('the service worker caches every file the game serves, except the page shell', () => {
  const served = walk('public')
    .map((p) => p.slice('public'.length))
    // The page shell is cached as '/', and the font licence is not needed to play.
    .filter((p) => !/\.html$/.test(p) && p !== '/sw.js' && !/LICENSE/.test(p));
  for (const path of served) assert.ok(listed.has(path), `${path} is not in sw.js FILES`);
});

test('every cached file exists', () => {
  for (const path of listed) {
    if (path === '/') continue;
    assert.ok(existsSync(join('public', path)), `${path} is listed but missing`);
  }
});

test('the cache version is the build-time placeholder; the deploy build stamps the content hash', () => {
  assert.match(sw, /^const VERSION = 'dev';$/m);
});

test('the service worker caches only good responses, never a 404 or a server error', () => {
  const sw = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
  assert.match(sw, /const storable = \(res\) => res && res\.ok && res\.status === 200/);
});
