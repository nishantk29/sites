import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../public/site.css', import.meta.url), 'utf8');

test('the grass is laid once for a whole page, so no section starts its own patch', () => {
  const laid = [...css.matchAll(/([^{}]+)\{[^{}]*background:var\(--turf\)/g)].map((m) => m[1].replace(/\/\*[^]*?\*\//g, '').trim());
  assert.deepEqual(laid, ['#home,#answer', '.sims']);
});
test('the text box has the same corners as the button beside it', () => {
  assert.match(css, /\.ask input\{[^}]*border-radius:var\(--r-button\)/);
});
const page = (p) => readFileSync(new URL(`../public/${p}`, import.meta.url), 'utf8');
test('nothing on the screen moves when the numbers arrive', () => {
  assert.match(css, /@media \(scripting:enabled\)\{\.sims:not\(\[data-ready\]\)>section~section\{visibility:hidden\}\.sims:not\(\[data-ready\]\)\{min-height:100svh\}\}/);
  for (const f of ['matches', 'sims']) assert.match(page(`js/${f}.js`), /\.finally\(\(\) => \{ \$\('main'\)\.dataset\.ready = ''; \}\)/, `${f} shows its parts whether or not the data loads`);
});
test('an address with a question opens on the answer, never on the front page first', () => {
  const head = page('index.html').split('</head>')[0];
  assert.match(head, /<script src="\/js\/asked\.js"><\/script>/, 'it runs before the page is drawn');
  assert.match(css, /\.asked #home\{display:none\}/);
  assert.match(page('js/app.js'), /classList\.remove\('asked'\)/, 'Back to the front page still shows it');
});
test('the not-found page has a way back, like every site', () => {
  assert.match(page('404.html'), /nk-btn--primary" href="\/">Back to Over the Line</);
});
