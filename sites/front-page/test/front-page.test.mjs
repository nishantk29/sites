// Checks the front page data and output, and that the design-system copy has not drifted.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { render } from '../scripts/render.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const app = path.resolve(here, '..');
const data = JSON.parse(fs.readFileSync(path.join(app, 'data/groups.json'), 'utf8'));
const all = [...data.games, ...data.sites];

test('both groups exist and every host is unique and a plain subdomain label', () => {
  assert.ok(data.games.length > 0 && data.sites.length > 0);
  const hosts = all.map((s) => s.host);
  assert.equal(new Set(hosts).size, hosts.length, 'duplicate host');
  for (const h of hosts) assert.match(h, /^[a-z][a-z0-9-]*$/, `bad host label: ${h}`);
});

test('the page links every host in both groups, in order, and nothing else', () => {
  const html = render(data);
  const links = [...html.matchAll(/href="https:\/\/([a-z0-9-]+)\.hatethespurs\.com\/"/g)].map((m) => m[1]);
  assert.deepEqual(links, all.map((s) => s.host));
});

test('the page has two headed sections, Games and Sites, and a single h1', () => {
  const html = render(data);
  assert.match(html, /<h2 class="title2" id="games">Games<\/h2>/);
  assert.match(html, /<h2 class="title2" id="sites">Sites<\/h2>/);
  assert.equal((html.match(/<h1/g) || []).length, 1);
});

test('the Worker has no route, so it cannot take over the bare domain', () => {
  const cfg = fs.readFileSync(path.join(app, 'wrangler.jsonc'), 'utf8').replace(/\/\/.*$/gm, '');
  assert.doesNotMatch(cfg, /"routes"|custom_domain/);
});

test('the design-system copy matches the source package', () => {
  const source = path.resolve(app, '../../packages/nk-design-system');
  for (const rel of ['css/tokens.css', 'css/base.css', 'css/components.css', 'fonts/inter-latin-wght-normal.woff2']) {
    assert.deepEqual(
      fs.readFileSync(path.join(app, 'public/ds', rel)),
      fs.readFileSync(path.join(source, rel)),
      `${rel} drifted; re-copy from packages/nk-design-system and update ds.lock`,
    );
  }
});
