// The footer: Credits only (the boxes on the two shelves are the links). The Credits control looks like a link, has a
// 44px tap target and a descriptive title, and the Geist licence file ships with the site.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rd, stripCss, rulesFor, tokenValue, loadFooter, visibleGames, loadGames } from './lib.mjs';

const fam = rd('public/family.css'), own = stripCss(rd('public/styles.css'));
const px = (v) => { const t = String(v).trim(); const m = t.match(/^var\((--[\w-]+)\)$/); return m ? px(tokenValue(fam, m[1])) : parseFloat(t); };
const html = loadFooter()();

test('footer is the family .f-footer with a Credits expander and no game links', () => {
  assert.match(html, /^<footer class="f-footer">/);
  assert.match(html, /<details class="foot-credits"><summary title="[^"]+">Credits<\/summary>/);
  assert.doesNotMatch(html, /<nav|foot-games/, 'the boxes are the links; the footer does not repeat them');
  for (const g of visibleGames()) assert.ok(!html.includes(g.href) && !html.includes(`>${g.name}</`), g.name);
});
test('the Credits summary and the licence link have descriptive titles', () => {
  for (const m of html.matchAll(/<(?:a|summary)\b[^>]*title="([^"]+)"[^>]*>([^<]+)</g)) {
    assert.ok(m[1].length > m[2].length + 6, `${m[2]} -> ${m[1]}`);
    assert.ok(/licence|credits/i.test(m[1]), m[1]);
  }
  assert.equal([...html.matchAll(/<a\b(?![^>]*title=)/g)].length, 0, 'no link without a title');
});
test('Credits looks like a link: underlined and in the ink colour, not plain text', () => {
  const r = rulesFor(own, /^\.foot-credits summary$/)[0];
  assert.ok(r, 'summary rule');
  assert.match(r.body, /text-decoration:underline/);
  assert.match(r.body, /color:var\(--f-ink\)/);
});
test('footer tap targets are at least 44px tall in CSS', () => {
  assert.ok(px(tokenValue(fam, '--f-tap')) >= 44);
  const fa = rulesFor(fam, /^\.f-footer a$/)[0].body.match(/min-height:([^;]+)/)[1];
  assert.ok(px(fa) >= 44, 'family .f-footer a');
  const r = rulesFor(own, /^\.foot-credits summary$/)[0];
  assert.ok(r, 'Credits summary rule');
  assert.ok(px(r.body.match(/min-height:([^;]+)/)[1]) >= 44, 'Credits summary');
  assert.ok(/min-height:var\(--f-tap\)/.test(rulesFor(fam, /^\.f-header a,\.f-header button$/)[0].body));
});
test('the credits link to the Geist licence file that ships with the site', () => {
  assert.match(html, /href="\/fonts\/LICENSE-geist\.txt"/);
  assert.ok(rd('public/fonts/LICENSE-geist.txt').length > 100);
});
test('the footer sits under the shelves in the main column (not in the rail)', () => {
  const idx = rd('public/index.html');
  assert.ok(idx.indexOf('<div class="foot" id="foot">') > idx.indexOf('<ul class="shelf" id="helpers"'), 'footer after the helper shelf');
  assert.ok(idx.indexOf('<div class="foot" id="foot">') < idx.indexOf('</main>'), 'footer inside main');
  assert.match(rd('public/app.js'), /foot\.innerHTML = window\.gnFooter\(\)/);
  assert.match(rd('public/styles.css'), /\.foot \.f-footer\{border-top:2px solid var\(--f-ink\)/);
});
test('hidden games never reach the page footer or the shelves', () => {
  for (const g of loadGames().filter((x) => !x.visible)) assert.ok(!html.includes(g.name) && !html.includes(g.href), g.name);
});
