import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { APPS, redirectOldHost } from '../hosts.js';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const req = (url, headers = {}, method = 'GET') => new Request(url, { method, headers });

test('a page load on an old host goes to the same path on the new host', () => {
  const res = redirectOldHost(req('https://watch.hatethespurs.com/title/123?c=US', { 'sec-fetch-mode': 'navigate' }));
  assert.equal(res.status, 301);
  assert.equal(res.headers.get('location'), 'https://reelmap.hatethespurs.com/title/123?c=US');
});

test('curl with no fetch headers is redirected too', () => {
  assert.equal(redirectOldHost(req('https://promises.hatethespurs.com/')).headers.get('location'), 'https://cityhall.hatethespurs.com/');
});

test('room, API and WebSocket calls on an old host are served there, not redirected', () => {
  assert.equal(redirectOldHost(req('https://mafia.hatethespurs.com/api/room', { 'sec-fetch-mode': 'cors' })), null);
  assert.equal(redirectOldHost(req('https://mafia.hatethespurs.com/ws/ABCD', { upgrade: 'websocket' })), null);
  assert.equal(redirectOldHost(req('https://avalon.hatethespurs.com/api/new', { 'sec-fetch-mode': 'navigate' }, 'POST')), null);
  assert.equal(redirectOldHost(req('https://brass.hatethespurs.com/app.js', { 'sec-fetch-mode': 'no-cors' })), null);
});

test('new hosts and unknown hosts are left alone', () => {
  assert.equal(redirectOldHost(req('https://mafianight.hatethespurs.com/')), null);
  assert.equal(redirectOldHost(req('https://mafia-app.example.workers.dev/')), null);
});

test('every app config lists its canonical host first, then its old hosts', () => {
  for (const [dir, { canonical, old }] of Object.entries(APPS)) {
    const file = ['wrangler.jsonc', 'wrangler.toml'].map((f) => `${root}${dir}/${f}`).find(existsSync);
    const hosts = [...readFileSync(file, 'utf8').matchAll(/pattern"?\s*[:=]\s*"([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(hosts, [canonical, ...old], dir);
  }
});

test('a page load on gilded lands on gildedchamber, and the retired secrethitler address is not listed', () => {
  assert.equal(redirectOldHost(req('https://gilded.hatethespurs.com/rules')).headers.get('location'), 'https://gildedchamber.hatethespurs.com/rules');
  assert.equal(redirectOldHost(req('https://secrethitler.hatethespurs.com/rules')), null);
});

test('each canonical host is named after its app', () => {
  const own = { 'sites/phone-help': 'phonehelpforall.com' }; // a domain of its own (owner ask, 2026-12-31)
  for (const [dir, { canonical }] of Object.entries(APPS)) own[dir] ? assert.equal(canonical, own[dir]) : assert.match(canonical, /^[a-z]+\.hatethespurs\.com$/);
});

// A run_worker_first list is the only way a request reaches the Worker: anything it doesn't name is served
// from public/ or gets the 404 page, so a room game that lists only "/" loses /api/create and its WebSockets.
test('every room game that lists Worker-first paths includes its API and WebSocket paths', () => {
  const games = `${root}games/`;
  for (const dir of readdirSync(games)) {
    const file = `${games}${dir}/wrangler.jsonc`;
    if (!existsSync(file)) continue;
    const cfg = JSON.parse(readFileSync(file, 'utf8').replace(/^\s*\/\/.*$/gm, ''));
    const first = cfg.assets?.run_worker_first;
    if (!cfg.durable_objects || !Array.isArray(first)) continue;
    for (const path of ['/api/*', '/ws/*']) assert.ok(first.includes(path), `${dir}: run_worker_first needs ${path}`);
  }
});

// A page is a file (docs/deploying.md, "The daily request limit"), so no Worker sees it on an old host. The front page sends
// the visitor on itself, unless this browser keeps something there (a saved game, a seat in a room) that the new address lacks.
test('an app whose front page is a file sends visitors on from its old hosts, and stays put when a game is saved there', () => {
  for (const app of ['games/hub', ...readdirSync(`${root}games`).filter((g) => APPS[`games/${g}`]?.old.length && !['hub', 'property-deal'].includes(g)).map((g) => `games/${g}`), 'sites/nyc-trains']) {
    const html = readFileSync(`${root}${app}/public/index.html`, 'utf8');
    const script = /<script>(\/\* old address, packages\/hosts \*\/.*?)<\/script>/.exec(html)?.[1];
    assert.ok(script, app);
    const { canonical, old } = APPS[app];
    const open = (hostname, storage = {}) => {
      let to = null;
      new Function('location', 'localStorage', script)({ hostname, pathname: '/', search: '?a=1', hash: '#/join', replace: (u) => { to = u; } }, storage);
      return to;
    };
    for (const h of old) {
      assert.equal(open(h, { theme: 'dark' }), `https://${canonical}/?a=1#/join`, app);
      assert.equal(open(h, { 'game.saved': '1' }), null, app);
    }
    assert.equal(open(canonical), null, app);
  }
});

test('Phone Help sends an old address on to the same page, with what the visitor had chosen, and never over a newer choice', () => {
  const html = readFileSync(`${root}sites/phone-help/public/index.html`, 'utf8');
  const script = /<script>(\/\* old address, packages\/hosts[\s\S]*?)<\/script>/.exec(html)[1];
  const { canonical, old } = APPS['sites/phone-help'];
  const open = (href, kept = {}, cookie = '') => {
    const u = new URL(href); let went = null, shown = null;
    const localStorage = { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } };
    runInNewContext(script, { localStorage, document: { cookie }, history: { replaceState: (a, b, to) => { shown = to; } },
      location: { href, protocol: u.protocol, hostname: u.hostname, pathname: u.pathname, search: u.search, hash: u.hash, replace: (to) => { went = to; } }, JSON, RegExp, encodeURIComponent, decodeURIComponent });
    return { went, shown, kept };
  };
  for (const h of old) {
    const { went } = open(`https://${h}/?lang=hi&country=in#wifi-2`, { lang: 'ta', country: 'ae', other: 'x' }, 'a=1; theme=dark; simple=on');
    assert.ok(went.startsWith(`https://${canonical}/?lang=hi&country=in#wifi-2`), went);
    const there = open(went, { country: 'gb' });
    assert.equal(there.shown, '/?lang=hi&country=in#wifi-2');
    assert.deepEqual(there.kept, { country: 'gb', lang: 'ta', theme: 'dark', simple: 'on' });
    assert.equal(open(open(`https://${h}/`).went).shown, '/');
  }
  assert.equal(open(`https://${canonical}/#wifi-2`).went, null);
  assert.equal(open(`http://${canonical}/?lang=hi#wifi-2`).went, `https://${canonical}/?lang=hi#wifi-2`);
  assert.equal(open('http://localhost:8787/').went, null);
});
