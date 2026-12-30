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
test('the home template places every game the same way, on the sites\' spacing contract', async () => {
  const css = readFileSync(new URL('../packages/game-kit/family.css', import.meta.url), 'utf8');
  const sites = readFileSync(new URL('../packages/nk-design-system/css/tokens.css', import.meta.url), 'utf8');
  // the same contract, name for name (the kit's with an f- prefix), value for value
  const site = (name) => sites.match(new RegExp(`--${name}:\\s*([^;]+);`))[1].trim().replace(/var\(--s(\d+)\)/g, 'var(--f-s$1)').replace(/var\(--frame\)/g, 'var(--f-frame)').replace(/\s+/g, ' ');
  const kit = (name) => css.match(new RegExp(`--f-${name}:([^;]+);`))[1].trim().replace(/\s+/g, ' ');
  for (const name of ['frame', 'maxw', 'margin', 'page-top', 'page-bottom', 'section-gap', 'card-gap', 'card-pad', 'tap', 'bar-h']) assert.equal(kit(name), site(name), name);
  assert.match(sites, /@media \(min-width: 740px\) \{\s*:root \{ --margin: var\(--s6\);[^}]*--card-pad: var\(--s5\); \}/);
  assert.match(css, /@media \(min-width:46\.25rem\)\{:root\{--f-margin:var\(--f-s6\);--f-card-pad:var\(--f-s5\)\}\}/);
  // the 4px scale: the kit's --f-s1 to --f-s8 are the foundation's values; the sites' --s1 to --s8 point at them
  const { SPACE } = await import('../packages/foundation/tokens.mjs');
  for (const k of [1, 2, 3, 4, 5, 6, 7, 8]) {
    assert.equal(Number(css.match(new RegExp(`--f-s${k}:(\\d+)px`))[1]), SPACE[`s${k}`], `f-s${k}`);
    assert.match(sites, new RegExp(`--s${k}: var\\(--nk-space-s${k}\\)`), `s${k}`);
  }
  // placement: one container (as the sites' .wrap), two equal columns that start on one line, heroes sized to content
  assert.match(css, /\.f-header__in,\.f-footer--game \.f-footer__in,\.f-home\{box-sizing:border-box;width:min\(var\(--f-maxw\),100% - 2 \* var\(--f-margin\)\);margin-inline:auto\}/);
  assert.match(css, /\.f-home\{display:grid;grid-template-columns:minmax\(0,1fr\);gap:var\(--f-card-gap\);align-items:start;padding:var\(--f-page-top\) 0 var\(--f-page-bottom\)\}/);
  assert.match(css, /\.f-home\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\);column-gap:var\(--f-section-gap\)\}/);
  const hero = css.match(/\.f-home__hero\{[^}]*\}/)[0];
  assert.doesNotMatch(hero, /min-height|align-content:end/, 'the hero is as tall as its content');
  assert.match(css, /\.f-home__panel\{display:grid;gap:var\(--f-card-gap\);align-content:start/);
  // a short home screen on a laptop starts right under the top bar; spare height falls below the panel (no stripe above the hero)
  assert.match(css, /@media \(min-width:60rem\)\{\s*\.f-std:has\(> \.f-footer--game\) :has\(> \.f-home\),\.f-std:has\(> \.f-footer--game\) > :has\(\.f-home\)\{flex:1 0 auto;display:flex;flex-direction:column\}\s*\.f-std:has\(> \.f-footer--game\) \.f-home\{flex:1 0 auto;align-content:start\}/);
});

test('the kit home template and chrome render the fixed order', async () => {
  const { homeHtml } = await import('../packages/game-kit/home.js');
  const html = homeHtml({ title: 'T', tagline: 'L', players: 'For 2 to 4 players', primary: { label: 'P', act: 'p', note: 'n' }, secondary: [{ label: 'S', href: '/s' }] });
  const order = ['f-home__hero', 'f-home__mascot', 'f-home__title', 'f-home__tagline', 'f-home__players', 'f-home__panel', 'f-btn--primary', 'f-home__note', 'f-btn--secondary'];
  const at = order.map((c) => html.indexOf(c));
  assert.ok(at.every((i, k) => i > 0 && (k === 0 || i > at[k - 1])), at.join(','));
  assert.doesNotMatch(html, /All games/);
  // A primary that submits a setup form (Last Letter, Table Questions) keeps its own type instead of type="button".
  const submit = homeHtml({ title: 'T', tagline: 'L', primary: { label: 'Go', attrs: 'type="submit" form="setup"' } });
  assert.match(submit, /<button class="f-btn f-btn--primary" type="submit" form="setup">Go<\/button>/);
  assert.match(html, /<button type="button" class="f-btn f-btn--primary" data-act="p">P<\/button>/);
  const { header, footer } = await import('../packages/game-kit/chrome.mjs');
  const top = header({ name: 'T' });
  assert.match(top, /class="f-header-home" href="\/"><span class="f-header-title">T<\/span><\/a>/);
  assert.doesNotMatch(top, /<picture|<img/, 'the top bar carries no logo (owner, 2026-12-25)');
  // the family link reads as home: an outlined house and the visible label, which is also its accessible name
  assert.match(top, /<a class="f-header-gn f-family-link" href="https:\/\/gamenight\.hatethespurs\.com\/" title="[^"]+"><svg class="f-family-link__icon"[^>]*>[\s\S]*?<\/svg><span class="f-family-link__label">Game Night<\/span><\/a>/);
  assert.doesNotMatch(header({ name: 'Hub', family: false }), /f-family-link/);
  assert.match(top, /aria-label="How to play and FAQ"/);
  assert.match(footer(), /href="\/credits">Credits<\/a><a class="f-footer-credits f-feedback" href="https:\/\/sites\.hatethespurs\.com\/feedback\/" referrerpolicy="no-referrer-when-downgrade">Feedback<\/a><a class="f-footer-made" href="https:\/\/sites\.hatethespurs\.com\/">Made by hatethespurs/);
});

