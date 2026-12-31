// What a visitor would notice if it broke: a missing word, a step that points at nothing, a search that stops understanding.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { FIXES, FIRMS, TIPS, GROUPS, TOP, ASK, LABELS, WORD_ICONS, COUNTRIES, APPS, MAIL, fits, stepsFor } from '../public/js/fixes.js';
import { TILES, tile, reach, TALL, WIDE, FLOOR } from '../public/js/tiles.js';
import { PLACES, countryOf } from '../public/js/countries.js';
import { SCAM, NETS, WITHOUT, ONLY } from '../public/js/local.js';
import { MORE } from '../public/js/more.js';
import { sideways } from '../public/js/globe.js';
import { show } from '../public/js/shows.js';
import { ICONS, joined, text, wide } from '../public/js/draw.js';
import { phrases, thai, particle } from '../public/js/phrases.js';
import { HIDDEN, NAMED, RISKY, SCRIPTS, byName, clean, decide, loadIndex, rank, latin, normalise, setConcepts, urgent } from '../public/js/search.js';
import { CUTS, QUICK, SHELVES, apart, named, wordsFor } from '../public/js/shortcuts.js';
import { WORDS, wordIn } from '../public/js/words.js';
import { first, owned, questions, table, unsafe } from './hit-rate.mjs';

const pub = new URL('../public/', import.meta.url);
const json = (p) => JSON.parse(readFileSync(new URL(p, pub), 'utf8'));
const en = json('lang/en.json'), langs = json('lang/languages.json');
const holes = (s) => (s.match(/\{\w+\}|\[\[.+?\]\]/g) || []).sort();

