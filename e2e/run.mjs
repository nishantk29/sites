// End-to-end checks against a running `wrangler dev` (default http://localhost:8787).
// Usage: start `npx wrangler dev --port 8787` in another shell, then `npm run e2e`.
// Env: BASE_URL, CHROME_PATH (default /usr/bin/google-chrome), REVIEW_TOKEN (optional, else read from .dev.vars).
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = process.env.BASE_URL || 'http://localhost:8787';
const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';
const SHOTS = join(ROOT, 'e2e', 'screenshots');
mkdirSync(SHOTS, { recursive: true });

function reviewToken() {
  if (process.env.REVIEW_TOKEN) return process.env.REVIEW_TOKEN;
  const f = join(ROOT, '.dev.vars');
  if (!existsSync(f)) return null;
  return /^REVIEW_TOKEN\s*=\s*"?([^"\n]+)"?/m.exec(readFileSync(f, 'utf8'))?.[1] || null;
}

let passed = 0;
const failures = [];
async function check(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`  ok  ${name}`);
  } catch (e) {
    failures.push(`${name}: ${e.message}`);
    console.log(`  FAIL ${name}: ${e.message}`);
  }
}
function assert(cond, msg) { if (!cond) throw new Error(msg); }

const visibleRowIds = (page) => page.$$eval('[data-item]', (rows) => rows.filter((r) => !r.hidden).map((r) => r.id));

