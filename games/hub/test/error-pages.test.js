// 404.html and error.html: paper ground, Rubik, one ink primary, no hyphen breaks, reduced motion respected.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rd, stripCss, rulesFor } from './lib.mjs';

const HOME = 'https://gamenight.hatethespurs.com/';
for (const page of ['404.html', 'error.html']) {
  const html = rd('public/' + page);
  test(`${page}: heading, primary full-width home link, secondary games link`, () => {
    const h1 = page === '404.html' ? 'Page not found' : 'Something went wrong';
    assert.match(html, new RegExp(`<h1>${h1}</h1>`));
    assert.match(html, new RegExp(`<title>${h1} \\| Game Night</title>`));
    assert.match(html, new RegExp(`<a class="f-btn f-btn--primary" href="${HOME.replace(/[./]/g, '\\$&')}"[^>]*>Go to Game Night home</a>`));
    assert.match(html, /<a class="f-btn f-btn--secondary" href="\/"[^>]*>See all games<\/a>/);
    assert.equal((html.match(/f-btn--primary/g) || []).length, 1, 'one primary per screen');
    assert.doesNotMatch(html, /f-btn--danger/);
    assert.match(html, /<meta name="robots" content="noindex">/);
  });
  test(`${page}: self-contained (works with JS off), Rubik, paper background inlined`, () => {
    assert.doesNotMatch(html, /<script/);
    assert.match(html, /<style>html\{background:#F4EFE6;color:#1B1A17;color-scheme:light\}<\/style>/);
    assert.match(html, /<link rel="stylesheet" href="\/error\.css">/);
    assert.doesNotMatch(html, /style="[^"]*font-family/);
  });
  test(`${page}: sentence case, no soft hyphens or hyphenated words in the copy`, () => {
    const text = [...html.matchAll(/<(?:h1|p|a)\b[^>]*>([^<]+)</g)].map((m) => m[1]);
    assert.ok(text.length >= 4);
    for (const t of text) {
      assert.doesNotMatch(t, /­|&shy;/);
      assert.doesNotMatch(t, /\w-\w/, 'no hyphenated words that could break at the hyphen');
      assert.doesNotMatch(t, /^[A-Z][a-z]+( [A-Z][a-z]+){3,}$/, 'not Title Case');
    }
  });
}
test('error.css: Rubik font-face, hyphens off on the copy, nothing uppercase, the accent is set once on :root', () => {
  const css = stripCss(rd('public/error.css'));
  assert.match(css, /@font-face\{font-family:"Rubik"/);
  assert.match(rulesFor(css, /^\.err h1$/)[0].body, /hyphens:none/);
  assert.match(rulesFor(css, /^\.err p$/)[0].body, /hyphens:none/);
  assert.match(rulesFor(css, /^\.err h1$/)[0].body, /text-transform:none/);
  assert.doesNotMatch(css, /text-transform:uppercase|letter-spacing:\.0[1-9]em/);
  assert.equal((css.match(/--f-accent:/g) || []).length, 1, 'the accent token is defined once, on :root');
  assert.doesNotMatch(css, /radial-gradient|linear-gradient/, 'no gradients on the error pages');
});
test('error.css: any animation is 400ms or less and switched off under reduced motion', () => {
  const css = stripCss(rd('public/error.css'));
  for (const m of css.matchAll(/animation(?:-delay)?:([^;}]+)/g)) if (m[1] !== 'none') for (const t of m[1].matchAll(/(?<![\w.-])(\d*\.?\d+)(ms|s)\b/g)) assert.ok(+t[1] * (t[2] === 's' ? 1000 : 1) <= 400, m[0]);
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{\.err>\*\{animation:none\}\}/);
});
test('both pages are in the service worker precache', () => {
  const sw = rd('public/sw.js');
  for (const f of ['/404.html', '/error.html', '/error.css', '/family.css', '/footer.js']) assert.ok(sw.includes(`'${f}'`), f);
});