test('the richer home: emblem, fact chips, round strip and the Continue card (owner ask 2026-12-21)', async () => {
  const { homeHtml, STEP_ICONS } = await import('../packages/game-kit/home.js');
  const { emblem, EMBLEM_GAMES } = await import('../packages/game-kit/emblem.js');
  const steps = [{ icon: 'deal', text: 'One' }, { icon: 'trick', text: 'Two' }, { icon: 'crown', text: 'Three' }];
  const fresh = homeHtml({ title: 'T', tagline: 'L', emblem: emblem('hearts'), facts: ['4 players', 'First to 100'], steps, primary: { label: 'Start', act: 'setup' } });
  const order = ['f-home__hero', 'f-home__emblem', 'f-home__title', 'f-home__tagline', 'f-home__facts', 'f-home__panel', 'f-home__round', 'f-btn--primary'];
  const at = order.map((c) => fresh.indexOf(c));
  assert.ok(at.every((i, k) => i > 0 && (k === 0 || i > at[k - 1])), at.join(','));
  assert.equal((fresh.match(/class="f-home__step"/g) || []).length, 3);
  assert.equal((fresh.match(/f-btn--primary/g) || []).length, 1, 'one primary button');
  for (const s of steps) assert.ok(STEP_ICONS[s.icon], s.icon);
  // a saved game: the Continue card shows its state, New game is the one primary, the steps strip steps aside
  const back = homeHtml({ title: 'T', tagline: 'L', steps, primary: { label: 'Resume game', act: 'resume', detail: 'Deal 3: You 42, Computer 31.' }, secondary: [{ label: 'New game', act: 'setup' }] });
  assert.match(back, /<button type="button" class="f-home__continue f-tap" data-act="resume"><span class="f-home__continue-label">Resume game<\/span><span class="f-home__continue-detail">Deal 3: You 42, Computer 31\.<\/span><\/button>/);
  assert.match(back, /class="f-btn f-btn--primary" data-act="setup">New game/);
  assert.doesNotMatch(back, /f-home__round/);
  // without a detail, Resume stays the plain button every other game's tests expect
  assert.match(homeHtml({ title: 'T', tagline: 'L', primary: { label: 'Resume game', act: 'resume' } }), /class="f-btn f-btn--primary" data-act="resume">Resume game/);
  // emblems are drawn line art: no images, no scripts, light paper even in dark mode, and the tap wiggle hook
  for (const g of EMBLEM_GAMES) {
    const svg = emblem(g);
    assert.match(svg, /^<svg [^>]*viewBox="0 0 240 140"/, g);
    assert.doesNotMatch(svg, /<image|<script|href=/, g);
    assert.match(svg, /class="f-mascot__body"/, g);
  }
  assert.equal(emblem('no-such-game'), '');
  const css = readFileSync(new URL('../packages/game-kit/family.css', import.meta.url), 'utf8');
  const chip = css.match(/\.f-home__fact\{[^}]*\}/)[0];
  assert.match(chip, /border-radius:var\(--f-r-inset\)/, 'chips are square labels, never pills');
  assert.doesNotMatch(css.match(/\.f-home__continue\{[^}]*\}/)[0], /box-shadow/, 'no resting shadow on the Continue card');
});

test('buttons: a loading button keeps its label, ignores taps and spins a finite number of times; disabled is the same button at reduced opacity', () => {
  for (const file of ['packages/game-kit/family.css', 'packages/nk-design-system/css/chrome.css']) {
    const css = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
    const p = file.includes('game-kit') ? 'f' : 'nk';
    assert.match(css, new RegExp(`\\.${p}-btn\\[aria-busy="true"\\]\\{pointer-events:none`), `${file}: loading ignores taps`);
    const spin = css.match(new RegExp(`\\.${p}-btn\\[aria-busy="true"\\]::after\\{[^}]*\\}`))[0];
    assert.doesNotMatch(spin, /infinite/, `${file}: the loading ring must not turn forever`);
    assert.doesNotMatch(css, /\.(f|nk)-btn\[disabled\],\.(f|nk)-btn\[aria-disabled="true"\]\{background:transparent/, `${file}: disabled is not a grey outline`);
  }
});

test('table look: the in-play tint never lands on a chosen option (pressed, checked, selected or a checked input inside)', () => {
  const css = readFileSync(new URL('../packages/game-kit/table.css', import.meta.url), 'utf8');
  const rule = css.match(/\.f-std main:not\(:has\(\.f-home\)\) \.f-btn--secondary[^{]*\{/)[0];
  for (const chosen of ['[aria-pressed="true"]', '[aria-checked="true"]', '[aria-selected="true"]', ':has(input:checked)']) {
    assert.ok(rule.includes(`:not(${chosen})`), `the tint must skip ${chosen}`);
  }
});