const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox'] });
try {
  for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 800 }]) {
    for (const colorScheme of ['light', 'dark']) {
      const tag = `${viewport.width}-${colorScheme}`;
      console.log(`\n[${tag}]`);
      const context = await browser.newContext({ viewport, colorScheme, deviceScaleFactor: 1 });
      const page = await context.newPage();
      const errors = [];
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      page.on('pageerror', (e) => errors.push(String(e)));

      for (const path of ['/', '/zohran-mamdani/', '/methodology/']) {
        await check(`${path} 200, no console errors, no horizontal overflow`, async () => {
          errors.length = 0;
          const res = await page.goto(BASE + path, { waitUntil: 'networkidle' });
          assert(res.status() === 200, `status ${res.status()}`);
          assert(errors.length === 0, `console errors: ${errors.join(' | ')}`);
          const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
          assert(sw <= cw, `horizontal overflow ${sw} > ${cw}`);
          await page.screenshot({ path: join(SHOTS, `${tag}${path === '/' ? '-index' : path.replace(/\//g, '-').replace(/-$/, '')}.png`), fullPage: true });
        });
      }

      await check('theme follows the colour scheme', async () => {
        await page.goto(`${BASE}/zohran-mamdani/`, { waitUntil: 'networkidle' });
        const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
        const [r, g, b] = bg.match(/\d+/g).map(Number);
        const dark = r + g + b < 200;
        assert(dark === (colorScheme === 'dark'), `background ${bg} for ${colorScheme}`);
      });

      await check('fonts load (Newsreader + Public Sans)', async () => {
        const ok = await page.evaluate(async () => { await document.fonts.ready; return [document.fonts.check('500 20px Newsreader'), document.fonts.check('400 16px "Public Sans"')]; });
        assert(ok.every(Boolean), `fonts.check ${ok}`);
      });

      await check('filters: search, topic, status, section update rows, count and URL', async () => {
        await page.goto(`${BASE}/zohran-mamdani/`, { waitUntil: 'networkidle' });
        const details = page.locator('[data-filters]');
        const isOpen = await details.evaluate((d) => d.open);
        if (viewport.width < 960) assert(!isOpen, 'filters should start collapsed on phones');
        else assert(isOpen, 'filters should be open on wide screens');
        if (!isOpen) await page.click('[data-filters] > summary');

        await page.fill('#f-q', 'executive');
        await page.waitForFunction(() => location.search.includes('q=executive'));
        let ids = await visibleRowIds(page);
        assert(ids.length === 1 && ids[0] === 'executive-order-03-tenant-office', `search rows ${ids}`);
        const count = await page.textContent('[data-result-count]');
        assert(count.trim() === 'Showing 1 of 3 items.', `count "${count}"`);

        await page.fill('#f-q', '');
        await page.selectOption('#f-section', 'action');
        await page.waitForFunction(() => location.search.includes('section=action'));
        ids = await visibleRowIds(page);
        assert(ids.length === 2 && ids.every((i) => i !== 'freeze-the-rent'), `section rows ${ids}`);
        assert(await page.locator('#section-platform').isHidden(), 'platform section should hide');

        await page.selectOption('#f-status', 'broken');
        await page.waitForFunction(() => location.search.includes('status=broken'));
        assert((await visibleRowIds(page)).length === 0, 'status=broken should show nothing');
        assert(await page.locator('#section-action [data-empty]').isVisible(), 'empty message should show');

        await page.selectOption('#f-status', '');
        await page.selectOption('#f-section', '');
        await page.selectOption('#f-topic', 'housing');
        await page.waitForFunction(() => location.search === '?topic=housing');
        assert((await visibleRowIds(page)).length === 3, 'topic=housing should show all 3');
        await page.selectOption('#f-topic', 'transit');
        assert((await visibleRowIds(page)).length === 0, 'topic=transit should show none');

        await page.click('[data-clear]');
        await page.waitForFunction(() => location.search === '');
        assert((await visibleRowIds(page)).length === 3, 'clear restores all rows');
      });

      await check('deep link with query string applies server-side and client-side', async () => {
        await page.goto(`${BASE}/zohran-mamdani/?section=platform#freeze-the-rent`, { waitUntil: 'networkidle' });
        const ids = await visibleRowIds(page);
        assert(ids.length === 1 && ids[0] === 'freeze-the-rent', `rows ${ids}`);
        assert(await page.evaluate(() => document.querySelector(':target')?.id) === 'freeze-the-rent', 'anchor target');
      });

      await check('keyboard: skip link and controls show a visible focus ring', async () => {
        await page.goto(`${BASE}/zohran-mamdani/`, { waitUntil: 'networkidle' });
        await page.keyboard.press('Tab');
        const first = await page.evaluate(() => ({ cls: document.activeElement.className, top: document.activeElement.getBoundingClientRect().top }));
        assert(first.cls === 'skip-link' && first.top >= 0, `first tab stop ${JSON.stringify(first)}`);
        const seen = new Set();
        for (let i = 0; i < 40; i++) {
          await page.keyboard.press('Tab');
          const info = await page.evaluate(() => {
            const el = document.activeElement;
            const cs = getComputedStyle(el);
            const r = el.getBoundingClientRect();
            return { tag: el.tagName, id: el.id, cls: el.className, outline: cs.outlineStyle, ow: parseFloat(cs.outlineWidth), h: r.height, w: r.width };
          });
          if (['INPUT', 'SELECT', 'BUTTON', 'SUMMARY'].includes(info.tag)) {
            assert(info.outline !== 'none' && info.ow >= 2, `no focus ring on ${info.tag}#${info.id}`);
            assert(info.h >= 44 && info.w >= 44, `target too small ${info.tag}#${info.id} ${info.w}x${info.h}`);
            seen.add(info.tag);
          }
          if (info.id === 'f-section') break;
          if (info.tag === 'SUMMARY' && !(await page.evaluate(() => document.querySelector('[data-filters]').open))) await page.keyboard.press('Enter');
        }
        assert(seen.has('INPUT') && seen.has('SELECT') && seen.has('BUTTON'), `focused controls: ${[...seen]}`);
      });

      await check('theme toggle switches and persists without flash', async () => {
        await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
        await page.click('[data-theme-toggle]');
        const t = await page.evaluate(() => document.documentElement.dataset.theme);
        assert(t === (colorScheme === 'dark' ? 'light' : 'dark'), `theme ${t}`);
        await page.reload({ waitUntil: 'domcontentloaded' });
        assert(await page.evaluate(() => document.documentElement.dataset.theme) === t, 'theme not persisted');
        await page.evaluate(() => localStorage.removeItem('theme'));
      });

      await check('404 page renders with status 404', async () => {
        const res = await page.goto(`${BASE}/no-such-politician/`);
        assert(res.status() === 404, `status ${res.status()}`);
        assert((await page.textContent('h1')) === 'Page not found', 'heading');
      });

      await context.close();
    }
  }

  console.log('\n[review]');
  const ctx = await browser.newContext();
  await check('/review requires auth (401 or 503 when unconfigured)', async () => {
    const res = await ctx.request.get(`${BASE}/review`);
    assert([401, 503].includes(res.status()), `status ${res.status()}`);
  });
  const token = reviewToken();
  if (token) {
    await check('/review with auth is 200, noindex, no-store', async () => {
      const res = await ctx.request.get(`${BASE}/review`, { headers: { authorization: `Basic ${Buffer.from(`e2e:${token}`).toString('base64')}` } });
      assert(res.status() === 200, `status ${res.status()}`);
      assert(res.headers()['cache-control'] === 'no-store', 'cache-control');
      assert((await res.text()).includes('<meta name="robots" content="noindex">'), 'noindex');
    });
  }
  await ctx.close();
} finally {
  await browser.close();
}

console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) {
  for (const f of failures) console.log(` - ${f}`);
  process.exit(1);
}
