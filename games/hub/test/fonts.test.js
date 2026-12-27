// Rubik for reading, Unbounded for titles: no Arial/system fallback can render a text node.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadPage, rd, ALL_CSS, stripCss, inlineStyles, visibleGames, rulesFor } from './lib.mjs';
import { fvarAxes, cmapCodepoints } from './woff2-lib.mjs';

const FONT = new URL('../public/fonts/rubik-var.woff2', import.meta.url).pathname;
const css = (f) => stripCss(rd(f));
const everyCss = () => [...ALL_CSS.map((f) => [f, css(f)]), ['index.html <style>', inlineStyles(rd('public/index.html'))]];

test('@font-face declares the full weight range the woff2 really supports (no clamping of 100 or 300 to a narrower range)', () => {
  const [axis] = fvarAxes(FONT).filter((a) => a.tag === 'wght');
  assert.deepEqual([axis.min, axis.max], [300, 900]);
  // The Rubik @font-face is declared once in the kit's family.css (the hub copy must match it).
  for (const f of ['public/family.css']) {
    const m = css(f).match(/@font-face\{font-family:"Rubik";[^}]*font-weight:(\d+) (\d+)/);
    assert.ok(m, f + ' declares Rubik');
    assert.deepEqual([+m[1], +m[2]], [axis.min, axis.max], f);
  }
});
test('every numeric font-weight in the CSS sits inside the declared range', () => {
  for (const [name, raw] of everyCss()) for (const src of [raw.replace(/@font-face\{[^}]*\}/g, '')]) for (const m of src.matchAll(/font-weight:\s*(\d+)/g)) assert.ok(+m[1] >= 300 && +m[1] <= 900, `${name}: ${m[0]}`);
  for (const [name, src] of everyCss()) for (const m of src.matchAll(/font:\s*(\d{3})\s/g)) assert.ok(+m[1] >= 300 && +m[1] <= 900, `${name}: ${m[0]}`);
});
test('font stacks: Rubik first (or inherit / a token), no Arial, Helvetica, serif, monospace or display faces', () => {
  for (const [name, raw] of everyCss()) {
    const src = raw.replace(/@font-face\{font-family:"(?:Title|Text) stand-in"[^}]*\}/g, '').replace(/@font-face\{font-family:"Unbounded"[^}]*\}/, '').replace(/--f-display-font:[^;]*;/, ''); // family.css's own default display face (Limelight) is overridden by the hub; every other mention is banned
    assert.doesNotMatch(src, /\b(Arial|Helvetica|Times|Georgia|Courier|Verdana|Tahoma|Limelight|Cinzel|Alegreya)\b/i, name);
    assert.doesNotMatch(src, /[^-\w]serif\b|monospace/, name + ' has a bare serif/monospace');
    for (const m of src.matchAll(/font-family:\s*([^;}]+)/g)) {
      const v = m[1].trim();
      assert.match(v, /^("Rubik"|var\(--f-[a-z-]+\)|inherit)/, `${name}: font-family ${v}`);
      for (const part of v.split(',').map((x) => x.trim().replace(/^"|"$/g, ''))) assert.match(part, /^(Rubik|Text stand-in|system-ui|-apple-system|Segoe UI|sans-serif|inherit|var\(--f-[a-z-]+\))$/, `${name}: ${part}`);
    }
  }
});
test('all form controls inherit the page font (the browser default for buttons/inputs is the system font)', () => {
  for (const f of ['public/styles.css']) {
    const r = rulesFor(css(f), /(^|,)\s*button\s*(,|$)/).filter((x) => /font-family:inherit/.test(x.body));
    assert.ok(r.length, f + ' resets button font-family to inherit');
    assert.ok(/input/.test(r[0].sel) && /select/.test(r[0].sel) && /textarea/.test(r[0].sel), f + ' also covers input, select, textarea');
  }
  const stylesCss = css('public/styles.css');
  assert.match(stylesCss, /summary/, 'summary (the credits expander) is covered too');
});
test('html sets Rubik via the family UI font token and turns font synthesis off', () => {
  const html = rulesFor(css('public/styles.css'), /^html$/)[0].body;
  assert.match(html, /font-family:var\(--f-ui-font\)/);
  assert.match(html, /font-synthesis:none/);
  assert.match(rd('public/family.css'), /--f-ui-font:"Rubik"/);
});
test('the hub display font is Unbounded (the family display-font hook points at it)', () => {
  assert.match(css('public/styles.css'), /--f-display-font:"Unbounded","Title stand-in","Rubik"/);
});
test('SVG art text, if any, names Rubik first', () => {
  const src = rd('public/games.js') + rd('public/app.js') + rd('public/index.html');
  for (const m of src.matchAll(/font-family="([^"]+)"/g)) assert.match(m[1], /^Rubik/);
});
test('every character the visible UI can print has a glyph in Rubik (no per-glyph system fallback)', () => {
  const have = cmapCodepoints(FONT);
  const gs = visibleGames();
  const plain = (h) => h.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]*>/g, ' ');
  const shelf = loadPage().gnShelf;
  const text = [
    plain(rd('public/index.html')),
    ...gs.flatMap((g) => [g.name, g.players, g.tag, g.about, g.kicker || '', ...g.situations.map((s) => shelf.LABEL[s]), shelf.details(g).replace(/<[^>]*>/g, ' '), shelf.hero(g).replace(/<[^>]*>/g, ' '), shelf.tile(g).replace(/<[^>]*>/g, ' ')]),
    ...shelf.PLAYERS.map((p) => p.label), ...shelf.COLLECTIONS.flatMap((c) => [c.title, c.blurb]), 'More games', 'Helpers', "Today's pick", "Tonight's pick",
    '17 games for 3-4 players', '1 game for 1 player', 'Credits', 'Game Night', 'Go to Game Night home', 'See all games',
    'There’s nothing at this address. It may have moved.', rd('public/error.html').match(/<p class="f-textpage__lede">([^<]*)<\/p>/)[1],
    'Install app', 'Not now', 'Play full screen, even offline.', 'To install, tap Share, then Add to Home Screen.',
  ].join(' ');
  const missing = [...new Set([...text])].filter((c) => !/\s/.test(c) && !have.has(c.codePointAt(0)));
  assert.deepEqual(missing, []);
});

