// Every battle has one deciding moment that is drawn a second time, close up, in the material of its picture on the home page
// (public/js/engine/moment.js). When it runs and what is said beside it is MOMENT in the battle's own battle.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { TOLD } from '../battles.mjs';
import { whole } from '../public/js/engine/parts.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const slugs = readdirSync(join(root, 'pages')).filter((f) => f.endsWith('.mjs') && f !== 'site.mjs').map((f) => f.replace('.mjs', ''));
const notes = readFileSync(join(root, 'notes', 'moments.md'), 'utf8');
const row = (slug) => notes.split('\n').find((line) => line.startsWith(`| ${slug} |`))?.split('|').slice(1, -1).map((cell) => cell.trim());
const load = (slug, file) => import(`../public/js/${slug}/${file}.js`);
const scripts = (slug) => readdirSync(join(root, 'public', 'js', slug)).map((f) => readFileSync(join(root, 'public', 'js', slug, f), 'utf8'));

for (const slug of slugs.filter((s) => !TOLD.includes(s))) {
  test(`${slug}: the moment is in the battle, seen by anyone who steps through, and written down`, async () => {
    const { MOMENT, CHAPTERS, DURATION } = await load(slug, 'battle'), { from, to, scale, says } = MOMENT;
    assert.ok(from > 0 && to <= DURATION && to - from >= 8, `${from} to ${to}`);
    // Next stops a second before the step after: whoever steps through instead of playing must see the moment too.
    const stops = CHAPTERS.slice(1).map((c) => c.t - 1).filter((t) => t >= from && t < to);
    assert.ok(stops.length, 'Next never lands inside the moment');
    assert.ok(scale, 'what one figure stands for in this picture');
    assert.match(says, /^[A-Z].*\.$/);
    assert.ok(says.split(' ').length <= 45, `${says.split(' ').length} words beside the picture`);
    assert.equal(row(slug)?.length, 5, 'a line in notes/moments.md');
    assert.equal(scripts(slug).filter((s) => /mountMoment\(\{[\s\S]*?\.\.\.(battle\.)?MOMENT/.test(s)).length, 1, 'mounted once, from MOMENT');
  });
}

for (const slug of TOLD) {
  test(`${slug}: the picture from above is mounted once, brought in by the lines that ask for it, and written down`, async () => {
    const { BEATS } = await load(slug, 'story'), { MOMENT } = await load(slug, 'battle'), asked = BEATS.filter((b) => b.above);
    assert.ok(asked.some((b) => b.from <= MOMENT.from && b.to >= MOMENT.to), 'one line shows all of the deciding moment');
    assert.equal(row(slug)?.length, 5, 'a line in notes/moments.md');
    assert.equal(scripts(slug).filter((s) => /mountMoment\(\{[\s\S]*?hold: true[\s\S]*?\.above/.test(s)).length, 1);
  });
}

test('every close-up is made ready in small pieces, so that the battle does not stop for it', async () => {
  for (const slug of slugs) {
    const main = scripts(slug).find((s) => /mountMoment\(\{/.test(s)), art = main.match(/art: drawn\((\w+),/)?.[1] ?? main.match(/art: (\w+)/)?.[1];
    assert.ok(art ? scripts(slug).some((s) => s.includes(`export function* ${art}(`)) : /\* art\(/.test(main), slug);
  }
  // Counted: how many pieces the longest pieces of work are cut into.
  const count = (work) => { let n = 0; while (!work.next().done) n++; return n; }, [pocket, mud, tray, siege] = await Promise.all([load('cannae', 'pocket'), load('agincourt', 'mud'), load('adwa', 'tray'), load('malta', 'siege')]);
  assert.ok(count(pocket.plain(pocket.viewFor(390, 344))) > 60); assert.ok(count(mud.field(mud.viewFor(390, 344))) > 100); assert.ok(count(tray.bound()) > 100); assert.ok(count(siege.harbourPicture()) > 20);
});

test('no two moments use the same material or the same trick', () => {
  for (const cell of [2, 3]) assert.equal(new Set(slugs.map((s) => row(s)[cell])).size, slugs.length);
});

// What each picture is about to draw, worked out from the battle's own units. The drawing itself is checked in a browser.
const DRAWS = {
  cannae: async () => { const p = await load('cannae', 'pocket'), data = new Float32Array(p.MOST * p.FLOATS); return (view, t) => [...data.subarray(0, p.men(data, p.viewFor(...view), t) * p.FLOATS)]; },
  gettysburg: async () => { const f = await load('gettysburg', 'field'); return (view, t) => { const up = [], flat = []; f.pieces(t, up, flat); return [...up, ...flat].flat(); }; },
  agincourt: async () => { const m = await load('agincourt', 'mud'), made = {}; return (view, t) => { const f = made[view] ??= whole(m.field(m.viewFor(...view))); return [...f.data.subarray(0, f.draw(t) * m.FLOATS)]; }; },
  panipat: async () => { const p = await load('panipat', 'press'); return (view, t) => p.drops(p.viewFor(...view), t, []).flat(); },
  malta: async () => { const s = await load('malta', 'siege'); return (view, t) => { const lists = Object.keys(s.KINDS).map(() => []); s.men(t, lists); return lists.flat(2); }; },
  austerlitz: async () => { const m = await load('austerlitz', 'mist'); return (view, t) => { const out = []; m.people(m.viewFor(...view), t, out); return out.flat(); }; },
  adwa: async () => { const m = await load('adwa', 'tray'); return (view, t) => { const up = [], flat = []; m.people(t, up, flat); return [...up, ...flat].flat(); }; },
  midway: async () => { const d = await load('midway', 'dive'); return (view, t) => { const out = []; d.air(t, out); return [...out.flat(), ...Object.values(d.eyeAt(t))]; }; },
};
for (const [slug, make] of Object.entries(DRAWS)) {
  test(`${slug}: every second of the moment has soldiers in it, at real places, on a phone and on a laptop`, async () => {
    const { MOMENT } = await load(slug, 'battle'), draw = await make();
    for (const view of [[390, 344], [860, 740]]) for (let t = MOMENT.from; t < MOMENT.to; t += 1.7) {
      const numbers = draw(view, t);
      assert.ok(numbers.length > 40, `nobody at ${t}`);
      assert.ok(numbers.every(Number.isFinite), `a place that is not a number at ${t}`);
    }
  });
}

test('panipat: each side wears the colours of the page key, Babur warm and the Sultan cool', async () => {
  const p = await load('panipat', 'press'), men = p.drops(p.viewFor(860, 740), 50, []).filter((d) => d[4] === p.KIND.foot || d[4] === p.KIND.horse);
  const warm = (list) => list.filter((d) => d[6] > d[8]).length / list.length;
  assert.equal(warm(men.filter((d) => d[10] === 1)), 1);
  assert.ok(warm(men.filter((d) => d[10] === 0)) < 0.25, 'white leans a little warm; the rest are blue');
});

test('with motion turned off, a change made under a close-up is still drawn when the close-up lifts', () => {
  const player = readFileSync(new URL('../public/js/engine/player.js', import.meta.url), 'utf8');
  const draw = player.slice(player.indexOf('covered() ||'));
  assert.ok(draw.length < player.length && draw.indexOf('dirty = false;') > 0, 'the stage forgets a change only once it has drawn it');
  assert.equal(draw.split('covered()').length, 2, 'and asks whether it is covered in that one place');
});

test('with motion turned off a close-up is drawn twice at each step and then rests, because WebKit may keep a single drawing back', async () => {
  const { mountMoment } = await import('../public/js/engine/moment.js');
  const element = () => ({ hidden: false, clientWidth: 390, clientHeight: 220, classList: { add() {}, toggle() {} }, append() {}, prepend() {}, before() {}, remove() {}, insertBefore() {}, setAttribute() {}, addEventListener() {}, querySelector: () => null, getContext: () => null });
  const real = {}, frames = [], fake = { document: { hidden: false, createElement: element, getElementById: (id) => (id === 'stage' ? element() : null), querySelector: () => null }, devicePixelRatio: 2, matchMedia: () => ({ matches: true, addEventListener() {} }),
    requestAnimationFrame: (f) => { frames.push(f); }, IntersectionObserver: class { observe() {} }, ResizeObserver: class { observe() {} } };
  for (const k in fake) { real[k] = Object.getOwnPropertyDescriptor(globalThis, k); Object.defineProperty(globalThis, k, { value: fake[k], configurable: true, writable: true }); }
  try {
    let drawn = 0, now = 0; const player = { t: 0 };
    mountMoment({ player, from: 10, to: 20, art: () => ({ frame() { drawn++; } }) });
    const run = (n) => { drawn = 0; for (let i = 0; i < n; i++) frames.shift()(now += 17); return drawn; };
    run(5); player.t = 9; run(5);
    player.t = 12; assert.equal(run(40), 2);
    player.t = 14; assert.equal(run(40), 2);
    assert.equal(run(40), 0);
  } finally { for (const k in fake) if (real[k]) Object.defineProperty(globalThis, k, real[k]); else delete globalThis[k]; }
});
