// Page shell check (bug: on a short page the footer floated under the content with a blank strip below it).
// With a real browser, every short page (the 404 of each site and game, which share the help/credits shell) at 1280x800 and
// 390x844, in light and dark, must end exactly at the bottom of the viewport: footer.bottom == viewport height and
// document scrollHeight == viewport height (+-1px). A long page (NYC Trains help) must end at the footer with no blank under it.
// It needs a Chromium-family browser: set PW_CHROMIUM to its binary, or have Chrome or Brave in /Applications, or
// Playwright's own chromium installed. With none the test is skipped (CI's `npm test` has no browser); run it where one
// exists:  PW_CHROMIUM="/Applications/Brave Browser.app/Contents/MacOS/Brave Browser" node --test scripts/footer-pin.test.mjs
// FOOTER_PIN_REQUIRED=1 turns a missing browser into a failure.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createRequire } from 'node:module';
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/json' };

function serve(dir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let file = join(dir, decodeURIComponent(req.url.split('?')[0]));
      if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
      if (!existsSync(file) && existsSync(`${file}.html`)) file = `${file}.html`;
      if (!existsSync(file)) { res.statusCode = 404; file = join(dir, '404.html'); if (!existsSync(file)) { res.end('not found'); return; } }
      res.setHeader('content-type', TYPES[extname(file)] || 'application/octet-stream');
      res.end(readFileSync(file));
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

async function launch() {
  let chromium;
  try { ({ chromium } = require('playwright-core')); } catch { return null; } // not installed (CI's `npm test`): skip, as documented above
  const candidates = [process.env.PW_CHROMIUM, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser', undefined];
  for (const executablePath of candidates) {
    if (executablePath === null || (executablePath && !existsSync(executablePath))) continue;
    try { return await chromium.launch({ executablePath }); } catch { /* try the next one */ }
  }
  return null;
}

// Apps whose public/ folder holds a static page with the shared footer.
const apps = [];
for (const group of ['games', 'sites']) {
  for (const d of readdirSync(join(ROOT, group))) {
    const pub = join(ROOT, group, d, 'public');
    const page = join(pub, '404.html');
    if (existsSync(page) && /class="(?:f-footer|nk-foot)[\s"]/.test(readFileSync(page, 'utf8'))) apps.push({ name: `${group}/${d}`, pub });
  }
}

const measure = (page) => page.evaluate(() => {
  const f = document.querySelector('footer');
  return { footer: f ? f.getBoundingClientRect().bottom : null, scroll: document.documentElement.scrollHeight, view: window.innerHeight };
});

test('short pages end at the bottom of the viewport; long pages end at the footer', { timeout: 300000 }, async (t) => {
  const browser = await launch();
  if (!browser) {
    if (process.env.FOOTER_PIN_REQUIRED) assert.fail('no Chromium-family browser found (set PW_CHROMIUM)');
    t.skip('no browser found (set PW_CHROMIUM)');
    return;
  }
  assert.ok(apps.length >= 10, `expected the sites and games to have a static 404 page, found ${apps.length}`);
  try {
    const sizes = [[1280, 800, 'light'], [390, 844, 'light'], [1280, 800, 'dark'], [390, 844, 'dark']];
    for (const [width, height, colorScheme] of sizes) {
      const ctx = await browser.newContext({ viewport: { width, height }, colorScheme, serviceWorkers: 'block' });
      for (const app of apps) {
        const server = await serve(app.pub);
        const page = await ctx.newPage();
        try {
          await page.goto(`http://127.0.0.1:${server.address().port}/404.html`, { waitUntil: 'load' });
          await page.evaluate(() => document.fonts.ready);
          const m = await measure(page);
          const where = `${app.name} 404 at ${width}x${height} ${colorScheme}`;
          assert.ok(m.footer !== null, `${where}: no <footer>`);
          assert.ok(Math.abs(m.footer - height) <= 1, `${where}: footer bottom ${m.footer}, viewport ${height}`);
          assert.ok(Math.abs(m.scroll - height) <= 1, `${where}: scrollHeight ${m.scroll}, viewport ${height}`);
        } finally { await page.close(); server.close(); }
      }
      await ctx.close();
    }
    // a long page grows with its content: the footer is the last thing, nothing blank under it, so no extra scroll
    const nyc = join(ROOT, 'sites/nyc-trains/public');
    const server = await serve(nyc);
    try {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
      const page = await ctx.newPage();
      await page.goto(`http://127.0.0.1:${server.address().port}/help.html`, { waitUntil: 'load' });
      const m = await measure(page);
      assert.ok(m.scroll > 844, 'NYC Trains help should be longer than a phone screen');
      assert.ok(Math.abs(m.footer - m.scroll) <= 1, `long page: footer bottom ${m.footer}, scrollHeight ${m.scroll}`);
      await ctx.close();
    } finally { server.close(); }
  } finally { await browser.close(); }
});
