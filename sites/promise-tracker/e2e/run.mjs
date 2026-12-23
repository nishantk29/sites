// Browser checks against a running `wrangler dev` (default http://localhost:8787).
// Usage: `npx wrangler dev --port 8787` in another shell, then `npm run e2e`.
// Env: BASE_URL; ENGINE=webkit|chromium (default webkit, the phone's engine); CHROME_PATH for chromium;
// SHOTS (folder for screenshots, default e2e/screenshots); WIDTHS (default 320,390,768,1280,1920).
import { chromium, webkit } from 'playwright-core';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = process.env.BASE_URL || 'http://localhost:8787';
const SHOTS = process.env.SHOTS || join(ROOT, 'e2e', 'screenshots');
const WIDTHS = (process.env.WIDTHS || '320,390,768,1280,1920').split(',').map(Number);
mkdirSync(SHOTS, { recursive: true });

let passed = 0;
const failures = [];
async function check(name, fn) {
  try { await fn(); passed++; console.log(`  ok  ${name}`); } catch (e) { failures.push(`${name}: ${e.message}`); console.log(`  FAIL ${name}: ${e.message}`); }
}
function assert(cond, msg) { if (!cond) throw new Error(msg); }

const person = JSON.parse(readFileSync(join(ROOT, 'data', 'politicians', 'zohran-mamdani.json'), 'utf8'));
const checks = JSON.parse(readFileSync(join(ROOT, 'data', 'checks.json'), 'utf8'));
const shown = person.items.filter((i) => (i.criteria ? checks.items[`${person.id}/${i.id}`]?.ok : i.rule));
const hidden = person.items.find((i) => !i.criteria && !i.rule);
const big = (person.featured || []).filter((id) => shown.some((i) => i.id === id));
const pick = (status) => shown.find((i) => i.rule && !i.criteria && i.status === status).id;
const PAGES = { home: '/', person: `/${person.id}/`, item: `/${person.id}/freeze-the-rent/`, working: `/${person.id}/${pick('in_progress')}/`, stuck: `/${person.id}/${pick('stalled')}/`, broken: `/${person.id}/${pick('broken')}/`, unknown: `/${person.id}/${pick('unknown')}/`, methods: '/methodology/', settings: '/settings/', credits: '/credits/' };

// What a reader would trip over: sideways scroll, small text, small tap targets, unsized images.
const MEASURE = () => {
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && !e.closest('.nk-skip'); };
  const small = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement;
    if (!n.textContent.trim() || !el || !vis(el) || el.closest('svg, script, style')) continue;
    const px = parseFloat(getComputedStyle(el).fontSize);
    if (px < 14.9) small.push(`${px}px "${n.textContent.trim().slice(0, 30)}"`);
  }
  const taps = [...document.querySelectorAll('header a, header button, nav a, button, input[type=radio], .rc-row__link')].filter(vis)
    .map((e) => { const r = (e.matches('input') ? e.closest('label') || e : e).getBoundingClientRect(); return { h: r.height, w: r.width, t: (e.textContent || e.value || e.className).trim().slice(0, 24) }; })
    .filter((r) => r.h < 43.5).map((r) => `${Math.round(r.h)}px "${r.t}"`);
  const wide = [...document.body.querySelectorAll('*')].filter((e) => vis(e) && e.getBoundingClientRect().right > innerWidth + 1).slice(0, 3).map((e) => `${e.tagName.toLowerCase()}.${e.className}`);
  return {
    sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, small: [...new Set(small)].slice(0, 5), taps: [...new Set(taps)].slice(0, 5), wide,
    unsized: [...document.images].filter((i) => !i.getAttribute('width') || !i.getAttribute('height')).map((i) => i.src),
    broken: [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && getComputedStyle(i).display !== 'none').map((i) => i.src),
    fonts: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, '')),
    bg: getComputedStyle(document.body).backgroundColor,
  };
};

