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
const sections = ['platform', 'promise', 'action'];
const statuses = ['kept', 'in_progress', 'stalled', 'broken', 'not_started'];
const topics = data.topics.map((t) => t.id);

const visibleRowIds = (page) => page.$$eval('[data-item]', (rows) => rows.filter((r) => !r.hidden && r.offsetParent !== null).map((r) => r.id));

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
          assert(sw <= cw, `horizontal overflow ${sw} > ${cw}`);
          assert(unsized.length === 0, `images without width/height: ${unsized}`);
          const name = path === '/' ? 'index' : path.startsWith('/?') ? `index-${path.slice(2).replace(/[^a-z0-9]+/gi, '-')}` : path.replace(/\//g, '-').replace(/^-|-$/g, '');
          await page.screenshot({ path: join(SHOTS, `${tag}-${name}.png`), fullPage: true });
        });
      }

      await check('theme follows the colour scheme', async () => {
        await page.goto(`${BASE}/zohran-mamdani/`, { waitUntil: 'networkidle' });
        const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
        const [r, g, b] = bg.match(/\d+/g).map(Number);
        const dark = r + g + b < 200;
        assert(dark === (colorScheme === 'dark'), `background ${bg} for ${colorScheme}`);
      });

      await check('Inter loads from the design system', async () => {
        const ok = await page.evaluate(async () => { await document.fonts.ready; return document.fonts.check('500 20px Inter'); });
        assert(ok, 'fonts.check Inter');
      });

      await check('glass nav fits on one line, toggle visible, 44px target', async () => {
        await page.goto(`${BASE}/zohran-mamdani/`, { waitUntil: 'networkidle' });
        const m = await page.evaluate(() => {
          const head = document.querySelector('.nk-nav').getBoundingClientRect();
          const t = document.querySelector('[data-theme-toggle]').getBoundingClientRect();
          const n = document.querySelector('.nk-nav__brand').getBoundingClientRect();
          return { head: head.height, tTop: t.top, tRight: t.right, nTop: n.top, nH: n.height, tH: t.height, w: document.documentElement.clientWidth, th: t.height, tw: t.width };
        });
        assert(m.head <= 64, `nav wraps: height ${m.head}`);
        assert(Math.abs((m.tTop + m.tH / 2) - (m.nTop + m.nH / 2)) < 16, `toggle on a different line: ${m.tTop} vs ${m.nTop}`);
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

      await check('page order and plain labels: summary, big promises, charts, compare, channels, list', async () => {
        await page.goto(`${BASE}/zohran-mamdani/`, { waitUntil: 'networkidle' });
        const tops = await page.evaluate(() => ['#summary-h', '#big-h', '.chart', '#cmp-h', '#ch-h', '#all-h'].map((s) => document.querySelector(s).getBoundingClientRect().top + scrollY));
        for (let i = 1; i < tops.length; i++) assert(tops[i] > tops[i - 1], `order ${tops}`);
        const labels = await page.$$eval('#f-status option', (o) => o.map((x) => x.textContent));
        assert(JSON.stringify(labels) === JSON.stringify(['Any status', 'Done', 'Working on it', 'Stuck', 'Broken', 'Not started']), `labels ${labels}`);
        const score = (await page.textContent('.nk-score__value')).replace(/\s+/g, ' ').trim();
        assert(score === '4.7/ 10' || score === '4.7 / 10', `score "${score}"`);
        // exactly one chart variant is visible per chart
        const vis = await page.$$eval('.chart', (cs) => cs.map((c) => [...c.children].filter((x) => getComputedStyle(x).display !== 'none').length));
        assert(vis.every((n) => n === 1), `chart variants visible ${vis}`);
      });

      await check('/about-the-score/ shows the worked example', async () => {
        await page.goto(`${BASE}/about-the-score/`, { waitUntil: 'networkidle' });
        const t = await page.textContent('main');
        assert(t.includes('= 4.7 out of 10'), 'worked example');
      });

      await check('home: name search filters the people grid, ZIP lookup works, pager pages through the roster', async () => {
        await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
        await page.fill('#name-q', 'mamdani');
        await Promise.all([page.waitForNavigation(), page.press('#name-q', 'Enter')]);
        assert((await page.textContent('#people')).includes('One person matches “mamdani”'), 'name search result');
        assert((await page.$$eval('.people__grid > li', (l) => l.length)) === 1, 'one card');
        await page.fill('#zip', '11372');
        await Promise.all([page.waitForNavigation(), page.press('#zip', 'Enter')]);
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

      if (colorScheme === 'light') {
        for (const path of ['/', '/zohran-mamdani/', '/methodology/', '/about-the-score/']) {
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
      }

      await check('filters: search, topic, status, section are data-driven and update rows, count and URL', async () => {
        await page.goto(`${BASE}/zohran-mamdani/`, { waitUntil: 'networkidle' });
        const total = items.length;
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

      await check('keyboard: skip link first, filter controls and disclosures show a visible focus ring, 44px targets', async () => {
        await page.goto(`${BASE}/zohran-mamdani/`, { waitUntil: 'networkidle' });
        await page.keyboard.press('Tab');
        const first = await page.evaluate(() => ({ cls: document.activeElement.className, top: document.activeElement.getBoundingClientRect().top }));
        assert(first.cls === 'skip' && first.top >= 0, `first tab stop ${JSON.stringify(first)}`);
        const ring = () => page.evaluate(() => {
          const el = document.activeElement;
          const cs = getComputedStyle(el);
          const r = el.getBoundingClientRect();
          return { tag: el.tagName, id: el.id, outline: cs.outlineStyle, ow: parseFloat(cs.outlineWidth), h: r.height, w: r.width };
        });
        await page.focus('#f-q');
        await page.keyboard.press('Shift+Tab');
        const seen = new Set();
        for (let i = 0; i < 6; i++) {
          await page.keyboard.press('Tab');
          const info = await ring();
          if (['INPUT', 'SELECT', 'BUTTON', 'SUMMARY'].includes(info.tag)) {
            assert(info.outline !== 'none' && info.ow >= 2, `no focus ring on ${info.tag}#${info.id}`);
            assert(info.h >= 44 && info.w >= 44, `target too small ${info.tag}#${info.id} ${info.w}x${info.h}`);
            seen.add(info.tag);
          }
        }
        assert(seen.has('INPUT') && seen.has('SELECT') && seen.has('BUTTON'), `focused controls: ${[...seen]}`);
        await page.focus('#all .nk-more > summary');
        await page.keyboard.press('Shift+Tab');
        await page.keyboard.press('Tab');
        const s = await ring();
        assert(s.tag === 'SUMMARY' && s.outline !== 'none' && s.ow >= 2 && s.h >= 44, `summary focus ${JSON.stringify(s)}`);
      });

      await check('reduced motion is honoured', async () => {
        const ctx2 = await browser.newContext({ viewport, colorScheme, reducedMotion: 'reduce' });
        const p2 = await ctx2.newPage();
        await p2.goto(`${BASE}/`, { waitUntil: 'networkidle' });
        const d = await p2.evaluate(() => getComputedStyle(document.querySelector('.nk-btn')).transitionDuration);
        await ctx2.close();
        assert(parseFloat(d) <= 0.001, `transition ${d}`);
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
