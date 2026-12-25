// The live address: its security headers let the page work and let nothing else in.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import worker from '../src/worker.js';

const get = (p) => worker.fetch(new Request(`https://phonehelp.hatethespurs.com${p}`), { ASSETS: { fetch: async () => new Response('page') } });

test('the theme script in every page is the one the policy allows', async () => {
  const policy = (await get('/')).headers.get('content-security-policy');
  for (const f of ['index.html', '404.html']) {
    const inline = [...readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)];
    assert.ok(inline.length, f);
    for (const [, s] of inline) assert.ok(policy.includes(`'sha256-${createHash('sha256').update(s).digest('base64')}'`), f);
  }
});

test('only this page may use the microphone, and no other site may frame it', async () => {
  const h = (await get('/')).headers;
  assert.match(h.get('permissions-policy'), /microphone=\(self\)/); assert.match(h.get('content-security-policy'), /frame-ancestors 'none'/);
});
