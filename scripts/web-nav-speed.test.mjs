// Faster navigation, as progressive enhancement (docs/design-standard.md, "Speed"): the cross-document view transition
// (reduced-motion guarded) in the shared CSS, and the same-origin hover prefetch rules.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { prefetchTarget } from '../packages/game-kit/prefetch.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');
const ORIGIN = 'https://gamenight.hatethespurs.com';
const HERE = `${ORIGIN}/`;

for (const rel of ['packages/game-kit/family.css', 'packages/nk-design-system/css/chrome.css']) {
  test(`${rel} turns on view transitions only without reduced motion`, () => {
    const css = read(rel);
    assert.match(css, /@media \(prefers-reduced-motion:\s*no-preference\)\s*\{\s*@view-transition\s*\{\s*navigation:\s*auto\s*\}\s*\}/);
    // the cross-fade uses the one short hover token (160ms, under the 400ms UI cap), with the one ease
    assert.match(css, /::view-transition-old\(root\),::view-transition-new\(root\)\{animation-duration:var\(--[fn]k?-?ix-hover-ms\)/);
  });
}

test('prefetch takes a plain same-origin page link', () => {
  assert.equal(prefetchTarget('/help', { origin: ORIGIN, here: HERE }), `${ORIGIN}/help`);
  assert.equal(prefetchTarget('help/', { origin: ORIGIN, here: HERE }), `${ORIGIN}/help/`);
});

test('prefetch skips query strings, api, actions, downloads, new tabs, other origins and assets', () => {
  const o = { origin: ORIGIN, here: HERE };
  assert.equal(prefetchTarget('/help?x=1', o), null);
  assert.equal(prefetchTarget('/api/rooms', o), null);
  assert.equal(prefetchTarget('/ws/room', o), null);
  assert.equal(prefetchTarget('/add', o), null);
  assert.equal(prefetchTarget('/games/remove/3', o), null);
  assert.equal(prefetchTarget('/help', { ...o, attrs: { download: '' } }), null);
  assert.equal(prefetchTarget('/help', { ...o, attrs: { target: '_blank' } }), null);
  assert.equal(prefetchTarget('/help', { ...o, attrs: { 'data-action': 'x' } }), null);
  assert.equal(prefetchTarget('/help', { ...o, attrs: { 'data-no-prefetch': '' } }), null);
  assert.equal(prefetchTarget('https://example.com/help', o), null);
  assert.equal(prefetchTarget('mailto:me@example.com', o), null);
  assert.equal(prefetchTarget('/app.css', o), null);
  assert.equal(prefetchTarget('/#top', { origin: ORIGIN, here: `${ORIGIN}/` }), null);
});
