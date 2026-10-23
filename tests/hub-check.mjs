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
  const st = await page.evaluate(() => ({ chips: document.querySelectorAll('#strip .chip').length, dots: document.querySelectorAll('#dots span').length, ov: getComputedStyle(document.getElementById('strip')).overscrollBehaviorX }));
  check(st.chips === 3 && st.dots === 3, `strip has all 3 games and 3 dots (${st.chips}/${st.dots})`);
  check(st.ov === 'contain', 'strip has overscroll-behavior-x: contain');
  check(n.overflow <= 0, `no horizontal overflow (${n.overflow}px)`);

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
} finally {
  await browser.close();
  srv.kill();
}
console.log(fails ? `\n${fails} check(s) failed` : '\nall checks passed');
process.exit(fails ? 1 : 0);
