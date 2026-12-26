// Translations: the listed pages build in every language, keep their slots and outside links, and say they are unread.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { site } from '../../../scripts/i18n/site.mjs';

const hub = site(fileURLToPath(new URL('../', import.meta.url)));
const marks = (s) => (s.match(/<\/?\d+\/?>|\{\w+\}/g) || []).sort().join();
const outside = (s) => (s.match(/href="https:\/\/[^"]+"/g) || []).filter((h) => !h.includes('//sites.hatethespurs.com')).sort().join();

// English left on a translated page fails (owner ask 2026-12-26), as Phone Help's test does: change a line, translate it.
test('no translated page is left with English on it', () => {
  const keys = hub.strings();
  for (const { code } of hub.done.filter((l) => l.code !== 'en')) {
    const words = hub.dictionary(code);
    assert.deepEqual(keys.filter((k) => !words[k]), [], `${code}: these lines would show in English`);
  }
});

test('every translation keeps the link and number slots of its English', () => {
  for (const { code } of hub.done.filter((l) => l.code !== 'en')) {
    for (const [en, to] of Object.entries(hub.dictionary(code))) assert.equal(marks(to), marks(en), `${code}: ${en}`);
  }
});

test('a built page sets its language, keeps its links and says it is unread', () => {
  for (const page of hub.pages) {
    for (const lang of hub.done) {
      const html = hub.build(page, lang);
      assert.ok(html.includes(`<html lang="${lang.code}" dir="${lang.dir}">`), `${page} ${lang.code}`);
      assert.equal(outside(html), outside(hub.english(page)), `${page} ${lang.code}`);
      assert.equal(html.includes('class="i18n-note"'), lang.code !== 'en', `${page} ${lang.code}`);
    }
  }
});
