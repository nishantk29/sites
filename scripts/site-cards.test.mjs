// The homepage shows each site from that site's own card.json. A site whose card no longer matches it fails here, on the pull
// request that changed the site.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { cardsCss, contrast, lettered, loadSites, placeArt } from '../sites/sites-hub/scripts/cards.mjs';

const sites = loadSites(); // throws, naming the site and what is wrong

test('every site on the homepage has a card that matches it', () => {
  assert.ok(sites.length >= 7);
  for (const s of sites) assert.ok(contrast(s.light.ink, s.light.tint) >= 4.5 && contrast(s.dark.ink, s.dark.tint) >= 4.5, s.host);
});

test('the homepage has the letters of each name in the typeface the site uses now', () => {
  const old = sites.filter((s) => s.font?.file && !lettered(s)).map((s) => s.name);
  assert.deepEqual(old, [], 'a name or a typeface changed: run node tools/names.mjs in sites/sites-hub');
});

test('a new site needs only its card and a line in data/sites.json', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cards-'));
  const still = path.join(dir, 'a.svg');
  fs.writeFileSync(still, '<svg xmlns="http://www.w3.org/2000/svg"/>');
  const look = { tint: '#fff', ink: '#000', soft: ['#111', '#222'], mark: '#00f', deep: false };
  const site = { host: 'demo', light: look, dark: { ...look, tint: '#000', ink: '#fff', deep: true }, art: { light: still, dark: still } };
  const placed = placeArt([site], path.join(dir, 'out')), css = cardsCss([site], placed);
  assert.deepEqual(fs.readdirSync(path.join(dir, 'out')).sort(), ['demo-dark.svg', 'demo.svg']);
  assert.match(css, /\.site--demo,\.jump--demo,:root\[data-showing="demo"\] \.walk\{--tint:var\(--t-demo\)/);
  assert.match(css, /content:url\("\/art\/cards\/demo-dark\.svg"\)/);
  fs.rmSync(dir, { recursive: true });
});
