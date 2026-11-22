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

const data = JSON.parse(readFileSync(join(ROOT, 'data', 'politicians', 'zohran-mamdani.json'), 'utf8'));
const items = data.items;
const sections = ['platform', 'promise', 'action'];
const statuses = ['kept', 'in_progress', 'stalled', 'broken', 'not_started'];
const topics = data.topics.map((t) => t.id);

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

      await check('header fits on one line, toggle visible', async () => {
        await page.goto(`${BASE}/zohran-mamdani/`, { waitUntil: 'networkidle' });
        const m = await page.evaluate(() => {
          const head = document.querySelector('.site-head').getBoundingClientRect();
          const t = document.querySelector('[data-theme-toggle]').getBoundingClientRect();
          const n = document.querySelector('.site-name a').getBoundingClientRect();
          return { head: head.height, tTop: t.top, tRight: t.right, nTop: n.top, w: document.documentElement.clientWidth, th: t.height, tw: t.width };
        });
        assert(m.head <= 64, `header wraps: height ${m.head}`);
        assert(Math.abs(m.tTop - m.nTop) < 16, `toggle on a different line: ${m.tTop} vs ${m.nTop}`);
        assert(m.tRight <= m.w, `toggle clipped: right ${m.tRight} > ${m.w}`);
        assert(m.th >= 44 && m.tw >= 44, `toggle target ${m.tw}x${m.th}`);
      });

      await check('section headings show item counts matching the data', async () => {
        await page.goto(`${BASE}/zohran-mamdani/`, { waitUntil: 'networkidle' });
        for (const sec of sections) {
          const n = items.filter((i) => i.section === sec).length;
          const text = (await page.textContent(`#h-${sec} [data-section-count]`)).trim();
          assert(text === `${n} ${n === 1 ? 'item' : 'items'}`, `${sec} heading count "${text}", data has ${n}`);
        }
      });

      if (viewport.width < 960) {
        await check('phone: filters disclosure sits near the top, before the tally and items', async () => {
          await page.goto(`${BASE}/zohran-mamdani/`, { waitUntil: 'networkidle' });
          const m = await page.evaluate(() => ({
            sum: document.querySelector('[data-filters] > summary').getBoundingClientRect().top,
            tally: document.querySelector('.tally').getBoundingClientRect().top,
            first: document.querySelector('[data-item]').getBoundingClientRect().top,
            vh: innerHeight,
          }));
          assert(m.sum < m.vh, `filters summary below the first screen (${m.sum} vs ${m.vh})`);
          assert(m.sum < m.tally && m.sum < m.first, `filters not before tally/items ${JSON.stringify(m)}`);
        });
      }

      await check('filters: search, topic, status, section are data-driven and update rows, count and URL', async () => {
        await page.goto(`${BASE}/zohran-mamdani/`, { waitUntil: 'networkidle' });
        const total = items.length;
        const details = page.locator('[data-filters]');
        const isOpen = await details.evaluate((d) => d.open);
        if (viewport.width < 960) assert(!isOpen, 'filters should start collapsed on phones');
        else assert(isOpen, 'filters should be open on wide screens');
        if (!isOpen) await page.click('[data-filters] > summary');
        assert((await visibleRowIds(page)).length === total, `all ${total} rows visible initially`);
        const countText = async () => (await page.textContent('[data-result-count]')).trim();
        const pick = (values, test) => values.map((x) => [x, items.filter((i) => test(i, x)).length]).filter(([, n]) => n > 0 && n < total).sort((x, y) => y[1] - x[1])[0];

        // search
        await page.fill('#f-q', 'executive order');
        await page.waitForFunction(() => location.search.includes('q=executive'));
        let ids = await visibleRowIds(page);
        assert(ids.length >= 1 && ids.length < total, `search "executive order" rows ${ids.length} of ${total}`);
        assert((await countText()) === `Showing ${ids.length} of ${total} items.`, `count "${await countText()}"`);
        await page.fill('#f-q', 'zzzz-no-such-term');
        await page.waitForFunction(() => location.search.includes('zzzz'));
        assert((await visibleRowIds(page)).length === 0, 'nonsense search should show nothing');
        await page.fill('#f-q', '');
        await page.waitForFunction(() => location.search === '');
        assert((await visibleRowIds(page)).length === total, 'empty search restores all rows');

        // section
        const sec = pick(sections, (i, x) => i.section === x);
        await page.selectOption('#f-section', sec[0]);
        await page.waitForFunction((v) => location.search === `?section=${v}`, sec[0]);
        ids = await visibleRowIds(page);
        assert(ids.length === sec[1], `section=${sec[0]} rows ${ids.length}, data ${sec[1]}`);
        for (const other of sections.filter((x) => x !== sec[0])) assert(await page.locator(`#section-${other}`).isHidden(), `${other} section should hide`);
        const secCount = (await page.textContent(`#h-${sec[0]} [data-section-count]`)).trim();
        assert(secCount === `${sec[1]} items`, `section heading count "${secCount}"`);
        await page.selectOption('#f-section', '');

        // status
        const stat = pick(statuses, (i, x) => i.status === x);
        await page.selectOption('#f-status', stat[0]);
        await page.waitForFunction((v) => location.search === `?status=${v}`, stat[0]);
        ids = await visibleRowIds(page);
        assert(ids.length === stat[1] && ids.length < total, `status=${stat[0]} rows ${ids.length}, data ${stat[1]}`);
        const absent = statuses.find((x) => !items.some((i) => i.status === x));
        if (absent) {
          await page.selectOption('#f-status', absent);
          await page.waitForFunction((v) => location.search === `?status=${v}`, absent);
          assert((await visibleRowIds(page)).length === 0, `status=${absent} should show nothing`);
          assert((await page.locator('[data-empty]:visible').count()) >= 1, 'empty message should show');
        }
        await page.selectOption('#f-status', '');

        // topic
        const top = pick(topics, (i, x) => i.topics.includes(x));
        await page.selectOption('#f-topic', top[0]);
        await page.waitForFunction((v) => location.search === `?topic=${v}`, top[0]);
        ids = await visibleRowIds(page);
        assert(ids.length === top[1], `topic=${top[0]} rows ${ids.length}, data ${top[1]}`);

        // combined, then clear
        await page.selectOption('#f-section', sec[0]);
        await page.waitForFunction(() => location.search.includes('section=') && location.search.includes('topic='));
        const both = items.filter((i) => i.section === sec[0] && i.topics.includes(top[0])).length;
        assert((await visibleRowIds(page)).length === both, `topic+section rows, data ${both}`);
        await page.click('[data-clear]');
        await page.waitForFunction(() => location.search === '');
        assert((await visibleRowIds(page)).length === total, 'clear restores all rows');
        assert((await countText()) === `Showing all ${total} items.`, 'count after clear');
      });

      await check('deep link with filter query applies server-side and client-side', async () => {
        const target = items[Math.floor(items.length * 0.8)];
        await page.goto(`${BASE}/zohran-mamdani/?section=${target.section}#${target.id}`, { waitUntil: 'networkidle' });
        const ids = await visibleRowIds(page);
        assert(ids.length === items.filter((i) => i.section === target.section).length && ids.includes(target.id), `rows ${ids.length}`);
        assert((await page.evaluate(() => document.querySelector(':target')?.id)) === target.id, 'anchor target');
      });

      await check('deep link /zohran-mamdani/#<item id> scrolls to that row', async () => {
        for (const target of [items[Math.floor(items.length * 0.8)], items[items.length - 1]]) {
          await page.goto(`${BASE}/zohran-mamdani/#${target.id}`, { waitUntil: 'networkidle' });
          await page.waitForFunction(() => scrollY > 0);
          const m = await page.evaluate((id) => {
            const r = document.getElementById(id).getBoundingClientRect();
            return { top: r.top, vh: innerHeight, y: scrollY, target: document.querySelector(':target')?.id };
          }, target.id);
          assert(m.target === target.id, `:target ${m.target}`);
          assert(m.top >= -1 && m.top < m.vh * 0.5, `row ${target.id} not at top of viewport: ${JSON.stringify(m)}`);
        }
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