test('every language has every sentence, with the same blanks and the same phone words', () => {
  for (const { code } of langs) {
    const own = json(`lang/${code}.json`);
    // The words of the listening packs differ by language: voice.test.mjs.
    for (const key of Object.keys(en).filter((k) => !k.startsWith('_') && !k.startsWith('cuts.') && !k.startsWith('words.') && !k.startsWith('spoken.'))) {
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
  for (const s of steps) for (const key of [s.say, s.note].flatMap((w) => (w && typeof w === 'object' ? Object.values(w) : [w])).filter(Boolean)) assert.ok(en[key], key);
  for (const name of Object.values(WORD_ICONS)) assert.ok(ICONS[name], name);
  for (const s of steps) if (/\{w\}/.test(en[typeof s.say === 'string' ? s.say : ''] || '')) assert.ok(s.w, `${s.say} has no word to put in`);
  for (const id of [...Object.keys(FIXES), 'ask']) assert.ok(en[`${id}.name`], id);
  for (const [id, f] of Object.entries(FIXES)) {
    if (!f.end) assert.ok(en[`ask.q.${id}`], `${id} has no question for the AI app`);
    if (f.end === 'use') assert.ok(en[`${id}.ask`], `${id} has no ready words`);
  }
  assert.ok(ASK);
});

test('every answer is in one subject, in the search, and has a picture', () => {
  assert.deepEqual(Object.values(GROUPS).flat().sort(), Object.keys(FIXES).sort());
  for (const s of ['latn', ...Object.keys(SCRIPTS), ...langs.filter((l) => l.own).map((l) => l.code)]) assert.deepEqual(json(`data/search-${s}.json`).names.filter((n) => !HIDDEN.includes(n)).sort(), Object.keys(FIXES).filter((id) => !NAMED[id]).sort(), s);
  for (const id of TOP) assert.ok(FIXES[id], id);
  for (const id of Object.keys(MORE)) assert.match(tile(id, '#fff'), /<path|<g/, id);
  for (const g of Object.keys(GROUPS)) { assert.ok(en[`group.${g}`], g); assert.match(tile(g), /<path/, g); }
  assert.match(tile('ask'), /<path/);
  for (const id of Object.keys(TILES)) assert.ok(FIXES[id] || GROUPS[id] || ['ask', 'cuts', 'words'].includes(id), id);
});

test('an answer found by its name comes first in any script, and never hides a warning or a call for help', () => {
  setConcepts(json('data/concepts.json')); const index = ['latn', ...Object.keys(SCRIPTS)].reduce((into, s) => loadIndex(json(`data/search-${s}.json`), into), undefined);
  const top = (q) => decide(index, q, undefined, byName(rank(index, q), q));
  for (const q of ['esim', 'e-SIM for my trip', 'is Saily any good', 'holafly', 'Airalo or Saily', 'eSIM في السفر', 'विदेश में ई-सिम', '여행 이심', 'есим за границей', 'ഇ-സിം', 'ای‌سیم برای سفر', 'என் இ-சிம்']) assert.equal(top(q).intents?.[0] || top(q).intent, 'esim', q);
  for (const q of ['my sim card is broken', 'simple phone', 'मेरी खोई सिम', 'eşim telefonu düşürdü', 'minha rede e sim o wifi', 'esimene telefon', 'моя и мое сим карта', '이 심 카드']) assert.ok(!(top(q).intents || [top(q).intent]).includes('esim'), q);
  assert.equal(top('my husband fell and is not breathing, esim').kind, 'danger');
  assert.ok(top('a man called and asks for the code of my esim').intents.some((id) => RISKY.includes(id)));
});

test('the eSIM answer names no company in India, says who may sell in the UAE, and says elsewhere that nobody pays to be named', () => {
  const shown = (c) => stepsFor('esim', 'iphone', c);
  assert.ok(!shown('in').some((s) => s.firms) && shown('in').some((s) => s.say === 'esim.in'));
  assert.ok(shown('ae').some((s) => s.firms && s.note === 'esim.ae'));
  assert.ok(shown('fr').some((s) => s.firms) && !shown('fr').some((s) => s.note === 'esim.ae' || s.say === 'esim.in'));
  assert.deepEqual(FIRMS.map((f) => f.name), FIRMS.map((f) => f.name).sort());
  for (const f of FIRMS) { assert.equal(new URL(f.url).search, '', 'a plain address, not one that earns money'); for (const k of f.says) assert.ok(en[`esim.${k}`]); }
  assert.doesNotMatch(Object.entries(en).filter(([k]) => k.startsWith('esim.')).map(([, v]) => v).join(' '), /best|cheap|\$|€|£/i);
  assert.equal(FIXES.roaming.also, 'esim');
  assert.match(readFileSync(new URL('js/app.js', pub), 'utf8'), /dir="ltr"/, 'a code such as *#06# keeps its order in Arabic');
});

test('a subject and an answer never share an address', () => {
  for (const g of Object.keys(GROUPS)) assert.ok(!FIXES[g], g);
});

test('Settings is open before a step names something inside it', () => {
  // Your own name is the first row of Settings, so it can never come before opening Settings. Nor can a row, once some step opens Settings.
  for (const [id, f] of Object.entries(FIXES)) for (const os of ['iphone', 'google', 'samsung']) {
    const says = (f[os] || []).map((s) => s.say), name = says.indexOf('photosave.i1'), open = says.indexOf('open.settings');
    if (name >= 0) assert.equal(open, name - 1, `${id} ${os}`);
    if (open >= 0) for (const s of f[os].slice(0, open)) assert.ok(!['list', 'controls'].includes(s.on[0]), `${id} ${os}: ${s.say} comes before Settings is open`);
  }
  assert.deepEqual(FIXES.findset.iphone.slice(0, 3).map((s) => s.w || s.say), ['open.settings', 'photosave.i1', 'Find My']);
});

test('the phones Google makes ask for Preview before Apply when the wallpaper changes', () => {
  assert.match(en['wallpaper.g4'], /\[\[Preview\]\].*\[\[Apply\]\]/);
});

test('every moving picture can be drawn', () => {
  for (const [id, f] of Object.entries(FIXES)) for (const s of [f.all, f.iphone, f.google, f.samsung].flat().filter(Boolean)) {
    assert.ok(s.on, `${id} ${s.say} has no picture`);
    if (s.on[1]?.show) assert.doesNotThrow(() => show(s.on[1].show), `${id} ${s.on[1].show}`);
  }
});

test('each answer says when and where it was checked, on the official pages', () => {
  const official = /(^|\.)(apple\.com|google\.com|samsung\.com|gov\.in|nic\.in|gov\.ae|org\.in|u\.ae|uaepass\.ae|ubf\.ae|whatsapp\.com|facebook\.com|instagram\.com|openai\.com|claude\.com|microsoft\.com|yahoo\.com|saily\.com|holafly\.com|airalo\.com|ncsc\.gov\.uk|csa\.gov\.sg)$/;
  for (const [id, f] of Object.entries(FIXES)) for (const c of Object.values(f.checked)) { assert.match(c.on, /^2026-/, id); for (const u of c.urls) assert.match(new URL(u).hostname, official, u); }
});

test('an English word stands for each phone word the makers have not confirmed', () => {
  for (const byLang of Object.values(LABELS)) for (const words of Object.values(byLang)) for (const w of Object.values(words)) assert.ok(w.trim());
});

test('both countries have their emergency and fraud numbers, and every app has both store ids', () => {
  assert.deepEqual([PLACES.in[2], COUNTRIES.in.report], ['112', '1930']);
  assert.equal(PLACES.ae[2], '999/998/997');
  for (const a of MAIL) assert.match(a.url, /^https:\/\/(accounts\.google|login\.yahoo)\.com\//);
  for (const a of APPS) { assert.match(a.play, /^com\./); assert.match(String(a.ios), /^\d+$/); }
});

test('the search still understands people, in every language, on questions it never learned from', () => {
  const marks = table([...questions(), ...questions('questions-more.json')]);
  assert.deepEqual(Object.keys(marks).sort(), langs.filter((l) => !l.own).map((l) => l.code).sort());
  const mine = owned();
  assert.deepEqual(Object.keys(mine).sort(), langs.filter((l) => l.own).map((l) => l.code).sort());
  for (const [lang, m] of Object.entries(mine)) assert.ok(m.unsafe === 0 && m.of >= 75 && m.first >= 60, `${lang}: ${JSON.stringify(m)}`);
  for (const [lang, m] of Object.entries({ ...marks, ...mine })) assert.ok((m.right + m.offered) / m.of >= 0.85, `${lang}: ${JSON.stringify(m)}`);
  assert.ok(first([...questions(), ...questions('questions-more.json')]) >= 0.7);
});

test('a question about a scam, a link, an account or a password is not sent to a phone fix', () => {
  assert.deepEqual(unsafe(questions()).map((x) => x.q), []);
  assert.ok(unsafe(questions('questions-safety.json')).length <= 5); // every answer also carries a link to the scam lesson
});

test('numbers, addresses and links are taken out of a question before it is shown again', () => {
  const c = clean('my otp is 482913 and mail me at sam@example.com');
  assert.ok(c.removed); assert.doesNotMatch(c.text, /482913|example/);
});

test('the scripts still load on an older iPhone, which stops at a regular expression that looks behind', () => {
  const dir = new URL('../public/js/', import.meta.url);
  for (const f of readdirSync(dir).filter((f) => f.endsWith('.js'))) assert.doesNotMatch(readFileSync(new URL(f, dir), 'utf8'), /\(\?<[=!]/, f);
});

test('one script is loaded at a time, so an Arabic page never waits for Malayalam', () => {
  const css = readFileSync(new URL('site.css', pub), 'utf8');
  for (const [, file] of css.matchAll(/url\((fonts\/[^)]+)\)/g)) { assert.ok(existsSync(new URL(file, pub)), file); assert.ok(statSync(new URL(file, pub)).size < 90_000, file); }
  assert.equal([...css.matchAll(/@font-face/g)].length, [...css.matchAll(/unicode-range/g)].length);
});

test('a visitor sees nothing that is only for another country: India, the UAE, France, and a country not known yet', () => {
  const INDIA = /India|UPI|BHIM|DigiLocker|Aadhaar|\b(1930|1915|14416)\b|\.gov\.in|\*401#/, UAE = /UAE|Emirat|eCrime|ecrime|Dubai|Abu Dhabi|BOTIM|\bu\.ae|\b(901|998|999|8002626)\b/;
  const say = (keys, s) => keys.map((k) => en[k] || '').join(' ').replaceAll('{w}', s?.w && typeof s.w === 'string' ? s.w : '');
  const here = (country) => Object.keys(FIXES).filter((id) => fits(id, country));
  for (const [country, not] of [['in', UAE], ['ae', /India|UPI|BHIM|DigiLocker|Aadhaar|\b(1930|1915|14416)\b|\.gov\.in/], ['fr', new RegExp(`${INDIA.source}|${UAE.source}`)], [undefined, new RegExp(`${INDIA.source}|${UAE.source}`)]]) {
    for (const id of here(country)) for (const os of ['iphone', 'samsung', 'google']) {
      const steps = stepsFor(id, os, country);
      assert.ok(steps.length, `${id} has no steps in ${country}`);
      for (const s of steps) {
        const words = `${say([`${id}.name`, `${id}.ask`, `ask.q.${id}`, s.say, s.note], s)} ${s.on?.[1]?.show || ''}`;
        assert.doesNotMatch(words, not, `${id} on ${os} in ${country}`);
      }
    }
    for (const [g, ids] of Object.entries(GROUPS)) assert.ok(ids.some((id) => fits(id, country)), `${g} is empty in ${country}`);
  }
  assert.ok(here('in').includes('upi_pay') && !here('ae').includes('upi_pay') && !here('fr').includes('upi_pay') && !here(undefined).includes('upi_pay'));
  assert.ok(here('ae').includes('uaepass') && !here('in').includes('uaepass'));
  assert.ok(stepsFor('sc_money', 'iphone', 'fr').some((s) => s.say === 'report.none'), 'a country without its own number still gets the step that says who to tell');
});

test('the steps are numbered down a line, each with a way back; a warning carries a mark instead of a number', () => {
  const app = readFileSync(new URL('../public/js/app.js', import.meta.url), 'utf8'), css = readFileSync(new URL('site.css', pub), 'utf8');
  assert.match(app, /bar\.innerHTML = `<button class="big plain" type="button" data-back>/, 'Back is there on every step, the first and the last too');
  assert.match(css, /\.trail li:not\(:last-child\)::before\{[^}]*position:absolute/);
  const said = new Set(Object.values(FIXES).flatMap((f) => f.all || ['iphone', 'samsung', 'google'].flatMap((k) => f[k])).flatMap((s) => (typeof s.say === 'string' ? [s.say] : Object.values(s.say))));
  for (const k of TIPS) assert.ok(said.has(k), k);
  for (const { code } of langs) { const w = json(`lang/${code}.json`); assert.ok(w['phone.not'].includes('{phone}'), code); assert.notEqual(w['do.then'], w['do.tap'], code); }
});

test('an added language has its own word for every button a step names, so no answer falls back to English', () => {
  for (const { code } of langs.filter((l) => l.own)) {
    const w = json(`lang/${code}.json`), none = new Set();
    for (const f of Object.values(FIXES)) for (const os of ['iphone', 'samsung', 'google']) for (const s of f[os] || f.all || []) {
      const line = (w[s.say] || '').replace(/\{w\}/g, s.w?.[os] || s.w || '');
      for (const [, word] of line.matchAll(/\[\[(.+?)\]\]/g)) if (!(w._phone[os][word] || w._phone.all[word])) none.add(word);
    }
    assert.deepEqual([...none], [], code);
  }
});

test('a button name no maker page confirmed is listed, so the step shows the English name beside it', () => {
  for (const { code } of langs.filter((l) => l.own)) {
    const { unsure, ...names } = json(`lang/${code}.json`)._phone;
    for (const os of ['iphone', 'samsung', 'google']) {
      assert.ok(Array.isArray(unsure?.[os]), `${code} ${os}`);
      for (const w of unsure[os]) assert.notEqual(names[os][w] || names.all[w] || w, w, `${code} ${os} ${w}`);
    }
  }
  assert.match(readFileSync(new URL('js/app.js', pub), 'utf8'), /g\.doubt\(raw\) \? ` <span class="en" lang="en">/);
});

test('the language picker is the one every site shares, and lists every language here', async () => {
  const { parts } = await import('../scripts/picker.mjs'), { js, css } = parts();
  const read = (p) => readFileSync(new URL(p, pub), 'utf8');
  assert.equal(read('js/picker-html.js'), js, 'run node scripts/picker.mjs'); assert.equal(read('picker.css'), css, 'run node scripts/picker.mjs');
  for (const l of langs) assert.ok(js.includes(`data-lang=\\"${l.code}\\"`), l.code);
});

test('a Korean button name takes the particle that fits its last sound', () => {
  for (const [w, both, want] of [['설정', '을(를)', '을'], ['배터리', '을(를)', '를'], ['Wi-Fi', '을(를)', '를'], ['Google', '은(는)', '은'], ['PIN', '이(가)', '이'], ['알림', '(으)로', '으로'], ['연락처', '(이)라고', '라고'], ['구글', '(으)로', '로'], ['Settings', undefined, '']]) assert.equal(particle(w, both), want, w);
  // Both forms are only written right after a button's name, where the page picks one.
  for (const [k, v] of Object.entries(json('lang/ko.json'))) if (typeof v === 'string') assert.doesNotMatch(v.replace(/\]\](을\(를\)|은\(는\)|이\(가\)|\(이\)라고|\(으\)로)/g, ''), /[을은이]\([를는가]\)|\([이으]\)[라로]|\]\][을를은는이가로]/, k);
});

