// New game can be reached and works from every state of Rooftops, by real touch on a small iPhone's screen, and the game on
// the table is never lost before the new one is dealt.
//   PW_DIR=<folder with playwright> node games/property-deal/test/e2e/new-game.e2e.mjs     Env: BROWSERS=chromium,webkit
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../public');
const pw = createRequire((process.env.PW_DIR || ROOT) + '/')('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer((req, res) => {
  const p = new URL(req.url, 'http://x').pathname;
  const f = path.join(ROOT, p === '/' ? 'index.html' : p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
  res.end(fs.readFileSync(f));
});
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const URL_ = `http://127.0.0.1:${srv.address().port}/`;

// Touches a control where it stands. Fails when it is missing, off the screen or covered; nothing is scrolled to.
async function tap(page, label, within = 'body') {
  const at = await page.evaluate(({ label, within }) => {
    const el = [...document.querySelectorAll(`${within} button, ${within} a`)].find((e) => e.checkVisibility() && (e.getAttribute('aria-label') === label || e.innerText.replace(/\s+/g, ' ').trim().startsWith(label)));
    if (!el) return { why: 'missing' };
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (r.top < 0 || r.bottom > innerHeight + 1) return { why: `off the screen (${Math.round(r.top)} to ${Math.round(r.bottom)} of ${innerHeight})` };
    return el.contains(document.elementFromPoint(x, y)) ? { x, y } : { why: 'covered' };
  }, { label, within });
  assert.ok(!at.why, `"${label}" is ${at.why}`);
  await page.touchscreen.tap(at.x, at.y);
  await page.waitForTimeout(350);
}
// lines.js may keep two words together with a no-break space: to a reader that is a space.
const title = (page) => page.evaluate(() => (document.querySelector('#app h1')?.innerText ?? '').replace(/\s+/g, ' '));
const savedAt = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('gk:property-deal:save') || 'null')?.state.game ?? null);
const dealt = (page) => page.evaluate(() => !!document.querySelector('.pd-table, .pd-curtain'));
const start = async (page) => { await tap(page, 'Play the computer'); assert.ok(await dealt(page), 'one tap deals the cards'); };
const menuNew = async (page) => { await tap(page, 'Site menu'); await tap(page, 'New game', '.f-nav'); };

