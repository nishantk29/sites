import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8');

test('setup shows no log, chat or tabs, and offers no install', () => {
  assert.match(read('setup.css'), /html\[data-phase="lobby"\] \.layout \.col-log,html\[data-phase="lobby"\] \.layout \.col-side,html\[data-phase="lobby"\] \.tabbar\{display:none!important\}/);
  assert.match(read('js/app.js'), /dataset\.pwaQuiet = S\.mode === 'home'/);
});
