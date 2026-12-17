// The "How it works" page for nuclear: it exists, has the animated diagram, its controls and labels, and every key number
// that the site's data file also holds matches that file. No em or en dashes, no company names, no endless animation.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.join(here, '../public/how/nuclear');
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const js = fs.readFileSync(path.join(dir, 'anim.js'), 'utf8');
const css = fs.readFileSync(path.join(dir, 'anim.css'), 'utf8');
const figures = JSON.parse(fs.readFileSync(path.join(here, '../public/data/inputs.json'), 'utf8')).figures;
const fmt = (v) => v.toLocaleString('en-US', { maximumFractionDigits: 2 });

test('the page loads its own script and styles and has the shared chrome', () => {
  assert.match(html, /<link rel="stylesheet" href="anim\.css">/);
  assert.match(html, /<script type="module" src="anim\.js"><\/script>/);
  assert.match(html, /<!-- nk-header /);
  assert.match(html, /<!-- nk-footer /);
  assert.match(html, /<h1 class="how__title">/);
});

test('the diagram is a labelled SVG with named parts', () => {
  assert.match(html, /<svg class="how__svg iso-svg"[^>]*role="img"[^>]*aria-label="[^"]{40,}"/);
  const labels = html.match(/<g class="lbl"/g) || [];
  assert.ok(labels.length >= 4, 'at least four part labels');
});

test('controls: previous, play or pause, next and replay, each with an accessible name, plus step buttons and a live caption', () => {
  for (const a of ['data-prev', 'data-play', 'data-next', 'data-replay']) assert.match(html, new RegExp(`<button type="button"[^>]*${a}[^>]*aria-label="[^"]+"`), a);
  const steps = html.match(/data-step="\d+" data-cap="[^"]+"/g) || [];
  assert.ok(steps.length >= 4, 'at least four steps, each with a caption');
  assert.match(html, /class="how__cap" aria-live="polite"/);
  assert.match(js, /prefers-reduced-motion: reduce/, 'reduced motion is honoured');
});

test('key numbers tied to the data file match it', () => {
  for (const [, id, shown] of html.matchAll(/data-fig="([^"]+)">([^<]+)</g)) assert.equal(shown, fmt(figures[id].value), id);
  for (const [, kind, prefix, shown] of html.matchAll(/data-fig(min|max)="([^"]+)">([^<]+)</g)) {
    const vals = Object.values(figures).filter((f) => f.id.startsWith(prefix) && f.value !== null).map((f) => f.value);
    assert.equal(shown, fmt(kind === 'min' ? Math.min(...vals) : Math.max(...vals)), prefix + kind);
  }
  assert.ok((html.match(/class="nums__row"/g) || []).length >= 3, 'three or more key numbers');
  for (const row of html.match(/<div class="nums__row">[\s\S]*?<\/div>/g)) assert.match(row, /href="https:\/\//, 'each number links its source');
});

test('no banned characters, no company names and nothing loops forever', () => {
  for (const [name, text] of [['html', html], ['js', js], ['css', css]]) {
    assert.ok(!/[–—]/.test(text), `${name} has an en or em dash`);
    assert.ok(!/NRG|LS Power|Jack County|Entergy|Dominion Energy|NV Energy/.test(text), `${name} names a company`);
    assert.ok(!/\binfinite\b|Infinity/.test(text), `${name} has an endless animation`);
  }
  assert.ok(!/text-transform\s*:\s*uppercase/.test(css));
});
