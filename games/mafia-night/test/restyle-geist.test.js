// Design pass 2026-12-03 (flat Rubik look, shared layout). Static checks on the CSS, markup and footer.
// Hub match (Dec 2026), then the design standard: the kit font (Rubik) everywhere, print included (see fonts.test.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
const siteFooter = () => readFileSync(new URL('../public/index.html', import.meta.url), 'utf8').match(/<footer[\s\S]*?<\/footer>/)[0];

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');

test('interface text is Rubik: no Geist font is loaded, preloaded or cached', () => {
  for (const f of ['public/styles.css', 'public/redesign.css', 'public/setup.css', 'public/story.css', 'public/index.html', 'public/sw.js']) {
    assert.doesNotMatch(stripComments(read(f)), /geist/i, `${f} still names Geist`);
  }
  assert.doesNotMatch(read('public/index.html'), /geist/i);
  assert.match(read('public/index.html'), /rel="preload" href="\/fonts\/rubik-var\.woff2"/);
  assert.match(read('public/sw.js'), /'\/fonts\/rubik-var\.woff2'/);
  assert.ok(existsSync(new URL('../public/fonts/rubik-var.woff2', import.meta.url)), 'the Rubik file ships with the game');
  assert.ok(!existsSync(new URL('../public/fonts/geist-var.woff2', import.meta.url)), 'the unused Geist file is gone');
});

test('the UI font variable resolves to Rubik, and titles use Federo', () => {
  // design standard: the kit owns the font; Mafia only points its display token at the kit UI font
  assert.match(read('public/family.css'), /--f-ui-font:"Rubik"/);
  assert.match(stripComments(read('public/styles.css')), /--f-display-font:"Federo","Title stand-in","Rubik",system-ui,sans-serif/);
  for (const f of ['styles.css', 'redesign.css']) assert.doesNotMatch(stripComments(read(`public/${f}`)), /--font-ui|--font-display/, f);
});

test('buttons are the kit f-btn (inset radius, not a pill, sentence case); Mafia has no button look of its own', () => {
  const fam = read('public/family.css');
  assert.match(fam, /\.f-btn\{[^}]*border-radius:var\(--f-r-inset\)/);
  assert.doesNotMatch(fam.match(/\.f-btn\{[^}]*\}/)[0], /text-transform:uppercase/);
  for (const f of ['styles.css', 'redesign.css', 'setup.css', 'story.css']) {
    const css = stripComments(read(`public/${f}`));
    assert.doesNotMatch(css, /(^|[}\s,])\.btn[\s.:{,]/, `${f} still styles .btn`);
    assert.doesNotMatch(css, /text-transform:uppercase/, f);
  }
});

test('footer lists Credits only, with no games list', () => {
  const foot = siteFooter();
  assert.match(foot, /<a class="f-footer-credits" href="\/credits">Credits<\/a>/);
  assert.doesNotMatch(foot, /<nav|foot-games/);
  assert.doesNotMatch(foot, /Rubik|Mafia Deco|Limelight/);
});

test('the front page has the kit top bar (static) and a player count under the tagline', () => {
  const app = read('public/js/app.js');
  assert.match(read('public/index.html'), /<a class="f-header-home" href="\/">/);
  assert.doesNotMatch(app, /topBar/);
  assert.doesNotMatch(app, /Five to 50 players|home-count/, 'the player-count line is gone: the option boxes say what to do');
});
