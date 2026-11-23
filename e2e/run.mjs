// End-to-end checks against a running `wrangler dev` (default http://localhost:8787).
// Usage: start `npx wrangler dev --port 8787` in another shell, then `npm run e2e`.
// Env: BASE_URL, CHROME_PATH (default /usr/bin/google-chrome), ACCESS_JWT (optional, for an authenticated /review check).
import { chromium } from 'playwright-core';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = process.env.BASE_URL || 'http://localhost:8787';
const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';
const SHOTS = join(ROOT, 'e2e', 'screenshots');
mkdirSync(SHOTS, { recursive: true });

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
const itemSel = '#promises a.ios-card, #promises a.ios-card-row';
const visibleItemIds = (page) => page.$$eval(itemSel, (els) => els.filter((r) => r.offsetParent !== null).map((r) => r.id).filter(Boolean));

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

      for (const path of ['/', '/zohran-mamdani/', '/methodology/', '/about-the-score/', '/?zip=11372', '/?q=mamdani']) {
        await check(`${path} 200, no console errors, no horizontal overflow, images sized`, async () => {
          errors.length = 0;
          const res = await page.goto(BASE + path, { waitUntil: 'networkidle' });
          assert(res.status() === 200, `status ${res.status()}`);
          assert(errors.length === 0, `console errors: ${errors.join(' | ')}`);
          const { sw, cw, unsized } = await page.evaluate(() => ({
            sw: document.documentElement.scrollWidth,
            cw: document.documentElement.clientWidth,
            unsized: [...document.images].filter((i) => !i.getAttribute('width') || !i.getAttribute('height')).map((i) => i.src),
          }));
          assert(sw <= cw + 1, `horizontal overflow ${sw} > ${cw}`);
          assert(unsized.length === 0, `images without width/height: ${unsized}`);
          const name = path === '/' ? 'index' : path.startsWith('/?') ? `index-${path.slice(2).replace(/[^a-z0-9]+/gi, '-')}` : path.replace(/\//g, '-').replace(/^-|-$/g, '');
          await page.screenshot({ path: join(SHOTS, `${tag}-${name}.png`), fullPage: true });
        });
      }

      await check('theme follows the colour scheme, with no Dark toggle', async () => {
        await page.goto(`${BASE}/zohran-mamdani/`, { waitUntil: 'networkidle' });
        const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
        const [r, g, b] = bg.match(/\d+/g).map(Number);
        const dark = r + g + b < 200;
        assert(dark === (colorScheme === 'dark'), `background ${bg} for ${colorScheme}`);
        assert(await page.locator('[data-theme-toggle]').count() === 0, 'Dark toggle should not exist');
        await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
        assert(await page.locator('[data-theme-toggle]').count() === 0, 'Dark toggle on home');
      });

      await check('Inter loads on classic pages', async () => {
        await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
        const ok = await page.evaluate(async () => { await document.fonts.ready; return document.fonts.check('500 20px Inter'); });
        assert(ok, 'fonts.check Inter');
      });

      await check('iOS official page: hero, pill, promises, comparison, footer', async () => {
        await page.goto(`${BASE}/zohran-mamdani/`, { waitUntil: 'networkidle' });
        assert(await page.locator('h1.official-title-hero').textContent() === 'Zohran Mamdani', 'hero title');
        assert(await page.locator('[data-go-grid]').count() >= 1, 'See promises pill');
        await page.goto(`${BASE}/zohran-mamdani/#promises`, { waitUntil: 'networkidle' });
        await page.waitForFunction(() => document.querySelector('.ios-shell')?.getAttribute('data-view') === 'grid');
        assert((await page.locator(itemSel).count()) === items.length, `expected ${items.length} promise links`);
        const ids = await visibleItemIds(page);
        assert(ids.includes('act-citi-bike-member-cap'), 'Citi Bike item missing');
        assert(await page.locator('.ios-shell .ios-ring').count() >= 1, 'score ring');
        const groups = page.locator('#promises details.ios-group');
        assert(await groups.count() >= 1, 'stage groups');
        if (viewport.width === 390) {
          assert(await page.locator('#promises details.ios-group[open]').count() === 0, 'groups collapsed at 390');
          const g = groups.first();
          const before = (await visibleItemIds(page)).length;
          await g.locator('summary').click();
          assert(await g.evaluate((d) => d.open), 'group opens on tap');
          assert((await visibleItemIds(page)).length > before, 'expanding a group reveals items');
          assert(await g.locator('a.ios-card-row[href^="/zohran-mamdani/"]').count() >= 1, 'expanded rows keep item links');
        } else {
          assert(await page.locator('#promises details.ios-group:not([open])').count() === 0, 'groups open at desktop');
        }
        assert(await page.locator('#compare').count() === 1, 'comparison');
        const cmp = await page.locator('#compare').textContent();
        assert(cmp.includes('Eric Adams'), 'Adams in comparison');
        assert(cmp.includes('Bill de Blasio'), 'de Blasio in comparison');
        assert(cmp.includes('2.4'), 'Adams same-day score');
        assert(cmp.includes('4.1'), 'de Blasio same-day score');
        assert(cmp.includes('Full term: 3.2'), 'Adams full term');
        assert(cmp.includes('Full term: 5.6'), 'de Blasio full term');
        assert(!cmp.includes('Not enough record yet'), 'thin-record placeholder still showing');
        const foot = await page.locator('.ios-footer').textContent();
        assert(foot.includes('Sources') && foot.includes('Method') && foot.includes('About'), 'footer outline');
        assert(foot.includes('Hate the Spurs'), 'credit line');
        assert(!/Nishant/i.test(foot), 'real name in footer');
      });

      await check('iOS item page: sources pill and no theme toggle', async () => {
        const res = await page.goto(`${BASE}/zohran-mamdani/act-citi-bike-member-cap/`, { waitUntil: 'networkidle' });
        assert(res.status() === 200, `status ${res.status()}`);
        assert(await page.locator('[data-pop="src-pop"]').count() === 1, 'See sources pill');
        await page.click('[data-pop="src-pop"]');
        const open = await page.evaluate(() => document.querySelector('[data-pop="src-pop"]').getAttribute('aria-expanded'));
        assert(open === 'true', `popover aria-expanded ${open}`);
        assert(await page.locator('a[href="https://x.com/NYCMayor/status/2124864353702998131"]').count() >= 1, 'official X source');
        assert(await page.locator('[data-theme-toggle]').count() === 0, 'Dark toggle on item page');
      });

      if (colorScheme === 'light') {
        for (const path of ['/', '/methodology/', '/about-the-score/']) {
          await check(`${path} one shared left edge (${viewport.width === 390 ? 20 : 40}px) and 17px body`, async () => {
            await page.goto(BASE + path, { waitUntil: 'networkidle' });
            const m = await page.evaluate(() => ({
              lefts: [...document.querySelectorAll('.wrap')].map((w) => w.getBoundingClientRect().left),
              body: parseFloat(getComputedStyle(document.body).fontSize),
            }));
            const want = viewport.width === 390 ? 20 : 40;
            assert(m.lefts.length >= 3, `only ${m.lefts.length} .wrap elements`);
            assert(m.lefts.every((l) => Math.abs(l - want) <= 1), `wrap lefts ${m.lefts.map(Math.round)} (want ${want})`);
            assert(m.body >= 17, `body font-size ${m.body}`);
          });
        }

        await check('home HTML: no disabled form fields, no "not built" copy', async () => {
          for (const path of ['/', '/?zip=11372', '/?zip=11201', '/?zip=90210', '/?q=mamdani']) {
            const html = await (await page.request.get(BASE + path)).text();
            assert(!/not built|isn't built|isn’t built|aren['’]t built/i.test(html), `${path}: "not built" copy`);
            await page.goto(BASE + path, { waitUntil: 'networkidle' });
            const dis = await page.$$eval('input, select, textarea, button', (els) => els.filter((e) => e.disabled).map((e) => e.outerHTML.slice(0, 80)));
            assert(dis.length === 0, `${path}: disabled fields ${dis}`);
          }
        });

        await check('home: filters and pager are keyboard reachable with a visible focus ring', async () => {
          await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
          await page.focus('#people-q');
          const want = new Set(['filter', 'pager']);
          for (let i = 0; i < 40 && want.size; i++) {
            await page.keyboard.press('Tab');
            const f = await page.evaluate(() => {
              const el = document.activeElement;
              const cs = getComputedStyle(el);
              const ring = (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2) || (cs.boxShadow && cs.boxShadow !== 'none');
              return { kind: el.closest('.people__filters') ? 'filter' : el.closest('.people__pager') ? 'pager' : '', ring, fv: el.matches(':focus-visible'), text: el.textContent.trim().slice(0, 20) };
            });
            if (f.kind) {
              assert(f.fv && f.ring, `no visible focus ring on ${f.kind} "${f.text}"`);
              want.delete(f.kind);
            }
          }
          assert(want.size === 0, `not reached by Tab: ${[...want]}`);
        });

        await check('ZIP lookup and senate pager keep their filters', async () => {
          await page.goto(`${BASE}/?zip=11372`, { waitUntil: 'networkidle' });
          assert((await page.textContent('.hero--home')).includes('11372 is in New York City'), 'zip result');
          await page.fill('#zip', '90210');
          await Promise.all([page.waitForNavigation(), page.press('#zip', 'Enter')]);
          assert((await page.textContent('.hero--home')).includes('We only cover New York City so far.'), 'outside zip');
          await page.goto(`${BASE}/?office=senate`, { waitUntil: 'networkidle' });
          const showing = (await page.textContent('[data-people-count]')).replace(/\s+/g, ' ').trim();
          assert(showing === 'Showing 1–12 of 100', `senate count "${showing}"`);
          await Promise.all([page.waitForNavigation(), page.click('.people__pager a[rel="next"]')]);
          assert(page.url().includes('office=senate') && page.url().includes('page=2'), `next keeps the filter: ${page.url()}`);
          const p2 = (await page.textContent('[data-people-count]')).replace(/\s+/g, ' ').trim();
          assert(p2 === 'Showing 13–24 of 100', `page 2 count "${p2}"`);
        });
      }

      await check('deep link to a promise item page', async () => {
        const target = items.find((i) => i.id === 'act-citi-bike-member-cap') || items[0];
        const res = await page.goto(`${BASE}/zohran-mamdani/${target.id}/`, { waitUntil: 'networkidle' });
        assert(res.status() === 200, `status ${res.status()}`);
        const h = await page.locator('h1').first().textContent();
        assert(h && h.length > 0, 'item heading');
      });

      await check('deep link /zohran-mamdani/#<item id> can reach that row', async () => {
        const target = items.find((i) => i.id === 'act-citi-bike-member-cap') || items[items.length - 1];
        await page.goto(`${BASE}/zohran-mamdani/#${target.id}`, { waitUntil: 'networkidle' });
        const found = await page.evaluate((id) => Boolean(document.getElementById(id)), target.id);
        assert(found, `missing #${target.id}`);
      });

      await check('keyboard: skip link first; 44px targets on the iOS pill and back control', async () => {
        await page.goto(`${BASE}/zohran-mamdani/`, { waitUntil: 'networkidle' });
        await page.keyboard.press('Tab');
        const first = await page.evaluate(() => ({ cls: document.activeElement.className, top: document.activeElement.getBoundingClientRect().top }));
        assert(String(first.cls).includes('skip') && first.top >= 0, `first tab stop ${JSON.stringify(first)}`);
        const size = await page.evaluate(() => {
          const pill = document.querySelector('[data-go-grid]');
          const back = document.querySelector('.ios-back');
          const pr = pill?.getBoundingClientRect();
          const br = back?.getBoundingClientRect();
          return { pill: pr ? { w: pr.width, h: pr.height } : null, back: br ? { w: br.width, h: br.height } : null };
        });
        assert(size.pill && size.pill.h >= 44 && size.pill.w >= 44, `pill too small ${JSON.stringify(size.pill)}`);
        assert(size.back && size.back.h >= 44 && size.back.w >= 44, `back too small ${JSON.stringify(size.back)}`);
      });

      await check('reduced motion is honoured', async () => {
        const ctx2 = await browser.newContext({ viewport, colorScheme, reducedMotion: 'reduce' });
        const p2 = await ctx2.newPage();
        await p2.goto(`${BASE}/`, { waitUntil: 'networkidle' });
        const d = await p2.evaluate(() => getComputedStyle(document.querySelector('.nk-btn')).transitionDuration);
        await ctx2.close();
        assert(parseFloat(d) <= 0.001, `transition ${d}`);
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
  await check('/review requires auth (401, 503, or 302 via Access)', async () => {
    const res = await ctx.request.get(`${BASE}/review`, { maxRedirects: 0 });
    assert([401, 403, 503, 302].includes(res.status()), `status ${res.status()}`);
    if (res.status() === 302) {
      const loc = res.headers()['location'] || '';
      assert(loc.includes('cloudflareaccess.com'), `redirect ${loc}`);
    }
  });
  const jwt = process.env.ACCESS_JWT;
  if (jwt) {
    await check('/review with Access JWT is 200, noindex, no-store', async () => {
      const res = await ctx.request.get(`${BASE}/review`, { headers: { 'Cf-Access-Jwt-Assertion': jwt }, maxRedirects: 0 });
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
