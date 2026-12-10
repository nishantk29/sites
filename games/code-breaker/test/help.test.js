// /help is the standard How to play page. It is written from faq.js by scripts/build-help.mjs, so the sheet in the
// game and the page can never say different things.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { helpHtml } from '../scripts/build-help.mjs';

const page = fs.readFileSync(new URL('../public/help.html', import.meta.url), 'utf8');

test('public/help.html is current (run: node scripts/build-help.mjs)', () => {
  assert.equal(page, helpHtml());
});

test('the help page uses the standard shell: top bar with All games and Help, skip link, one primary button', () => {
  assert.match(page, /<body class="f-std">/);
  assert.match(page, /<a class="f-skip" href="#main">/);
  assert.match(page, /<header class="f-header f-header--std">[\s\S]*class="f-header-home"[\s\S]*class="f-header-help" href="\/help"/);
  assert.equal((page.match(/f-btn--primary/g) || []).length, 1);
  assert.match(page, /<h1 class="f-h1">How to play<\/h1>/);
});
