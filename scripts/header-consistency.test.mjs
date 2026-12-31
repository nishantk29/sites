// One header everywhere (owner ask 2026-12-23: "look at all the websites. The header should be consistent"). Opens the home page of
// every app, game and site, in Chromium at phone and laptop width, and compares its top bar with Gin Rummy's, the reference:
//   - the bar is exactly as tall (48px on a phone, 60px on a laptop: owner, 2026-12-26) and has one menu button, 48px square,
//     the same distance from the right edge
//   - the logo is the same 32px tile at the same left and top
//   - the menu holds Home, the family link (Game Night or All sites), Settings, Feedback, then help (How to play or Help)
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
// [bar height, button size] by width.
const BAR = { 390: [48, 48], 1280: [60, 48] };

// Runs in the page: the bar's geometry and what the open menu lists, in order.
async function measure(page, openMenu) {
  const m = await page.evaluate(() => {
    const hd = document.querySelector('header');
    if (!hd) return null;
    const box = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(innerWidth - r.right) }; };
    const btn = hd.querySelector('[popovertarget]');
    return { word: btn?.textContent.trim() === 'Menu', height: Math.round(hd.getBoundingClientRect().height), logo: box(hd.querySelector('img, svg')), button: box(btn) };
  });
  if (!m || !m.button || !openMenu) return { ...m, items: [] };
  await page.locator('header [popovertarget]').first().click();
  await page.waitForTimeout(250);
  // The shared language picker (scripts/i18n/picker.mjs) puts one row at the very end of the menu, after help. It is checked by itself.
  m.language = await page.evaluate(() => { const all = [...document.querySelectorAll('[popover]:popover-open a, [popover]:popover-open button')]; return all.flatMap((el, i) => (el.matches('.lang-row') ? [all.length - 1 - i] : [])); });
  m.items = await page.evaluate(() => [...document.querySelectorAll('[popover]:popover-open a, [popover]:popover-open button')]
    // Only what is on screen: the choices on the closed Settings screen sit inside the menu's markup but are not in the menu.
    .filter((el) => !el.matches('.lang-row') && el.checkVisibility())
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
      assert.equal(m.height, ref.height, `${NOTE(app.id, w)}: the bar is ${m.height}px tall, the family bar is ${ref.height}px`);
      // Phone Help (and Which Tool, when it is built) show the word Menu beside the icon, so their button is wider; no other app may.
      assert.equal(Boolean(m.word), app.id === 'sites/phone-help', `${NOTE(app.id, w)}: only Phone Help shows the word Menu in its bar`);
      if (m.word) assert.deepEqual({ h: m.button.h, y: m.button.y }, { h: ref.button.h, y: ref.button.y }, `${NOTE(app.id, w)}: the menu button is not where the family's is`);
      else assert.deepEqual({ w: m.button.w, h: m.button.h, right: m.button.right, y: m.button.y }, { w: ref.button.w, h: ref.button.h, right: ref.button.right, y: ref.button.y }, `${NOTE(app.id, w)}: the menu button is not where the family's is`);
      assert.deepEqual({ x: m.logo.x, y: m.logo.y, w: m.logo.w, h: m.logo.h }, { x: ref.logo.x, y: ref.logo.y, w: ref.logo.w, h: ref.logo.h }, `${NOTE(app.id, w)}: the logo is not where the family's is`);
      assert.deepEqual([m.height, m.word ? BAR[w][1] : m.button.w], BAR[w], `${NOTE(app.id, w)}: the bar and button are not ${BAR[w]}`);
      // Home first, help last, and between them only the family link, Settings, Simple mode (owner, 2026-12-30: two taps), Feedback and Phone Help's privacy page. The front page
      // has no family link above itself.
      const mid = m.items.slice(1, -1);
      assert.equal(m.items[0], 'Home', `${NOTE(app.id, w)}: the menu starts with ${JSON.stringify(m.items[0])}, not Home`);
      assert.match(m.items.at(-1), /^(How to play|Help)$/, `${NOTE(app.id, w)}: the menu ends with ${JSON.stringify(m.items.at(-1))}, not help`);
      assert.ok(mid.includes('Feedback'), `${NOTE(app.id, w)}: the menu has no Feedback row`);
      assert.ok(!m.language.length || (m.language.length === 1 && m.language[0] === 0), `${NOTE(app.id, w)}: the language row is not the one last thing in the menu`);
      assert.ok(mid.length >= 1 && mid.length <= 5, `${NOTE(app.id, w)}: the menu lists ${JSON.stringify(m.items)}`);
      for (const it of mid) assert.match(it, /^(Game Night|All sites|Settings|Simple mode|Privacy|Feedback|Light or dark|Switch to (dark|light) mode|)$/, `${NOTE(app.id, w)}: unexpected menu item ${JSON.stringify(it)}`);
    }
  }
}

test('no browser was available, so the header checks did not run', { skip: apps.length > 0 }, () => {});
