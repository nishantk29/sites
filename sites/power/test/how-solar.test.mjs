// The solar explainer (public/how/solar/): the page exists with its animated drawing, its controls and their labels,
// every key number matches public/data/inputs.json, and nothing breaks the site's content security policy or style rules.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.join(here, '../public/how/solar');
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const js = fs.readFileSync(path.join(dir, 'anim.js'), 'utf8');
const css = fs.readFileSync(path.join(dir, 'anim.css'), 'utf8');
const data = JSON.parse(fs.readFileSync(path.join(here, '../public/data/inputs.json'), 'utf8'));

test('the page loads its own script and styles and carries the shared header and footer', () => {
  assert.match(html, /<script src="\/how\/solar\/anim\.js" defer><\/script>/);
  assert.match(html, /<link rel="stylesheet" href="\/how\/solar\/anim\.css">/);
  assert.match(html, /class="nk-top"/);
  assert.match(html, /class="nk-foot"/);
  assert.match(html, /<h1 class="dash__title">/);
});

test('the drawing is a labelled SVG with a numbered marker and a step button for each of the 5 steps', () => {
  assert.match(html, /<svg class="sol-svg iso"[^>]*role="img"[^>]*aria-labelledby="sol-flow-t sol-flow-d"/);
  assert.match(html, /<title id="sol-flow-t">/);
  assert.match(html, /<desc id="sol-flow-d">/);
  for (let n = 1; n <= 5; n++) {
    assert.match(html, new RegExp('data-mk="' + n + '"'), 'marker ' + n);
    assert.match(html, new RegExp('data-go="' + n + '"'), 'step button ' + n);
    assert.match(html, new RegExp('class="part" data-step="' + n + '"'), 'parts of step ' + n);
  }
  assert.ok(!/data-mk="51"|data-go="6"/.test(html), 'no extra steps');
});

test('the controls exist, have accessible names and use the shared 52px buttons', () => {
  for (const id of ['prev', 'play', 'next', 'replay']) {
    const m = html.match(new RegExp('<button[^>]*id="sol-' + id + '"[^>]*>'));
    assert.ok(m, id + ' button');
    assert.match(m[0], /aria-label="[^"]+"/, id + ' label');
    assert.match(m[0], /class="nk-btn /, id + ' uses nk-btn');
  }
  assert.match(html, /role="group" aria-label="Diagram controls"/);
  assert.match(html, /aria-live="polite"/);
  assert.match(html, /<input type="range"[^>]*aria-valuetext=/);
});

test('motion respects reduced motion and never loops forever', () => {
  assert.match(js, /prefers-reduced-motion: reduce/);
  assert.match(js, /stop\(true\)/, 'the tour stops after the last step');
  assert.ok(!/\binfinite\b/.test(css + js), 'no endless CSS animation');
  assert.ok(!/Infinity|setInterval/.test(js), 'no endless script loop');
});

test('nothing needs an inline style or script (the worker CSP allows only self)', () => {
  assert.ok(!/ style="/.test(html), 'no style attribute');
  assert.ok(!/<style/.test(html), 'no style element');
  assert.ok(!/ on[a-z]+="/.test(html), 'no inline event handler');
  const scripts = html.match(/<script(?![^>]*\bsrc=)[^>]*>/g) || [];
  assert.equal(scripts.length, 1, 'only the shared theme script is inline');
});

test('every key number on the page is the value in inputs.json', () => {
  const figs = [...html.matchAll(/data-fig="([^"]+)">([^<]+)</g)];
  assert.ok(figs.length >= 4, 'at least four sourced numbers');
  for (const [, id, shown] of figs) {
    const f = data.figures[id];
    assert.ok(f && f.value !== null, id + ' exists with a value');
    assert.equal(Number(shown.replace(/,/g, '')), f.value, id + ' shows ' + shown);
  }
});

test('no em dash, no banned company names, no all caps in the page text', () => {
  const text = html.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ');
  assert.ok(!html.includes('—'), 'em dash');
  assert.ok(!/NRG|LS Power|Jack County|Entergy|Dominion Energy|NV Energy/.test(text), 'company name');
  assert.ok(!/text-transform:\s*uppercase/.test(css), 'all caps');
  assert.ok(!/NaN/.test(text), 'NaN');
});
