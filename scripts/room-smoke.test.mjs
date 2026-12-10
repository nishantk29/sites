// The room smoke test runs against live games after each deploy; here we only check what it would visit and
// that every deploy workflow runs it. No network.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { roomAddresses } from './room-smoke.mjs';

const root = new URL('../', import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, root), 'utf8');

test('every game with a Durable Object is checked on each of its addresses', () => {
  const games = fs.readdirSync(new URL('games/', root)).filter((d) => {
    const f = new URL(`games/${d}/wrangler.jsonc`, root);
    return fs.existsSync(f) && /"durable_objects"/.test(fs.readFileSync(f, 'utf8'));
  });
  const seen = roomAddresses();
  assert.deepEqual([...new Set(seen.map((a) => a.game))].sort(), games.sort());
  assert.ok(seen.some((a) => a.base === 'https://mafia.hatethespurs.com'), 'old addresses are checked too');
  assert.ok(seen.every((a) => /^https:\/\/[a-z]+\.hatethespurs\.com$/.test(a.base)));
});

test('the address a zone rule redirects before the Worker is not checked', () => {
  assert.ok(!roomAddresses().some((a) => a.base.includes('secrethitler')));
});

test('each deploy runs the room check, and a sweep after deploys checks every game', () => {
  const dom = read('.github/workflows/deploy-on-merge.yml');
  assert.ok(dom.indexOf('name: Live check') < dom.indexOf('name: Room check'));
  assert.match(dom, /room-smoke\.mjs --game "\$\(basename "\$APP"\)"/);
  assert.match(dom, /^  rooms:\n\s+needs: \[plan, deploy\]/m);
  assert.match(dom, /room-smoke\.mjs --all/);
  assert.match(read('.github/workflows/deploy-mafia-night.yml'), /room-smoke\.mjs --game mafia-night/);
});
