import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { headersFor } from '../../../scripts/static-rules.mjs';

const pages = ['index.html', 'help/index.html', 'method/index.html', 'simulations/index.html', 'matches/index.html', '404.html'].map((p) => readFileSync(new URL(`../public/${p}`, import.meta.url), 'utf8'));
const csp = headersFor(fileURLToPath(new URL('../public/', import.meta.url)))['content-security-policy'];

test('the only inline script on every page is the one the security policy allows', () => {
  for (const html of pages) {
    for (const [, body] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) assert.ok(csp.includes(createHash('sha256').update(body).digest('base64')));
    assert.doesNotMatch(html, /\sstyle="|\son[a-z]+="/);
  }
});

test('every claim linked from the front page has a real answer', async () => {
  const { createEngine } = await import('../public/js/ask.js'), json = (n) => JSON.parse(readFileSync(new URL(`../public/data/${n}.json`, import.meta.url)));
  const engine = createEngine({ league: json('league'), people: json('people'), forecast: json('forecast'), pitch: json('pitch') });
  const claims = [...pages[0].matchAll(/href="\/\?q=([^"]+)"/g)].map((m) => decodeURIComponent(m[1].replaceAll('+', ' ')));
  assert.ok(claims.length > 20);
  for (const c of claims) assert.notEqual(engine.ask(c).verdict, 'unsure', c);
});