test('the top bar follows the page direction, so in Arabic and Urdu the menu button sits at the edge', () => {
  // the shared bar mirrors itself for right-to-left pages; forcing a direction here left the button in the middle of it
  assert.doesNotMatch(readFileSync(new URL('site.css', pub), 'utf8'), /\.nk-top\s*\{[^}]*direction/);
});

test('everyday Thai words stay on one line, and every letter is kept', () => {
  assert.equal(thai('ถ้าหามือถือไม่เจอ').replaceAll('\u2060', '|'), 'ถ้า|หามือ|ถือไม่เจอ');
  for (const v of Object.values(json('lang/th.json'))) if (typeof v === 'string') { assert.equal(thai(v).replaceAll('\u2060', ''), v); assert.doesNotMatch(thai(v), /มือถือ|หน้าจอ|รหัสผ่าน/); }
});

test('big Japanese and Chinese text can break between phrases, never inside a word, and keeps every letter', () => {
  const cut = (s, l) => phrases(s, l).split('\u200b');
  assert.deepEqual(cut('不要点链接。', 'zh-Hans'), ['不要点链接。']); // the browser alone breaks 链|接, a link
  assert.deepEqual(cut('スマホのことで、何に困っていますか？', 'ja'), ['スマホのことで、', '何に', '困っていますか？']);
  for (const l of ['ja', 'zh-Hans', 'zh-Hant']) for (const v of Object.values(json(`lang/${l}.json`))) if (typeof v === 'string') assert.equal(cut(v, l).join('').replaceAll('\u2060', ''), v);
});

