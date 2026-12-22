// The cost page's spacing comes from the design-standard scale (4/8/12/16/24/32/48/64), and blocks of the same kind sit the same
// distance apart: every fold (the eight markets and the three below them) is one gap from the next, the sections of the page are one
// larger gap apart. The source checks always run; the WebKit measurement (1280 and 390, light and dark) runs where Playwright and
// WebKit are installed (PW_DIR for CI) and is required when SPACING_REQUIRED=1.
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

test('every fold sits in one group, and that group is a grid with the card gap', () => {
  const group = html.match(/<div class="folds">([\s\S]*?)<\/div>\n<\/main>/);
  assert.ok(group, 'the folds are wrapped in .folds');
  assert.match(group[1], /id="markets"/);
  for (const id of ['fold-cone', 'fold-reality', 'fold-method']) assert.match(group[1], new RegExp(`id="${id}"`), `${id} is in the group`);
  assert.match(css, /\.folds\{display:grid;gap:var\(--card-gap\)\}/);
  assert.match(css, /#markets\{display:contents\}/);
});

const REQUIRED = process.env.SPACING_REQUIRED === '1';
let pw = null;
try { pw = createRequire((process.env.PW_DIR || path.join(here, '../../..')) + '/')('playwright'); } catch { /* not installed here */ }
const skip = !pw && !REQUIRED ? 'playwright is not installed here; set PW_DIR (CI sets SPACING_REQUIRED=1)' : false;
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

// Gaps between the visible children of each container, looking through display:contents wrappers.
function measure() {
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.height > 0 && getComputedStyle(e).position !== 'absolute'; };
  const kids = (el) => [...el.children].flatMap((c) => (getComputedStyle(c).display === 'contents' ? kids(c) : vis(c) ? [c] : []));
  const gaps = (el) => { const k = kids(el); return k.slice(1).map((c, i) => Math.round((c.getBoundingClientRect().top - k[i].getBoundingClientRect().bottom) * 100) / 100); };
  const main = document.querySelector('main');
  const folds = document.querySelector('.folds');
  const top = document.querySelector('.nk-top').getBoundingClientRect();
  const foot = document.querySelector('.nk-foot').getBoundingClientRect();
  const folded = kids(folds);
  const last = folded[folded.length - 1].getBoundingClientRect();
  return {
    sections: gaps(main),
    folds: gaps(folds),
    foldCount: folded.length,
    marketCount: document.querySelectorAll('#markets > .fold').length,
    summary: gaps(document.getElementById('summary')),
    cone: gaps(document.getElementById('cone')),
    reality: gaps(document.getElementById('reality')),
    inputs: gaps(document.querySelector('section.block')),
    top: main.getBoundingClientRect().top - top.bottom,
    bottom: foot.top - last.bottom,
  };
}

for (const [w, h] of [[1280, 800], [390, 844]]) {
  for (const scheme of ['light', 'dark']) {
    test(`spacing in WebKit at ${w}, ${scheme}: same-kind gaps equal, all gaps on the scale`, { skip }, async (t) => {
      let browser;
      try { browser = await pw.webkit.launch(); } catch (e) { if (REQUIRED) throw e; return t.skip('WebKit is not installed here'); }
      try {
        const page = await (await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme })).newPage();
        await page.route('http://power.test/**', (route) => {
          let p = decodeURIComponent(new URL(route.request().url()).pathname);
          if (p.endsWith('/')) p += 'index.html';
          const file = path.join(PUBLIC, p);
          if (!file.startsWith(PUBLIC) || !fs.existsSync(file)) return route.fulfill({ status: 404, body: '' });
          return route.fulfill({ contentType: TYPES[path.extname(file)] || 'application/octet-stream', body: fs.readFileSync(file) });
        });
        await page.goto('http://power.test/cost/');
        await page.waitForSelector('#markets > .fold');
        const m = await page.evaluate(`(${measure})()`);
        assert.equal(m.marketCount, 8, 'eight market folds');
        assert.equal(m.foldCount, 11, 'eight markets plus cone, reality and method');
        assert.equal(new Set(m.folds).size, 1, `all folds one gap apart, got ${m.folds}`);
        assert.equal(m.folds[0], 16, 'folds are a card gap apart');
        assert.equal(new Set(m.sections).size, 1, `sections one gap apart, got ${m.sections}`);
        assert.equal(m.sections[0], 48, 'sections are a section gap apart');
        assert.ok(m.folds[0] < m.sections[0], 'related items sit closer than sections');
        for (const k of ['summary', 'cone', 'reality', 'inputs']) assert.equal(new Set(m[k].filter((g) => g !== 32)).size, 1, `${k} gaps ${m[k]}`);
        for (const g of [...m.folds, ...m.sections, ...m.summary, ...m.cone, ...m.reality, ...m.inputs, m.top, m.bottom]) {
          assert.ok(SCALE.includes(g), `${g}px is not on the spacing scale`);
        }
      } finally { await browser.close(); }
    });
  }
}
