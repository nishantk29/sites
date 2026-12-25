// The language picker (scripts/i18n/picker.mjs): in the site menu and the footer, every language under its own name.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { withPicker } from './i18n/picker.mjs';
import { footer, header } from '../packages/nk-design-system/chrome/chrome.mjs';

const languages = JSON.parse(readFileSync(new URL('./i18n/languages.json', import.meta.url), 'utf8'));
const page = `<body>${header({ name: 'X', help: { href: '/help' } })}<main></main>${footer({ credits: 'x' })}</body>`;

test('one sheet, opened from the site menu and the footer, listing each language in its own script', () => {
  const some = languages.filter((l) => ['en', 'ar', 'ta'].includes(l.code));
  const html = withPicker(page, { languages: some, code: 'ar', address: (c) => (c === 'en' ? '/' : `/${c}/`) });
  assert.equal(html.match(/popovertarget="lang-sheet"(?! popovertargetaction)/g).length, 2);
  assert.match(html, /<nav class="nk-nav"[\s\S]*class="lang-row"[\s\S]*<\/nav>/);
  assert.match(html, /class="lang-foot"[\s\S]*<a class="nk-foot__made"/);
  assert.match(html, /href="\/ta\/" hreflang="ta" data-lang="ta"><span lang="ta" dir="ltr">தமிழ்<\/span><span class="lang-en" lang="en" dir="ltr">Tamil<\/span>/);
  assert.match(html, /data-lang="ar" aria-current="page"/);
});

test('every language has an English name to search by, and no code repeats', () => {
  for (const l of languages) assert.ok(l.name && l.english && /^(ltr|rtl)$/.test(l.dir), l.code);
  assert.equal(new Set(languages.map((l) => l.code)).size, languages.length);
});
