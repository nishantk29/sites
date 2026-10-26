// The footer: one row of game links by name, a Credits expander, every tap target 44px, descriptive titles.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rd, stripCss, rulesFor, tokenValue, loadFooter, visibleGames, loadGames } from './lib.mjs';

const fam = rd('public/family.css'), own = stripCss(rd('public/styles.css'));
const px = (v) => { const t = String(v).trim(); const m = t.match(/^var\((--[\w-]+)\)$/); return m ? px(tokenValue(fam, m[1])) : parseFloat(t); };
const html = loadFooter()(visibleGames());

test('footer is the family .f-footer: a row of game links by name plus a Credits expander', () => {
  assert.match(html, /^<footer class="f-footer">/);
  const links = [...html.matchAll(/<li><a href="([^"]+)" title="([^"]+)">([^<]+)<\/a><\/li>/g)];
  assert.deepEqual(links.map((m) => m[3]), visibleGames().map((g) => g.name));
  assert.deepEqual(links.map((m) => m[1]), visibleGames().map((g) => g.href));
  assert.match(html, /<details class="foot-credits"><summary title="[^"]+">Credits<\/summary>/);
});
test('every footer link and the credits summary has a descriptive title (not just the visible word)', () => {
  for (const m of html.matchAll(/<(?:a|summary)\b[^>]*title="([^"]+)"[^>]*>([^<]+)</g)) {
    assert.ok(m[1].length > m[2].length + 6, `${m[2]} -> ${m[1]}`);
    assert.ok(m[1].toLowerCase().includes(m[2].toLowerCase()) || /licence|credits/i.test(m[1]), m[1]);
  }
  assert.equal([...html.matchAll(/<a\b(?![^>]*title=)/g)].length, 0, 'no link without a title');
  for (const g of visibleGames()) assert.match(html, new RegExp(`title="Play ${g.name}: ${g.players}`));
});
test('hidden games never reach the footer', () => {
  for (const g of loadGames().filter((x) => !x.visible)) assert.ok(!html.includes(g.name) && !html.includes(g.href), g.name);
});
test('footer tap targets are at least 44px tall in CSS', () => {
  assert.ok(px(tokenValue(fam, '--f-tap')) >= 44);
  const fa = rulesFor(fam, /^\.f-footer a$/)[0].body.match(/min-height:([^;]+)/)[1];
  assert.ok(px(fa) >= 44, 'family .f-footer a');
  for (const sel of [/^\.foot-games a$/, /^\.foot-credits summary$/]) {
    const r = rulesFor(own, sel)[0];
    assert.ok(r, String(sel));
    assert.ok(px(r.body.match(/min-height:([^;]+)/)[1]) >= 44, String(sel));
  }
  assert.ok(/min-height:var\(--f-tap\)/.test(rulesFor(fam, /^\.f-header a,\.f-header button$/)[0].body));
});
test('the credits link to the Rubik licence file that ships with the site', () => {
  assert.match(html, /href="\/fonts\/LICENSE-rubik\.txt"/);
  assert.ok(rd('public/fonts/LICENSE-rubik.txt').length > 100);
});
test('the footer sits in its own final snap stop, clear of the rail and the install banner', () => {
  const app = rd('public/app.js');
  assert.match(app, /<li class="foot" role="none">/);
  assert.match(app, /const items = \[\.\.\.games\.querySelectorAll\(':scope > \.game'\)\]/, 'rail, search and snap indexes ignore the footer');
  assert.match(rulesFor(own, /^\.foot$/)[0].body, /scroll-snap-align:end/);
  const pad = rulesFor(own, /^\.foot \.f-footer$/)[0].body;
  assert.match(pad, /padding-right:[^;]*--f-s8/, 'right padding keeps the links out from under the rail');
  assert.ok(rulesFor(own, /^html:has\(\.pwa-bar\) \.foot \.f-footer$/).length, 'extra bottom room while the install banner shows');
});
