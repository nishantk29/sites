// /help is the How to play page. It is written from faq.js by scripts/build-help.mjs, so the page and the game's
// rules can never say different things. The page is a kit text page inside the Game Night header and footer.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { helpHtml } from '../scripts/build-help.mjs';

const page = fs.readFileSync(new URL('../public/help.html', import.meta.url), 'utf8');

test('public/help.html is current (run: node scripts/build-help.mjs)', () => {
  assert.equal(page, helpHtml());
});

test('the help page uses the kit shell: brand and Help icon in the header, credits in the footer, one primary button', () => {
  assert.match(page, /<body class="f-std">/);
  assert.match(page, /<a class="f-skip" href="#main">/);
  assert.match(page, /<!-- gk-header \{"name":"Code Breaker","menu":true\} --><header class="f-header f-header--game">[\s\S]*class="f-header-home" href="\/"[\s\S]*class="f-nav-btn"[\s\S]*href="\/help"/);
  assert.match(page, /<footer class="f-footer f-footer--game">[\s\S]*href="\/credits"/);
  assert.match(page, /<main id="main" class="f-textpage">/);
  assert.equal((page.match(/f-btn--primary/g) || []).length, 1);
  assert.match(page, /<h1>How to play<\/h1>/);
});

test('the help page is one column with the steps under their own heading and a readable rank table', () => {
  assert.match(page, /<h2>Steps<\/h2>\s*<ol class="f-rules">/);
  assert.match(page, /<div class="f-table-wrap"><table class="f-table">/);
  assert.match(page, /<th scope="col">Difficulty<\/th><th scope="col">Spots<\/th>/);
  assert.equal((page.match(/<tr>/g) || []).length, 5, 'header row and four ranks');
  assert.doesNotMatch(page, /<div class="f-page|f-page--narrow/, 'no two-column page wrapper');
});
