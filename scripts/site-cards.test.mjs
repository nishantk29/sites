// The homepage shows each site from that site's card.json. A card that no longer matches its site fails here.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readCard, cardsCss } from '../sites/sites-hub/scripts/cards.mjs';

const hosts = fs.readdirSync(new URL('../sites/', import.meta.url)).filter((d) => fs.existsSync(new URL(`../sites/${d}/card.json`, import.meta.url)));

test('every site card matches its site', () => {
  for (const host of hosts) assert.doesNotThrow(() => readCard(host));
});

test('the homepage takes its colours and type from the cards', () => {
  const css = cardsCss([['demo', { light: { tint: '#fff', mark: '#000' }, dark: { tint: '#111', mark: '#eee' }, font: 'serif' }]]);
  assert.match(css, /:root\{--t-demo:#fff;--m-demo:#000\}/);
  assert.match(css, /:root\[data-theme="dark"\]\{--t-demo:#111;--m-demo:#eee\}/);
  assert.match(css, /\.site--demo \.site__name\{font-family:serif/);
});