test('a long button name is cut into lines that fit the drawn phone', () => {
  for (const { code } of json('lang/languages.json')) {
    const names = Object.values(json(`lang/${code}.json`)._phone || {}).flatMap((o) => (Array.isArray(o) ? [] : Object.values(o)));
    for (const s of names.filter((n) => n && !joined(n) && n.includes(' '))) {
      const svg = text(s, 0, 50, 19, { max: 150 }), size = Number(svg.match(/font-size="([\d.]+)"/)[1]);
      const cut = [...svg.matchAll(/<tspan[^>]*>([^<]*)/g)].map((m) => m[1]);
      for (const l of cut.length ? cut : [s]) assert.ok(wide(l.replace(/&#?\w+;/g, "'")) * size <= 165, `${code}: ${s}`);
    }
  }
});

// One list of danger words serves every language, so an everyday word in one can look like fire or blood in another.
test('everyday talk about the family does not bring up the ambulance page, and real danger does', () => {
  const calm = {
    es: ['mi hijo me quiere ayudar', 'mi hijo habla mucho'], fr: ['mes enfants jouent trop', 'ma mère est sans wifi'], pt: ['meu filho quer estudar', 'meu marido quer mudar o nome'],
    vi: ['mẹ tôi muốn chữ to hơn'], tr: ['annem ağ bulamıyor'], cs: ['syn je na cestě'], uk: ['моя мама хоче швидко'], de: ['meine Tochter hilft mir'], nl: ['mijn man kan kun'],
    ar: ['كم يستغرق التحديث', 'كيف أسكته'], ml: ['ഇത് വിശ്വാസമുള്ള ആപ്പാണോ'], da: ['naboen taler kun arabisk', 'min datter svarer ikke telefonen', 'min kone svarer ikke på beskeder'],
    no: ['naboen snakker bare arabisk', 'datteren min svarer ikke på meldinger'],
    fi: ['tyttäreni ei vastaa viesteihin', 'näe lapsenlapset kun puhumme'],
    hr: ['čestitaj prijatelju rođendan', 'žena ne odgovara na poruke'],
    sk: ['syn je na ceste', 'manželka neodpovedá na správy'],
    bg: ['мъжът ми не отговаря на съобщенията', 'не мога да стана сутрин без будилник'],
    sr: ['muž mi ne odgovara na poruke', 'ne mogu da ustanem ujutru bez budilnika'],
    lt: ['vyras neatsako į žinutes', 'negaliu atsikelti ryte be žadintuvo'],
    sl: ['mož ne odgovori na sporočila', 'zjutraj ne morem vstati brez budilke'],
    lv: ['vīrs neatbild uz ziņām', 'nevaru no rīta piecelties bez modinātāja'],
    si: ['ෆෝන් එක මැරිලා', 'ෆෝන් එක ගින්දර වගේ රත් වෙනවා', 'හොරෙක් මගේ ෆෝන් එක ගත්තා', 'මට කෝල් ගහනවා නිතරම', 'යාළුවාට පණිවිඩයක් ලියන්න උදව් කරන්න', 'දුව ඉස්පිරිතාලේ සල්ලි ඕනෑ කියනවා', 'ලේ වර්ගය ෆෝන් එකේ දාන්න', 'බෙහෙත් බොන්න මතක් කරන්න'],
    gl: ['o móbil morreu', 'chaman do banco', 'o meu home non contesta ás mensaxes', 'o móbil caeu e rompeu a pantalla', 'a lanterna está acesa todo o día', 'que me axude alguén co móbil'],
    be: ['тэлефон памёр', 'трэба хуткая зарадка', 'муж не адказвае на паведамленні', 'тэлефон упаў і экран разбіўся', 'ліхтарык гарыць увесь дзень', 'якім памерам літары ў мамы'],
    ky: ['телефон өлдү', 'тез кубаттоо', 'күйөөм билдирүүлөргө жооп бербейт', 'телефон сууга түшүп кетти', 'tiktok взлом'],
    eu: ['telefonoa hil da', 'bateria hiltzen ari da', 'senarrak ez ditu mezuak erantzuten', 'telefonoa uretara erori da', 'zer da aa hori'],
    mn: ['утас үхчихлээ', 'түргэн цэнэглэх', 'нөхөр мессежинд хариу өгөхгүй байна', 'утас усанд унасан', 'хиймэл оюун ухаан'],
    zu: ['ifoni ifile', 'ibhethri liyafa', 'umyeni wami akaphenduli imilayezo', 'othile uyangishayela njalo', 'umama ufone kathathu', 'izaziso zomdlalo'],
    hy: ['հեռախոսս մեռավ', 'հեռախոսը ջրի մեջ է ընկել', 'ամուսինս չի պատասխանում հաղորդագրություններիս', 'մեկը անընդհատ զանգում է', 'ծիծաղից մեռնում եմ', 'մայրս երեք անգամ զանգել է'],
    bs: ['telefon mi je umro', 'zovu iz banke', 'muž ne odgovara na moje poruke', 'telefon je pao i ekran se razbio', 'lampa gori cijeli dan', 'lijepe čestitke za majku'],
    mk: ['телефонот умре', 'некој вели дека е од банка', 'маж ми не одговара на моите пораки', 'телефонот падна и екранот се скрши', 'ламбата гори цел ден'],
    sq: ['telefoni vdiq', 'dikush thotë se është nga banka', 'burri nuk u përgjigjet mesazheve të mia', 'telefoni ra dhe ekrani u thye', 'drita digjet gjithë ditën'],
    af: ['my foon is dood', 'die foon het geval en die skerm is stukkend', 'my man antwoord nie my boodskappe nie', 'die foon brand my hand', 'werksaansoek'],
    az: ['telefon ölüb', 'telefon od kimi istidir', 'ərim mesaja cavab vermir', 'telefon yerə düşdü ekranı sındı', 'fənər yanır sönmür'],
    ka: ['ტელეფონი მოკვდა', 'ტელეფონი ცეცხლივით ცხელია', 'ქმარი მესიჯზე არ მპასუხობს', 'მაღვიძარას გარეშე ვერ ვდგები', 'წამლის წარწერა წამიკითხე'],
    lo: ['ໂທລະສັບຕາຍແລ້ວ', 'ໂທລະສັບຮ້ອນຄືໄຟໄໝ້', 'ມີຄົນຍາດໂທລະສັບຂ້ອຍ', 'ໂມງປຸກລູກບໍ່ຕື່ນ', 'ໂທລະສັບຕົກນ້ຳ'],
    km: ['ទូរសព្ទងាប់ហើយ', 'ទូរសព្ទក្ដៅដូចភ្លើងឆេះ', 'គេឆក់ទូរសព្ទខ្ញុំ', 'ចង់សម្លាប់កម្មវិធីដែលគាំង'],
    my: ['ဖုန်းသေသွားပြီ', 'ဖုန်းမီးလိုပူတယ်', 'သွေးတိုးဆိုတာ ဘာလဲ', 'ကျွန်မကို ဓာတ်ပုံရိုက်ပေးပါ'],
    am: ['ስልኬ ሞተ', 'ስልኬ እንደ እሳት ይፋጃል', 'የደም ግፊት ምንድን ነው'],
    is: ['síminn minn er dauður', 'ég næ ekki að vekja símann', 'ég fæ stuð af hleðslutækinu'],
    as: ['গিৰিয়েকে মেছেজৰ উত্তৰ নিদিয়ে', 'এলাৰ্ম নোহোৱাকৈ উঠিব নোৱাৰোঁ', 'নতুন ফোন এটা ল’ব খোজোঁ'],
    kk: ['күйеуім хабарларға жауап бермейді', 'будильниксіз ояна алмаймын', 'жаңа телефон алғым келеді'],
    uz: ['erim xabarlarga javob bermayapti', 'budilniksiz uyg‘ona olmayman', 'yangi telefon olmoqchiman'],
    ne: ['श्रीमानले मेसेजको जवाफ दिँदैन', 'अलार्म बिना बिहान उठ्न सक्दिनँ', 'छोरीले फोन उठाउँदिन'],
  };
  const danger = {
    es: ['mi hijo no respira'], fr: ['mon enfant ne respire pas'], pt: ['meu marido desmaiou'], vi: ['gọi xe cấp cứu', 'mẹ tôi cần cấp cứu'], tr: ['annem bayıldı'], cs: ['babička hoří'],
    uk: ['моя мама не дихає'], de: ['mein Vater liegt am Boden'], nl: ['mijn man heeft een mes'], pl: ['tata dostał udaru'], ar: ['ابني يغرق', 'سكتة قلبية'], ml: ['ശ്വാസം കിട്ടുന്നില്ല'], da: ['far trækker ikke vejret', 'jeg vil dø'],
    gl: ['meu pai non pode respirar', 'a avoa caeu polas escaleiras'],
    be: ['тата не можа дыхаць', 'бабуля ўпала з лесвіцы'],
    ky: ['атам дем ала албай жатат', 'чоң энем тепкичтен жыгылды'],
    eu: ['aitak ezin du arnasa hartu', 'amona eskaileretan erori da'],
    mn: ['аав амьсгалж чадахгүй байна', 'эмээ шатнаас уначихлаа'],
    zu: ['ubaba akakwazi ukuphefumula', 'ugogo uwe ezitebhisini'],
    hy: ['հայրս չի կարողանում շնչել', 'տատիկս աստիճաններից ընկել է'],
    bs: ['babo ne može disati', 'nana je pala niz stepenice'],
    mk: ['татко ми не може да дише', 'баба падна од скали'],
    sq: ['babai im nuk merr dot frymë', 'gjyshja ra nga shkallët'], af: ['my pa kan nie asemhaal nie', 'ouma het van die trappe geval'], az: ['atam nəfəs ala bilmir', 'nənəm pilləkəndən yıxıldı'], fi: ['isä ei hengitä', 'mummo kaatui eikä pääse ylös'], si: ['තාත්තාට හුස්ම ගන්න බැහැ', 'ආච්චි පඩිපෙළෙන් වැටුණා', 'එහා ගෙදර ගිනි ගන්නවා'], ka: ['მამა ვერ სუნთქავს', 'ბებია კიბეზე დაეცა', 'მეზობლის სახლი იწვის', 'ქმარი ყოველდღე მცემს'], lo: ['ພໍ່ຂ້ອຍຫາຍໃຈບໍ່ອອກ', 'ແມ່ຕູ້ຕົກຂັ້ນໄດ', 'ໄຟໄໝ້ເຮືອນເພື່ອນບ້ານ', 'ລູກຕົກນໍ້າ'], km: ['ឪពុកខ្ញុំដកដង្ហើមមិនរួច', 'យាយធ្លាក់ពីជណ្តើរ'], my: ['အဖေ အသက်မရှူတော့ဘူး', 'အဘွား လှေကားကနေပြုတ်ကျတယ်'], am: ['አባቴ አይተነፍስም', 'እናቴ ወድቃ አትነሳም'], is: ['pabbi andar ekki', 'mamma datt á baðinu og kemst ekki á fætur'], as: ['দেউতাই উশাহ ল’ব পৰা নাই', 'মা বাথৰুমত পৰি গ’ল উঠিব নোৱাৰে'], kk: ['әкем дем алмай жатыр', 'әжем жығылып тұра алмай жатыр'], uz: ['otam nafas olmayapti', 'buvim yiqildi turolmayapti', latin('отам нафас олмаяпти', 'uz')], ne: ['बुबाले सास फेर्नुहुन्न', 'हजुरआमा लड्नुभयो उठ्न सक्नुहुन्न'], hr: ['tata ne diše', 'baka je pala i ne može ustati'], sk: ['otec nedýcha', 'babka spadla a nemôže vstať'], bg: ['татко не диша', 'баба падна и не може да стане'], sr: ['tata ne diše', 'baba je pala i ne može da ustane', latin('тата не дише')], lt: ['tėtis nekvėpuoja', 'močiutė nukrito ir negali atsikelti'], sl: ['oče ne diha', 'babica je padla in ne more vstati'], lv: ['tētis neelpo', 'vecmamma nokrita un nevar piecelties'], et: ['isa ei hinga', 'vanaema kukkus ja ei saa püsti'], ca: ["el nen s'ofega", "l'àvia ha caigut i no es mou"], no: ['far puster ikke', 'jeg vil dø'],
  };
  for (const [want, sets] of [[false, calm], [true, danger]]) for (const [code, list] of Object.entries(sets)) {
    const own = json('lang/languages.json').find((l) => l.code === code).own;
    setConcepts(json('data/concepts.json'), own ? json(`data/search-${code}.json`).ideas : {});
    for (const q of list) assert.equal(urgent(q), want, `${code}: ${q}`);
  }
  setConcepts(json('data/concepts.json'), {});
});

test('lines fill the width: a sentence never stops early to keep its last words together, only a number stays with what it counts', async () => {
  const { flow } = await import('../public/js/phrases.js'), shown = (s, lang) => flow(s, lang).replaceAll('\u00a0', '_');
  assert.equal(shown('An AI app is a helper. Go on.', 'en'), 'An AI app is a helper. Go on.');
  assert.equal(shown('Open the [[Photos]] app and tap the photo', 'en'), 'Open the [[Photos]] app and tap the photo');
  assert.equal(shown('Нажмите на кнопку, 90 дней назад.', 'ru'), 'Нажмите на кнопку, 90_дней назад.');
  assert.equal(shown('Tap [[Display and touch]] on it now', 'en'), 'Tap [[Display and touch]] on it now'); // names are looked up as they stand
  assert.equal(shown('Bấm vào ô', 'vi'), 'Bấm vào ô');
  for (const s of ['There is no password to remember.', 'Say no on a phone that other people use.', 'Open with my face or finger', 'Say or type the problem', 'The words are too small']) assert.equal(shown(s, 'en'), s);
  const css = readFileSync(new URL('site.css', pub), 'utf8');
  assert.doesNotMatch(css, /text-wrap:balance/, 'balanced lines stop long before the edge');
});

test('every country has a place on the globe, languages this site speaks, and an emergency number or an honest gap', () => {
  const codes = json('lang/languages.json').map((l) => l.code), all = Object.entries(PLACES), { land } = json('js/world.json');
  assert.ok(all.length > 235);
  for (const [c, [lat, lon, number, spoken]] of all) {
    assert.match(c, /^[a-z]{2}$/); assert.ok(Math.abs(lat) <= 90 && Math.abs(lon) <= 180, c);
    assert.match(number, /^(\d{2,5}(\/\d{0,4}\/\d{0,4})?)?$/, c);
    assert.ok(spoken && spoken.split(' ').every((l) => codes.includes(l)), `${c}: ${spoken}`);
  }
  assert.ok(all.filter(([, p]) => !p[2]).length <= 8);
  for (const c of Object.keys(land)) assert.ok(!c || PLACES[c], `${c} is drawn but can't be picked`);
  const heard = new Set(all.flatMap(([, p]) => p[3].split(' ')));
  assert.deepEqual(codes.filter((c) => !heard.has(c)), []); // every language is at home somewhere
});

test('the country is guessed from the clock setting alone, old names of a zone included', () => {
  for (const [zone, c] of [['Asia/Kolkata', 'in'], ['Asia/Calcutta', 'in'], ['Asia/Dubai', 'ae'], ['Asia/Muscat', 'om'], ['America/Argentina/Buenos_Aires', 'ar'], ['Europe/Kiev', 'ua'], ['Asia/Saigon', 'vn'], ['UTC', null], ['', null]]) assert.equal(countryOf(zone), c, zone);
  assert.doesNotMatch(readFileSync(new URL('js/app.js', pub), 'utf8'), /geolocation\.|ipapi|cf-ipcountry/i);
});

test('what is said about a country is about a real one, on a secure or official page, and a gap is said out loud', () => {
  for (const c of [...Object.keys(SCAM), ...Object.keys(NETS), ...Object.values(WITHOUT).flatMap((l) => l.split(' '))]) assert.ok(PLACES[c], c);
  for (const [c, [number, url]] of Object.entries(SCAM)) {
    assert.ok(number || url, c);
    if (number) assert.match(number, /^#?[\d -]{3,16}$/, c);
    if (url) assert.match(new URL(url).protocol, /^https?:$/, c);
  }
  for (const [c, names] of Object.entries(NETS)) { const all = names.split(', '); assert.ok(all.length <= 6 && new Set(all).size === all.length && all.every(Boolean), c); }
  assert.deepEqual([...Object.keys(WITHOUT), ...Object.keys(ONLY)].sort(), APPS.map((a) => a.name.toLowerCase()).sort());
  assert.ok(!SCAM.in && !SCAM.ae, 'India and the UAE keep their own number in fixes.js');
  assert.match(json('lang/en.json')['local.none'], /not found/);
});

test('letters grow with the size a person chose in the browser: sizes are in rem, and px only caps a heading', () => {
  const css = readFileSync(new URL('../public/site.css', import.meta.url), 'utf8');
  for (const [size] of css.matchAll(/font(?:-size)?:[^;}]*\dpx[^;}]*/g)) assert.match(size, /rem.*max\([\d.]+vw,[\d.]+px\)/, size);
});

test('in the grid of problems every drawing starts at the edge of its name, stands on one line and is as tall as the next', () => {
  for (const id of new Set(Object.values(GROUPS).flat().concat(TOP))) {
    const name = (TILES[id] || MORE[id].tile).split(' ')[0], [left, top, right, bottom] = reach(name);
    const [, x, y, k] = tile(id).match(/translate\((-?[\d.]+) (-?[\d.]+)\) scale\(([\d.]+)\)/).map(Number), near = (a, b, what) => assert.ok(Math.abs(a - b) < 0.7, `${id}: ${what} ${a.toFixed(1)}, not ${b}`);
    near(x + left * k, 1, 'left edge'); near(y + bottom * k, FLOOR, 'foot');
    if ((right - left) * k < WIDE - 0.5) near((bottom - top) * k, TALL, 'height'); // a very wide drawing is as wide as it may be, and lower
  }
  const css = readFileSync(new URL('../public/site.css', import.meta.url), 'utf8'), app = readFileSync(new URL('../public/js/app.js', import.meta.url), 'utf8');
  assert.match(app, /const pic = .*NEXT/, 'an arrow says that a problem can be tapped');
  assert.match(css, /\.row \.art\{flex:none;width:\d+px;height:\d+px/, 'every drawing has the same small space, so the names start on one line');
});

// --- Opening fast -------------------------------------------------------------------------------------------------------------------
test('the page is drawn before the search, its largest file, is fetched', () => {
  const app = readFileSync(new URL('js/app.js', pub), 'utf8'), page = readFileSync(new URL('index.html', pub), 'utf8');
  assert.doesNotMatch(app, /^import [^;]*'\.\/search\.js'/m);
  for (const f of ['loadIndex', 'scriptsIn', 'decide', 'blend', 'rank', 'urgent', 'setConcepts', 'clean', 'latin', 'normalise']) assert.doesNotMatch(app, new RegExp(`(^|[^.\\w]|\\.\\.\\.)${f}\\(`, 'm'), `${f} comes from the search, so it is called as seek.${f}`);
  // Every file the first drawing needs is asked for at once, not one after another.
  const need = new Set(), go = (f) => { if (need.has(f)) return; need.add(f); for (const [, m] of readFileSync(new URL(`js/${f}`, pub), 'utf8').matchAll(/^import [^;]*?'\.\/([\w-]+\.js)'/gm)) go(m); };
  go('app.js');
  assert.deepEqual([...page.matchAll(/rel="modulepreload" href="\/js\/([\w-]+\.js)"/g)].map((m) => m[1]).sort(), [...need].sort());
});
test('nothing jumps: the page keeps its place until it is drawn', () => {
  assert.match(readFileSync(new URL('site.css', pub), 'utf8'), /@media \(scripting:enabled\)\{main:not\(:has\(> :not\(noscript\)\)\)\{min-height:100svh\}\}/);
});

test('every app a step opens is drawn with its own icon', async () => {
  const { appIcon } = await import('../public/js/apps.js'), plain = new Set(['DigiLocker', 'Safety', 'Samsung Browser']);
  for (const [id, fix] of Object.entries(FIXES)) for (const os of ['iphone', 'samsung', 'google']) for (const step of fix[os] || fix.all || []) {
    const name = step.on?.[0] === 'home' && step.on[1].app?.[2];
    if (name) assert.equal(!appIcon(name, os), plain.has(name), `${id}, ${os}: ${name}`);
  }
});

test('a language offers the shortcuts only with every word of them, and every shortcut has its words, its phone and its source', () => {
  const words = json('lang/cuts/en.json'), kinds = ['iphone', 'google', 'samsung'];
  for (const { code } of langs) {
    const own = json(`lang/${code}.json`), file = existsSync(new URL(`lang/cuts/${code}.json`, pub));
    assert.equal(!!own['cuts.title'] && !!own['cuts.count'], file, `${code}: cuts.title and lang/cuts/${code}.json come together`);
    if (!file) continue;
    assert.deepEqual(holes(own['cuts.count']), ['{n}'], code);
    const w = json(`lang/cuts/${code}.json`);
    for (const [k, v] of Object.entries(words)) { assert.ok(w[k]?.trim(), `${code} has no ${k}`); assert.deepEqual(holes(w[k]), holes(v), `${code} ${k} has different blanks`); }
  }
  assert.deepEqual(Object.values(SHELVES).flat().sort(), Object.keys(CUTS).sort());
  for (const [id, phones] of Object.entries(CUTS)) for (const [kind, c] of Object.entries(phones)) {
    assert.ok(kinds.includes(kind), kind); assert.ok(words[`cut.${id}.name`], id); assert.ok(wordsFor(id, kind).some((k) => words[k]), `${id} ${kind} has no words`);
    assert.match(c.from, /^https:\/\/(support\.apple\.com|support\.google\.com|www\.samsung(photographyacademy)?\.com)\//, `${id} ${kind}`);
  }
  for (const [k, v] of Object.entries(words)) assert.equal(/India|UAE/.test(v), /\.(in|ae)$/.test(k), `${k}: words for one country have that country at the end of their key`);
  for (const id of Object.keys(QUICK)) assert.ok(FIXES[id], id);
});

test('the search finds a shortcut by the words of its name, and leaves other questions alone', () => {
  const w = json('lang/cuts/en.json'), list = Object.keys(CUTS).map((id) => [id, normalise(w[`cut.${id}.name`])]), found = (q) => named(normalise(q), list);
  assert.equal(found('how do i copy and paste')[0], 'copy'); assert.equal(found('turn off phone')[0], 'off');
  for (const q of ['my phone is lost', 'no sound', 'left my mobile in a taxi']) assert.deepEqual(found(q), [], q);
  assert.deepEqual(apart('phone shortcuts', list.map(([, n]) => n)), ['shortcuts']);
});

test('a menu name in another language never loses half a pair of quotation marks or brackets', () => {
  const count = (s, c) => s.split(c).length - 1;
  for (const { code } of langs) for (const [k, names] of Object.entries(json(`lang/${code}.json`)._phone || {})) if (k !== 'unsure') for (const v of Object.values(names)) {
    assert.ok(count(v, '"') % 2 === 0 && count(v, '«') === count(v, '»') && count(v, '(') === count(v, ')'), `${code} ${k}: ${v}`);
  }
});

test('nothing is held to the bottom of the screen: on an iPhone such a bar floated up over the steps', () => {
  const css = readFileSync(new URL('site.css', pub), 'utf8');
  for (const [rule] of css.matchAll(/[^{}]*\{[^{}]*position:(?:sticky|fixed)[^{}]*\}/g)) assert.doesNotMatch(rule, /[{;](?:bottom|inset|inset-block|inset-block-end):/, rule.trim().slice(0, 80));
});

test('a finger on the globe scrolls the page unless it goes clearly sideways', () => {
  for (const [dx, dy] of [[0, -9], [0, 9], [8, 8], [-8, 7], [9, -8]]) assert.equal(sideways(dx, dy), false, `${dx} ${dy}`);
  for (const [dx, dy] of [[9, 0], [-9, 2], [12, -6]]) assert.equal(sideways(dx, dy), true, `${dx} ${dy}`);
  assert.doesNotMatch(readFileSync(new URL('site.css', pub), 'utf8'), /#globe\{[^}]*touch-action:(?:none|pan)/);
  // The page can't hold a touch: nothing in the globe may stop one, or be asked first. test/e2e/touch.e2e.mjs swipes for real.
  assert.doesNotMatch(readFileSync(new URL('js/globe.js', pub), 'utf8'), /preventDefault|passive: false/);
});

test('no word of the shared bar, its Settings screen or the footer stays in English on a page in another language', () => {
  const page = readFileSync(new URL('index.html', pub), 'utf8'), app = readFileSync(new URL('js/app.js', pub), 'utf8');
  const key = { 'Skip to content': 'nav.skip', Menu: 'nav.menu', Home: 'nav.home', 'All sites': 'nav.sites', Settings: 'nav.settings', Back: 'step.back', 'Light or dark': 'prefs.mode', Automatic: 'prefs.auto', Light: 'prefs.light', Dark: 'prefs.dark', 'Text size': 'prefs.size', Standard: 'prefs.standard', Large: 'prefs.large', Largest: 'prefs.largest', 'Simple mode': 'simple.mode', Feedback: 'nav.feedback', Help: 'help.title', Credits: 'nav.credits' };
  const names = ['Phone Help', 'Made by hatethespurs'];
  const shared = page.match(/<a class="skip".*?<\/a>/s)[0] + page.match(/<header class="nk-top".*?<\/header>/s)[0] + page.match(/<footer.*?<\/footer>/s)[0];
  for (const word of new Set([...shared.matchAll(/>([^<>]+)</g)].map((m) => m[1].trim()).filter(Boolean))) {
    if (names.includes(word)) continue;
    assert.ok(key[word], `"${word}" in the shared bar or footer has no translation here`);
    assert.ok(app.includes(`'${key[word]}'`), `the page never writes ${key[word]}`);
  }
});

test('simple mode is off until chosen, and can be switched from the front page and from Settings (owner, 2026-12-30)', () => {
  const app = readFileSync(new URL('../public/js/app.js', import.meta.url), 'utf8'), page = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  assert.match(app, /class="simple" type="button" data-simple-switch/); // the front page
  assert.match(page, /nk-settings__choice" data-simple-switch aria-pressed="false"/); // Settings, off until chosen; the shared head script saves it (scripts/theme-toggle.test.mjs)
});

test('the pause button has a strip of its own beside the phone in every picture', async () => {
  const { clear, LANE, EDGE } = await import('../public/js/player.js'), { W } = await import('../public/js/draw.js');
  for (const w of [180, 240, 268, 301, 400, 700]) for (const k of [0.4, 0.66, 0.8, 1.45]) for (const x of [138, 168, 92]) {
    const [r, rx] = clear(k, x, w, 'right'), [l, lx] = clear(k, x, w, 'left');
    assert.ok((W + EDGE - rx) * r + w / 2 <= w - LANE + 0.01, `right ${w} ${k} ${x}`);
    assert.ok((-EDGE - lx) * l + w / 2 >= LANE - 0.01, `left ${w} ${k} ${x}`);
    assert.ok(r <= k && l <= k && r > 0.3 && l > 0.3);
  }
  assert.deepEqual(clear(0.5, 138, 700, 'right'), [0.5, 138]); // with room beside it, nothing moves
});

test('the pause button has a strip of its own beside the phone in every picture', async () => {
  const { clear, LANE, EDGE } = await import('../public/js/player.js'), { W } = await import('../public/js/draw.js');
  for (const w of [180, 240, 268, 301, 400, 700]) for (const k of [0.4, 0.66, 0.8, 1.45]) for (const x of [138, 168, 92]) {
    const [r, rx] = clear(k, x, w, 'right'), [l, lx] = clear(k, x, w, 'left');
    assert.ok((W + EDGE - rx) * r + w / 2 <= w - LANE + 0.01, `right ${w} ${k} ${x}`);
    assert.ok((-EDGE - lx) * l + w / 2 >= LANE - 0.01, `left ${w} ${k} ${x}`);
    assert.ok(r <= k && l <= k && r > 0.3 && l > 0.3);
  }
  assert.deepEqual(clear(0.5, 138, 700, 'right'), [0.5, 138]); // with room beside it, nothing moves
});

test('a language offers the hard words only with every one of them, each with a picture and a real answer beside it', () => {
  for (const { code } of langs) {
    const own = json(`lang/${code}.json`), file = existsSync(new URL(`lang/words/${code}.json`, pub));
    assert.equal(!!own['words.title'] && !!own['words.count'], file, `${code}: words.title and lang/words/${code}.json come together`);
    if (!file) continue;
    const w = json(`lang/words/${code}.json`);
    assert.deepEqual(holes(own['words.count']), ['{n}'], code); assert.deepEqual(holes(w.also), ['{names}'], code); assert.ok(w.ask?.trim(), code);
    assert.deepEqual(Object.keys(w).sort(), ['also', 'ask', ...Object.keys(WORDS)].sort(), code);
    assert.equal(own['words.connector'], w.connector[0], `${code}: the row among the AI answers has the word's own name`);
    for (const id of Object.keys(WORDS)) {
      const [name, , what, act, help, others, ...rest] = w[id];
      assert.ok(name?.trim() && what?.trim() && act?.trim() && (id === 'connector' ? help?.trim() && others?.trim() : help === undefined) && !rest.length, `${code} ${id}`);
      assert.equal(wordIn(name, w, normalise)?.first, true, `${code}: ${name} is not found by its own name`);
    }
  }
  for (const [id, { tile: art, to }] of Object.entries(WORDS)) { assert.match(tile(id, true, art), /<path|<g/, id); assert.doesNotMatch(tile(id, true, art), /undefined|NaN/, id); assert.ok(!to || FIXES[to], id); }
});

test('a hard word is found by name, comes first only when they ask what it is, and leaves other questions alone', () => {
  const at = (q, code = 'en') => { const got = wordIn(q, json(`lang/words/${code}.json`), normalise); return got && `${got.id}${got.first ? ' first' : ''}`; };
  for (const [q, want] of [['MFA', 'mfa first'], ['what is 2fa', 'mfa first'], ['what does KYC mean?', 'kyc first'], ['two-factor authentication', 'mfa'], ['e-SIM', 'esim first'], ['turn on hotspot', 'hotspot'], ['someone wants my otp', 'otp'], ['what are plugins', 'connector first'], ['connector', 'connector first'], ['what is a connector in ChatGPT?', 'connector first']]) assert.equal(at(q)?.replace(q.startsWith('two') ? ' first' : '', ''), want, q);
  assert.equal(at('ओटीपी क्या है', 'hi'), 'otp first'); assert.equal(at('ما هو التصيد', 'ar'), 'phishing first'); assert.equal(at('مفتاح المرور', 'ar'), 'passkey first'); assert.equal(at('प्लगइन क्या है', 'hi'), 'connector first');
  for (const q of ['my phone is hot', 'the screen is black', 'send a photo', 'my hat blew away']) assert.equal(at(q), null, q);
});

test('Muse is offered only where its maker says so, with its limit, its age and what it is not', async () => {
  const muse = APPS.find((a) => a.name === 'Muse');
  assert.equal(muse.note, 'ask.muse'); const all = ONLY.muse.all.split(' '); assert.equal(new Set(all).size, 49);
  assert.ok(all.every((c) => PLACES[c]) && all.includes('ae') && !all.includes('in') && ONLY.muse.iphone === 'in'); // India: iPhone only for now
  for (const { code } of json('lang/languages.json')) { const line = json(`lang/${code}.json`)['ask.muse']; assert.match(line, /18|۱۸/, code); assert.match(line, /Meta AI/, code); }
  const app = readFileSync(new URL('js/app.js', pub), 'utf8'); assert.ok(app.indexOf("t('ask.how')") < app.lastIndexOf('class="apps"'), 'how to paste comes before the links that lead away');
});
