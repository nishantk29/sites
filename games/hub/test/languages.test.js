// The front page in other languages (scripts/i18n/front.mjs, run by the deploy build). Coverage is not asserted: a newly
// shown game reads in English until its lines are translated, rather than blocking its release.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stampAssets } from '../../../scripts/stamp-assets.mjs';
import { addLanguages } from '../../../scripts/i18n/front.mjs';

const hub = join(dirname(fileURLToPath(import.meta.url)), '..');

test('the build adds a translated front page per dictionary, with the picker and the note', () => {
  const out = mkdtempSync(join(tmpdir(), 'hub-lang-'));
  try {
    stampAssets(hub, { out, name: 'hub' });
    addLanguages(hub, out);
    const read = (f) => readFileSync(join(out, f), 'utf8');
    assert.match(read('de/index.html'), /<html lang="de" dir="ltr">/);
    assert.match(read('ar/index.html'), /<html lang="ar" dir="rtl">/);
    assert.match(read('de/index.html'), /class="lang-row"[\s\S]*class="lang-foot"[\s\S]*class="lang-sheet"/);
    // under the games, so the first game stays where it was
    assert.match(read('de/index.html'), /class="i18n-note">[\s\S]{0,600}<\/main>/);
    assert.match(read('index.html'), /class="lang-sheet"/);
    assert.ok(existsSync(join(out, 'i18n/words.de.js')));
    assert.match(read('sw.js'), /VERSION = 'hub-[0-9a-f]{10}'/);
  } finally { rmSync(out, { recursive: true, force: true }); }
});