const CASES = {
  'mid-game, from the first card, by the menu': async (page) => {
    await start(page);
    const before = await savedAt(page);
    await menuNew(page);
    await tap(page, 'Keep playing', 'dialog');
    assert.ok(await dealt(page), 'Keep playing keeps the table');
    await menuNew(page);
    await tap(page, 'New game', 'dialog');
    assert.equal(await title(page), 'Set up the game');
    assert.deepEqual(await savedAt(page), before, 'nothing is lost before the new deal');
    await page.evaluate(() => history.back());
    await page.waitForTimeout(350);
    assert.ok(await dealt(page), 'Back returns to the game');
    assert.deepEqual(await savedAt(page), before);
    await menuNew(page);
    await tap(page, 'New game', 'dialog');
    await tap(page, 'Deal the cards');
    assert.ok(await dealt(page));
    assert.notDeepEqual(await savedAt(page), before, 'a new game is on the table');
  },
  'from the curtain': async (page) => {
    await tap(page, 'Pass the phone, or change level');
    await tap(page, 'Pass the phone');
    await tap(page, 'Deal the cards');
    await menuNew(page);
    await tap(page, 'New game', 'dialog');
    assert.equal(await title(page), 'Set up the game');
  },
  'over a saved game, from the front page': async (page) => {
    await start(page);
    const before = await savedAt(page);
    await page.reload();
    await page.waitForTimeout(400);
    await tap(page, 'New game');
    assert.equal(await title(page), 'Set up the game');
    assert.deepEqual(await savedAt(page), before);
    await tap(page, 'Deal the cards');
    assert.notDeepEqual(await savedAt(page), before);
  },
  'while the computer is thinking': async (page) => {
    await start(page);
    await tap(page, 'End my turn');
    await menuNew(page); // into the computer's search
    await tap(page, 'New game', 'dialog');
    await page.waitForTimeout(3000);
    assert.equal(await title(page), 'Set up the game', 'its move does not draw over the setup screen');
    await tap(page, 'Deal the cards');
    assert.ok(await dealt(page));
  },
  'after a finished game': async (page) => {
    await start(page);
    await page.evaluate(() => { const k = 'gk:property-deal:save'; const r = JSON.parse(localStorage.getItem(k)); r.state.game.turns = 100000; localStorage.setItem(k, JSON.stringify(r)); });
    await page.reload();
    await page.waitForTimeout(400);
    await tap(page, 'Resume game');
    await tap(page, 'End my turn');
    assert.ok(await page.evaluate(() => !!document.querySelector('.pd-result')), 'the game is over');
    await menuNew(page);
    assert.equal(await title(page), 'Set up the game');
    await page.reload();
    await page.waitForTimeout(400);
    await tap(page, 'Play the computer'); // a finished game is not offered to resume
  },
  'where the browser refuses storage': async (page) => {
    await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('The operation is insecure.', 'SecurityError'); } }));
    await page.reload();
    await page.waitForTimeout(400);
    await start(page);
    await menuNew(page);
    await tap(page, 'New game', 'dialog');
    assert.equal(await title(page), 'Set up the game');
  },
  'in an older iPhone browser': async (page) => {
    await page.addInitScript(() => { delete Array.prototype.findLast; delete Array.prototype.toSorted; delete AbortSignal.timeout; delete globalThis.structuredClone; delete HTMLElement.prototype.showPopover; });
    await page.reload();
    await page.waitForTimeout(400);
    await start(page);
    await tap(page, 'End my turn');
  },
  'with a damaged saved game': async (page) => {
    await start(page);
    await page.evaluate(() => { const k = 'gk:property-deal:save'; const r = JSON.parse(localStorage.getItem(k)); delete r.state.game.stock; localStorage.setItem(k, JSON.stringify(r)); });
    await page.reload();
    await page.waitForTimeout(400);
    await tap(page, 'Resume game');
    assert.match(await title(page), /didn.t open/, 'it says so, never a dead button');
    await tap(page, 'Deal a new game');
    assert.ok(await dealt(page));
  },
  'when a file is lost on the way': async (page) => {
    let lost = true;
    await page.route('**/js/engine.js', (route) => (lost ? route.abort() : route.continue()));
    await page.reload();
    await page.waitForTimeout(1500);
    assert.match(await title(page), /didn.t load/, 'it says so, never an empty page');
    lost = false;
    await tap(page, 'Try again');
    await page.waitForTimeout(800);
    await start(page);
  },
  // seen in a full recorded game, 2026-12-26: "or" covered the quarter's name on every two-colour card
  'two-colour cards show both names': async (page) => {
    await start(page);
    await page.evaluate(() => {
      const k = 'gk:property-deal:save', r = JSON.parse(localStorage.getItem(k)), g = r.state.game;
      g.players[g.turn].hand = g.stock.filter((c) => c.kind === 'wild' && c.colours.length === 2).slice(0, 4);
      localStorage.setItem(k, JSON.stringify(r));
    });
    await page.reload();
    await page.waitForTimeout(400);
    await tap(page, 'Resume game');
    const gaps = await page.evaluate(() => [...document.querySelectorAll('.pd-face--wild')].flatMap((f) => {
      const o = f.querySelector('.pd-badge').getBoundingClientRect();
      return [...f.querySelectorAll('.pd-half > *')].map((e) => { const r = e.getBoundingClientRect(); return Math.max(r.top - o.bottom, o.top - r.bottom); });
    }));
    assert.ok(gaps.length && Math.min(...gaps) >= 0, `"or" covers a name or picture by ${-Math.min(...gaps)}px`);
  },
};

let failed = 0;
for (const engine of (process.env.BROWSERS || 'chromium,webkit').split(',')) {
  const browser = await pw[engine].launch();
  await Promise.all(Object.entries(CASES).map(async ([name, run]) => {
    const context = await browser.newContext({ viewport: { width: 375, height: 548 }, hasTouch: true, serviceWorkers: 'block' });
    const page = await context.newPage();
    const errors = [];
    // Chromium reports the page-change animation it drops when one load follows another; no code of ours fails there
    page.on('pageerror', (e) => { if (!/^Transition was aborted/.test(e.message)) errors.push(e.message); });
    try {
      await page.goto(URL_);
      await page.waitForTimeout(400);
      await run(page);
      assert.deepEqual(errors, []);
      console.log(`ok     ${engine} ${name}`);
    } catch (e) { failed += 1; console.log(`FAIL   ${engine} ${name}: ${e.message.split('\n')[0]} ${errors.join('; ')}`); }
    await context.close();
  }));
  await browser.close();
}
srv.close();
process.exit(failed ? 1 : 0);
