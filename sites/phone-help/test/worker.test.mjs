// The live address: its security headers let the page work and let nothing else in.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const rules = read('public/_headers').split('\n').filter((l) => l.trim() && !l.startsWith('#'));
const headers = new Headers(rules.slice(1).map((l) => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim()]));

test('the theme script in every page is the one the policy allows', () => {
  const policy = headers.get('content-security-policy');
  for (const f of ['index.html', '404.html']) {
    const inline = [...readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)];
    assert.ok(inline.length, f);
    for (const [, s] of inline) assert.ok(policy.includes(`'sha256-${createHash('sha256').update(s).digest('base64')}'`), f);
  }
});

test('only this page may use the microphone, and no other site may frame it', () => {
  const h = headers;
  assert.match(h.get('permissions-policy'), /microphone=\(self\)/); assert.match(h.get('content-security-policy'), /frame-ancestors 'none'/);
});

test('the headers cover every file, each short enough for Cloudflare to keep', () => {
  assert.equal(rules[0], '/*'); for (const l of rules) assert.ok(l.length < 2000, l.slice(0, 40));
});

test('only a question runs the Worker, so opening the page never uses up the daily requests', () => {
  assert.match(read('wrangler.jsonc'), /"run_worker_first": \["\/api\/\*"\]/);
});
