// 404.html and error.html: the kit top bar and footer, the kit 404 block (404) or a text page (error), one primary button,
// Geist, violet background and dark mode inlined, no hyphen breaks, reduced motion respected.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rd, stripCss, rulesFor } from './lib.mjs';

const HOME = 'https://gamenight.hatethespurs.com/';
const NOT_FOUND = 'Page not found';
const ERROR = 'Something went wrong';

test('404.html: the kit not-found block, one full-width home link path, no twin button', () => {
  const html = rd('public/404.html');
  assert.match(html, /<!-- gk-notfound \{"name":"Game Night"\} -->/);
  assert.match(html, new RegExp(`<h1>${NOT_FOUND}</h1>`));
  assert.match(html, /<title>Page not found \| Game Night<\/title>/);
  assert.match(html, /<a class="f-btn f-btn--primary" href="\/">Back to Game Night<\/a>/);
  assert.equal((html.match(/f-btn--primary/g) || []).length, 1, 'one primary per screen');
  assert.doesNotMatch(html, /f-btn--danger/);
  assert.match(html, /<meta name="robots" content="noindex">/);
});
test('error.html: the message, one primary home link, no twin button', () => {
  const html = rd('public/error.html');
  assert.match(html, new RegExp(`<h1>${ERROR}</h1>`));
  assert.match(html, /<title>Something went wrong \| Game Night<\/title>/);
  assert.match(html, new RegExp(`<a class="f-btn f-btn--primary" href="${HOME.replace(/[./]/g, '\\$&')}"[^>]*>Go to Game Night home</a>`));
  assert.doesNotMatch(html, /f-btn--secondary/);
  assert.equal((html.match(/f-btn--primary/g) || []).length, 1, 'one primary per screen');
  assert.match(html, /<meta name="robots" content="noindex">/);
});
for (const page of ['404.html', 'error.html']) {
  test(`${page}: the kit top bar and footer blocks, Geist, violet background and dark mode inlined, works with JS off`, () => {
    const html = rd('public/' + page);
    assert.doesNotMatch(html.replace(/<!-- gk-theme[\s\S]*?<!-- \/gk-theme -->/, ''), /<script/); // only the shared light/dark script
    assert.match(html, /<body class="f-std">\s*<a class="f-skip" href="#main">Skip to content<\/a>/);
    assert.match(html, /<!-- gk-header \{"name":"Game Night","family":"sites","menu":true\} -->/);
    assert.match(html, /<!-- gk-footer \{\} -->/);
    assert.match(html, /<style>html\{background:#EFECFF;color:#17123A;color-scheme:light\}@media \(prefers-color-scheme:dark\)\{html:not\(\[data-theme="light"\]\)\{background:#100C2B;color:#EFECFF;color-scheme:dark\}\}html\[data-theme="dark"\]\{background:#100C2B;color:#EFECFF;color-scheme:dark\}<\/style>/);
    assert.match(html, /<link rel="stylesheet" href="\/family\.css">/);
    assert.doesNotMatch(html, /style="[^"]*font-family/);
  });
}
test('error.html copy: sentence case, no soft hyphens or hyphenated words', () => {
  const text = [...rd('public/error.html').matchAll(/<(?:h1|p|a)\b[^>]*>([^<]+)</g)].map((m) => m[1]);
  assert.ok(text.length >= 3);
  for (const t of text) {
    assert.doesNotMatch(t, /­|&shy;/);
    assert.doesNotMatch(t, /\w-\w/, 'no hyphenated words that could break at the hyphen');
    assert.doesNotMatch(t, /^[A-Z][a-z]+( [A-Z][a-z]+){3,}$/, 'not Title Case');
  }
});
test('the error page uses the shared text-page classes; styles.css carries the hyphens-off rule for the copy', () => {
  assert.match(rd('public/error.html'), /<main id="main" class="f-textpage">/);
  const css = stripCss(rd('public/styles.css'));
  assert.doesNotMatch(css, /text-transform:uppercase/);
  assert.equal((css.match(/:root\{[^}]*--f-accent:/g) || []).length, 1, 'the light accent is defined once, on :root');
  assert.doesNotMatch(css, /radial-gradient|linear-gradient/, 'no gradients on the error pages');
});
test('the pages with a 404 or error use no hub-only error stylesheet (error.css is gone)', () => {
  for (const page of ['404.html', 'error.html']) assert.doesNotMatch(rd('public/' + page), /error\.css/, page);
});
test('both pages and the help page are in the service worker precache', () => {
  const sw = rd('public/sw.js');
  for (const f of ['/404.html', '/error.html', '/help.html', '/family.css', '/styles.css', '/signature.css']) assert.ok(sw.includes(`'${f}'`), f);
  assert.ok(!sw.includes("'/error.css'") && !sw.includes("'/footer.js'"), 'no removed file in the precache');
});
