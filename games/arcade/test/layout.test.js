// Every game at 320 and 390 wide, in WebKit: nothing scrolls sideways, every control is on screen, at least 44px each way
// and shows its whole label, and the status line keeps to its two rows. Needs Playwright (PW_DIR); LAYOUT_REQUIRED=1 fails
// instead of skipping when it is missing (CI sets it).
import assert from 'node:assert/strict';
import test from 'node:test';
import { GAMES } from '../public/js/registry.js';
import { LEVELS } from '../public/js/engine.js';
import { pw, serveApp } from './serve-app.js';

const skip = pw || process.env.LAYOUT_REQUIRED ? false : 'Playwright not found (set PW_DIR)';

test('no game scrolls sideways at 320 or 390, and every control fits', { skip, timeout: 180000 }, async () => {
  assert.ok(pw, 'Playwright not found (set PW_DIR)');
  const { base, close } = serveApp();
  const browser = await pw.webkit.launch();
  try {
    for (const [width, height] of [[320, 568], [390, 844]]) {
      const page = await (await browser.newContext({ viewport: { width, height }, serviceWorkers: 'block' })).newPage();
      // every level open, so each game starts on the last one: it has the widest numbers in the status line
      await page.addInitScript(({ ids, n }) => {
        const stars = Object.fromEntries(Array.from({ length: n }, (_, i) => [i + 1, 1]));
        for (const id of ids) localStorage.setItem(`arcade:lv:${id}`, JSON.stringify({ stars, best: { [n]: 88888 }, last: n }));
      }, { ids: GAMES.filter((d) => d.levels).map((d) => d.id), n: LEVELS });
      const over = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      await page.goto(base + '/');
      await page.waitForSelector('.ar-tile');
      assert.ok(await over() <= 0, `home scrolls sideways at ${width}`);
      // the cards share the hero's left edge and follow the status line at the template's own spacing (its 48px foot, no extra gap)
      const home = await page.evaluate(() => { const b = (q) => document.querySelector(q).getBoundingClientRect(); return { hero: b('.f-home__hero').left, tile: b('.ar-tile').left, gap: b('.ar-tile').top - b('#ar-status').bottom }; });
      assert.ok(Math.abs(home.hero - home.tile) <= 1, `cards start at ${home.tile}, the hero at ${home.hero}, at ${width}`);
      assert.ok(home.gap <= 56, `${home.gap}px between the status line and the first card at ${width}`);
      for (const { id } of GAMES) {
        const at = `${id} at ${width}`;
        await page.goto(`${base}/?${id}#${id}`);
        await page.click('#ar-start');
        await page.waitForSelector('.ar-key');
        await page.waitForTimeout(250);
        const m = await page.evaluate(() => {
          const box = (el) => { const r = el.getBoundingClientRect(); return { name: el.textContent.trim(), l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height, clip: el.scrollWidth > el.clientWidth + 1 }; };
          const pad = box(document.querySelector('.ar-pad'));
          return { over: document.documentElement.scrollWidth - innerWidth, vw: innerWidth, vh: innerHeight, pad,
            keys: [...document.querySelectorAll('.ar-key, .ar-bar button')].map(box),
            canvas: box(document.querySelector('.ar-canvas')), stats: box(document.querySelector('.ar-stats')),
            info: [...document.querySelectorAll('#ar-info span')].map(box) };
        });
        assert.ok(m.over <= 0, `${at}: the page scrolls sideways by ${m.over}px`);
        for (const k of m.keys) {
          assert.ok(k.l >= m.pad.l - 1 && k.r <= m.pad.r + 1 && k.b <= m.vh, `${at}: ${k.name} is outside the control column (${k.l} to ${k.r}, bottom ${k.b})`);
          assert.ok(k.w >= 44 && k.h >= 44, `${at}: ${k.name} is ${k.w} by ${k.h}`);
          assert.ok(!k.clip, `${at}: the label ${k.name} is cut off`);
        }
        assert.ok(m.info.length > 1, `${at}: the status line has ${m.info.length} part(s)`);
        m.info.forEach((p, i) => {
          assert.ok(p.r <= m.vw, `${at}: "${p.name}" runs off the status line`);
          if (i) assert.ok(p.l - m.info[i - 1].r >= 12, `${at}: "${m.info[i - 1].name}" and "${p.name}" run together`);
        });
        assert.ok(m.stats.b <= m.canvas.t + 1, `${at}: the status line covers the playfield`);
        assert.ok(m.canvas.w >= 150, `${at}: the playfield is only ${m.canvas.w}px wide`);
      }
      await page.context().close();
    }
  } finally { await browser.close(); close(); }
});

// A phone on its side keeps Play on screen on every setup card, and a laptop gives the board the screen's height.
test('setup cards fit a phone on its side, and the laptop board uses the height', { skip, timeout: 180000 }, async () => {
  assert.ok(pw, 'Playwright not found (set PW_DIR)');
  const { base, close } = serveApp();
  const browser = await pw.webkit.launch();
  try {
    const side = await (await browser.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block', hasTouch: true })).newPage();
    for (const d of GAMES) {
      await side.goto(base + '/');
      await side.click(`[data-play="${d.id}"]`);
      const play = await side.locator('#ar-start').boundingBox();
      assert.ok(play && play.y + play.height <= 390, `${d.id}: Play ends at ${play && play.y + play.height} on a 390px-high screen`);
    }
    const lap = await (await browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' })).newPage();
    await lap.goto(base + '/');
    await lap.click('[data-play="dropline"]');
    await lap.click('#ar-start');
    const c = await lap.locator('.ar-canvas').boundingBox();
    assert.ok(c.height >= 640, `the laptop board is ${c.height}px high on an 800px screen`);
    assert.ok(await lap.evaluate(() => document.documentElement.scrollHeight <= innerHeight), 'the laptop play page scrolls');
  } finally { await browser.close(); close(); }
});
