// Follow-up restyle (Dec 2026): Mafia Night matches the Game Night hub, so the web UI is Geist only. The old Limelight
// display face (shipped as "Mafia Deco") is kept only for the printed role cards in print.css / print.html.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const css = (f) => readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8');

test('the web UI has no Mafia Deco or Limelight face: no @font-face for it, no display token that names it', () => {
  for (const f of ['styles.css', 'redesign.css', 'setup.css', 'story.css', 'family.css']) {
    assert.doesNotMatch(css(f), /Mafia Deco|Limelight/, `${f} still names the old display face`);
  }
  assert.doesNotMatch(css('index.html'), /mafia-deco|Mafia Deco/);
});
test('the display token resolves to Geist, with a metric-matched fallback (no layout jump when the web font arrives)', () => {
  const r = css('redesign.css');
  assert.match(r, /:root\{--f-display-font:"Geist","Geist Fallback",system-ui,sans-serif;--font-display:var\(--f-display-font\)/);
  assert.match(r, /@font-face\{font-family:"Geist Fallback";[^}]*size-adjust:[^}]*ascent-override:/);
  assert.match(css('styles.css'), /--f-display-font:"Geist",system-ui,sans-serif/);
});
test('the printed role cards keep Mafia Deco, and only print uses it', () => {
  assert.match(css('print.css'), /@font-face\{font-family:"Mafia Deco";/);
  assert.match(css('print.css'), /mafia-deco-400-core\.woff2/);
});
