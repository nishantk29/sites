// Back closes the open game sheet first: the hub keeps back-sheet.js in step with the sheet's open and close
// (e2e: test/e2e/back-nav.e2e.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const rd = (p) => readFileSync(new URL('../public/' + p, import.meta.url), 'utf8');
const app = rd('app.js'); const html = rd('index.html'); const sw = rd('sw.js');
const body = (name) => app.slice(app.indexOf(`function ${name}(`), app.indexOf('\n  }\n', app.indexOf(`function ${name}(`)));
test('the sheet syncs Back on open, on close and when the close finishes; Back closes it like the scrim', () => {
  assert.match(app, /backClosesSheets\(\(\) => \(isOpen && !closing \? \{ key: sheet\.dataset\.game \|\| '', close: \(\) => closeSheet\(\) \} : null\)\)/);
  for (const f of ['openSheet', 'closeSheet', 'finishClose']) assert.ok(body(f).includes('backNav.sync();'), f);
});
test('back-sheet.js loads before app.js and is precached', () => {
  assert.ok(html.indexOf('<script src="/back-sheet.js" defer></script>') > 0);
  assert.ok(html.indexOf('/back-sheet.js') < html.indexOf('/app.js'));
  assert.ok(sw.includes("'/back-sheet.js'"));
});
