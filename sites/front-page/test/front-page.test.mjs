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

test('every box has a name, a description, a link on the hatethespurs domain, and and no per-box colours', () => {
  assert.ok(data.games.length > 0 && data.sites.length > 0);
  for (const s of all) {
    assert.ok(s.name && s.desc, `missing text for ${s.name}`);
    assert.match(s.href, /^https:\/\/[a-z][a-z0-9-]*\.hatethespurs\.com\/(#[a-z-]+)?$/, `bad link: ${s.href}`);
    assert.ok(!('fill' in s) && !('text' in s) && !('mark' in s), `${s.name}: boxes share one style`);
  }
});

test('no two boxes link to the same place, and no box links to the retired sites hub', () => {
  const hrefs = all.map((s) => s.href);
  assert.equal(new Set(hrefs).size, hrefs.length, 'duplicate link');
  assert.ok(!hrefs.some((h) => h.includes('sites.hatethespurs.com')));
});

test('the page links every box in order, and nothing else', () => {
  const html = render(data);
  const links = [...html.matchAll(/class="row" href="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(links, all.map((s) => s.href));
});

test('the page has one h1 and one list, with no section headings and no images (the only SVG is the row arrow)', () => {
  const html = render(data);
  const main = html.slice(html.indexOf('<main'), html.indexOf('</main>')); // the shared footer has its own list of links
  assert.equal((html.match(/<h1/g) || []).length, 1);
  assert.equal((main.match(/<ul/g) || []).length, 1);
  // The shared top bar carries the app icon as an <img>; the page itself has none.
  assert.doesNotMatch(html.replace(/<header class="nk-top">[\s\S]*?<\/header>/, ""), /<h2|<img|style="/);
});

test('the Worker has no route, so it cannot take over the bare domain', () => {
  const cfg = fs.readFileSync(path.join(app, 'wrangler.jsonc'), 'utf8').replace(/\/\/.*$/gm, '');
  assert.doesNotMatch(cfg, /"routes"|custom_domain/);
});

test('the design-system copy matches the source package', () => {
  const source = path.resolve(app, '../../packages/nk-design-system');
  for (const rel of ['css/tokens.css', 'css/base.css', 'css/components.css', 'css/chrome.css', 'fonts/geist-var.woff2']) {
    assert.deepEqual(
      fs.readFileSync(path.join(app, 'public/ds', rel)),
      fs.readFileSync(path.join(source, rel)),
      `${rel} drifted; re-copy from packages/nk-design-system and update ds.lock`,
    );
  }
});
