import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalize, slugify, manualFilename, asciiFallback, contentDisposition, formatBytes, languageName, splitTitleLanguages } from '../src/lib/names.js';
import { fullName } from '../src/render.js';

test('normalize ignores case, spaces, dashes and accents', () => {
  for (const s of ['DDJ-FLX4', 'ddj flx4', 'DDJ_FLX4', ' ddj  FLX-4 ']) assert.equal(normalize(s), 'ddjflx4');
  assert.equal(normalize('Bang & Olufsen Beoplay É'), 'bangolufsenbeoplaye');
  assert.equal(normalize(null), '');
});

test('slugify is URL safe and never empty', () => {
  assert.equal(slugify('TP-Link Tapo'), 'tp-link-tapo');
  assert.equal(slugify('WH-1000XM5'), 'wh-1000xm5');
  assert.equal(slugify('Café Moka'), 'cafe-moka');
  assert.equal(slugify('///'), 'item');
});

test('manualFilename: the shape people will see', () => {
  assert.equal(manualFilename({ brand: 'Pioneer DJ', model: 'DDJ-FLX4', type: 'user-manual', lang: 'en' }), 'Pioneer DJ DDJ-FLX4 - User manual (EN).pdf');
  assert.equal(manualFilename({ brand: 'Sony', model: 'WH-1000XM5', type: 'quick-start', lang: 'de' }), 'Sony WH-1000XM5 - Quick start guide (DE).pdf');
});

test('manualFilename: odd models and brands stay safe', () => {
  assert.equal(manualFilename({ brand: 'Sony', model: 'Sony WH-1000XM5', type: 'user-manual' }), 'Sony WH-1000XM5 - User manual (EN).pdf');
  const slashes = manualFilename({ brand: 'A/B', model: 'C:D*E?"F"<G>|H\\I', type: 'other' });
  assert.doesNotMatch(slashes, /[\\/:*?"<>|]/);
  assert.match(slashes, /\.pdf$/);
  const accents = manualFilename({ brand: 'Bang & Olufsen', model: 'Beoplay É', type: 'user-manual' });
  assert.equal(accents, 'Bang & Olufsen Beoplay É - User manual (EN).pdf');
  const long = manualFilename({ brand: 'B'.repeat(300), model: 'M', type: 'user-manual' });
  assert.ok(long.length < 160, 'long names are capped');
  assert.doesNotMatch(manualFilename({ brand: 'X', model: 'Y.', type: 'user-manual', lang: '' }), /\.\.pdf|\s\.pdf/);
  assert.match(manualFilename({ brand: '', model: '', type: 'nope' }), /^Manual - Manual \(EN\)\.pdf$/);
});

test('contentDisposition carries an ASCII name and the real UTF-8 name', () => {
  const header = contentDisposition('Bang & Olufsen Beoplay É - User manual (EN).pdf');
  assert.match(header, /^attachment; filename="Bang & Olufsen Beoplay E - User manual \(EN\)\.pdf"; filename\*=UTF-8''/);
  assert.ok(header.includes("filename*=UTF-8''Bang%20%26%20Olufsen%20Beoplay%20%C3%89%20-%20User%20manual%20%28EN%29.pdf"));
  assert.equal(asciiFallback('a"b%c'), 'a_b_c');
  assert.doesNotMatch(contentDisposition('x\ny.pdf'), /\n/);
});

test('formatBytes and languageName read plainly', () => {
  assert.equal(formatBytes(0), '');
  assert.equal(formatBytes(512), '1 KB');
  assert.equal(formatBytes(5.2 * 1024 * 1024), '5.2 MB');
  assert.equal(formatBytes(48 * 1024 * 1024), '48 MB');
  assert.equal(languageName('en'), 'English');
  assert.equal(languageName('de'), 'German');
});

test('splitTitleLanguages takes language codes out of a title and keeps everything else', () => {
  assert.deepEqual(splitTitleLanguages('Quick Start Guide (EN FR DE IT NL ES PT RU JA CN)'), { title: 'Quick Start Guide', langs: ['en', 'fr', 'de', 'it', 'nl', 'es', 'pt', 'ru', 'ja', 'cn'] });
  assert.deepEqual(splitTitleLanguages('Instruction Book (EN/FR-CA/ES-MX)'), { title: 'Instruction Book', langs: ['en', 'fr-ca', 'es-mx'] });
  assert.deepEqual(splitTitleLanguages('Advice and Instructions (US, EN/FR/ES)'), { title: 'Advice and Instructions (US)', langs: ['en', 'fr', 'es'] });
  assert.deepEqual(splitTitleLanguages('Instructions (bilingual JA/EN)'), { title: 'Instructions', langs: ['ja', 'en'] });
  for (const t of ['User Guide (US, v2.20)', 'User Guide (EU)', 'Quick Start Guide (1st Gen)', 'Reference Guide (PDF Edition)', 'Owner\'s Manual']) {
    assert.deepEqual(splitTitleLanguages(t), { title: t, langs: [] });
  }
  assert.equal(languageName('cn'), 'Chinese');
});

test('a model that starts with its maker\'s name is not named twice', () => {
  assert.equal(fullName({ brand: 'Apple', model: 'Apple Watch Series 12' }), 'Apple Watch Series 12');
  assert.equal(fullName({ brand: 'Apple', model: 'iPhone 16' }), 'Apple iPhone 16');
});
