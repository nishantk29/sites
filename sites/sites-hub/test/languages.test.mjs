// The homepage is offered in the owner's list (2026-12-25): the 20 most spoken languages, the ten biggest Indian ones,
// Malayalam and Tagalog. Every one needs its words, its note and, for scripts the site's faces don't draw, its font.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { languages, site } from '../../../scripts/i18n/site.mjs';

const WANTED = 'en zh-Hans hi es ar fr bn pt id ur ru de ja pcm mr vi te sw ha tr ta gu kn or pa ml fil'.split(' ');
const OWN_SCRIPT = 'zh-Hans hi ar bn ur ru ja mr te ha tr ta gu kn or pa ml vi'.split(' ');
const root = new URL('../', import.meta.url).pathname;
const shared = new URL('../../../scripts/i18n/', import.meta.url);

test('the homepage is built in every language on the list', () => {
  assert.deepEqual(site(root).done.map((l) => l.code).sort(), [...WANTED].sort());
});

test('each language says nobody has read it, and ships the letters it needs', () => {
  const notes = JSON.parse(readFileSync(new URL('notes.json', shared)));
  for (const code of WANTED.filter((c) => c !== 'en')) {
    assert.ok(languages.some((l) => l.code === code), code);
    assert.ok(notes[code]?.note && notes[code]?.english, `${code} note`);
  }
  for (const code of OWN_SCRIPT) assert.ok(existsSync(new URL(`client/fonts/${code}.css`, shared)), `${code} font`);
});
