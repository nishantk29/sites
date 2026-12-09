// Design review, Oct 28: the looping decorations play ONCE and stop on their final frame; with reduced motion the
// final frame shows with no motion. Nothing in the Gilded Chamber's CSS, HTML or JS loops forever, except the
// ambient sun behind the page (.bg-scene, exempt by AGENTS.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
const pub = new URL('../public/', import.meta.url);
const rd = (f) => readFileSync(new URL(f, pub), 'utf8');
// .bg-scene: decorative scenery behind the page may loop slowly (decided 2026-12-05, see AGENTS.md)
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\.bg-scene[^{]*\{[^}]*\}/g, '');
const all = [...readdirSync(pub).filter((f) => /\.(css|js|html)$/.test(f)).map((f) => [f, f.endsWith('.css') ? strip(rd(f)) : rd(f)]),
  ...readdirSync(new URL('js/', pub)).filter((f) => f.endsWith('.js')).map((f) => [`js/${f}`, rd(`js/${f}`)])];

test('no infinite or repeating animation anywhere (CSS, inline styles, JS)', () => {
  for (const [f, src] of all) {
    assert.doesNotMatch(src, /\binfinite\b/, f);
    assert.doesNotMatch(src, /animation-iteration-count\s*:\s*(?!1\b)/, f);
    assert.doesNotMatch(src, /iterations\s*:\s*(Infinity|[2-9]|\d{2,})/, f);
  }
});
// The sun behind the page is the one ambient loop (AGENTS.md, decided 2026-12-05; kept in the paper look on the
// coordinator's word, 2026-12-09). It sways by transform only, at low opacity, and holds still under reduced motion,
// the effects-off switch and on the table screen. The Boss mask still plays once per tap or blink and stops.
test('the sun is a slow ambient background that stops under reduced motion and effects off', () => {
  const css = rd('redesign.css').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.match(rd('index.html'), /<div class="bg-scene" aria-hidden="true">\s*<svg class="bg-sun"[^>]*><g class="sun-spin">/);
  assert.match(css, /html:not\(\.fx-off\) \.bg-scene \.sun-spin\{animation:gc-sun-sway 16s ease-in-out infinite alternate\}/);
  assert.match(css, /@keyframes gc-sun-sway\{from\{transform:rotate\(-5deg\)\}to\{transform:rotate\(5deg\)\}\}/);
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{\.bg-scene \.sun-spin\{animation:none !important\}\}/);
  assert.match(css, /html\[data-screen="1"\] \.bg-scene\{display:none\}/);
  const op = [...css.matchAll(/\.bg-sun\{[^}]*opacity:([.\d]+)/g)].map((m) => +m[1]);
  assert.ok(op.length && op.every((o) => o <= 0.15), `sun opacity ${op}`);
});
test('reduced motion and effects off stop the Boss mask with no motion', () => {
  const css = strip(rd('redesign.css'));
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{\.gc-mask\.tilt,\.gc-mask\.blink \.gm-eye\{animation:none !important\}\}/);
  assert.match(css, /\.fx-off \.gc-mask\.tilt,\.fx-off \.gc-mask\.blink \.gm-eye\{animation:none !important\}/);
  assert.match(css, /\.gc-mask\.tilt\{animation:gc-tilt \d+ms[^}]* 1 both/);
});
test('the setup look (html[data-gs]) only applies in the lobby: off screens the attribute is removed, not set to ""', () => {
  const app = rd('js/app.js');
  assert.match(app, /if \(S\.mode === 'play' && S\.view\?\.phase === 'lobby' && S\.view\.kind !== 'screen'\) \$html\.dataset\.gs = '1'; else delete \$html\.dataset\.gs;/);
  assert.doesNotMatch(app, /dataset\.gs = [^;]*\? '1' : ''/);
});
