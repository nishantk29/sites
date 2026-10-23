// Usage: node tests/hub-check.mjs   (serves public/ itself on :8791)
import { createRequire } from 'module';
import { spawn } from 'child_process';
const require = createRequire('/workspace/code-team/bugsweep/pp/node_modules/');
const puppeteer = require('puppeteer-core');

const PORT = 8792, URL = `http://localhost:${PORT}/`;
const srv = spawn('python3', ['-m', 'http.server', String(PORT), '-d', 'public'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));

let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`); if (!ok) fails++; };
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL, { waitUntil: 'networkidle0' });
  await new Promise((r) => setTimeout(r, 1500)); // card entrance springs

  const n = await page.evaluate(() => ({
    games: document.querySelectorAll('a.card').length,
    soon: document.querySelectorAll('.card.soon[aria-disabled="true"]').length,
    soonLink: !!document.querySelector('.card.soon a, a.soon'),
    html: document.documentElement.outerHTML,
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    last: document.querySelector('.games').lastElementChild.classList.contains('g-soon'),
  }));
  check(n.games === 3, `3 game cards (got ${n.games})`);
  check(n.soon === 1 && n.last, 'exactly 1 coming-soon card, last, aria-disabled');
  check(!n.soonLink, 'coming-soon card has no link');
  check(!/odd ?card|black ?aces|oddcard|blackaces|storyteller/i.test(n.html), 'no Odd Card / Black Aces / storyteller text in DOM');
  const st = await page.evaluate(() => ({ strip: !!document.querySelector('#strip, #strip-wrap, .chip') }));
  check(!st.strip, 'no horizontal featured strip on the page');
  check(n.overflow <= 0, `no horizontal overflow (${n.overflow}px)`);

  // vertical one-card feed
  const f = await page.evaluate(() => {
    const g = document.getElementById('games'), cs = getComputedStyle(g);
    const lis = [...g.children];
    return {
      snap: cs.scrollSnapType, oy: cs.overflowY, ox: cs.overflowX, H: g.clientHeight, vh: innerHeight,
      sw: g.scrollWidth - g.clientWidth,
      heights: lis.map((li) => li.offsetHeight), align: lis.map((li) => getComputedStyle(li).scrollSnapAlign),
      order: lis.map((li) => li.querySelector('.name').textContent),
      dots: document.querySelectorAll('#rail button').length,
      cur: [...document.querySelectorAll('#rail button')].map((b) => b.getAttribute('aria-current')),
      anim: getComputedStyle(lis[0].querySelector('.card')).animationName,
    };
  });
  check(/^y mandatory/.test(f.snap) && f.oy === 'auto', `#games is a vertical mandatory snap scroller (${f.snap}, overflow-y ${f.oy})`);
  check(f.sw <= 0 && f.ox === 'hidden', `feed never scrolls sideways (${f.sw}px)`);
  check(f.H > f.vh * 0.85 && f.heights.every((h) => Math.abs(h - f.H) <= 1), `each card fills the feed (${f.heights.join(',')} vs ${f.H}, viewport ${f.vh})`);
  check(f.align.every((a) => /start/.test(a)), 'every card snaps to start');
  check(f.order.join('|') === 'Mafia Night|Quest Night|The Gilded Chamber|New Games Coming Soon', `order: ${f.order.join(' / ')}`);
  check(f.dots === 4 && f.cur[0] === 'true', `4 vertical progress dots, first active (${f.cur})`);
  check(f.anim === 'feed', `scroll-driven feed animation on cards (${f.anim})`);
  await page.evaluate(() => { const g = document.getElementById('games'); g.scrollTop = g.clientHeight; });
  await new Promise((r) => setTimeout(r, 700));
  const s2 = await page.evaluate(() => {
    const g = document.getElementById('games'), li = g.children[1];
    return { off: Math.round(li.getBoundingClientRect().top - g.getBoundingClientRect().top), cur: [...document.querySelectorAll('#rail button')].map((b) => b.getAttribute('aria-current')) };
  });
  check(Math.abs(s2.off) <= 1 && s2.cur[1] === 'true', `scrolling down snaps card 2 to the top and moves the dot (offset ${s2.off}, ${s2.cur})`);
  await page.click('#rail button:nth-child(1)');
  await new Promise((r) => setTimeout(r, 900));
  check(await page.evaluate(() => document.getElementById('games').scrollTop) === 0, 'tapping dot 1 scrolls back to the first game');

  const want = { 'Mafia Night': 'https://mafia.hatethespurs.com', 'Quest Night': 'https://avalon.hatethespurs.com', 'The Gilded Chamber': 'https://secrethitler.hatethespurs.com' };
  for (const [name, href] of Object.entries(want)) {
    const card = (await page.$$('a.card'))[Object.keys(want).indexOf(name)];
    await card.tap();
    await page.waitForFunction(() => !document.getElementById('sheet').hidden, { timeout: 3000 }).catch(() => {});
    const s = await page.evaluate(() => ({ open: !document.getElementById('sheet').hidden, name: document.getElementById('sheet-name').textContent, go: document.getElementById('go').getAttribute('href'), focus: document.activeElement.id }));
    check(s.open && s.name === name && s.go === href, `${name}: sheet opens, Play -> ${s.go}`);
    check(s.focus === 'sheet', `${name}: focus moved into dialog`);
    // focus trap: Tab x3 must stay inside the sheet
    for (let i = 0; i < 3; i++) await page.keyboard.press('Tab');
    check(await page.evaluate(() => document.getElementById('sheet').contains(document.activeElement)), `${name}: Tab keeps focus in sheet`);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.getElementById('sheet').hidden, { timeout: 3000 });
    await new Promise((r) => setTimeout(r, 500));
  }

  await page.tap('.card.soon');
  await new Promise((r) => setTimeout(r, 600));
  check(await page.evaluate(() => document.getElementById('sheet').hidden), 'coming-soon tap does nothing');
  check(errors.length === 0, `no console errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
  await page.screenshot({ path: '/tmp/hub-390.png' });

  // reduced motion: plain snap, no scroll animation
  const rm = await browser.newPage();
  await rm.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await rm.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await rm.goto(URL, { waitUntil: 'networkidle0' });
  const r = await rm.evaluate(() => ({ flat: document.documentElement.classList.contains('flat'), anim: getComputedStyle(document.querySelector('.game>.card')).animationName, snap: getComputedStyle(document.getElementById('games')).scrollSnapType }));
  check(r.flat && r.anim === 'none' && /^y mandatory/.test(r.snap), `reduced motion: flat, no animation, still snaps (${r.anim}, ${r.snap})`);

  // stale PWA caches get replaced: new SW skips waiting, claims, page reloads on controllerchange
  const fs = await import('fs');
  const sw = fs.readFileSync('public/sw.js', 'utf8'), idx = fs.readFileSync('public/index.html', 'utf8');
  check(/skipWaiting\(\)/.test(sw) && /clients\.claim\(\)/.test(sw), 'sw.js calls skipWaiting + clients.claim');
  check(/controllerchange[\s\S]*location\.reload/.test(idx), 'index.html reloads once on controllerchange');
  check(/updated[\s\S]*navigate\(c\.url\)/.test(sw), 'sw.js reloads already-open pages on update');
} finally {
  await browser.close();
  srv.kill();
}
console.log(fails ? `\n${fails} check(s) failed` : '\nall checks passed');
process.exit(fails ? 1 : 0);
