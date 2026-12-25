// The daily stop and the list of cleaned questions, on a real SQLite database made from db/schema.sql.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { keep, PER_DAY, room, week, wordsOnly } from '../src/asked.js';
import worker from '../src/worker.js';

function make() {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'));
  // D1's binding, as far as asked.js uses it.
  const d1 = { prepare: (sql) => ({ bind: (...a) => { const s = db.prepare(sql), named = Object.fromEntries(a.map((v, i) => [`?${i + 1}`, v])); return { first: async () => s.get(named) ?? null, run: async () => s.run(named) }; } }) };
  return { db, d1, rows: () => db.prepare('SELECT * FROM asked').all().map((r) => ({ ...r })) };
}
const known = { names: ['loud', 'hot', 'scam', 'danger'], langs: ['en', 'hi'] }, NOON = Date.UTC(2026, 11, 25, 12);

test('the daily stop holds: the last question of the day goes, the next does not, and tomorrow starts again', async () => {
  const { db, d1 } = make();
  assert.equal(await room(d1, 'sent', NOON), 1);
  db.prepare('UPDATE days SET sent = ?').run(PER_DAY - 1);
  assert.equal(await room(d1, 'sent', NOON), PER_DAY);
  assert.equal(await room(d1, 'sent', NOON), 0); assert.equal(await room(d1, 'sent', NOON), 0);
  assert.equal(await room(d1, 'kept', NOON), 1, 'the two are counted apart');
  assert.equal(await room(d1, 'sent', NOON + 864e5), 1);
  // 200 characters are at most 800 tokens, even in scripts that need several for one letter. 154 neurons per million tokens.
  assert.ok((PER_DAY * 800 * 154) / 1e6 < 10000 * 0.1, 'under a tenth of the free allowance');
});

test('what is kept has no numbers, addresses or handles, and nothing long', () => {
  for (const [q, w] of [['Call 971 50 123 4567, my phone is HOT!', 'call my phone is hot'], ['mail sam@example.com or @sam or pay sam@okbank', 'mail or or pay'],
    ['otp 4821 came from bit.ly/x9 and www.bank.com', 'otp came from and'], ['मेरा नंबर ९८७६५४३२१० है', 'मेरा नंबर है'], ['क्षमा WhatsApp नहीं चलता', 'क्षमा whatsapp नहीं चलता'], ['12', '']]) assert.equal(wordsOnly(q), w);
  assert.equal(wordsOnly('word '.repeat(60)), '');
});

test('the same question in a week is one row that counts, with no time, place or person', async () => {
  const { d1, rows } = make();
  await keep(d1, { text: 'My phone is hot', lang: 'en', got: ['hot'] }, known, NOON);
  await keep(d1, { text: 'my phone is hot?', lang: 'en', got: ['hot', 'made-up'] }, known, NOON);
  await keep(d1, { text: 'my phone is hot', lang: 'en', got: ['hot'], none: true }, known, NOON);
  await keep(d1, { text: 'print a photo', lang: 'en', got: [] }, known, NOON);
  assert.deepEqual(rows(), [{ week: '2026-12-21', lang: 'en', words: 'my phone is hot', got: 'hot', times: 2, missed: 1 }, { week: '2026-12-21', lang: 'en', words: 'print a photo', got: '', times: 1, missed: 1 }]);
});

test('calls for help, unknown languages and empty questions are not kept, and old weeks go', async () => {
  const { d1, rows } = make();
  for (const x of [{ text: 'help me now', lang: 'en', got: ['danger'] }, { text: 'my husband fell and is not breathing', lang: 'en', got: [] }, { text: 'hot', lang: 'xx', got: [] }, { text: '123456', lang: 'en', got: [] }, {}]) assert.equal(await keep(d1, x, known, NOON), false);
  assert.deepEqual(rows(), []);
  await keep(d1, { text: 'an old one', lang: 'en', got: [] }, known, NOON);
  await keep(d1, { text: 'a new one', lang: 'en', got: [] }, known, NOON + 100 * 864e5);
  assert.deepEqual(rows().map((r) => r.words), ['a new one']);
  assert.equal(week(Date.UTC(2026, 11, 27, 23)), '2026-12-21'); assert.equal(week(Date.UTC(2026, 11, 28)), '2026-12-28');
});

test('the address answers our own page only, and a broken database stops the model too', async () => {
  const { d1, rows } = make(); let runs = 0;
  const env = { DB: d1, ASKS: { limit: async () => ({ success: true }) }, AI: { run: async () => { runs++; return {}; } } };
  const post = (path, origin = 'https://help.test') => new Request(`https://help.test/api/${path}`, { method: 'POST', headers: { origin }, body: JSON.stringify({ text: 'my phone is hot', lang: 'en', got: ['heat'] }) });
  assert.equal((await worker.fetch(post('asked', 'https://other.test'), env)).status, 403);
  assert.equal((await worker.fetch(post('asked'), env)).status, 201); assert.equal(rows().length, 1);
  assert.equal((await worker.fetch(new Request('https://help.test/api/asked'), env)).status, 405);
  const broken = { ...env, DB: { prepare: () => { throw new Error('down'); } } };
  assert.equal((await worker.fetch(post('meaning'), broken)).status, 503); assert.equal(runs, 0);
});
