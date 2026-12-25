import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import worker from '../src/worker.js';

const pub = new URL('../public/', import.meta.url);
const pages = readdirSync(pub, { recursive: true }).filter((f) => f.endsWith('.html'));
const answer = (status = 200) => worker.fetch(new Request('https://health.hatethespurs.com/'), { ASSETS: { fetch: async () => new Response('<p>page</p>', { status }) } });

test('every answer passes through with the security headers', async () => {
  for (const status of [200, 404]) {
    const res = await answer(status);
    assert.equal(res.status, status);
    assert.equal(await res.text(), '<p>page</p>');
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.match(res.headers.get('content-security-policy'), /frame-ancestors 'none'/);
  }
});

test('the policy allows what the pages use: the theme script by hash, chart widths, and files from this address', async () => {
  const policy = (await answer()).headers.get('content-security-policy');
  assert.match(policy, /style-src 'self'; style-src-attr 'unsafe-inline'/);
  assert.doesNotMatch(policy, /script-src[^;]*unsafe/);
  for (const page of pages) {
    const html = readFileSync(new URL(page, pub), 'utf8');
    for (const [, body] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
      assert.ok(policy.includes(`'sha256-${createHash('sha256').update(body).digest('base64')}'`), page);
    }
    assert.doesNotMatch(html, /<style|\son[a-z]+="|(?:src|srcset)="(?!\/)/, page);
  }
});

test('every page of the site says it is not advice', () => {
  for (const page of pages.filter((f) => f !== '404.html')) assert.match(readFileSync(new URL(page, pub), 'utf8'), /not medical, legal or insurance advice/, page);
});
