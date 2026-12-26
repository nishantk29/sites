// Layout of the calculator and the overview. The source checks always run. The WebKit part runs where Playwright and WebKit
// are installed (PW_DIR for CI) and is required when SPACING_REQUIRED=1. It checks, from 320 to 1920 wide in light and dark:
// no page is wider than the screen, the sections of a page sit one section gap apart, the sources table is one table with
// a market switcher and its units only in the column headings, and number columns are set in tabular figures.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(here, '../public');
const css = fs.readFileSync(path.join(PUBLIC, 'site.css'), 'utf8');
const html = fs.readFileSync(path.join(PUBLIC, 'cost/index.html'), 'utf8');
const SCALE = [0, 4, 8, 12, 16, 24, 32, 48, 64];

test('the calculator has one sources table with a market switcher, and five plain folds with the sources last', () => {
  assert.match(html, /<div class="tabs" id="tabs" role="group" aria-label="Market"><\/div>\n<p class="note units-note">[^<]+<\/p>\n<div id="market-table"><\/div>/);
  assert.doesNotMatch(fs.readFileSync(path.join(PUBLIC, 'js/app.js'), 'utf8'), /data-label="[^"]*[$%]/, 'the stacked table names its units once, in the note above it');
  const group = html.match(/<div class="folds">([\s\S]*?)<\/div><\/section>/);
  assert.ok(group, 'the folds are wrapped in .folds');
  assert.deepEqual([...group[1].matchAll(/<details class="fold[^"]*" id="([^"]+)"/g)].map((m) => m[1]), ['fold-market', 'fold-cone', 'fold-reality', 'fold-method', 'fold-sources']);
  assert.ok(!/id="markets"/.test(html), 'no accordion per market');
  assert.match(css, /\.fold\{border-top:1px solid var\(--rule\)\}/, 'folds are divided by a thin rule, not boxed');
  assert.match(css, /\.fold>summary h2,\.fold>summary h3\{[^}]*font-size:var\(--fs-body\)/, 'a fold title is no larger than the data');
});

test('numbers are set in tabular figures', () => {
  assert.match(css, /\.num,table,input,select,\.bars,\.answer\{font-variant-numeric:tabular-nums lining-nums\}/);
});

const REQUIRED = process.env.SPACING_REQUIRED === '1';
let pw = null;
try { pw = createRequire((process.env.PW_DIR || path.join(here, '../../..')) + '/')('playwright'); } catch { /* not installed here */ }
const skip = !pw && !REQUIRED ? 'playwright is not installed here; set PW_DIR (CI sets SPACING_REQUIRED=1)' : false;
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain' };

function measure() {
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.height > 0 && getComputedStyle(e).position !== 'absolute'; };
  const kids = (el) => [...el.children].filter(vis);
  const gaps = (el) => { const k = kids(el); return k.slice(1).map((c, i) => Math.round((c.getBoundingClientRect().top - k[i].getBoundingClientRect().bottom) * 100) / 100); };
  const wide = [...document.querySelectorAll('main *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 0.5 && !e.closest('.tw'))
    .map((e) => `${e.tagName.toLowerCase()}.${e.className}`).slice(0, 5);
  const table = document.querySelector('#market-table table');
  return {
    scroll: document.documentElement.scrollWidth, inner: innerWidth, wide,
    sections: gaps(document.querySelector('main')),
    tables: document.querySelectorAll('#market-table table').length,
    tabs: [...document.querySelectorAll('#tabs button')].map((b) => `${b.textContent}:${b.getAttribute('aria-pressed')}`),
    heads: table ? [...table.querySelectorAll('thead th')].map((th) => th.textContent) : [],
    cells: table ? [...table.querySelectorAll('tbody tr:not(.det-row) .v')].map((v) => v.textContent).join(' ') : '',
    figures: ((n) => (n ? getComputedStyle(n).fontVariantNumeric : null))(table ? table.querySelector('td.n') : document.querySelector('.bars')),
    font: getComputedStyle(document.querySelector('h1')).fontFamily + ' | ' + getComputedStyle(document.body).fontFamily,
  };
}

for (const w of [320, 390, 768, 1280, 1920]) {
  for (const scheme of ['light', 'dark']) {
    test(`layout in WebKit at ${w}, ${scheme}: nothing wider than the screen, sections evenly spaced, one sources table`, { skip }, async (t) => {
      let browser;
      try { browser = await pw.webkit.launch(); } catch (e) { if (REQUIRED) throw e; return t.skip('WebKit is not installed here'); }
      try {
        const page = await (await browser.newContext({ viewport: { width: w, height: 900 }, colorScheme: scheme })).newPage();
        await page.route('http://power.test/**', (route) => {
          let p = decodeURIComponent(new URL(route.request().url()).pathname);
          if (p.endsWith('/')) p += 'index.html';
          const file = path.join(PUBLIC, p);
          if (!file.startsWith(PUBLIC) || !fs.existsSync(file)) return route.fulfill({ status: 404, body: '' });
          return route.fulfill({ contentType: TYPES[path.extname(file)] || 'application/octet-stream', body: fs.readFileSync(file) });
        });
        for (const [url, ready] of [['/cost/', '#market-table table'], ['/', '#bars .bar'], ['/how/', '.card--how'], ['/settings/', 'input[name=theme]']]) {
          await page.goto(`http://power.test${url}`);
          await page.waitForSelector(ready);
          await page.evaluate(() => document.fonts.ready);
          const m = await page.evaluate(`(${measure})()`);
          assert.ok(m.scroll <= m.inner, `${url} is ${m.scroll}px wide on a ${m.inner}px screen (${m.wide})`);
          assert.equal(new Set(m.sections).size, 1, `${url} sections one gap apart, got ${m.sections}`);
          assert.ok(SCALE.includes(m.sections[0]), `${url} section gap ${m.sections[0]}px is not on the spacing scale`);
          if (m.figures !== null) assert.match(m.figures, /tabular-nums/, `${url} numbers`);
          assert.match(m.font, /^"?Archivo"?.*\| "?IBM Plex Sans/, `${url} typefaces`);
          if (url !== '/cost/') continue;
          assert.equal(m.tables, 1, 'one sources table');
          assert.deepEqual(m.tabs, ['PJM:true', 'ERCOT:false', 'MISO:false', 'CAISO:false', 'NYISO:false', 'ISO-NE:false', 'SPP:false', 'Southeast (SERC):false']);
          assert.ok(m.heads.filter((h) => /\$\/kW|\$\/MWh|%/.test(h)).length >= 5, `units are in the column headings: ${m.heads}`);
          assert.ok(!/\$|MWh|kW|percent/.test(m.cells), `no unit repeated in a cell: ${m.cells.slice(0, 120)}`);
          await page.click('#tabs button[data-mk="ercot"]');
          assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#tabs button')].map((b) => b.getAttribute('aria-pressed'))), ['false', 'true', 'false', 'false', 'false', 'false', 'false', 'false']);
          assert.equal(await page.evaluate(() => document.querySelectorAll('#market-table table').length), 1);
        }
      } finally { await browser.close(); }
    });
  }
}
