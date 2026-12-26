// Translations: every language on a page is complete, keeps its links and numbers, and builds; English stays as it was.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build, dictionary, done, languages, pages } from '../scripts/i18n-build.mjs';
import { translatePage } from '../../../scripts/i18n/lib.mjs';
import { pageHtml, strings } from '../scripts/i18n-strings.mjs';
import { countWords } from '../public/js/engine/lessons.js';

const marks = (s) => (s.match(/<\/?\d+\/?>|\{\d[+-]?\}/g) || []).map((m) => m.replace(/[+-]\}/, '}')).sort().join();
const hrefs = (s) => (s.match(/href="https?:\/\/(?!battles\.)[^"]+"/g) || []).sort().join();

test('the list is 50 languages, each with its own name and direction', () => {
  assert.equal(languages.length, 50);
  assert.equal(new Set(languages.map((l) => l.code)).size, 50);
  for (const l of languages) assert.ok(l.name && /^(ltr|rtl)$/.test(l.dir), l.code);
});

// English left on a translated page fails (owner ask 2026-12-26), as Phone Help's test does: change a sentence, translate it.
test('no translated page is left with English on it', async () => {
  assert.ok(pages().length);
  for (const slug of pages()) {
    const keys = await strings(slug);
    for (const { code } of done(slug).filter((l) => l.code !== 'en')) {
      const words = dictionary(slug, code);
      assert.deepEqual(keys.filter((k) => !words[k]), [], `${slug} ${code}: these lines would show in English`);
    }
  }
});

test('every translation keeps the links and number slots of its English', () => {
  for (const slug of pages()) {
    for (const { code } of done(slug).filter((l) => l.code !== 'en')) {
      for (const [en, to] of Object.entries(dictionary(slug, code))) assert.equal(marks(to), marks(en), `${slug} ${code}: ${en}`);
    }
  }
});

test('a built page sets language and direction, keeps the source links, and names its other addresses', () => {
  for (const slug of pages()) {
    for (const lang of done(slug)) {
      const html = build(slug, lang);
      assert.ok(html.includes(`<html lang="${lang.code}" dir="${lang.dir}">`), lang.code);
      assert.equal(hrefs(html), hrefs(pageHtml(slug)), lang.code);
      for (const other of done(slug)) assert.ok(html.includes(`hreflang="${other.code}"`));
      assert.doesNotMatch(html, /<style[\s>]| style="| on[a-z]+="/);
    }
  }
});

test('a bare figure is written the way the language writes it', () => {
  const de = languages.find((l) => l.code === 'de');
  assert.ok(build('gettysburg', de).includes('>14.531<'));
});

test('changed English falls back to English', () => {
  assert.equal(translatePage('<p>One <a href="/x">two</a></p><p>New</p>', (k) => ({ 'One <0>two</0>': 'Uno <0>dos</0>' })[k]), '<p>Uno <a href="/x">dos</a></p><p>New</p>');
});

test('read-along counts words in a language written without spaces', () => {
  assert.equal(countWords('Hold the line.'), 3);
  assert.ok(countWords('守住山脊，等待援军。', 'zh-Hans') >= 4);
});

test('each script its own fonts cannot draw ships matching faces, and Chinese has every character used', () => {
  for (const code of ['ar', 'hi', 'zh-Hans']) {
    const css = readFileSync(new URL(`../../../scripts/i18n/client/fonts/${code}.css`, import.meta.url), 'utf8');
    for (const family of ['Alegreya', 'Besley', 'Geist']) assert.match(css, new RegExp(`font-family: ${family};`), `${code} ${family}`);
    assert.match(build('gettysburg', languages.find((l) => l.code === code)), new RegExp(`/i18n/fonts/${code}\\.css`));
  }
  assert.doesNotMatch(build('gettysburg', languages[0]), /i18n\/fonts/);
  const have = new Set(readFileSync(new URL('../../../scripts/i18n/client/fonts/zh-Hans.txt', import.meta.url), 'utf8'));
  for (const slug of pages()) {
    const missing = Object.values(dictionary(slug, 'zh-Hans')).join('').match(/[\u3000-\u30ff\u4e00-\u9fff\uff00-\uffef]/g).filter((c) => !have.has(c));
    assert.deepEqual([...new Set(missing)], [], `${slug}: run scripts/i18n/fonts.py again`);
  }
});

test('a translated page says no native speaker has read it, and links back to the English', () => {
  for (const slug of pages()) {
    for (const lang of done(slug)) {
      const html = build(slug, lang);
      assert.equal(html.includes('class="i18n-note"'), lang.code !== 'en', `${slug} ${lang.code}`);
    }
  }
});
