// End-to-end checks against a running `wrangler dev` (default http://localhost:8787).
// Usage: start `npx wrangler dev --port 8787` in another shell, then `npm run e2e`.
// Env: BASE_URL, CHROME_PATH (default /usr/bin/google-chrome), ACCESS_JWT (optional, for an authenticated /review check).
import { chromium, webkit } from 'playwright-core';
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
const itemSel = '#all li.item';
const visibleItemIds = (page) => page.$$eval(itemSel, (els) => els.filter((r) => r.offsetParent !== null).map((r) => r.id).filter(Boolean));

const browser = process.env.ENGINE === 'webkit' ? await webkit.launch() : await chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox'] });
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

      for (const path of ['/', '/zohran-mamdani/', '/eric-adams/', '/christopher-marte/', '/zohran-mamdani/act-citi-bike-member-cap/', '/credits/', '/methodology/', '/about-the-score/', '/?zip=11372', '/?q=mamdani']) {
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

      await check('person pages stay short with everything collapsed; closed rows open from #hash links', async () => {
        const max = { 390: { '/zohran-mamdani/': 4000 }, 1280: { '/zohran-mamdani/': 3000 } }[viewport.width];
        for (const [path, limit] of Object.entries(max)) {
          await page.goto(BASE + path, { waitUntil: 'networkidle' });
          const h = await page.evaluate(() => document.documentElement.scrollHeight);
          assert(h <= limit, `${path} is ${h}px tall at ${viewport.width}, limit ${limit}`);
          assert(await page.locator('details.disc[open]').count() === 0, 'disclosure rows start closed');
        }
        for (const id of ['progress', 'channels', 'filters']) {
          await page.goto(`${BASE}/zohran-mamdani/#${id}`, { waitUntil: 'networkidle' });
          assert(await page.locator(`#${id}`).evaluate((d) => d.open), `#${id} opens from its hash`);
        }
        await page.goto(`${BASE}/zohran-mamdani/#cmp-h`, { waitUntil: 'networkidle' });
        assert(await page.locator('#compare').evaluate((d) => d.open), 'a hash inside a closed row opens the row');
        await page.goto(`${BASE}/zohran-mamdani/`, { waitUntil: 'networkidle' });
        const txt = await page.locator('[data-result-count]').textContent();
        const vis = (await visibleItemIds(page)).length;
        assert(txt.includes(`Showing ${vis} of ${items.length}`), `counter "${txt}" vs ${vis} visible rows`);
      });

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

      await check('person page: hero, score, filters, Show more, comparison, footer', async () => {
        await page.goto(`${BASE}/zohran-mamdani/`, { waitUntil: 'networkidle' });
        assert(await page.locator('h1.display').textContent() === 'Zohran Mamdani', 'hero title');
        assert(await page.locator('header.nk-top').count() === 1, 'shared top bar');
        assert(await page.locator('.nk-score__value').count() === 1, 'score');
        assert((await page.locator(itemSel).count()) === items.length, `expected ${items.length} rows in the page`);
        // Each section shows its first 5 rows that are done or underway; Not started rows wait behind their own button.
        const perSection = ['platform', 'promise', 'action'].map((s) => items.filter((i) => i.section === s && i.status !== 'not_started').length);
        const firstView = perSection.reduce((n, c) => n + Math.min(5, c), 0);
        assert((await visibleItemIds(page)).length === firstView, `first view shows ${firstView} rows`);
        const more = page.locator('#section-action [data-more]');
        assert((await more.textContent()) === `Show ${Math.min(5, perSection[2] - 5)} more`, `more label "${await more.textContent()}"`);
        await more.click();
        assert((await visibleItemIds(page)).length === firstView + Math.min(5, perSection[2] - 5), 'Show more adds 5 rows');
        assert(!(await page.locator('#filters').evaluate((d) => d.open)), 'filter row starts closed');
        await page.click('#filters > summary');
        await page.fill('#f-q', 'citi bike');
        await page.waitForTimeout(250);
        const shown = await visibleItemIds(page);
        assert(shown.includes('act-citi-bike-member-cap') && shown.length < items.length, `search narrows the list (${shown.length})`);
        await page.fill('#f-q', 'zzzzqqq');
        await page.waitForTimeout(250);
        assert(await page.locator('[data-empty]').isVisible(), 'empty message when nothing matches');
        await page.click('[data-clear-empty]');
        await page.waitForTimeout(250);
        assert((await visibleItemIds(page)).length === firstView, 'clear filters goes back to the first rows of each section');
        await page.goto(`${BASE}/zohran-mamdani/#act-citi-bike-member-cap`, { waitUntil: 'networkidle' });
        assert((await visibleItemIds(page)).includes('act-citi-bike-member-cap'), 'a link to a row past Show more shows it');
        const cmp = await page.locator('ol.cmp').textContent();
        assert(cmp.includes('Eric Adams') && cmp.includes('Bill de Blasio'), 'both predecessors in comparison');
        assert(cmp.includes('2.4') && cmp.includes('4.1'), 'same-day scores');
        assert(cmp.includes('Whole term: 3.2') && cmp.includes('Whole term: 5.6'), 'whole-term scores');
        assert(!/Not gathered yet|Not enough record yet/.test(cmp), 'placeholder still showing');
        const foot = await page.locator('footer.nk-foot').textContent();
        assert(foot.includes('hatethespurs'), 'credit line');
        assert(!/Nishant/i.test(foot), 'real name in footer');
      });

      await check('Adams page: Mamdani is scored at his own day and marked short of day 1,461', async () => {
        await page.goto(`${BASE}/eric-adams/`, { waitUntil: 'networkidle' });
        const cmp = await page.locator('ol.cmp').textContent();
        assert(cmp.includes('Mayor now') && cmp.includes('Former mayor'), 'labels from term dates');
        assert(cmp.includes('Zohran Mamdani hasn’t reached day 1,461 yet.'), 'short-of-day line');
        const widths = await page.$$eval('.cmp__bar svg', (els) => els.map((e) => e.getBoundingClientRect().width));
        const col = await page.$eval('.cmp__bar', (e) => e.getBoundingClientRect().width);
        assert(widths.every((w) => Math.abs(w - col) <= 1), `bars fill the column ${widths} vs ${col}`);
      });

      await check('item page: back link, sources, no theme toggle', async () => {
        const res = await page.goto(`${BASE}/zohran-mamdani/act-citi-bike-member-cap/`, { waitUntil: 'networkidle' });
        assert(res.status() === 200, `status ${res.status()}`);
        assert(await page.locator('a.back-link[href^="/zohran-mamdani/"]').count() === 1, 'back link');
        assert(await page.locator('a[href="https://x.com/NYCMayor/status/2124864353702998131"]').count() >= 1, 'official X source');
        assert(await page.locator('[data-theme-toggle]').count() === 0, 'Dark toggle on item page');
      });

      if (colorScheme === 'light') {
        for (const path of ['/', '/zohran-mamdani/', '/methodology/', '/about-the-score/']) {
          await check(`${path} one shared left edge (${viewport.width === 390 ? 16 : 48}px) and 17px body`, async () => {
            await page.goto(BASE + path, { waitUntil: 'networkidle' });
            const m = await page.evaluate(() => ({
              lefts: [...document.querySelectorAll('.wrap, .nk-textpage')].map((w) => w.getBoundingClientRect().left),
              body: parseFloat(getComputedStyle(document.body).fontSize),
            }));
            const want = viewport.width === 390 ? 16 : 48;
            const textPage = path === '/methodology/' || path === '/about-the-score/'; // the shared text page is one centred column
            assert(m.lefts.length >= (textPage ? 1 : 3), `only ${m.lefts.length} .wrap elements`);
            assert(textPage ? viewport.width === 390 ? Math.abs(m.lefts[0] - want) <= 1 : m.lefts[0] >= want : m.lefts.every((l) => Math.abs(l - want) <= 1), `wrap lefts ${m.lefts.map(Math.round)} (want ${want})`);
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

        await check('home: filters are keyboard reachable with a visible focus ring', async () => {
        if (process.env.ENGINE === 'webkit') return; // Safari tabs to form fields only, not links, by default
          await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
          await page.focus('#people-q');
          const want = new Set(['filter']);
          for (let i = 0; i < 40 && want.size; i++) {
            await page.keyboard.press('Tab');
            const f = await page.evaluate(() => {
              const el = document.activeElement;
              const cs = getComputedStyle(el);
              const ring = (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2) || (cs.boxShadow && cs.boxShadow !== 'none');
              return { kind: el.closest('.people__filters') ? 'filter' : '', ring, fv: el.matches(':focus-visible'), text: el.textContent.trim().slice(0, 20) };
            });
            if (f.kind) {
              assert(f.fv && f.ring, `no visible focus ring on ${f.kind} "${f.text}"`);
              want.delete(f.kind);
            }
          }
          assert(want.size === 0, `not reached by Tab: ${[...want]}`);
        });

        await check('ZIP lookup finds NYC officials; no Congress text on home, search or about pages', async () => {
          await page.goto(`${BASE}/?zip=11201`, { waitUntil: 'networkidle' });
          const hero = await page.textContent('.hero--home');
          assert(hero.includes('11201 is in New York City in Brooklyn'), 'zip result');
          assert(hero.includes('Brooklyn Borough President'), 'borough president in zip result');
          await page.fill('#zip', '90210');
          await Promise.all([page.waitForNavigation(), page.press('#zip', 'Enter')]);
          assert((await page.textContent('.hero--home')).includes('We only cover New York City so far.'), 'outside zip');
          await page.goto(`${BASE}/?office=council`, { waitUntil: 'networkidle' });
          const showing = (await page.textContent('[data-people-count]')).replace(/\s+/g, ' ').trim();
          assert(showing === 'Showing all 51', `council count "${showing}"`);
          for (const path of ['/', '/?q=senator', '/?q=cantwell', '/?office=house', '/about-the-score/', '/methodology/', '/credits/']) {
            await page.goto(BASE + path, { waitUntil: 'networkidle' });
            const text = await page.evaluate(() => document.body.innerText);
            assert(!/U\.S\. (Representative|Senator)|members? of Congress/i.test(text), `${path} mentions Congress members`);
          }
        });

        await check('an old member-of-Congress URL is the shared 404', async () => {
          const res = await page.goto(`${BASE}/B001314/`);
          assert(res.status() === 404, `status ${res.status()}`);
          assert((await page.textContent('h1')) === 'Page not found', 'heading');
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

      await check('keyboard: skip link first; 44px targets on filters and the back link', async () => {
        if (process.env.ENGINE === 'webkit') return; // Safari tabs to form fields only, not links, by default
        await page.goto(`${BASE}/zohran-mamdani/`, { waitUntil: 'networkidle' });
        await page.keyboard.press('Tab');
        const first = await page.evaluate(() => ({ cls: document.activeElement.className, top: document.activeElement.getBoundingClientRect().top }));
        assert(String(first.cls).includes('skip') && first.top >= 0, `first tab stop ${JSON.stringify(first)}`);
        const small = await page.$$eval('#all input, #all select, .nk-more summary, .term-source a', (els) => els.filter((e) => e.offsetParent !== null).map((e) => e.getBoundingClientRect()).filter((r) => r.height < 44).length);
        assert(small === 0, `${small} controls under 44px tall`);
        await page.goto(`${BASE}/zohran-mamdani/act-citi-bike-member-cap/`, { waitUntil: 'networkidle' });
        const back = await page.$eval('.back-link', (e) => e.getBoundingClientRect().height);
        assert(back >= 44, `back link ${back}px`);
      });

      await check('reduced motion is honoured', async () => {
        const ctx2 = await browser.newContext({ viewport, colorScheme, reducedMotion: 'reduce' });
        const p2 = await ctx2.newPage();
        await p2.goto(`${BASE}/`, { waitUntil: 'networkidle' });
        const d = await p2.evaluate(() => getComputedStyle(document.querySelector('.nk-btn')).transitionDuration);
        await ctx2.close();
        assert(parseFloat(d) <= 0.001, `transition ${d}`);
      });

      await check('standard: controls 52px, no text under 15px (HTML and SVG), weights 400/700/900, nothing overflows', async () => {
        for (const path of ['/', '/zohran-mamdani/', '/eric-adams/']) {
          await page.goto(BASE + path, { waitUntil: 'networkidle' });
          const m = await page.evaluate(() => {
            const out = { small: [], weights: new Set(), over: [], ctl: [] };
            for (const el of document.querySelectorAll('body *')) {
              const cs = getComputedStyle(el);
              if (cs.display === 'none' || cs.visibility === 'hidden') continue;
              const r = el.getBoundingClientRect();
              if (!r.width) continue;
              if ([...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) {
                if (parseFloat(cs.fontSize) < 14.95) out.small.push(`${el.tagName}.${el.getAttribute('class') || ''} ${cs.fontSize}`);
                out.weights.add(cs.fontWeight);
              }
              if (r.right > innerWidth + 1) out.over.push(el.tagName);
              if (el.matches('button, select, summary, input:not([type=checkbox]):not([type=radio]):not([type=hidden]), a.nk-btn') && r.height < 51.5) out.ctl.push(`${el.tagName}.${el.id || el.className} ${Math.round(r.height)}`);
            }
            return { small: out.small, weights: [...out.weights], over: out.over, ctl: out.ctl };
          });
          assert(m.small.length === 0, `${path} text under 15px: ${m.small.slice(0, 3)}`);
          assert(m.weights.every((w) => ['400', '700', '900'].includes(w)), `${path} weights ${m.weights}`);
          assert(m.over.length === 0, `${path} overflows: ${m.over.slice(0, 3)}`);
          assert(m.ctl.length === 0, `${path} controls under 52px: ${m.ctl.slice(0, 3)}`);
        }
      });

      await check('home: no score ring; name search and ZIP lookup are matching forms', async () => {
        await page.goto(BASE + '/', { waitUntil: 'networkidle' });
        assert((await page.$$('.nk-ring')).length === 0, 'score ring still on the home page');
        const f = await page.evaluate(() => {
          const box = (sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; };
          const lab = (id) => { const l = document.querySelector(`label[for="${id}"]`); const c = getComputedStyle(l); return { w: c.fontWeight, lines: Math.round(l.getBoundingClientRect().height / parseFloat(c.lineHeight)) }; };
          return { name: box('#name-q'), zip: box('#zip'), nb: box('.hero__search .nk-search__btn'), zb: box('.hero__zip .nk-search__btn'), ln: lab('name-q'), lz: lab('zip') };
        });
        assert(f.name.w === f.zip.w && f.name.h === f.zip.h, `fields differ ${JSON.stringify(f)}`);
        assert(f.nb.w === f.zb.w, `buttons differ ${JSON.stringify(f)}`);
        assert(f.ln.w === f.lz.w && f.lz.lines === 1, `labels differ ${JSON.stringify(f)}`);
      });

      await check('person page is short: biggest page stays under 7,000px at phone width, chart labels 15px', async () => {
        await page.goto(`${BASE}/zohran-mamdani/`, { waitUntil: 'networkidle' });
        const h = await page.evaluate(() => document.documentElement.scrollHeight);
        if (viewport.width === 390) assert(h <= 7000, `page is ${h}px tall`);
        const chart = await page.$$eval('svg text', (els) => els.map((e) => parseFloat(getComputedStyle(e).fontSize)));
        assert(chart.length > 0 && chart.every((f) => f >= 15), `chart label sizes ${chart}`);
      });

      await check('person cards: one anatomy; shadow colour is the same at rest and on hover (scored and not scored)', async () => {
        if (viewport.width < 1000) return; // hover needs a pointer
        await page.goto(BASE + '/', { waitUntil: 'networkidle' });
        const seen = [];
        for (const sel of ['a.official--scored', 'a.official--plain']) {
          if (!(await page.$(sel))) continue;
          const read = () => page.$eval(sel, (e) => { const c = getComputedStyle(e); return { bw: c.borderTopWidth, bc: c.borderTopColor, sh: c.boxShadow, tf: c.transform }; });
          const rest = await read();
          await page.hover(sel);
          await page.waitForTimeout(250);
          const hov = await read();
          const col = (x) => x.sh.match(/rgba?\([^)]*\)/)?.[0];
          assert(col(rest) && col(rest) === col(hov), `${sel} shadow colour changes: ${rest.sh} -> ${hov.sh}`);
          assert(hov.tf === 'matrix(1, 0, 0, 1, -2, -2)' && /6px 6px/.test(hov.sh) && /5px 5px/.test(rest.sh), `${sel} motion ${rest.sh} -> ${hov.sh} ${hov.tf}`);
          seen.push(`${rest.bw} ${rest.bc} ${col(rest)}`);
          await page.mouse.move(0, 0);
        }
        assert(new Set(seen).size === 1, `scored and not-scored cards differ: ${seen.join(' / ')}`);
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
