// Counts what docs/navigation-score.md can count on a live page, at phone and laptop size.
//   node scripts/nav-score.mjs <url> [screenshot folder]
// The other checks in that file are judged by eye.
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');

const SIZES = { phone: { width: 390, height: 844 }, laptop: { width: 1280, height: 800 } };

function measure() {
  const inView = (r) => r.width > 1 && r.height > 1 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth;
  const shown = (el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const controls = [...document.querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button]')].filter(shown);
  const first = controls.filter((el) => inView(el.getBoundingClientRect()));

  let words = 0;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const range = document.createRange();
    range.selectNodeContents(node);
    if (shown(node.parentElement) && inView(range.getBoundingClientRect())) words += node.textContent.trim().split(/\s+/).filter(Boolean).length;
  }

  const header = document.querySelector('header');
  const footer = document.querySelector('footer');
  // Links inside a sentence are exempt from the size rule, as in WCAG.
  const small = controls.filter((el) => {
    const r = el.getBoundingClientRect();
    return r.width > 1 && (r.width < 44 || r.height < 44) && !(el.matches('a') && el.closest('p'));
  });
  return {
    headerControls: header ? first.filter((el) => header.contains(el)).length : 0,
    firstScreenChoices: first.length,
    firstScreenWords: words,
    footerLinks: footer ? [...footer.querySelectorAll('a[href]')].filter(shown).length : 0,
    footerScreens: footer ? +(footer.getBoundingClientRect().height / innerHeight).toFixed(2) : 0,
    pageScreens: +(document.documentElement.scrollHeight / innerHeight).toFixed(1),
    sidewaysScroll: document.documentElement.scrollWidth > innerWidth,
    smallTargets: small.map((el) => (el.textContent.trim() || el.getAttribute('aria-label') || el.tagName).slice(0, 30)),
  };
}

const [url, shots] = process.argv.slice(2);
if (!url) {
  console.error('usage: node scripts/nav-score.mjs <url> [screenshot folder]');
  process.exit(1);
}
const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined;
const browser = await chromium.launch({ proxy });
for (const [name, viewport] of Object.entries(SIZES)) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1, hasTouch: name === 'phone' });
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  console.log(name, JSON.stringify(await page.evaluate(measure)));
  if (shots) await page.screenshot({ path: `${shots}/${name}.jpg`, type: 'jpeg', quality: 50 });
  await page.close();
}
await browser.close();