const engine = process.env.ENGINE || 'webkit';
const browser = engine === 'webkit' ? await webkit.launch() : await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, headless: true });
try {
  for (const colorScheme of ['light', 'dark']) {
    for (const width of WIDTHS) {
      const tag = `${width}-${colorScheme}`;
      console.log(`\n[${engine} ${tag}]`);
      const context = await browser.newContext({ viewport: { width, height: width < 700 ? 844 : 900 }, colorScheme, deviceScaleFactor: 1 });
      const page = await context.newPage();
      const errors = [];
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      page.on('pageerror', (e) => errors.push(String(e)));
      for (const [name, path] of Object.entries(PAGES)) {
        await check(`${path} at ${tag}`, async () => {
          errors.length = 0;
          const res = await page.goto(BASE + path, { waitUntil: 'networkidle' });
          assert(res.status() === 200, `status ${res.status()}`);
          await page.evaluate(() => document.fonts.ready);
          const m = await page.evaluate(MEASURE);
          const seen = [...errors]; // read before the screenshot: WebKit's screenshot adds a style element, which the page's CSP refuses and logs
          await page.screenshot({ path: join(SHOTS, `${name}-${tag}.png`), fullPage: true });
          assert(seen.length === 0, `console errors: ${seen.join(' | ')}`);
          assert(m.sw <= m.cw, `sideways scroll ${m.sw} > ${m.cw}: ${m.wide.join(', ')}`);
          assert(m.small.length === 0, `text under 15px: ${m.small.join(', ')}`);
          assert(m.taps.length === 0, `tap targets under 44px: ${m.taps.join(', ')}`);
          assert(m.unsized.length === 0, `images without width/height: ${m.unsized}`);
          assert(m.broken.length === 0, `broken images: ${m.broken}`);
          assert(m.fonts.includes('Public Sans') && (name === 'settings' || m.fonts.includes('Newsreader')), `fonts loaded: ${m.fonts}`);
          const [r, g, b] = m.bg.match(/\d+/g).map(Number);
          assert(colorScheme === 'dark' ? r + g + b < 120 : r + g + b > 660, `${colorScheme} ground is ${m.bg}`);
        });
      }
      if (width === 390) {
        await check(`home lists the ${big.length} biggest promises and none held back (${tag})`, async () => {
          await page.goto(BASE + '/', { waitUntil: 'networkidle' });
          const hrefs = await page.$$eval('.rc-ledger:first-of-type .rc-row__link', (els) => els.map((e) => e.getAttribute('href')));
          const mine = hrefs.filter((h) => h.startsWith(`/${person.id}/`));
          assert(mine.length === big.length, `rows ${mine.length}, expected ${big.length}`);
          await page.goto(BASE + `/${person.id}/`, { waitUntil: 'networkidle' });
          const entries = await page.locator('.rc-entry').count();
          assert(entries === shown.length, `person page lists ${entries}, expected ${shown.length}`);
          await page.goto(BASE + '/', { waitUntil: 'networkidle' });
          assert(!(await page.content()).includes(`/${hidden.id}/`), 'a held-back item is linked');
          assert((await page.goto(BASE + `/${person.id}/${hidden.id}/`)).status() === 404, 'held-back item has a page');
        });
        await check(`a row opens its item page and Back returns to the list (${tag})`, async () => {
          await page.goto(BASE + '/', { waitUntil: 'networkidle' });
          await page.locator('.rc-row__link').first().click();
          await page.waitForURL(new RegExp(`/${person.id}/[^/]+/$`));
          assert((await page.locator('h1').innerText()).length > 5, 'item page has no heading');
          await page.goBack();
          assert(new URL(page.url()).pathname === '/', `back went to ${page.url()}`);
        });
        await check(`a filter keeps each group's count equal to what it lists, and clearing restores it (${tag})`, async () => {
          await page.goto(BASE + `/${person.id}/`, { waitUntil: 'networkidle' });
          const counts = () => page.$$eval('.rc-group:not([hidden])', (els) => els.map((g) => [Number(g.querySelector('.rc-count').textContent), g.querySelectorAll('.rc-entry:not([hidden])').length]));
          const before = await counts();
          await page.locator('#find-q').fill('bus');
          const found = await counts();
          assert(found.length > 0 && found.every(([said, listed]) => said === listed), `filtered counts ${JSON.stringify(found)}`);
          await page.locator('#find-q').fill('');
          assert(JSON.stringify(await counts()) === JSON.stringify(before), 'counts did not come back');
        });
        await check(`Settings: Dark, Light and Automatic work, with no header button (${tag})`, async () => {
          await page.goto(BASE + '/settings/', { waitUntil: 'networkidle' });
          assert((await page.locator('[data-theme-toggle]').count()) === 0, 'header has a theme button');
          const state = () => page.evaluate(() => ({ t: document.documentElement.getAttribute('data-theme'), c: document.querySelector('[data-appearance]:checked')?.value, bg: getComputedStyle(document.body).backgroundColor }));
          const lum = (bg) => bg.match(/\d+/g).slice(0, 3).map(Number).reduce((a, b) => a + b, 0);
          assert((await state()).c === 'auto', 'Automatic is not selected at first');
          await page.locator('[data-appearance][value="dark"]').check(); await page.waitForTimeout(300);
          let s = await state(); assert(s.t === 'dark' && lum(s.bg) < 120, `Dark: ${JSON.stringify(s)}`);
          await page.goto(BASE + '/', { waitUntil: 'networkidle' });
          s = await state(); assert(s.t === 'dark' && lum(s.bg) < 120, `Dark on the next page: ${JSON.stringify(s)}`);
          await page.goto(BASE + '/settings/', { waitUntil: 'networkidle' });
          await page.locator('[data-appearance][value="light"]').check(); await page.waitForTimeout(300);
          s = await state(); assert(s.t === 'light' && lum(s.bg) > 660, `Light: ${JSON.stringify(s)}`);
          await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.locator('[data-appearance][value="auto"]').check()]);
          s = await state(); assert(s.t === null && s.c === 'auto', `Automatic: ${JSON.stringify(s)}`);
          assert(colorScheme === 'dark' ? lum(s.bg) < 120 : lum(s.bg) > 660, `Automatic follows the device: ${s.bg}`);
        });
      }
      await context.close();
    }
  }
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await check('reduced motion: nothing animates or transitions', async () => {
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    const moving = await page.evaluate(() => [...document.querySelectorAll('*')].filter((e) => { const cs = getComputedStyle(e); return (parseFloat(cs.transitionDuration) > 0.011 || (cs.animationName !== 'none' && parseFloat(cs.animationDuration) > 0.011)); }).slice(0, 3).map((e) => `${e.tagName.toLowerCase()}.${e.className}`));
    assert(moving.length === 0, `still moving: ${moving.join(', ')}`);
  });
  await check('/review needs Access', async () => assert((await page.goto(BASE + '/review')).status() === 401, 'not 401'));
  await ctx.close();
} finally {
  await browser.close();
}
console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) { for (const f of failures) console.log(` - ${f}`); process.exit(1); }
