// Translations: every listed page builds in every language, keeps its links, numbers and slots, and says it is unread.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { site } from '../../../scripts/i18n/site.mjs';

const power = site(fileURLToPath(new URL('../', import.meta.url)));
// {0+} and {0-} are the 24-hour forms of {0}.
const marks = (s) => (s.match(/<\/?\d+\/?>|\{\d[+-]?\}/g) || []).map((m) => m.replace(/[+-]\}/, '}')).sort().join();
const outside = (s) => (s.match(/href="https?:\/\/[^"]+"/g) || []).filter((h) => !h.includes('power.hatethespurs.com')).sort().join();

// A line whose English has changed shows in English until it is translated again: reported, not failed.
test('every translation keeps the link and number slots of its English', (t) => {
  const keys = power.strings();
  for (const { code } of power.done.filter((l) => l.code !== 'en')) {
    const words = power.dictionary(code);
    const behind = keys.filter((k) => !words[k]).length;
    if (behind) t.diagnostic(`${code}: ${behind} lines show in English until translated`);
    for (const [en, to] of Object.entries(words)) assert.equal(marks(to), marks(en), `${code}: ${en}`);
  }
});

test('a built page sets its language, keeps source links, says it is unread and stays in its language', () => {
  for (const page of power.pages) {
    for (const lang of power.done) {
      const html = power.build(page, lang);
      assert.ok(html.includes(`<html lang="${lang.code}" dir="${lang.dir}">`), `${page} ${lang.code}`);
      assert.equal(outside(html), outside(power.english(page)), `${page} ${lang.code}`);
      assert.equal(html.includes('class="i18n-note"'), lang.code !== 'en', `${page} ${lang.code}`);
      if (lang.code !== 'en') assert.ok(!page.startsWith('/grid') || html.includes(`href="/${lang.code}/grid/`), `${page} ${lang.code}`);
    }
  }
});
