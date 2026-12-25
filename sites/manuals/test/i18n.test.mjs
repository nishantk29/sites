// The two translated pages (src/i18n.js). A new line on either page shows in English until it is added to i18n/*.json.
import assert from 'node:assert/strict';
import test from 'node:test';
import { inLanguage, look, WORDS } from '../src/i18n.js';
import * as pages from '../src/render.js';

const help = () => pages.page(pages.help(), null);

test('the help page comes out in every language, right to left where it should', () => {
  for (const code of Object.keys(WORDS)) {
    const html = inLanguage(help(), '/help', code);
    assert.match(html, new RegExp(`<html lang="${code}" dir="${['ar', 'ur'].includes(code) ? 'rtl' : 'ltr'}"`), code);
    assert.ok(html.includes('class="i18n-note"'), `${code} says it is machine translated`);
    assert.ok(html.includes('id="lang-sheet"'), `${code} picker`);
    assert.ok(!html.includes('>Find a manual<'), `${code} heading left in English`);
  }
});

test('English keeps its words and gets the picker', () => {
  const html = inLanguage(help(), '/help', 'en');
  assert.ok(html.includes('Find a manual') && html.includes('id="lang-sheet"') && !html.includes('i18n-note'));
});

test('a line with a figure is translated with the figure kept', () => {
  assert.match(look(WORDS.es, '86,265 manuals from 56 brands.'), /86,265.*56/);
  assert.match(look(WORDS.de, 'Brands starting with Q'), /Q/);
});
