// Design review, Oct 28: the looping decorations play ONCE and stop on their final frame; with reduced motion the
// final frame shows with no motion. Nothing in Mafia Night's CSS, HTML or JS loops forever.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
const pub = new URL('../public/', import.meta.url);
const rd = (f) => readFileSync(new URL(f, pub), 'utf8');
// .bg-scene: decorative scenery behind the page may loop slowly (decided 2026-12-05, see AGENTS.md)
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\.bg-scene[^{]*\{[^}]*\}/g, '');
const all = [...readdirSync(pub).filter((f) => /\.(css|js|html)$/.test(f)).map((f) => [f, f.endsWith('.css') ? strip(rd(f)) : rd(f)]),
  ...readdirSync(new URL('js/', pub)).filter((f) => f.endsWith('.js')).map((f) => [`js/${f}`, rd(`js/${f}`)])];
const css = strip(rd('redesign.css'));

test('no infinite or repeating animation anywhere (CSS, inline styles, JS)', () => {
  for (const [f, src] of all) {
    assert.doesNotMatch(src, /\binfinite\b/, f);
    assert.doesNotMatch(src, /animation-iteration-count\s*:\s*(?!1\b)/, f);
    assert.doesNotMatch(src, /iterations\s*:\s*(Infinity|[2-9]|\d{2,})/, f);
  }
});
test('the logo has no drips and no animation (hub match, Dec 2026); the smoke stays gone', () => {
  assert.doesNotMatch(css, /\.dr-svg|\.wm-drips|@keyframes drip/);
  assert.doesNotMatch(css, /\booze\b/);
  assert.doesNotMatch(css, /animation:smoke\b/);
  assert.doesNotMatch(css, /\.wordmark[^{]*\{[^}]*animation:/);
});
test('reduced motion and effects off still stop the kill splatter, the only effect left', () => {
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{[^@]*\.fx-blood \*\{animation:none!important\}/);
  assert.match(css, /\.fx-blood \.splat,\.fx-blood \.spot\{[^}]*animation:splat/);
});
