// The feedback page (src/feedback.js): what it keeps, what it refuses, and that it never runs or trusts what was typed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { feedback, ours, language, DAILY, MAX, RTL } from '../src/feedback.js';
import { THEME_SCRIPT_HASH } from '../../../packages/foundation/theme-hash.mjs';

const HERE = 'https://sites.hatethespurs.com';
function store({ n = 0, same = 0, allow = true, broken = false } = {}) {
  const rows = [];
  return {
    rows,
    env: {
      SENDS: { limit: async () => ({ success: allow }) },
      DB: {
        prepare: (sql) => ({
          bind: (...args) => ({
            first: async () => { if (broken) throw new Error('down'); return { n, same }; },
            run: async () => { rows.push(args); assert.match(sql, /^INSERT INTO feedback/); },
          }),
        }),
      },
    },
  };
}
const post = (fields, origin = HERE) => new Request(`${HERE}/feedback/`, { method: 'POST', headers: { origin }, body: new URLSearchParams(fields) });

test('a note is kept with the site and page, without the query', async () => {
  const s = store();
  const res = await feedback(post({ message: ' The map is slow ', from: 'https://nyctrains.hatethespurs.com/learn/?x=1', lang: 'en' }), s.env);
  assert.equal(res.status, 200);
  assert.deepEqual(s.rows, [['nyctrains', '/learn/', 'en', 'The map is slow']]);
  const html = await res.text();
  assert.match(html, /Your note was sent/);
  assert.match(html, /href="https:\/\/nyctrains\.hatethespurs\.com\/learn\/">Go back/);
});

test('the form names the page the person came from, in their language, with only our own addresses', async () => {
  const get = async (headers) => (await feedback(new Request(`${HERE}/feedback/`, { headers }), {})).text();
  assert.match(await get({ referer: 'https://phonehelp.hatethespurs.com/es/ring?code=ABCD' }), /lang="es"[\s\S]*value="https:\/\/phonehelp\.hatethespurs\.com\/es\/ring"/);
  assert.match(await get({ referer: 'https://evil.example/' }), /name="from" value=""/);
  assert.match(await get({ 'accept-language': 'ar-EG,ar;q=0.9' }), /<html lang="ar" dir="rtl">/);
  assert.equal(ours('https://hatethespurs.com.evil.example/'), null);
  assert.equal(ours('javascript:alert(1)'), null);
  assert.deepEqual(ours('https://phonehelpforall.com/?lang=hi#place'), { site: 'phonehelp', page: '/', url: 'https://phonehelpforall.com/' });
  assert.equal(ours('https://phonehelpforall.com.evil.example/'), null);
  assert.equal(language(null, null, 'zh-CN'), 'zh-Hans');
  assert.equal(language('xx', null, ''), 'en');
});

test('what was typed comes back as text, never as markup', async () => {
  const s = store({ allow: false });
  const res = await feedback(post({ message: '</textarea><script>alert(1)</script>' }), s.env);
  assert.equal(res.status, 429);
  assert.doesNotMatch(await res.text(), /<script>alert/);
});

test('refused: another website, an empty or long note, a link dump, a robot, a flood', async () => {
  const s = store();
  assert.equal((await feedback(post({ message: 'hello there' }, 'https://evil.example'), s.env)).status, 403);
  assert.equal((await feedback(post({ message: 'a' }), s.env)).status, 400);
  assert.equal((await feedback(post({ message: 'a'.repeat(MAX + 1) }), s.env)).status, 400);
  assert.equal((await feedback(post({ message: 'http://a.co http://b.co http://c.co' }), s.env)).status, 400);
  assert.equal((await feedback(post({ message: 'buy things', website: 'spam' }), s.env)).status, 200);
  assert.equal((await feedback(post({ message: 'hello there' }), store({ n: DAILY }).env)).status, 429);
  assert.equal((await feedback(post({ message: 'hello there' }), store({ broken: true }).env)).status, 503);
  assert.deepEqual(s.rows, []);
});

test('the same note twice in a day is kept once', async () => {
  const s = store({ same: 1 });
  assert.equal((await feedback(post({ message: 'hello there' }), s.env)).status, 200);
  assert.deepEqual(s.rows, []);
});

test('the policy allows exactly the shared light and dark script', async () => {
  const res = await feedback(new Request(`${HERE}/feedback/`), {});
  assert.ok(res.headers.get('content-security-policy').includes(`script-src ${THEME_SCRIPT_HASH} `));
});

test('the form speaks every language Phone Help offers, and the two agree on the word for Feedback', () => {
  const at = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
  const words = at('../src/feedback-words.json'), keys = Object.keys(words.en);
  for (const { code, dir } of at('../../phone-help/public/lang/languages.json')) {
    assert.deepEqual(Object.keys(words[code] || {}), keys, code);
    assert.equal(at(`../../phone-help/public/lang/${code}.json`)['nav.feedback'], words[code].link, code);
    assert.equal(language(code), code, code);
    assert.equal(RTL.includes(code), dir === 'rtl', `${code} reads the wrong way`);
  }
  for (const [tag, code] of [['zh-TW', 'zh-Hant'], ['zh-CN', 'zh-Hans'], ['nb-NO', 'no'], ['iw', 'he']]) assert.equal(language(tag), code, tag);
});
