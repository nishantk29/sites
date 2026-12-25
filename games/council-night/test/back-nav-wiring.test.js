// Back closes the open sheet first: the shell keeps back-sheet.js in step with every <dialog> on <body>
// (e2e: test/e2e/back-nav.e2e.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const app = readFileSync(new URL('../public/js/app.js', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
test('app.js wires Back to the open dialogs, closing the top one like Escape, and the SW precaches back-sheet.js', () => {
  assert.match(app, /import \{ backClosesSheets \} from '\.\/back-sheet\.js'/);
  assert.match(app, /querySelectorAll\('dialog\[open\]'\)\]\.at\(-1\)/);
  assert.match(app, /new Event\('cancel', \{ cancelable: true \}\)/);
  assert.match(app, /new MutationObserver\(\(\) => backNav\.sync\(\)\)\.observe\(document\.body, \{ childList: true \}\)/);
  assert.ok(sw.includes("'/js/back-sheet.js'"));
});
test('Back also closes the Tools sheet (inside #app, so paint() syncs it), after any dialog on top', () => {
  assert.match(app, /if \(d\) return \{ key:[\s\S]*?return \$app\.querySelector\('\.tools-sheet'\) \? \{ key: 'tools-sheet', close: closeTools \} : null;/);
  assert.match(app, /function paint\(\) \{[\s\S]*?backNav\.sync\(\);\n\}/);
  assert.ok(sw.includes("'/js/more-pill.js'"));
});
test('Back in the setup goes one step back (or out of the presets), and only the first step leaves the room', () => {
  assert.match(app, /S\.view\?\.phase === 'lobby' \? setup\.backStep\(S\.view\) : null/);
  const flow = readFileSync(new URL('../public/js/setup_flow.js', import.meta.url), 'utf8');
  assert.match(flow, /function backStep\(v\) \{[\s\S]*?st\.page = null[\s\S]*?st\.step > 0 \?[\s\S]*?setStep\(v, st\.step - 1\)[\s\S]*?: null;/);
});
test('pressing Add keeps the name field focused, so the Next button cannot come back under the finger', () => {
  assert.match(app, /addEventListener\('mousedown', \(e\) => \{ if \(e\.target\.closest\?\.\('\[data-a="addSeat"\]'\)\) e\.preventDefault\(\); \}\)/);
});
