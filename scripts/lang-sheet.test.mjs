// The shared language list on a phone: a keyboard lies over the bottom of the screen, so the list is held at the top.
// The daily visit (scripts/loop) found what was typed for hidden behind the keyboard on every translated site.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('./i18n/client/i18n.css', import.meta.url), 'utf8');

test('on a phone the language list fills the screen from the top', () => {
  const phone = css.slice(css.indexOf('@media (max-width: 699px)'));
  assert.match(phone, /^@media \(max-width: 699px\), \(max-height: 500px\)/);
  assert.match(phone, /\.lang-sheet\[popover\] \{ inset: 0;[^}]*height: 100dvh/);
  assert.match(phone, /\.lang-sheet\[popover\] ul \{[^}]*overflow: auto/);
  assert.ok(css.indexOf('@media (max-width: 699px)') > css.indexOf('@media (min-width: 700px)'), 'a sideways phone is wider than 700px, so these rules come last');
});
