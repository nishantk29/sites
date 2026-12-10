import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { run, makePwaVersion } from './sync-kit.mjs';

test('every game copy of the kit matches packages/game-kit', async () => {
  assert.deepEqual(await run({ write: false }), []);
});

test('sync-kit restamps a make-pwa service worker (odd-card) the way its own test checks it', () => {
  const pub = new URL('../games/odd-card/public/', import.meta.url).pathname;
  const src = readFileSync(pub + 'sw.js', 'utf8');
  assert.equal(makePwaVersion(pub, src), src.match(/const VERSION = '([0-9a-f]{10})'/)[1]);
});

// The game template's placement is fixed in the kit, so it can't drift per game (Nishant, 2026-12-10): one container,
// the sites' width and margins, two equal columns on a laptop that start on one top line, and heroes sized to content.
// scripts/design-standard-check.mjs fails a template game whose own CSS restyles these classes.
test('the home template places every game the same way, on the sites\' page grid', () => {
  const css = readFileSync(new URL('../packages/game-kit/family.css', import.meta.url), 'utf8');
  const sites = readFileSync(new URL('../packages/nk-design-system/css/tokens.css', import.meta.url), 'utf8');
  const px = (re, text) => Number(text.match(re)[1]);
  assert.equal(px(/--f-frame:([\d.]+)rem/, css) * 16, px(/--maxw:\s*(\d+)px/, sites), 'frame = the sites\' --maxw');
  assert.equal(px(/--f-margin:(\d+)px/, css), px(/--margin:\s*(\d+)px/, sites), 'phone margin = the sites\' --margin');
  assert.match(css, /@media \(min-width:46\.25rem\)\{:root\{--f-margin:40px;--f-page-top:64px\}\}/);
  assert.match(sites, /@media \(min-width: 740px\) \{\s*:root \{ --margin: 40px;/);
  assert.match(css, /\.f-header__in,\.f-footer--game \.f-footer__in,\.f-home\{box-sizing:border-box;width:min\(var\(--f-frame\),100% - 2 \* var\(--f-margin\)\);margin-inline:auto\}/);
  assert.match(css, /\.f-home\{display:grid;grid-template-columns:minmax\(0,1fr\);gap:var\(--f-stack\);align-items:start;padding:var\(--f-page-top\) 0 var\(--f-page-end\)\}/);
  assert.match(css, /\.f-home\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\);column-gap:var\(--f-gutter\)\}/);
  const hero = css.match(/\.f-home__hero\{[^}]*\}/)[0];
  assert.doesNotMatch(hero, /min-height|align-content:end/, 'the hero is as tall as its content');
  assert.match(css, /\.f-home__panel\{display:grid;gap:var\(--f-stack\);align-content:start/);
});

test('the kit home template and chrome render the fixed order', async () => {
  const { homeHtml } = await import('../packages/game-kit/home.js');
  const html = homeHtml({ title: 'T', tagline: 'L', players: 'For 2 to 4 players', primary: { label: 'P', act: 'p', note: 'n' }, secondary: [{ label: 'S', href: '/s' }] });
  const order = ['f-home__hero', 'f-home__mascot', 'f-home__title', 'f-home__tagline', 'f-home__players', 'f-home__panel', 'f-btn--primary', 'f-home__note', 'f-btn--secondary'];
  const at = order.map((c) => html.indexOf(c));
  assert.ok(at.every((i, k) => i > 0 && (k === 0 || i > at[k - 1])), at.join(','));
  assert.doesNotMatch(html, /All games/);
  const { header, footer } = await import('../packages/game-kit/chrome.mjs');
  const top = header({ name: 'T' });
  assert.match(top, /class="f-header-home" href="\/"><img class="f-header-logo" src="\/icons\/favicon\.svg" alt=""/);
  assert.match(top, /aria-label="Game Night"/);
  assert.match(top, /aria-label="How to play and FAQ"/);
  assert.match(footer(), /href="\/credits">Credits<\/a><a class="f-footer-made" href="https:\/\/sites\.hatethespurs\.com\/">Made by hatethespurs/);
});
