// Design review, Oct 28: the looping decorations play ONCE and stop on their final frame; with reduced motion the
// final frame shows with no motion. Nothing in the Gilded Chamber's CSS, HTML or JS loops forever.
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
// Paper look (2026-12-09): the sun rays and the turning sun are gone, so there is no decoration left to loop or stop.
// The home page's one moving part is the Boss mask, which plays once per tap or blink and stops.
test('no sun or background scene is left in the page (paper look, 2026-12-09)', () => {
  const css = strip(rd('redesign.css')) + strip(rd('transit.css')) + strip(rd('styles.css'));
  assert.doesNotMatch(css, /\.sun-spin|gc-turn|--sun:|\.bg-art/);
  assert.doesNotMatch(rd('index.html'), /class="bg-art"|sun-spin/);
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
