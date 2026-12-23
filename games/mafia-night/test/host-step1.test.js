import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8');

test('the install offer is held back outside the home and rules pages', () => {
  assert.match(read('js/app.js'), /dataset\.pwaQuiet = S\.mode === 'home' \|\| S\.mode === 'faq' \? '0' : '1'/);
  assert.match(read('setup.css'), /html\[data-pwa-quiet="1"\] \.pwa-bar\{display:none!important\}/);
});

test('step 1 of hosting shows no table or tabs, and the code once', () => {
  assert.match(read('setup.css'), /html:has\(\.setup\[data-step="0"\]\) \.side,html:has\(\.setup\[data-step="0"\]\) \.tabbar\{display:none!important\}/);
  assert.match(read('js/host.js'), /onCodeStep \? '<span>Full screen code<\/span>'/);
});
