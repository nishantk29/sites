// The footer is the kit's game footer (packages/game-kit/chrome.mjs, filled into each page by npm run sync-kit): Credits
// and the maker, and no game links. The boxes on the shelves are the links to the games.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rd, loadGames } from './lib.mjs';

const games = loadGames();
const PAGES = ['index.html', '404.html', 'error.html', 'help.html'];
const footerOf = (html) => html.slice(html.indexOf('<!-- gk-footer {} -->'), html.indexOf('<!-- /gk-footer -->'));

for (const page of PAGES) {
  test(`${page}: the kit footer block sits after the content, with Credits and the maker and no game links`, () => {
    const html = rd('public/' + page);
    const f = footerOf(html);
    assert.ok(f.length > 0, 'gk-footer block present');
    assert.ok(html.indexOf('<!-- gk-footer') > html.indexOf('<main'), 'footer after main');
    assert.match(f, /<footer class="f-footer f-footer--game">/);
    assert.match(f, /<a class="f-footer-credits" href="\/credits">Credits<\/a>/);
    assert.match(f, /Made by hatethespurs/);
    assert.ok(f.includes('/signature.css'), 'the footer serif sign-off stylesheet');
    for (const g of games.filter((x) => x.visible)) assert.ok(!f.includes(g.href) && !f.includes(`>${g.name}<`), g.name);
  });
}
test('index.html: the footer stays out of the shelves (it is not inside the helper or games lists)', () => {
  const idx = rd('public/index.html');
  assert.ok(idx.indexOf('<!-- gk-footer') > idx.indexOf('<ul class="shelf" id="helpers"'), 'footer after the helper shelf');
});
test('hidden games never reach the page footer or the shelves', () => {
  const idx = rd('public/index.html') + footerOf(rd('public/index.html'));
  for (const g of games.filter((x) => !x.visible)) assert.ok(!idx.includes(g.name) && !idx.includes(g.href), g.name);
});
test('no page keeps the old details-based credits footer or footer.js', () => {
  for (const page of PAGES) assert.doesNotMatch(rd('public/' + page), /foot-credits|footer\.js/, page);
});
