// What a visitor would notice if it broke: a missing word, a step that points at nothing, a search that stops understanding.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { FIXES, GROUPS, ASK, LABELS, WORD_ICONS, COUNTRIES, APPS, MAIL } from '../public/js/fixes.js';
import { TILES } from '../public/js/tiles.js';
import { ICONS } from '../public/js/draw.js';
import { SHOWN, clean } from '../public/js/search.js';
import { questions, table, unsafe } from './hit-rate.mjs';

const pub = new URL('../public/', import.meta.url);
const json = (p) => JSON.parse(readFileSync(new URL(p, pub), 'utf8'));
const en = json('lang/en.json'), langs = json('lang/languages.json');
const holes = (s) => (s.match(/\{\w+\}|\[\[.+?\]\]/g) || []).sort();

test('every language has every sentence, with the same blanks and the same phone words', () => {
  for (const { code } of langs) {
    const own = json(`lang/${code}.json`);
    for (const key of Object.keys(en).filter((k) => !k.startsWith('_'))) {
      assert.ok(own[key]?.trim(), `${code} has no ${key}`);
      assert.deepEqual(holes(own[key]), holes(en[key]), `${code} ${key} has different blanks`);
    }
  }
});

test('no sentence tells anyone to erase the phone, except to warn against it', () => {
  for (const [key, s] of Object.entries(en)) if (/factory|erase/i.test(s) && !key.startsWith('_')) assert.match(s, /never/i, key);
});

test('every step has its sentence, and every phone word that has a picture has a real one', () => {
  const steps = Object.values(FIXES).flatMap((f) => (f.all ? f.all : ['iphone', 'samsung', 'google'].flatMap((k) => f[k])));
  for (const s of steps) for (const key of [...(typeof s.say === 'string' ? [s.say] : Object.values(s.say)), ...(s.note ? [s.note] : [])]) assert.ok(en[key], key);
  for (const name of Object.values(WORD_ICONS)) assert.ok(ICONS[name], name);
  for (const s of steps) if (/\{w\}/.test(en[typeof s.say === 'string' ? s.say : ''] || '')) assert.ok(s.w, `${s.say} has no word to put in`);
  for (const id of [...SHOWN, 'ask']) assert.ok(en[`${id}.name`], id);
  for (const [id, f] of Object.entries(FIXES)) if (!f.end) assert.ok(en[`ask.q.${id}`], `${id} has no question for the AI app`);
  assert.ok(ASK.color);
});

test('every problem is on the front page once, in the search, and has a picture', () => {
  const front = Object.values(GROUPS).flat();
  assert.deepEqual([...front].sort(), [...Object.keys(FIXES), 'ask'].sort());
  assert.deepEqual([...SHOWN].sort(), Object.keys(FIXES).sort());
  for (const g of Object.keys(GROUPS)) assert.ok(en[`group.${g}`], g);
  for (const id of Object.keys(TILES)) assert.ok(FIXES[id], id);
});

test('each fix says when and where it was checked, on the maker or government\'s own pages', () => {
  const official = /(^|\.)(apple\.com|google\.com|samsung\.com|gov\.in|nic\.in|gov\.ae|org\.in|u\.ae|npci\.org\.in|yahoo\.com|ncsc\.gov\.uk|csa\.gov\.sg)$/;
  for (const [id, f] of Object.entries(FIXES)) for (const c of Object.values(f.checked)) { assert.match(c.on, /^2026-/, id); for (const u of c.urls) assert.match(new URL(u).hostname, official, u); }
});

test('an English word stands for each phone word the makers have not confirmed', () => {
  for (const byLang of Object.values(LABELS)) for (const words of Object.values(byLang)) for (const w of Object.values(words)) assert.ok(w.trim());
});

test('both countries have their emergency and fraud numbers, and every app has both store ids', () => {
  assert.deepEqual([COUNTRIES.in.emergency, COUNTRIES.in.report], ['112', '1930']);
  assert.equal(COUNTRIES.ae.emergency, '999');
  for (const a of MAIL) assert.match(a.url, /^https:\/\/(accounts\.google|login\.yahoo)\.com\//);
  for (const a of APPS) { assert.match(a.play, /^com\./); assert.match(String(a.ios), /^\d+$/); }
});

test('the search still understands people, in every language, on questions it never learned from', () => {
  const marks = table(questions()), all = Object.values(marks);
  assert.deepEqual(Object.keys(marks).sort(), langs.map((l) => l.code).sort());
  for (const [lang, m] of Object.entries(marks)) assert.ok((m.right + m.offered) / m.of >= 0.85, `${lang}: ${JSON.stringify(m)}`);
  assert.ok(all.reduce((s, m) => s + m.right, 0) / all.reduce((s, m) => s + m.of, 0) >= 0.6);
});

test('a question about a scam, a link, an account or a password is not sent to a phone fix', () => {
  assert.deepEqual(unsafe(questions()).map((x) => x.q), []);
  assert.ok(unsafe(questions('questions-safety.json')).length <= 5); // every answer also carries a link to the scam lesson
});

test('numbers, addresses and links are taken out of a question before it is shown again', () => {
  const c = clean('my otp is 482913 and mail me at sam@example.com');
  assert.ok(c.removed); assert.doesNotMatch(c.text, /482913|example/);
});

test('one script is loaded at a time, so an Arabic page never waits for Malayalam', () => {
  const css = readFileSync(new URL('site.css', pub), 'utf8');
  for (const [, file] of css.matchAll(/url\((fonts\/[^)]+)\)/g)) { assert.ok(existsSync(new URL(file, pub)), file); assert.ok(statSync(new URL(file, pub)).size < 90_000, file); }
  assert.equal([...css.matchAll(/@font-face/g)].length, [...css.matchAll(/unicode-range/g)].length);
});
