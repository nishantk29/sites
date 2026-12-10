// Details shared across the hub: 3px focus rings sitting just outside their control, og: preview tags, and the no-JavaScript line.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rd, stripCss } from './lib.mjs';
import { lintCopy } from './kit/copy-lint.mjs';

const css = stripCss(rd('public/styles.css')), html = rd('public/index.html');

test('focus rings are 3px solid and sit 2-3px outside their control (nothing clips them now that the cards are plain boxes)', () => {
  const rings = [...css.matchAll(/([^{}]*:focus-visible[^{}]*)\{([^}]*outline:[^}]*)\}/g)].map((m) => [m[1].trim(), m[2]]);
  assert.ok(rings.length >= 3, String(rings.length)); // the box, the field and the buttons (the footer ring is the kit's)
  for (const [sel, body] of rings) {
    assert.match(body, /outline:3px solid/, sel);
    const off = +(/outline-offset:(-?\d+)px/.exec(body) || [])[1];
    assert.ok(off >= 2 && off <= 3, `${sel} offset ${off}`);
  }
});
test('head: og: preview tags use the existing 512 icon; a one-line <noscript> says what still works', () => {
  for (const p of ['og:type', 'og:url', 'og:title', 'og:description', 'og:image']) assert.match(html, new RegExp(`<meta property="${p}" content="[^"]+">`), p);
  assert.match(html, /<meta property="og:image" content="https:\/\/gamenight\.hatethespurs\.com\/icons\/icon-512\.png">/);
  const m = /<noscript><p class="noscript">([^<]+)<\/p><\/noscript>/.exec(html);
  assert.ok(m);
  assert.deepEqual(lintCopy(m[1]), []);
  assert.ok(html.indexOf('<noscript>') > html.indexOf('<main') && html.indexOf('<noscript>') < html.indexOf('games:start'));
});
