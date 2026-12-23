// The Worker in front of the pages: the security headers on every answer, the one inline script its policy allows,
// and the address the site is served at. The policy lets a page load only this site's own files, so the last test
// fails here, not on the live site, when a page starts to need a file from somewhere else.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import worker from '../src/worker.js';

const site = new URL('../', import.meta.url);
const read = (f) => readFileSync(new URL(f, site), 'utf8');
const files = (dir, ext) => readdirSync(new URL(dir, site), { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? files(`${dir}${e.name}/`, ext) : e.name.endsWith(ext) ? [`${dir}${e.name}`] : []);
const pages = files('public/', '.html');

const answer = async (status = 200) => {
  const env = { ASSETS: { fetch: async () => new Response('<p>page</p>', { status, headers: { 'content-type': 'text/html' } }) } };
  return worker.fetch(new Request('https://battles.hatethespurs.com/cannae/'), env);
};

test('every answer carries the security headers, and the page itself passes through unchanged', async () => {
  for (const status of [200, 404]) {
    const res = await answer(status);
    assert.equal(res.status, status);
    assert.equal(await res.text(), '<p>page</p>');
    assert.equal(res.headers.get('content-type'), 'text/html');
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.match(res.headers.get('strict-transport-security'), /max-age=\d{8}/);
    assert.ok(res.headers.get('referrer-policy'));
    assert.match(res.headers.get('content-security-policy'), /frame-ancestors 'none'/);
  }
});

test('the policy allows the inline script in each page by its hash, and nothing else inline', async () => {
  const policy = (await answer()).headers.get('content-security-policy');
  assert.doesNotMatch(policy, /unsafe-inline|unsafe-eval/);
  assert.ok(pages.length >= 13, `expected the home, help, 404 and ten battle pages, found ${pages.length}`);
  for (const page of pages) {
    const html = read(page);
    for (const [, body] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
      const hash = `'sha256-${createHash('sha256').update(body).digest('base64')}'`;
      assert.ok(policy.includes(hash), `${page}: its inline script needs ${hash} in script-src (src/worker.js)`);
    }
    assert.doesNotMatch(html, /<style[\s>]| style="| on[a-z]+="/, `${page}: inline styles and handlers are blocked by the policy`);
  }
});

test('pages and scripts load only this site\'s own files, as the policy requires', () => {
  for (const page of pages) {
    assert.doesNotMatch(read(page), /<(?:script|link|img|source|iframe)\b[^>]*\b(?:src|href)="(?:https?:)?\/\//, `${page} loads a file from another address`);
  }
  for (const f of [...files('public/js/', '.js'), ...files('public/css/', '.css'), 'public/site.css']) {
    assert.doesNotMatch(read(f), /\bfetch\(|XMLHttpRequest|sendBeacon|new WebSocket|url\(\s*["']?(?:https?:)?\/\/|data:(?:image|font)|blob:/, `${f} reaches outside the site's own files`);
  }
});

test('the site is served at battles.hatethespurs.com, with its own 404 page', () => {
  const config = read('wrangler.jsonc');
  assert.match(config, /"name": "battles"/);
  assert.match(config, /"pattern": "battles\.hatethespurs\.com", "custom_domain": true/);
  assert.match(config, /"not_found_handling": "404-page"/);
  assert.ok(existsSync(new URL('public/404.html', site)));
  assert.equal(JSON.parse(read('app.json')).host.canonical, 'battles.hatethespurs.com');
});
