// Design standard (Dec 2026): Mafia Night uses the kit font (Rubik, from family.css) everywhere, print included.
// The old Limelight display face ("Mafia Deco") and the print-only Alegreya Sans are no longer shipped.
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
test('titles are Federo over the kit Rubik; Mafia adds only its title face', () => {
  assert.match(css('styles.css'), /:root\{[^}]*--f-display-font:"Federo","Title stand-in","Rubik",system-ui,sans-serif/);
  assert.deepEqual([...css('styles.css').matchAll(/@font-face\{font-family:"([^"]+)"/g)].map((m) => m[1]), ['Federo', 'Title stand-in']);
  for (const f of ['redesign.css', 'setup.css', 'story.css', 'print.css']) assert.doesNotMatch(css(f), /@font-face/, `${f} declares its own font`);
});
test('the printed card guide uses the kit font too: no Mafia Deco, no Alegreya', () => {
  assert.doesNotMatch(css('print.css'), /Mafia Deco|mafia-deco|Alegreya|alegreya/);
  assert.match(css('print.html'), /<link rel="stylesheet" href="\/family\.css">/);
});
