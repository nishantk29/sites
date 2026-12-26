import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

globalThis.matchMedia ??= () => ({ matches: false });
const { offset } = await import('../public/js/rows.js');
const read = (p) => readFileSync(new URL(`../public/${p}`, import.meta.url), 'utf8');

// a small iPhone, an iPad and a laptop: the paint's width, the ball's radius and the room past the middle of the line
const SIZES = [{ paint: 44, r: 18, room: 105 }, { paint: 64, r: 22, room: 230 }, { paint: 80, r: 22, room: 384 }];

test('a ball in a row ends where its answer says: wholly short of the line, touching it, or wholly over it', () => {
  for (const s of SIZES) {
    for (const t of [0, 0.1, 0.3, 0.42]) assert.ok(offset(t, s) + s.r < -s.paint / 2, `no at ${t}`);
    for (const t of [0.45, 0.5, 0.55]) assert.ok(Math.abs(offset(t, s)) < s.paint / 2, `depends at ${t}`);
    for (const t of [0.58, 0.7, 1]) { const x = offset(t, s); assert.ok(x - s.r > s.paint / 2 && x + s.r <= s.room, `yes at ${t}`); }
  }
});

test('one line runs down the front page: the camera, the claims and the corner share it', () => {
  const html = read('index.html'), css = read('site.css');
  assert.equal(html.match(/<i class="paint">/g).length, 3); // the front's camera, its claims, and the answer's camera
  assert.match(html, /class="line line--claims">\s*<i class="paint">[\s\S]*<i class="corner">/);
  assert.match(css, /\.paint\{[^}]*left:calc\(var\(--at\) - var\(--paint\)\/2\)/);
});

test('no claim is listed twice on the front page', () => {
  const claims = [...read('index.html').matchAll(/<li><a href="\/\?q=([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(claims).size, claims.length);
});
