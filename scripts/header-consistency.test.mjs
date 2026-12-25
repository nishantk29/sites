// One header everywhere (owner ask 2026-12-23: "look at all the websites. The header should be consistent"). Opens the home page of
// every app, game and site, in Chromium at phone and laptop width, and compares its top bar with Gin Rummy's, the reference:
//   - the bar is exactly as tall (56px) and has one menu button, 52px square, the same distance from the right edge
//   - the logo is the same 32px tile at the same left and top
//   - the menu holds Home, the family link (Game Night or All sites), the light/dark button, then help (How to play or Help)
// A glass site (docs/design-standard.md, "Glass") has its own two pieces instead: the menu keeps the family's width, right edge and
// order, both pieces are 48px tall on one line, and the menu has one more choice, Solid header.
// Only colour and font may differ between apps. The markup itself is held by scripts/foundation-check.mjs (header must equal the
// shared render), so this test proves what the eye sees: a site whose own CSS or markup drifts fails here by name.
// Env: PW_DIR (folder with playwright installed), HEADER_DYNAMIC=0 skips the three Worker sites, HEADER_ONLY=games/hub,sites/power.
import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { startApps } from './theme-apps.mjs';

let pw;
try { pw = createRequire(process.env.PW_DIR ? `${process.env.PW_DIR}/` : import.meta.url)('playwright'); } catch { /* no playwright */ }
let browser;
if (pw) { try { browser = await pw.chromium.launch(); } catch (e) { console.log(`# chromium not available: ${String(e.message).split('\n')[0]}`); } }
const only = process.env.HEADER_ONLY ? process.env.HEADER_ONLY.split(',') : null;
const apps = browser ? await startApps({ dynamic: process.env.HEADER_DYNAMIC !== '0', only: only && [...new Set([...only, 'games/gin-rummy'])] }) : [];
test.after(async () => { await browser?.close(); apps.forEach((a) => a.stop()); });

const SIZES = [[390, 844, 'phone'], [1280, 800, 'laptop']];
const REFERENCE = 'games/gin-rummy';

// Runs in the page: the bar's geometry and what the open menu lists, in order.
async function measure(page, openMenu) {
  const m = await page.evaluate(() => {
    const hd = document.querySelector('header');
    if (!hd) return null;
    const box = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(innerWidth - r.right) }; };
    const btn = hd.querySelector('[popovertarget]');
    return { glass: !!document.querySelector('link[href*="/ds/css/glass.css"]'), brand: box(hd.querySelector('.nk-top__brand')), height: Math.round(hd.getBoundingClientRect().height), logo: box(hd.querySelector('img, svg')), button: box(btn) };
  });
  if (!m || !m.button || !openMenu) return { ...m, items: [] };
  await page.locator('header [popovertarget]').first().click();
  await page.waitForTimeout(250);
  // The shared language picker (scripts/i18n/picker.mjs) puts one row at the very end of the menu, after help. It is checked by itself.
  m.language = await page.evaluate(() => { const all = [...document.querySelectorAll('[popover]:popover-open a, [popover]:popover-open button')]; return all.flatMap((el, i) => (el.matches('.lang-row') ? [all.length - 1 - i] : [])); });
  m.items = await page.evaluate(() => [...document.querySelectorAll('[popover]:popover-open a, [popover]:popover-open button')].filter((el) => !el.matches('.lang-row'))
    .map((el) => (el.textContent.trim() || el.getAttribute('aria-label') || '').replace(/\s+/g, ' ')));
  return m;
}

const shots = new Map();
async function shoot(app, w, h) {
  const key = `${app.id}@${w}`;
  if (shots.has(key)) return shots.get(key);
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  await page.goto(app.base + '/', { waitUntil: 'load' });
  await page.waitForTimeout(400);
  const m = await measure(page, true);
  await ctx.close();
  shots.set(key, m);
  return m;
}

// A gap that can't be fixed in the same PR is listed here with its reason; the list may only shrink: a listed app that now matches
// fails the test until it is taken off (as scripts/checklist-known.json does).
const KNOWN = {};

const NOTE = (id, w) => `${id} at ${w}px`;
for (const [w, h, name] of SIZES) {
  for (const app of apps) {
    test(`${name}: ${app.id} has the family header`, async () => {
      const ref = await shoot(apps.find((a) => a.id === REFERENCE), w, h);
      const m = await shoot(app, w, h);
      const known = KNOWN[`${app.id}@${name}`];
      if (known) {
        assert.throws(() => same(app, w, m, ref), `${app.id} at ${name} width now matches the family header: take it off KNOWN (${known})`);
        return;
      }
      same(app, w, m, ref);
    });
  }
}

function same(app, w, m, ref) {
  {
    {
      assert.ok(m, `${NOTE(app.id, w)}: no <header> on the home page`);
      assert.ok(m.button, `${NOTE(app.id, w)}: no menu button in the header (one button with popovertarget)`);
      if (m.glass) {
        assert.deepEqual({ w: m.button.w, right: m.button.right }, { w: ref.button.w, right: ref.button.right }, `${NOTE(app.id, w)}: the menu button is not on the family's edge`);
        assert.deepEqual([m.brand.h, m.button.h, m.brand.y], [48, 48, m.button.y], `${NOTE(app.id, w)}: the name and the menu are not two 48px pieces on one line`);
      } else {
        assert.equal(m.height, ref.height, `${NOTE(app.id, w)}: the bar is ${m.height}px tall, the family bar is ${ref.height}px`);
        assert.deepEqual({ w: m.button.w, h: m.button.h, right: m.button.right, y: m.button.y }, { w: ref.button.w, h: ref.button.h, right: ref.button.right, y: ref.button.y }, `${NOTE(app.id, w)}: the menu button is not where the family's is`);
        assert.deepEqual({ x: m.logo.x, y: m.logo.y, w: m.logo.w, h: m.logo.h }, { x: ref.logo.x, y: ref.logo.y, w: ref.logo.w, h: ref.logo.h }, `${NOTE(app.id, w)}: the logo is not where the family's is`);
      }
      // Home first, help last, and between them only the family link, light/dark and a Settings link. A site that keeps light/dark on
      // its Settings page (Power, Reelmap) has no button; the front page has no family link above itself.
      const mid = m.items.slice(1, -1).filter((it) => !(m.glass && /^(Solid|Glass) header$/.test(it)));
      assert.equal(m.items[0], 'Home', `${NOTE(app.id, w)}: the menu starts with ${JSON.stringify(m.items[0])}, not Home`);
      assert.match(m.items.at(-1), /^(How to play|Help)$/, `${NOTE(app.id, w)}: the menu ends with ${JSON.stringify(m.items.at(-1))}, not help`);
      assert.ok(!m.language.length || (m.language.length === 1 && m.language[0] === 0), `${NOTE(app.id, w)}: the language row is not the one last thing in the menu`);
      assert.ok(mid.length >= 1 && mid.length <= 3, `${NOTE(app.id, w)}: the menu lists ${JSON.stringify(m.items)}`);
      for (const it of mid) assert.match(it, /^(Game Night|All sites|Settings|Light or dark|Switch to (dark|light) mode|)$/, `${NOTE(app.id, w)}: unexpected menu item ${JSON.stringify(it)}`);
    }
  }
}

test('no browser was available, so the header checks did not run', { skip: apps.length > 0 }, () => {});
