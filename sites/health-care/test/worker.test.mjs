import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { headersFor } from '../../../scripts/static-rules.mjs';

const pub = new URL('../public/', import.meta.url);
const pages = readdirSync(pub, { recursive: true }).filter((f) => f.endsWith('.html'));
const headers = headersFor(fileURLToPath(pub));

test('every page and file is sent with the security headers', () => {
  assert.equal(headers['x-content-type-options'], 'nosniff');
  assert.match(headers['content-security-policy'], /frame-ancestors 'none'/);
  assert.match(headers['strict-transport-security'], /max-age=\d{8}/);
});

test('the policy allows what the pages use: the theme script by hash, chart widths, and files from this address', () => {
  const policy = headers['content-security-policy'];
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
