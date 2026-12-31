// Speaking: the phone's own listening first, a pack only where that does not work, its size said before it is fetched.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COMMIT, ENGINE, megabytes, packOf, PACKS, PIECE, pieces } from '../public/js/voice-packs.js';
import { finished, slow, SLOW, thin } from '../public/js/sound.js';
import { next, phoneCan } from '../public/js/speak.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'), json = (p) => JSON.parse(read(p));
const langs = json('public/lang/languages.json').map((l) => l.code), en = json('public/lang/en.json');
const NONE = ['fil', 'zu', 'ne', 'sw', 'ca', 'gl', 'eu'];

test('every language has one pack, or is one of the seven that have none', () => {
  const named = Object.values(PACKS).flatMap(([, , l]) => l.split(' '));
  assert.equal(new Set(named).size, named.length);
  assert.deepEqual([...named, ...NONE].sort(), [...langs].sort());
  for (const l of NONE) assert.equal(packOf(l), undefined);
});

test('nothing is asked of the visitor: one plain line while it gets ready, a way to stop, and typing where it cannot work', () => {
  for (const code of langs) {
    const own = json(`public/lang/${code}.json`), need = ['none', 'mic', 'type', ...(packOf(code) ? ['prep', 'stop', 'stopped', 'ready', 'think'] : [])];
    for (const k of need) { assert.ok(own[`spoken.${k}`]?.trim(), `${code} ${k}`); if (code !== 'en' && k !== 'stop') assert.notEqual(own[`spoken.${k}`], en[`spoken.${k}`], `${code} ${k}`); }
    if (packOf(code)) { assert.match(own['spoken.prep'], /\{n\}/, code); assert.ok(megabytes(code) >= 25 && megabytes(code) <= 45, code); assert.doesNotMatch(own['spoken.prep'], /\?|？|؟/, code); }
    for (const k of need) assert.doesNotMatch(own[`spoken.${k}`], /tinyasr|offline|download|\bpack\b|\bmodel\b/i, `${code} ${k}`);
  }
});

test('nothing of the backup is fetched before the microphone is tapped', () => {
  const need = new Set(), go = (f) => { if (need.has(f)) return; need.add(f); for (const [, m] of read(`public/js/${f}`).matchAll(/^import [^;]*?'\.\/([\w-]+\.js)'/gm)) go(m); };
  go('app.js'); assert.ok(need.has('speak.js'));
  for (const f of ['backup.js', 'voice.js', 'voice-packs.js', 'sound.js', 'voice-worker.js']) assert.ok(!need.has(f), f);
  assert.match(read('public/js/speak.js'), /import\('\.\/backup\.js'\)/);
});

test('a phone that is too slow is told to type before anything large is fetched', () => {
  const clock = (ms) => { let n = 0; return () => { n += ms / 1; return n; }; };
  assert.equal(slow(clock(SLOW / 2)), false); assert.equal(slow(clock(SLOW * 2)), true);
  const worker = read('public/js/voice-worker.js'); assert.ok(worker.indexOf('slow()') < worker.indexOf('await load(m.lang)'));
});

test('what the microphone says lies over the page, so nothing moves', () => {
  assert.match(read('public/site.css'), /\.over\{position:relative;height:0/); assert.match(read('public/site.css'), /\.spoken\{position:absolute/);
});

test('the phone listens by itself wherever it can', () => {
  assert.equal(phoneCan('hi', { apple: true, own: true }), true);
  assert.equal(phoneCan('ur', { apple: true, own: true }), false, 'an iPhone has no Dictation in Urdu');
  assert.equal(phoneCan('ur', { apple: false, own: true }), true, 'Android is asked');
  assert.equal(phoneCan('hi', { apple: true, own: false }), false);
});

test('the backup is used when the phone cannot listen, not when nobody spoke or the microphone is off', () => {
  for (const e of ['network', 'service-not-allowed', 'language-not-supported']) assert.equal(next(e, 1), 'backup', e);
  for (const e of ['not-allowed', 'audio-capture']) assert.equal(next(e, 1), 'mic', e);
  assert.equal(next('no-speech', 3), 'none'); assert.equal(next(undefined, 1), 'none');
  assert.equal(next(undefined, 2), 'backup', 'ended twice without a word or a reason: it does not work here');
  assert.equal(next('aborted', 5), '');
});

test('packs are cut to what Cloudflare takes, fixed to one version, and never committed', () => {
  assert.ok(PIECE < 25 * 1024 * 1024); assert.match(COMMIT, /^[0-9a-f]{40}$/);
  for (const [name, [bytes, sum]] of Object.entries(PACKS)) { assert.equal(pieces(name).length, Math.ceil(bytes / PIECE)); assert.match(sum, /^[0-9a-f]{64}$/); }
  for (const [, , sum] of Object.values(ENGINE)) assert.match(sum, /^[0-9a-f]{64}$/);
  assert.match(read('.gitignore'), /public\/voice\/\*\.bin/); assert.match(read('wrangler.jsonc'), /"build": \{ "command": "node tools\/voice-packs\.mjs" \}/);
  assert.match(read('public/voice/LICENSE.txt'), /Apache License/); assert.match(read('public/voice/NOTICE.txt'), /TinyASR[\s\S]*YODAS[\s\S]*Silero/);
});

test('the page may run a pack, but still no eval', () => {
  const policy = read('public/_headers'); assert.match(policy, /script-src 'self' 'wasm-unsafe-eval'/); assert.doesNotMatch(policy, /'unsafe-eval'/);
});

test('sound is thinned to 16,000 a second, and the end of speech is heard', () => {
  assert.equal(thin([new Float32Array(48000)], 48000).length, 16000);
  assert.equal(thin([new Float32Array(44100)], 44100).length, 16000);
  const rate = 48000, tick = 4800, loud = Float32Array.from({ length: tick }, (_, i) => 0.2 * Math.sin(i / 10)), still = new Float32Array(tick).fill(0.001);
  const run = (list) => { const over = finished(rate); let n = 0; for (const p of list) { n += 1; if (over(p)) return n / 10; } return Infinity; };
  const times = (n, p) => Array(n).fill(p);
  const spoke = run([...times(5, still), ...times(20, loud), ...times(40, still)]); assert.ok(spoke > 4 && spoke < 4.5, String(spoke));
  const silent = run(times(200, still)); assert.ok(silent > 7.9 && silent < 8.3, String(silent));
  assert.ok(run(times(200, loud)) < 15.3);
});

test('no sentence uses a word that only a technical person knows, in any language (owner, 2026-12-30)', () => {
  for (const code of langs) {
    const own = json(`public/lang/${code}.json`);
    for (const k of ['search.novoice', 'spoken.mic', 'gm_full.i1', 'gm_forgot.2', 'wa_get.1', 'phone.other']) assert.doesNotMatch(own[k], /browser|brauzer|браузер|ब्राउज़र|cloudflare|android/i, `${code} ${k}`);
  }
  for (const [k, s] of Object.entries(en)) if (!k.startsWith('_')) assert.doesNotMatch(s, /\b(browser|URL|toggle|device is|speech recognition|AI model)\b/i, k);
});
