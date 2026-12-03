// Design pass 2026-12-03 (flat Geist look, shared layout). Static checks on the CSS, markup and footer.
// Hub match (Dec 2026): the display face is Geist too. Mafia Deco ships only for print (see fonts.test.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { siteFooter } from '../public/js/footer.js';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');

test('interface text is Geist: no Rubik font is loaded, preloaded or cached', () => {
  for (const f of ['public/styles.css', 'public/redesign.css', 'public/setup.css', 'public/story.css', 'public/index.html', 'public/sw.js']) {
    assert.doesNotMatch(stripComments(read(f)), /rubik/i, `${f} still names Rubik`);
  }
  assert.doesNotMatch(read('public/index.html'), /rubik/i);
  assert.match(read('public/index.html'), /rel="preload" href="\/fonts\/geist-var\.woff2"/);
  assert.match(read('public/sw.js'), /'\/fonts\/geist-var\.woff2'/);
  assert.ok(existsSync(new URL('../public/fonts/geist-var.woff2', import.meta.url)), 'the Geist file ships with the game');
  assert.ok(!existsSync(new URL('../public/fonts/rubik-var.woff2', import.meta.url)), 'the unused Rubik file is gone');
});

test('the UI font variable resolves to Geist, and the display face is Geist too', () => {
  const r = stripComments(read('public/redesign.css'));
  assert.match(r, /--font-ui:"Geist","Geist Fallback"/);
  assert.match(r, /--f-display-font:"Geist","Geist Fallback"/);
  assert.match(r, /--font-display:var\(--f-display-font\)/);
  assert.match(read('public/styles.css'), /--font-ui:"Geist"/);
});

test('buttons use the field radius, not a pill, and stay sentence case', () => {
  const r = read('public/redesign.css');
  assert.match(r, /\.btn:not\(#v2\)\{[^}]*border-radius:var\(--f-r-field\)/);
  assert.match(r, /\.btn:not\(#v2\)\{[^}]*text-transform:none/);
  assert.match(read('public/styles.css'), /\.btn\{min-height:56px;padding:0 26px;border-radius:var\(--f-r-field\)/);
  assert.match(read('public/styles.css'), /\.action-dock \.btn\.big\{min-height:72px;border-radius:var\(--f-r-field\)/);
});

test('footer lists Credits only, with no games list', () => {
  const foot = siteFooter();
  assert.match(foot, /<summary>Credits<\/summary>/);
  assert.doesNotMatch(foot, /<nav|foot-games/);
  assert.match(foot, /Font: Geist, SIL Open Font License\./);
  assert.doesNotMatch(foot, /Rubik|Mafia Deco|Limelight/);
});

test('the front page has the All games back link and a player count under the tagline', () => {
  const app = read('public/js/app.js');
  assert.match(app, /class="hub-link" href="https:\/\/gamenight\.hatethespurs\.com\/"/);
  assert.doesNotMatch(app, /Five to 50 players|home-count/, 'the player-count line is gone: the option boxes say what to do');
});
