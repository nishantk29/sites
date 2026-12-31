import { FIRMS, FIXES, TIPS, GROUPS, TOP, ASK, LABELS, WORD_ICONS, COUNTRIES, APPS, MAIL, fits, stepsFor } from './fixes.js';
import { play } from './player.js';
import { WORDS, wordIn } from './words.js';
import { icon, ICONS } from './draw.js';
import { tile } from './tiles.js';
import { picker } from './picker.js';
import { PLACES, countryOf } from './countries.js';
import { SCAM, NETS, WITHOUT, ONLY } from './local.js';
import { globe } from './globe.js';
import { CUTS, QUICK, SHELVES, SWITCH, apart, cutsFor, named, wordsFor } from './shortcuts.js';
import { flow, phrases, thai, burmese, closed, khmer, lao, particle } from './phrases.js';
import { quiet, speaking } from './speak.js';

const main = document.getElementById('main'), root = document.documentElement;
const base = new URL('..', import.meta.url);
const json = (p) => fetch(new URL(p, base)).then((r) => { if (!r.ok) throw new Error(p); return r.json(); });
// Polish and Ukrainian never leave a one-letter word (z, w, i) at the end of a line, so it is tied to the next one. A name in [[ ]] is looked up as it stands.
const SHORT = { pl: /\[\[.+?\]\]|(^|[\s(„]|&nbsp;)([aiouwz]) (?=\S)/giu, uk: /\[\[.+?\]\]|(^|[\s(«]|&nbsp;)([азувіїйоя]) (?=\S)/giu };
const short = (s) => s.replace(SHORT[lang], (all, before, word) => (word ? `${before}${word}&nbsp;` : all)).replace(/PIN-(?=код)/g, 'PIN-\u2060');
// Zulu joins its little words to borrowed ones with a hyphen (i-app, I-Wi-Fi), and a line must not end on it.
const whole = (s) => s.replace(/\[\[.+?\]\]|(^|[\s(])((?:\p{L}{1,7}-)+)(?=[\p{L}\p{Nd}])/gu, (all, before, little) => (little ? before + little.replaceAll('-', '-\u2060') : all));
const ending = (s) => s.replace(/-(?=[\u0561-\u0587])/g, '-\u2060'); // Armenian joins its endings to foreign names with a hyphen: Wi-Fi-ը
// No line ends on the hyphen of a short pair: Wi-Fi, AI-app, WhatsApp-ൽ.
const HYPHEN = /\[\[.+?\]\]|(?:^|[^\p{L}\p{M}])\p{L}{1,2}-(?=\p{L})|\p{L}\p{M}*-(?=\p{L}\p{M}*(?:\p{L}\p{M}*)?(?![\p{L}\p{M}]))/gu;
const esc = (s) => { const out = flow(String(s).replace(HYPHEN, (m) => (m.startsWith('[[') ? m : `${m}\u2060`)), lang).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]); return SHORT[lang] ? short(short(out)) : lang === 'zu' ? whole(out) : lang === 'hy' ? ending(out) : out; };
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* private window: the choice lasts for this visit */ } } };
// Pictures rest on the frame that shows the tap: for reduced motion, and in simple mode until they are asked to play.
const calm = matchMedia('(prefers-reduced-motion: reduce)'), simple = () => root.hasAttribute('data-simple');
const still = { get matches() { return calm.matches || simple(); } };
const ico = (n, s = 28) => icon(n, 0, 0, s).replace('<svg ', '<svg aria-hidden="true" focusable="false" ');
const line = (d, cls = '', s = 28) => `<svg class="${cls}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const NEXT = line('<path d="M4 12h15M13 5.500l6.5 6.5-6.5 6.5"/>', 'arrow'), PREV = line('<path d="M20 12H5M11 5.500L4.5 12l6.5 6.5"/>', 'arrow');
const AGAIN = line('<path d="M19.5 12a7.5 7.5 0 1 1-2.4-5.500M19.5 3v5h-5"/>'), PAUSE = line('<path d="M8.5 6v12M15.5 6v12"/>'), CROSS = line('<path d="M6 6l12 12M18 6L6 18"/>', '', 24);
const GLOBE = line('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3.5 3 3.5 15 0 18M12 3c-3.5 3-3.5 15 0 18"/>', '', 24).replace('stroke-width="3"', 'stroke-width="2.2"');
const FIND = line('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.500 15.500L21 21"/>');
const YES = line('<path d="M4.5 12.500l5 5L19.5 7"/>');

let known = false; // whether the phone is known, or only assumed
let langs = [], said = () => {}, words = {}, english = {}, lang, country, kind, index = null, film = null, asked = null, tried = null, ready = null, world = null;
const L = () => langs.find((l) => l.code === lang);
const t = (key, vars = {}) => (words[key] ?? english[key] ?? key).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');

// --- The phone in the picture ---------------------------------------------------------------------------------------------
// It speaks the visitor's language only when the maker's own pages gave us every word on its screens; else English.
// A step's own words. Many steps share a sentence ("Tap …") and bring the word (w) with them.
const told1 = (s, then) => t(then ? 'do.then' : s.say, { w: s.w?.[kind] || s.w });
const wordsOn = (fix) => [...new Set(['Settings', ...(FIXES[fix]?.[kind] ? stepsFor(fix, kind, country) : []).flatMap((s) => [...told1(s).matchAll(/\[\[(.+?)\]\]/g)].map((m) => m[1]))])];
const BURMESE = /[\u1000-\u109f]/, kept = (s) => (BURMESE.test(s) ? burmese(s) : s);
// In these languages many phones are kept in English, so the English name always stands beside the local one.
const BOTH = ['hi', 'ar', 'bn', 'gu', 'ml', 'ta', 'ur', 'fil', 'kn', 'te', 'mr', 'pa', 'or', 'as', 'ne', 'si'];
function glass(fix) {
  const own = words._phone ? { ...words._phone.all, ...words._phone[kind] } : LABELS[kind]?.[lang], ok = own && wordsOn(fix).every((w) => own[w]);
  return { os: kind, rtl: !!ok && L().dir === 'rtl', uiRtl: L().dir === 'rtl', say: (w) => (w === '{lang}' ? L().name : (ok && own[w]) || w), sample: kept(t('end.good')), doubt: (w) => ok && own[w] !== w && (BOTH.includes(lang) || !!words._phone?.unsure?.[kind]?.includes(w)), prompt: words[`${fix}.ask`] || english[`${fix}.ask`] || '', big: ['ml', 'ta'].includes(lang) ? 26 : 32 };
}
// Where a line may break in languages without spaces, and no number split in two.
const tie = (html) => (/[\u3040-\u9fff]/.test(html) ? html.split(/(\[\[.+?\]\]|&\w+;)/).map((x, i) => (i % 2 ? x : phrases(x, lang) + (/[\p{L}\p{N}、。]$/u.test(x) ? '\u200b' : ''))).join('') : /[\u0e01-\u0e5b]/.test(html) ? thai(html.replace(/(\d) (?=\S)/g, '$1\u00a0')) : BURMESE.test(html) ? kept(html.replace(/(\d) (?=\S)/g, '$1\u00a0')) : html.replace(/(\d) (?=\d)/g, '$1\u00a0')); // Chinese and Japanese have no spaces: phrases.js. Thai has them only between phrases, and the browser knows its words; Burmese the same, but there the browser needs help
const head = (s) => tie(esc(s)).replace(/Wi-Fi/g, 'Wi\u2060-\u2060Fi'); // never broken at its hyphen
const prose = (s) => (/[\u3040-\u9fff\u1000-\u109f\u0e01-\u0e5b]/.test(s) ? head(s) : esc(s)); // a line of running text: only languages without spaces need help to break between words
// The ear that reads a step aloud never stands alone on a line: the last word comes down with it.
function beside() {
  const ear = main.querySelector('.trail .hear'), say = ear?.previousElementSibling; if (!say) return;
  say.classList.remove('early'); const a = [...say.getClientRects()].at(-1), b = ear.getBoundingClientRect();
  say.classList.toggle('early', !!a && b.top + b.height / 2 > a.bottom);
}
function mend() {
  // Words that flow() held together come apart again where the column is too narrow for them.
  const apart = [], span = document.createRange();
  for (const e of main.querySelectorAll('.name, .say, h1, h2')) {
    const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    for (let n; (n = walk.nextNode());) for (const m of n.data.matchAll(/[^ ]+\u00a0[^ ]+/g)) {
      span.setStart(n, m.index); span.setEnd(n, m.index + m[0].length);
      if (new Set([...span.getClientRects()].map((r) => Math.round(r.top))).size > 1) apart.push([n, m.index, m[0]]);
    }
  }
  apart.forEach(([n, i, s]) => { n.data = n.data.slice(0, i) + s.replace(/\u00a0/g, ' ') + n.data.slice(i + s.length); });
  beside();
  // A word wider than the column gets smaller letters. Broken in two, it no longer looks like the button on the phone.
  if (/^(zh|ja|th)/.test(lang)) return; // no spaces between words
  const says = [...main.querySelectorAll('.say, .name')];
  says.forEach((e) => { e.style.fontSize = ''; });
  const room = says.map((e) => [parseFloat(getComputedStyle(e).fontSize), e.clientWidth]);
  says.forEach((e) => { e.classList.add('whole'); }); // as narrow as its widest word
  const widest = says.map((e) => e.getBoundingClientRect().width), least = new Map();
  says.forEach((e, i) => { e.classList.remove('whole'); const [size, width] = room[i], list = e.closest('.wall') || e; if (width && widest[i] > width + 0.5) least.set(list, Math.min(least.get(list) || 99, Math.max((size * width) / widest[i] - 0.2, 15))); });
  says.forEach((e, i) => { const size = least.get(e.closest('.wall') || e); if (size < room[i][0]) e.style.fontSize = `${size}px`; }); // names in one list stay the same size
}
// [[Word]] becomes the word as printed on that phone, with its small picture. A name no maker's page confirmed (unsure) has the English one beside it.
const NAME = /\[\[(.+?)\]\](을\(를\)|은\(는\)|이\(가\)|\(이\)라고|\(으\)로)?/g; // in Korean, with the particle after it
// The picture stays on the line of the first word. A web address goes to the next line after a slash, not inside a word.
const withIcon = (name, html) => (name ? html.replace(/^[^ \u200b]*/, (first) => `<span class="keep">${ico(name)}${first}</span>`) : html);
const rich = (s, g) => head(s).replace(NAME, (_, w, both) => { const raw = w.replace(/&amp;/g, '&'), v = g.say(raw); return `<b class="${v.length * (/[가-힣]/.test(v) ? 1.6 : 1) + (WORD_ICONS[raw] ? 2 : 0) > 16 ? 'long' : ''}"><bdi${/\p{L}/u.test(v) ? '' : ' dir="ltr"'}>${withIcon(WORD_ICONS[raw], /[\u3040-\u9fff]/.test(v) ? phrases(esc(v), lang) : /^\S+\.\S+\/\S+$/.test(v) ? esc(v).replace(/\//g, '/<wbr>') : kept(esc(v)))}</bdi></b>${g.doubt(raw) ? ` <span class="en" lang="en"><bdi>(${w})</bdi></span>` : ''}${particle(v, both)}`; });
const spoken = (s, g) => s.replaceAll('\u2060', '').replace(NAME, (_, w, both) => g.say(w) + (g.doubt(w) ? ` (${w})` : '') + particle(g.say(w), both));

// --- Reading aloud ------------------------------------------------------------------------------------------------------------
const synth = window.speechSynthesis;
function voiceFor() { const list = synth?.getVoices() || [], want = L().voice.toLowerCase(), short = want.split('-')[0], alt = short === 'fil' ? 'tl' : short; return list.find((v) => v.lang.toLowerCase().replace('_', '-') === want) || list.find((v) => [short, alt].includes(v.lang.toLowerCase().split(/[-_]/)[0])) || (list.length ? null : undefined); }
function hear(btn, text) {
  if (!synth) return say(btn, t('step.novoice'));
  if (synth.speaking) { synth.cancel(); btn.classList.remove('on'); return; }
  const v = voiceFor(); if (v === null) return say(btn, t('step.novoice'));
  const u = new SpeechSynthesisUtterance(text); u.lang = L().voice; if (v) u.voice = v; u.rate = 0.88;
  u.onend = u.onerror = () => btn.classList.remove('on'); btn.classList.add('on'); synth.speak(u);
}
function say(near, text) { let p = main.querySelector('.told'); if (!p) { p = document.createElement('p'); p.className = 'told quiet'; p.setAttribute('role', 'status'); near.closest('.line,.group,.seek,.stage').after(p); } p.textContent = text; }

// --- Lists of problems, each with its drawing ------------------------------------------------------------------------------
const LOOK = { ...FIXES, ask: ASK };
const suits = (id) => fits(id, country);
// An answer for another country, reached by a link or a search: which country it is for, and the way there.
const abroad = (id, cls) => FIXES[id].only.split(' ').map((c) => `<p>${esc(t(`only.${c}`))}</p><button class="${cls}" type="button" data-country="${c}" data-then="${id}">${GLOBE}<span>${esc(`${t('place.change')}: ${region(c)}`)}</span></button>`).join('');
// One row for each: its drawing in the same small space, its words, and an arrow that says "tap here".
const pic = (id) => `<a class="row" href="#${id}"><span class="art">${tile(id, true)}</span><span class="name">${head(t(`${id}.name`))}</span>${NEXT}</a>`;
const wall = (ids, few) => `<div class="wall wrap${few ? ' few' : ''}">${ids.filter(suits).map(pic).join('')}</div>`;
const subject = (g) => `<a class="row" href="#${g}"><span class="art">${tile(g, true)}</span><span class="name">${head(t(`group.${g}`))}<small>${esc(t('top.count', { n: GROUPS[g].filter(suits).length + (g === 'aiapps' && explains() ? 1 : 0) }))}</small></span>${NEXT}</a>`;
// A language offers the shortcuts once it has their words.
const quick = () => words === english || !!words['cuts.title'];
const shortcuts = () => !quick() ? '' : `<a class="row" href="#shortcuts"><span class="art">${tile('cuts', true)}</span><span class="name">${head(t('cuts.title'))}<small>${esc(t('cuts.count', { n: Object.keys(SHELVES).flatMap((s) => cutsFor(kind, s)).length }))}</small></span>${NEXT}</a>`;
// Hard words and what they mean (words.js), offered like the shortcuts: only in a language that has them all.
let terms = {}; const termsReady = () => terms.for === words;
async function loadTerms() { const mine = words, got = await json(`lang/words/${words === english ? 'en' : lang}.json`); if (mine === words) terms = { ...got, for: mine }; }
const drawn = (s) => (s && SHAPE[lang] ? SHAPE[lang](s) : s); // on the page only: the search reads the words as they are
const explains = () => !!words['words.title'];
const term = (id) => `<a class="row" href="#word-${id}"><span class="art">${tile(id, true, WORDS[id].tile)}</span><span class="name"><bdi>${head(drawn(terms[id][0]))}</bdi>${terms[id][1] ? `<small>${esc(drawn(terms[id][1]))}</small>` : ''}</span>${NEXT}</a>`;
const glossary = () => !explains() ? '' : `<a class="row" href="#words"><span class="art">${tile('words', true)}</span><span class="name">${head(t('words.title'))}<small>${esc(t('words.count', { n: Object.keys(WORDS).length }))}</small></span>${NEXT}</a>`;
function allWords() {
  main.innerHTML = `<div class="top topic"><div class="wrap"><a class="link" href="#subjects">${PREV}${esc(t('top.all'))}</a><h1>${head(t('words.title'))}</h1></div></div><section class="set list"><div class="wall wrap">${Object.keys(WORDS).map(term).join('')}</div>${translated('wrap')}</section>`;
}
function oneWord(id) {
  const [name, also, what, act, help] = terms[id].map(drawn), { to } = WORDS[id], next = to && suits(to) ? to : '', other = also && terms.also.replace('{names}', also);
  main.innerHTML = `<div class="answer term"><div class="top topic"><div class="wrap"><span class="art">${tile(id, true, WORDS[id].tile)}</span><h1><bdi>${head(name)}</bdi></h1>${other ? `<p>${prose(other)}</p>` : ''}</div></div>
    <div class="trail one wrap"><div class="words now"><p class="say">${prose(what)}</p><button class="hear act" type="button" aria-label="${esc(t('step.hear'))}">${ico('sound', 26)}</button>${help ? `<p class="do">${prose(help)}</p>` : ''}<p class="do">${prose(act)}</p></div></div>
    ${next ? wall([next]) : ''}<div class="bar moves wrap"><button class="big plain" type="button" data-back>${PREV}${esc(t('step.back'))}</button></div>${translated('wrap')}</div>`;
  main.querySelector('[data-back]').addEventListener('click', () => { if (visited.length > 1) history.back(); else location.replace('#words'); });
  main.querySelector('.hear').addEventListener('click', (e) => hear(e.currentTarget, [name, what, help, act].filter(Boolean).join('. ').replace(/([.?!।])\. /g, '$1 ')));
}
const subjects = () => `<section id="subjects" class="set"><h2 tabindex="-1">${head(t('top.topics'))}</h2><div class="wall wrap">${glossary()}${shortcuts()}${Object.keys(GROUPS).filter((g) => GROUPS[g].some(suits)).map(subject).join('')}<a class="row" href="#ask"><span class="art">${tile('ask', true)}</span><span class="name">${head(t('ask.name'))}</span>${NEXT}</a></div></section>`;
const walls = () => `<section class="set"><h2>${head(t('top.most'))}</h2>${wall(TOP)}<div class="wrap"><button class="link rest" type="button" data-rest>${esc(t('top.show'))}</button></div></section>${subjects()}`;
// Among the AI answers, "What is an AI app?" is followed by the word people meet there next. Its name is in the language's own file, so the row needs no fetch.
const aiWord = () => `<a class="row" href="#word-connector"><span class="art">${tile('connector', true, WORDS.connector.tile)}</span><span class="name">${head(t('words.connector'))}</span>${NEXT}</a>`;
function topic(g) {
  const rows = g === 'aiapps' && explains() ? wall(GROUPS[g]).replace('</a>', () => `</a>${aiWord()}`) : wall(GROUPS[g]);
  main.innerHTML = `<div class="top topic"><div class="wrap"><a class="link" href="#subjects">${PREV}${esc(t('top.all'))}</a><h1>${head(t(`group.${g}`))}</h1></div></div><section class="set list">${rows}${translated('wrap')}</section>`;
}

// --- Shortcuts: small moves of a finger or a side button, each shown moving (moves.js, fetched when somebody comes to look) ----
const has = (key) => words[key] ?? english[key], cutKey = (id, k = kind) => wordsFor(id, k).find(has);
const cutLook = (id) => ({ hand: Object.keys(CUTS).indexOf(id) });
// A phone set to Arabic or Hebrew has its corners and swipes the other way round, as Apple's Arabic guide says. An iPhone has no Persian or Urdu.
const turned = () => ['ar', 'he'].includes(lang) || (kind !== 'iphone' && ['fa', 'ur'].includes(lang));
const cutGlass = () => { const g = glass('cuts'), own = { ...LABELS[kind]?.[lang], ...words._cuts }; return { ...g, rtl: turned(), say: (w) => { const v = g.say(w); return v === w ? own[w] || w : v; } }; };
// Their words are a file of their own, fetched the first time somebody wants them.
let cutWords; const cutsReady = () => cutWords === words;
async function loadCuts() {
  const mine = words, code = quick() ? lang : 'en';
  const got = await json(`lang/cuts/${code}.json`); Object.assign(code === 'en' ? english : mine, shaped(got, code)); if (mine === words) cutWords = words;
}
// What to do when it is turned off: the name of the setting is said only where it is known in the language of the page.
const switchNote = (id, g) => { const w = SWITCH[id]?.[kind]; return w === undefined ? '' : [t('cuts.on'), w && (lang === 'en' || (kind === 'google' && g.say(w) !== w)) && t('cuts.find', { name: w })].filter(Boolean).join(' '); };
const picks = (then) => {
  main.querySelector('[data-other]')?.addEventListener('click', (e) => { const more = e.currentTarget.nextElementSibling; more.hidden = !more.hidden; e.currentTarget.setAttribute('aria-expanded', !more.hidden); });
  main.querySelectorAll('[data-kind]').forEach((b) => b.addEventListener('click', () => { kind = b.dataset.kind; known = true; store.set('phone', kind); then(); main.querySelector('[data-other]')?.focus({ preventScroll: true }); }));
};
const oneCut = (g) => (id) => `<a class="row cut" href="#cut-${id}" data-cut="${id}"><span class="stage"></span><span class="name">${head(t(`cut.${id}.name`))}<small>${rich(t(cutKey(id)), g)}</small></span>${NEXT}</a>`;
// Only what is on the screen moves, and each plays twice when it comes into view.
function moving(box) {
  const films = new Map(), stage = (a) => a.firstElementChild;
  const g = cutGlass(); let see = null, gone = false;
  const all = { stop() { gone = true; see?.disconnect(); films.forEach((f) => f.stop()); }, pause() { films.forEach((f) => f.running && f.pause()); }, fit() { films.forEach((f) => f.fit()); } };
  import('./moves.js').then(({ run }) => {
    if (gone) return;
    see = new IntersectionObserver((seen) => {
      let turn = 0;
      for (const { target: a, isIntersecting: on, intersectionRatio: part } of seen) {
        const id = a.dataset.cut, f = films.get(a);
        if (!on) { f?.rest(); continue; }
        if (!f) films.set(a, run(stage(a), CUTS[id][kind], cutLook(id), g, { still: still.matches || part < 0.6, wait: 260 * turn++ }));
        else if (part >= 0.6 && !f.running && !still.matches) f.start(true);
      }
    }, { threshold: [0, 0.6] });
    box.querySelectorAll('[data-cut]').forEach((a) => { see.observe(a); a.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && !still.matches) { const f = films.get(a); if (f && !f.running) f.start(true); } }); });
  }).catch(() => { /* offline before it was saved: the words are there */ });
  return all;
}
function cuts() {
  const one = oneCut(cutGlass());
  main.innerHTML = `<div class="top topic"><div class="wrap"><a class="link" href="#subjects">${PREV}${esc(t('top.all'))}</a><h1>${head(t('cuts.title'))}</h1><p>${prose(t('cuts.what'))}</p>${kinds()}</div></div>
    ${Object.keys(SHELVES).map((s) => [s, cutsFor(kind, s)]).filter(([, ids]) => ids.length).map(([s, ids]) => `<section class="set"><h2>${head(t(`cuts.${s}`))}</h2><div class="wall cuts wrap">${ids.map(one).join('')}</div></section>`).join('')}${translated('wrap')}`;
  picks(() => { film?.stop(); cuts(); });
  film = moving(main);
}
function cut(id) {
  const all = Object.keys(SHELVES).flatMap((s) => cutsFor(kind, s)), g = cutGlass(), key = cutKey(id), how = t(key), note = [has(`${key}.note`) && t(`${key}.note`), has(`${key}.${country}`) && t(`${key}.${country}`), switchNote(id, g)].filter(Boolean).join(' '), name = t(`cut.${id}.name`), next = all[(all.indexOf(id) + 1) % all.length], turnon = CUTS[id][kind].turnon;
  main.innerHTML = `<div class="answer"><div class="top topic"><div class="wrap"><h1>${head(name)}</h1></div></div>
    <div class="trail one wrap"><div class="words now"><p class="say">${rich(how, g)}</p><button class="hear act" type="button" aria-label="${esc(t('step.hear'))}">${ico('sound', 26)}</button>${note ? `<p class="quiet">${rich(note, g)}</p>` : ''}${turnon ? `<a class="link" href="#${turnon}">${esc(t('cuts.how'))}</a>` : ''}</div><div class="stage"></div></div>
    <div class="bar moves wrap"><button class="big plain" type="button" data-back>${PREV}${esc(t('step.back'))}</button><button class="big" type="button" data-go="cut-${next}">${esc(t('cuts.next'))}${NEXT}</button></div></div>`;
  const stage = main.querySelector('.stage'), b = document.createElement('button'); b.type = 'button'; b.className = `film act${g.rtl ? ' left' : ''}`;
  const face = (s) => { b.innerHTML = s === 'playing' ? PAUSE : AGAIN; b.setAttribute('aria-label', t(s === 'playing' ? 'step.pause' : 'step.again')); };
  main.querySelector('[data-back]').addEventListener('click', () => { if (visited.length > 1) history.back(); else location.replace('#shortcuts'); });
  main.querySelector('.hear').addEventListener('click', (e) => hear(e.currentTarget, [name, how, note].filter(Boolean).map((s) => spoken(s, g)).join('. ').replace(/([.?!।])\. /g, '$1 ')));
  import('./moves.js').then(({ run }) => { if (!stage.isConnected) return; film = run(stage, CUTS[id][kind], cutLook(id), g, { still: still.matches, onstate: face }); b.addEventListener('click', () => (film.running ? film.pause() : film.start(true))); stage.append(b); stage.classList.add('plays'); film.fit(); face(film.running ? 'playing' : 'rest'); }).catch(() => {});
}

// --- Pages -----------------------------------------------------------------------------------------------------------------------
// Said on the page itself until someone who grew up with the language has read it.
const translated = (cls = '') => (lang === 'en' ? '' : `<p class="quiet by ${cls}">${tie(esc(t('help.translated')))}</p>`);
// The browser knows every country's name in every language it speaks. A language it lacks gets the English name.
let regions = {};
const region = (c, l = lang) => { const own = c in COUNTRIES && (l === lang ? words[`place.${c}`] : english[`place.${c}`]); if (own) return own; try { return (regions[l] ||= new Intl.DisplayNames([l, 'en'], { type: 'region', style: 'short' })).of(c.toUpperCase()); } catch { return c.toUpperCase(); } };
const placeName = () => `${L().name}${country ? ` · ${region(country)}` : ''}`;
function home() {
  main.innerHTML = `<div class="top"><div class="wrap"><div class="ways"><button class="place" type="button" data-go="place">${GLOBE}<span>${esc(placeName())}</span></button><button class="simple" type="button" data-simple-switch aria-pressed="${simple()}"><span class="track" aria-hidden="true"></span><span>${esc(t('simple.mode'))}</span></button></div>
    <h1>${head(t('search.label'))}</h1>
    <div class="seek group"><form class="find" role="search"><span class="field"><input id="q" type="search" enterkeyhint="search" autocomplete="off" aria-label="${esc(t('search.label'))}" placeholder="${esc(t('search.example'))}"><button class="clear" type="button" hidden aria-label="${esc(t('search.clear'))}">${CROSS}</button></span>
      <button class="mic act" type="button" aria-label="${esc(t('search.speak'))}">${ico('mic', 32)}</button><button class="go act" type="submit" aria-label="${esc(t('search.go'))}" hidden><span>${esc(t('search.go'))}</span>${FIND}</button></form>
      <p class="quiet">${prose(t('search.note'))} <a class="keep" href="#privacy">${esc(t('privacy.title'))}</a></p>${innerWidth < 740 ? '' : '<div class="over"><div class="spoken" role="status"></div></div>'}</div>
    ${innerWidth < 740 ? '' : '<div class="stage hero"></div>'}</div></div>${innerWidth < 740 ? '<div class="over"><div class="spoken" role="status"></div></div>' : ''}<div id="found" aria-live="polite">${walls()}</div>${lang === 'en' ? '' : `<div class="after">${translated('wrap')}</div>`}`;
  // The words on this phone are too small, and a finger makes them big: what the whole site is for, in one picture.
  // On a phone the first problems are worth more than the picture.
  const hero = main.querySelector('.hero');
  if (hero) film = play(hero, { on: ['letters', { title: ' ', y: 330 }], do: 'grow', tall: 650 }, FIXES.text, { ...glass('text'), big: 40 }, { still: still.matches });
  const form = main.querySelector('form'), q = form.querySelector('#q'), clear = form.querySelector('.clear'), go = form.querySelector('.go'), mic = form.querySelector('.mic');
  let timer; const shape = () => { clear.hidden = !q.value; go.hidden = !q.value; mic.hidden = !!q.value; };
  mic.style.display = ''; const vis = () => { shape(); mic.style.display = q.value ? 'none' : ''; go.style.display = q.value ? '' : 'none'; form.classList.remove('tight'); if (q.value && innerWidth < 740) form.classList.toggle('tight', go.offsetTop > q.parentElement.offsetTop + 40); /* a long word would take a line of its own, and push the answers under the keyboard */ }; vis();
  q.addEventListener('input', () => { vis(); clearTimeout(timer); timer = setTimeout(() => answer(q.value, false), 350); });
  clear.addEventListener('click', () => { q.value = ''; vis(); answer('', false); q.focus(); });
  form.addEventListener('submit', (e) => { e.preventDefault(); clearTimeout(timer); q.blur(); answer(q.value, true); });
  quiet(); speaking({ mic, q, lang, voice: L().voice, t, panel: main.querySelector('.spoken'), done: (text) => { q.value = text; vis(); answer(text, true); } });
  loadSearch().catch(() => { /* offline: tried again when they ask */ });
}
// Latin letters first, then the writing of the visitor's language or of the question, each fetched once. A language marked "own" in
// languages.json has one file with English and itself, so that adding a language leaves what the others learned as it was.
// The search is by far the largest file, so the page is drawn first and fetches it after that. A lesson never needs it.
let seek; const finder = async () => (seek ??= await import('./search.js'));
const have = {};
const part = (s) => (have[s] ||= json(`data/${s}.json`).catch((e) => { delete have[s]; throw e; }));
async function loadSearch(text = L().name) {
  await finder();
  const own = L().own && lang, need = own ? [own, ...seek.scriptsIn(text).filter((s) => !seek.scriptsIn(L().name).includes(s))] : seek.scriptsIn(text);
  const [c, ...parts] = await Promise.all(['concepts', ...need.map((s) => `search-${s}`)].map(part));
  if (index?.for !== (own || 'all')) { seek.setConcepts(c, own ? parts[0].ideas : {}); index = { for: own || 'all' }; }
  parts.forEach((p, i) => { if (!index.has?.[need[i]]) index = { ...seek.loadIndex(p, index.map ? index : undefined), for: index.for, has: { ...index.has, [need[i]]: true } }; });
}
const COYG = /arsenal|coyg|gunner|highbury|invincible|ارسنال|ارسنل|आर्सेनल|ആഴ്സണൽ|આર્સેનલ|আর্সেনাল|ஆர்சனல்/;
// The live site also asks a model at Cloudflare what a finished question means. The page never waits long for it, and answers by
// itself when it is slow, over its free allowance or offline. A call for help is never sent and never waits.
const FAR = document.querySelector('meta[name="meaning"]')?.content;
async function scores(text) {
  const own = seek.rank(index, text), sent = seek.clean(text).text;
  if (!FAR || !sent || seek.urgent(text) || own[0]?.intent === 'danger') return own;
  try {
    const r = await fetch(FAR, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: sent }), signal: AbortSignal.timeout(2000) });
    return r.ok ? seek.blend(own, (await r.json()).scores) : own;
  } catch { return own; }
}
// Tells the site which question had which answer, so missing answers can be added. src/asked.js says what is kept. Never waits.
function tell(text, got, none = false) {
  const sent = seek.clean(text).text;
  heard = text;
  if (FAR && sent && !seek.urgent(text)) fetch('/api/asked', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: sent, lang, got, none }) }).catch(() => { /* offline */ });
}
let turn = 0, shown = [], heard = '';
// Shortcuts that do the same thing faster, or that carry the words of the question in their name.
async function quickly(text, ids) {
  const none = { html: '' }; if (!quick()) return none;
  try { if (!cutsReady()) await loadCuts(); } catch { return none; }
  const n = seek.normalise, here = Object.keys(SHELVES).flatMap((s) => cutsFor(kind, s));
  const names = here.map((id) => [id, n(t(`cut.${id}.name`))]), exact = named(n(text), names);
  const got = [...new Set([...exact, ...ids.flatMap((i) => QUICK[i] || [])])].filter((id) => here.includes(id)).slice(0, 2);
  // "Shortcuts", in English or in the word this language uses; not "phone", which is in many of the names.
  const all = apart(n(t('cuts.title')), names.map(([, name]) => name)).some((w) => n(text).includes(w)) || /shortcut/.test(n(text)) ? shortcuts() : '';
  const html = got.length || all ? `<section class="set fast">${got.length ? `<h2>${head(t('cuts.title'))}</h2><div class="wall cuts wrap">${got.map(oneCut(cutGlass())).join('')}</div>` : ''}${all ? `<div class="wall wrap">${all}</div>` : ''}</section>` : '';
  return { html, sure: !!(exact.length || all), only: !!all };
}
// A hard word in the question: its own row, before the answers when the word itself is what they ask about.
async function meant(text) {
  if (!explains()) return null;
  try { if (!termsReady()) await loadTerms(); } catch { return null; }
  const got = termsReady() && wordIn(text, terms, seek.normalise); return got ? { ...got, html: `<div class="wall wrap few">${term(got.id)}</div>` } : null;
}
async function answer(text, final) {
  const mine = ++turn;
  const box = document.getElementById('found'); if (!box) return;
  await finder(); if (mine !== turn || !box.isConnected) return;
  if (lang === 'sr' || lang === 'uz') text = seek.latin(text, lang);
  film?.stop(); film = null;
  if (seek.normalise(text).length < 3) { box.innerHTML = walls(); main.classList.remove('found'); return; }
  if (COYG.test(seek.normalise(text))) { egg(box); return; }
  await loadSearch(text);
  const read = text.replace(/(^|[^\p{L}])muse(?!\p{L})/giu, '$1copilot'); // newer than what the search learned: read as an AI app that it knows
  const all = final ? await scores(read) : seek.rank(index, read), ranked = seek.byName(all.filter((x) => suits(x.intent)), read);
  if (mine !== turn || !box.isConnected) return; // they typed on, or left, while it was thinking
  // What they ask for is only for another country: say so, offer to change, and still show what fits here.
  const best = all.find((x) => x.intent !== 'danger'), far = best && best.score >= 0.5 && !suits(best.intent) ? `<div class="abroad wrap"><h2>${head(t(`${best.intent}.name`))}</h2>${abroad(best.intent, 'big plain')}</div>` : '';
  const r = seek.decide(index, read, undefined, ranked), c = seek.clean(text); asked = c.text ? { text: c.text, removed: c.removed, none: true } : null; tried = null;
  shown = r.kind === 'one' ? [r.intent] : r.kind === 'ask' ? r.intents : [];
  if (final && r.kind !== 'danger') tell(text, shown);
  if (r.kind === 'danger') { if (final) location.hash = 'danger'; else box.innerHTML = `<div class="read alarm">${alarm()}</div>`; return; }
  const fast = await quickly(text, shown), word = await meant(text), risky = shown.some((i) => seek.RISKY.includes(i)); if (mine !== turn || !box.isConnected) return;
  if (word && risky && !word.only) word.first = false; // "they want my OTP, what is it": the warning stays on top
  if (word && r.kind === 'none' && !fast.html) { main.classList.add('found'); box.innerHTML = `${word.html}${far}`; mend(); return; }
  if (r.kind === 'none' && far && !fast.html) { main.classList.add('found'); box.innerHTML = far; return; }
  if (r.kind === 'none' && !fast.html) { if (final) location.hash = 'ask'; else { main.classList.add('found'); box.innerHTML = `<p class="tell wrap" style="padding-block:var(--s2)">${esc(t('ask.nomatch'))}</p>${wall(['ask'], true)}`;} return; }
  const ids = fast.only || (word?.first && (r.kind === 'ask' || WORDS[word.id].alone)) ? [] : shown; main.classList.add('found');
  box.innerHTML = `${word?.first ? word.html : ''}${far}${fast.sure ? fast.html : ''}${r.kind === 'ask' && ids.length ? `<p class="tell wrap" style="padding-block:var(--s2)">${esc(t('search.unsure'))}</p>` : ''}${ids.length ? wall(ids, true) : ''}${word && !word.first ? word.html : ''}${fast.sure ? '' : fast.html}<p class="wrap" style="padding-block:var(--s3)"><a class="link" href="#ask" data-none>${esc(t('search.none'))}</a></p>${ids.some((i) => seek.RISKY.includes(i)) ? '' : `<p class="wrap" style="padding-bottom:var(--s3)"><a class="link" href="#scam-1">${esc(t('scam.name'))}</a></p>`}`;
  if (fast.html) film = moving(box);
  mend(); // the answers found come after the page was laid out
  if (final) box.scrollIntoView({ block: 'nearest', behavior: still.matches ? 'auto' : 'smooth' }); else lift(box);
}
// A phone's keyboard lies over the lower half of the page, answers too. So the question goes to the top as soon as the keyboard is there, before a
// letter is typed, and the answers then come under it without moving anything. Asked again with the answers, for a keyboard that says nothing.
function lift(box) {
  const v = window.visualViewport, first = (box.querySelector('.wall a, .wall button') || box).getBoundingClientRect(); if (!v || first.bottom < v.offsetTop + v.height) return;
  document.querySelector('.find').scrollIntoView({ block: 'start', behavior: still.matches ? 'auto' : 'smooth' });
}
// How much of the page the keyboard hides. The lists of countries and languages get that much room after their last row; nothing else is moved by it.
window.visualViewport?.addEventListener('resize', () => {
  const v = window.visualViewport, hides = v.scale > 1.05 ? 0 : Math.max(0, Math.round(innerHeight - v.height)); document.documentElement.style.setProperty('--keys', `${hides}px`);
  if (hides > 120 && document.activeElement?.id === 'q') lift(document.getElementById('found'));
});
// Someone typed the name of a football club. A red phone with white sides, and nothing else changes.
function egg(box) {
  main.classList.add('found');
  box.innerHTML = `<div class="egg"><p class="tell wrap">${prose(t('egg.title'))}<br>${esc(t('egg.line'))}</p><div class="stage"></div></div>`;
  const art = box.querySelector('.stage');
  film?.stop(); film = play(art, { on: ['call', { friend: true }], do: 'calling' }, { hand: 0 }, { ...glass('ring'), say: () => ' ' }, { still: still.matches });
  art.querySelector('[data-face]').innerHTML = '<circle cx="138" cy="122" r="50" fill="#fff"/><text x="138" y="140" font-size="50" font-weight="800" fill="#db0007" text-anchor="middle">49</text>';
}

const stepsOf = (id) => stepsFor(id, kind, country);
// The site works out which phone this is. Someone helping with another one says so once; a laptop is asked.
const PHONES = { iphone: 'iPhone', samsung: 'Samsung', google: 'Android' };
const notThis = () => (lang === 'en' && kind === 'samsung' ? t('phone.not', { phone: PHONES[kind] }).replace(' an ', ' a ') : t('phone.not', { phone: PHONES[kind] }));
const kinds = () => `<div class="kinds">${known ? `<button class="quiet" type="button" data-other aria-expanded="false">${esc(notThis())}</button>` : ''}<div role="group" aria-label="${esc(t('phone.which'))}"${known ? ' hidden' : ''}><p>${head(t('phone.which'))}</p>${[['iphone', 'iPhone'], ['samsung', 'Samsung'], ['google', t('phone.other')]].map(([k, n]) => `<button class="pick" type="button" data-kind="${k}"${known ? ` aria-pressed="${k === kind}"` : ''}>${esc(n)}${NEXT}</button>`).join('')}</div></div>`;
// What comes after the last step: did it work, did you already tell someone, or simply well done.
const go = (to, key, plain = '', mark = '', extra = '') => `<button class="big ${plain}" type="button" data-go="${to}" ${extra}>${mark}${esc(t(key))}</button>`;
const mailLinks = () => `<div class="group"><h2>${head(t('mail.make'))}</h2><ul class="apps">${MAIL.map((a) => `<li><a rel="noopener" href="${a.url}"><strong><bdi>${a.name}</bdi></strong><span><bdi>${a.maker}</bdi></span>${NEXT}</a></li>`).join('')}</ul></div>`;
// Companies side by side under a step: what each one says, and that none of them pays to be here.
const firms = () => `<div class="firms"><dl>${FIRMS.map((f) => `<div><dt><a rel="noopener" href="${f.url}"><bdi>${f.name}</bdi></a></dt><dd>${prose(f.says.map((k) => t(`esim.${k}`)).join(/[。]$/.test(t('esim.help')) ? '' : ' '))}</dd></div>`).join('')}</dl><p>${prose(t('esim.paid'))}</p></div>`;
// Ready words for an AI app. The question goes along to the page with the apps.
const readyAsk = (id) => `<p class="bubble" dir="auto">${esc(t(`${id}.ask`))}</p>`;
const LAST = {
  ask: { say: 'end.ask', moves: (id) => go('ask', 'end.no', 'plain', '', `data-tried="${id}"`) + go('good', 'end.yes', '', YES) },
  told: { say: 'scam.told', moves: () => go('told', 'end.yes', 'plain') + go('', 'end.no') },
  know: { say: 'end.know', moves: () => go('', 'end.more') },
  mail: { say: 'end.know', more: mailLinks, moves: () => go('', 'end.more', 'plain') },
  use: { say: 'end.use', more: readyAsk, moves: (id) => go('', 'end.more', 'plain') + go('ask', 'end.open', '', '', `data-ready="${id}"`) },
  lost: { say: 'end.know', moves: () => go('told', 'end.lost', 'plain') + go('', 'end.more') },
  try: { say: 'end.know', moves: () => go('', 'end.more', 'plain') + go('ask', 'end.try') },
};
// An answer is one line of steps, each with its number. The one being done is open: its picture, and a button that reads it.
// Back and Next stand under the open step, in the page itself: a bar held to the bottom of the screen has floated up over the steps
// in Safari on an iPhone. Back does what the phone's own Back does: a step, then the list.
let doing = null;
const visited = []; // the places in this visit, so that Back can go where the person came from
function fix(id, n) {
  const f = FIXES[id], all = stepsOf(id), g = glass(id), last = LAST[f.end] || LAST.ask, group = Object.keys(GROUPS).find((k) => GROUPS[k].includes(id));
  if (doing?.id === id && doing.kind === kind && doing.lang === lang && main.contains(doing.box)) { doing.go(n); return; }
  let count = 0;
  let then = false; // of two taps in a row the second begins with "Then", so the steps read as one piece
  const lines = all.map((step, i) => ({ step, mark: TIPS.has(step.say) ? '!' : (count += 1), say: told1(step, then = !then && step.say === 'do.tap' && all[i - 1]?.say === 'do.tap'), note: step.note ? t(step.note) : '', more: step.firms ? firms() : '' })), ending = lines.length + 1;
  lines.push({ mark: YES, say: t(f.told || last.say), note: '' });
  main.innerHTML = `<div class="answer${GROUPS.scams.includes(id) ? ' trick' : ''}${!known && !(f.all && !f.kinds) ? ' which' : ''}"><div class="top topic"><div class="wrap"><h1>${head(t(`${id}.name`))}</h1>${suits(id) ? '' : `<div class="abroad">${abroad(id, 'link')}</div>`}${f.all && !f.kinds ? '' : kinds()}</div></div>
    <div class="trail wrap"><ol role="list">${lines.map((l, i) => `<li${l.mark === '!' ? ' class="tip"' : ''}><span class="num" aria-hidden="true">${l.mark}</span><div class="words"><h2 class="say"><a href="#${id}-${i + 1}" data-step="${i + 1}">${rich(l.say, g)}</a></h2>${l.note ? `<p class="quiet">${rich(l.note, g)}</p>` : ''}${l.more ? `<div class="more">${l.more}</div>` : ''}${i + 1 === ending && (last.more || f.also) ? `<div class="more">${last.more?.(id) || ''}${f.also ? `<a class="link" href="#${f.also}">${esc(t(`${f.also}.name`))}</a>` : ''}</div>` : ''}</div></li>`).join('')}</ol><div class="stage"></div></div></div>`;
  const box = main.querySelector('.answer'), rows = [...box.querySelectorAll('.trail li')], stage = box.querySelector('.stage'), bar = document.createElement('div'); bar.className = 'bar moves';
  const ear = document.createElement('button'); ear.type = 'button'; ear.className = 'hear act'; ear.setAttribute('aria-label', t('step.hear')); ear.innerHTML = ico('sound', 26);
  ear.addEventListener('click', () => { const l = lines[doing.at - 1]; hear(ear, [l.say, l.note].filter(Boolean).map((w) => spoken(w, g)).join(' ')); });
  const wide = matchMedia('(min-width:900px),(min-width:600px) and (orientation:landscape)');
  // On a phone the picture stands under the words of its step; with room, beside them all.
  const settle = () => { if (wide.matches) box.querySelector('.trail').append(stage); else rows[Math.min(doing.at, lines.length - 1) - 1].querySelector('.words').append(stage); rows[doing.at - 1].querySelector('.words').append(bar); };
  doing = { id, kind, lang, box, at: 0, settle, go(to, still1 = false) {
    const from = rows[to - 1].getBoundingClientRect().top; synth?.cancel(); film?.stop(); this.at = to;
    rows.forEach((li, i) => { li.classList.toggle('now', i + 1 === to); li.classList.toggle('done', i + 1 < to); if (i + 1 === to) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
    rows[to - 1].querySelector('.say').after(ear); beside(); stage.hidden = to === ending && !wide.matches; settle();
    roll(stage, all[Math.min(to, all.length) - 1], f, g, to === ending);
    bar.innerHTML = `<button class="big plain" type="button" data-back>${PREV}${esc(t('step.back'))}</button>${to === ending ? last.moves(id) : `<button class="big" type="button" data-step="${to + 1}">${esc(t(to + 1 < ending ? 'step.next' : 'end.last'))}${NEXT}</button>`}`;
    if (still1) return;
    scrollBy(0, rows[to - 1].getBoundingClientRect().top - from); // the step stays under the finger while the one above it closes
    rows[to - 1].scrollIntoView({ block: 'start', behavior: still.matches ? 'auto' : 'smooth' });
  } };
  wide.onchange = () => { if (main.contains(box)) { stage.hidden = doing.at === ending && !wide.matches; settle(); film?.fit(); } };
  box.addEventListener('click', (e) => {
    const to = e.target.closest('[data-step]'); if (to) { e.preventDefault(); if (+to.dataset.step !== doing.at) location.hash = `${id}-${to.dataset.step}`; return; }
    if (!e.target.closest('[data-back]')) return;
    const before = doing.at > 1 ? `${id}${doing.at > 2 ? `-${doing.at - 1}` : ''}` : null, came = visited.at(-2);
    if (before ? [before, `${id}-${doing.at - 1}`].includes(came) : came !== undefined) history.back(); else location.replace(`#${before || group}`);
  });
  box.querySelector('[data-other]')?.addEventListener('click', (e) => { const more = e.currentTarget.nextElementSibling; more.hidden = !more.hidden; e.currentTarget.setAttribute('aria-expanded', !more.hidden); });
  box.querySelectorAll('[data-kind]').forEach((b) => b.addEventListener('click', () => { const was = kind; kind = b.dataset.kind; known = true; store.set('phone', kind); if (was === kind) doing = null; location.hash === `#${id}` ? show() : location.replace(`#${id}`); }));
  if (box.classList.contains('which')) { doing = null; return; }
  doing.go(n, true);
  // Opened at a later step: go there once the words have their final size.
  if (n > 1) { const land = () => main.contains(box) && rows[n - 1].scrollIntoView(); land(); document.fonts.ready.then(() => requestAnimationFrame(land)); }
}
function roll(stage, step, look, g, end = false) {
  const b = document.createElement('button'); b.type = 'button'; b.className = `film act${g.rtl ? ' left' : ''}`; stage.classList.toggle('plays', !end); b.classList.toggle('below', !!step.on[1].below); // below: the top corner of this picture is taken
  const face = (s) => { b.innerHTML = s === 'playing' ? PAUSE : AGAIN; b.setAttribute('aria-label', t(s === 'playing' ? 'step.pause' : 'step.again')); };
  film = play(stage, step, look, end ? g : { ...g, lane: g.rtl ? 'left' : 'right' }, { still: still.matches || end, onstate: face });
  if (end) { film.seek(film.dur); return; }
  b.addEventListener('click', () => (film.running ? film.pause() : film.start(true))); stage.append(b); stage.classList.add('plays'); film.fit(); face(film.running ? 'playing' : 'rest');
}
const callBtn = (n, cls = '') => `<a class="big ${cls}" href="tel:${encodeURIComponent(n.replace(/[ -]/g, ''))}">${ico('phone', 30)}<bdi>${esc(t('scam.call', { number: n }))}</bdi></a>`;
const here = () => (COUNTRIES[country] ? [country] : []);
// The people who take reports of scams: a number, a page, or both.
const report = (c) => { const [n, url] = COUNTRIES[c] ? [COUNTRIES[c].report] : SCAM[c] || []; return n || url
  ? `<div class="moves">${n ? callBtn(n) : ''}${url ? `<a class="link" rel="noopener" href="${url}"><bdi>${esc(new URL(url).hostname.replace(/^www\./, ''))}</bdi></a>` : ''}</div>` : `<p>${prose(t('local.none'))}</p>`; };
const offered = (a) => { const name = a.name.toLowerCase(), only = ONLY[name]; return only ? `${only.all} ${only[kind] || ''}`.split(' ').includes(country) : !country || !WITHOUT[name].split(' ').includes(country); };
function told() {
  main.innerHTML = `<div class="page trick"><div class="stage"></div><div class="read"><h1>${head(t('scam.told.bank'))}</h1>
    ${here().map((c) => `<div class="group"><p class="steps">${prose(t(`scam.told.${c}`, { number: COUNTRIES[c].report }))}</p><div class="moves">${callBtn(COUNTRIES[c].report)}</div></div>`).join('') || `<div class="group"><p class="steps">${prose(t('report.none'))}</p>${SCAM[country] ? report(country) : ''}</div>`}
    <p class="steps">${prose(t('scam.told.trust'))}</p><a class="link" href="#">${esc(t('end.more'))}</a></div></div>`;
  roll(main.querySelector('.stage'), FIXES.scam.all[3], FIXES.scam, glass('scam'));
}
// One number for everything, or police, ambulance and fire apart. A number nobody could confirm is not shown.
function sos(c) {
  const n = PLACES[c][2].split('/'), row = (label, num) => `<li><a href="tel:${num}"><span>${esc(label)}</span><b><bdi>${num}</bdi></b></a></li>`;
  if (n.length === 1 && n[0]) return `<div class="moves">${callBtn(n[0])}</div>`;
  if (!n[0]) return `<p>${prose(t('place.unsure'))}</p><div class="moves">${callBtn('112')}</div>`;
  return `<ul class="sos">${['police', 'ambulance', 'fire'].map((k, i) => (n[i] ? row(t(`place.${k}`), n[i]) : '')).join('')}</ul>`;
}
const alarm = () => `<h1>${head(t('danger.title'))}</h1><div class="group">${country ? `<p><strong>${esc(region(country))}</strong></p>${sos(country)}` : `<p>${prose(t('place.unsure'))}</p><div class="moves">${callBtn('112')}<a class="big plain" href="#place">${esc(t('place.change'))}</a></div>`}</div><a class="link" href="#">${esc(t('step.back'))}</a>`;
function danger() { main.innerHTML = `<div class="read alarm" style="min-height:calc(100svh - var(--bar-h));align-content:center">${alarm()}</div>`; }
function good() {
  main.innerHTML = `<div class="fix"><div class="stage"></div><div class="side"><div class="line"><h1 class="say">${head(t('end.good'))}</h1></div><div class="moves"><a class="big" href="#">${esc(t('end.more'))}${NEXT}</a></div></div></div>`;
  const g = glass('ring'); film = play(main.querySelector('.stage'), { on: ['stuck', {}], do: 'release', button: 'power', then: 'restart' }, FIXES.ring, g, { still: true }); film.seek(film.dur);
}
function ask() {
  const phone = { iphone: 'iPhone', samsung: 'Samsung', google: 'Android' }[kind];
  const first = tried ? t(`ask.q.${tried}`) : asked?.text ? (/[.?!।؟]$/.test(asked.text) ? asked.text : `${asked.text}.`) : t('ask.q.blank');
  const q = ready ? t(`${ready}.ask`) : [first, t('ask.q.phone', { phone }), tried ? t('ask.q.tried') : '', t('ask.q.how')].filter(Boolean).join(' ');
  const shop = kind === 'iphone' ? (lang === 'en' ? 'the App Store' : 'App Store') : 'Google Play', cc = COUNTRIES[country]?.store.iphone;
  const list = (kind === 'iphone' ? [APPS[1], APPS[0], ...APPS.slice(2)] : APPS).filter(offered);
  main.innerHTML = `<div class="page"><div class="stage"></div><div class="read"><div class="group"><h1>${head(t('ask.title'))}</h1>${ready || (asked?.none && !tried) ? `<p>${esc(t(ready ? 'ask.ready' : 'ask.nomatch'))}</p>` : ''}</div>
    <div class="group"><h2>${head(t('ask.yours'))}</h2><p class="bubble" dir="auto" id="yours">${esc(q)}</p>${asked?.removed && !tried && !ready ? `<p class="quiet">${prose(t('ask.removed'))}</p>` : ''}<div class="moves"><button class="big" type="button" id="copy">${esc(t('ask.copy'))}</button></div></div>
    <div class="group"><h2>${head(t('ask.pick'))}</h2>${list.length ? `<p>${prose(t('ask.what'))}</p><p>${prose(t('ask.how'))}</p><p class="quiet">${prose(t('ask.official', { store: shop }))}</p>` : `<p>${prose(t('local.none'))}</p>`}<ul class="apps">${list.map((a) => `<li><a rel="noopener" href="${kind === 'iphone' ? `https://apps.apple.com/${cc ? `${cc}/` : ''}app/id${a.ios}` : `https://play.google.com/store/apps/details?id=${a.play}`}"><strong><bdi>${a.name}</bdi></strong><span><bdi>${a.maker}</bdi></span>${NEXT}</a>${a.note ? `<p class="quiet">${prose(t(a.note))}</p>` : ''}</li>`).join('')}</ul></div>
    <p class="warn"><span class="art">${tile('password')}</span><span>${esc(t('ask.safe'))}</span></p>
    <p><a class="link" href="#danger">${esc(t('danger.title'))}</a></p></div></div>`;
  roll(main.querySelector('.stage'), { on: ['chat', {}], do: 'voice' }, ASK, glass('ask'));
  const b = main.querySelector('#copy');
  b.addEventListener('click', async () => { try { await navigator.clipboard.writeText(q.replaceAll('\u2060', '')); b.innerHTML = `${YES}${esc(t('ask.copied'))}`; } catch { getSelection().selectAllChildren(main.querySelector('#yours')); b.textContent = t('ask.copyfail'); } });
}
// Where they are, then the languages spoken there. The globe is the quick way; the button under it opens the same countries as a list with a search.
function place() {
  const mine = country ? PLACES[country][3].split(' ').map((c) => langs.find((l) => l.code === c)) : [], shown = mine.includes(L()) ? mine : [L(), ...mine];
  main.innerHTML = `<div class="where wrap"><h1>${head(t('place.title'))}</h1><canvas id="globe" aria-hidden="true"></canvas>
    <div class="group"><h2 id="where">${head(t('place.country'))}</h2><button class="pick" type="button" popovertarget="lands" aria-describedby="where"><span>${esc(country ? region(country) : t('place.find'))}</span>${FIND}</button><p class="quiet">${prose(t('place.spin'))}</p></div>
    <div class="group"><h2>${head(t('place.language'))}</h2><ul class="names">${shown.map((l) => `<li><button type="button" data-lang="${l.code}" lang="${l.code}" aria-pressed="${l.code === lang}">${esc(l.name)}</button></li>`).join('')}</ul><button class="link" type="button" popovertarget="lang-sheet">${esc(t('place.all'))}</button></div>
    <div class="moves"><button class="big" type="button" data-go="">${esc(t('place.done'))}</button></div>
    ${country ? `<div class="group help"><h2>${head(t('danger.title'))}</h2>${sos(country)}</div>${local(country)}` : ''}</div>`;
  main.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', async () => { await speak(b.dataset.lang); store.set('lang', lang); place(); main.querySelector(`[data-lang="${lang}"]`).focus(); }));
  lands();
  const canvas = main.querySelector('#globe'), from = world?.from;
  globe(canvas, { chosen: from || country, still: still.matches, pick: settle }).then((g) => { if (!canvas.isConnected) { g.stop(); return; } world = { stop: g.stop, look: g.look, from: country }; if (country && from && from !== country) g.show(country); }).catch(() => canvas.remove());
}
// Copilot is left out here: its maker publishes no list of countries.
function local(c) {
  const comma = { ar: '، ', fa: '، ', ur: '، ', ja: '、', zh: '、' }[lang.slice(0, 2)] || ', ';
  const row = (names) => (names.length ? `<p class="known">${names.map((n) => `<bdi>${esc(n)}</bdi>`).join(comma)}</p>` : `<p>${prose(t('local.none'))}</p>`);
  const part = (name, body) => `<div class="group help"><h2>${head(t(name))}</h2>${body}</div>`;
  return part('local.scam', report(c)) + part('local.nets', row(NETS[c]?.split(', ') || [])) + part('local.ai', row(APPS.filter((a) => a.name !== 'Copilot' && offered(a)).map((a) => a.name)));
}
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
function settle(c) { if (!PLACES[c]) return; const top = scrollY; world?.stop(); country = c; store.set('country', c); store.set('zone', zone); place(); scrollTo(0, top); main.querySelector('.pick').focus({ preventScroll: true }); }
// Every country, A to Z in the page's language. Typing finds the English name too.
const OTHER = { gb: 'uk england scotland wales britain', us: 'usa america', ae: 'uae dubai abu dhabi', nl: 'holland', cz: 'czech republic', ci: 'ivory coast', mm: 'burma', sz: 'swaziland', mk: 'macedonia', cv: 'cape verde', tr: 'turkey', kr: 'korea', cd: 'congo zaire', tl: 'east timor' };
function lands() {
  document.getElementById('lands')?.remove();
  const all = Object.keys(PLACES).map((c) => [c, region(c), `${region(c)} ${region(c, 'en')} ${OTHER[c] || ''}`]).sort((a, b) => a[1].localeCompare(b[1], lang));
  document.body.insertAdjacentHTML('beforeend', `<div class="lang-sheet" id="lands" popover aria-labelledby="lands-title"><div class="lang-head"><h2 id="lands-title">${esc(t('place.country'))}</h2><button type="button" class="lang-close" popovertarget="lands" popovertargetaction="hide" aria-label="${esc(t('place.close'))}">${CROSS}</button></div><input type="search" class="lang-find" aria-label="${esc(t('place.find'))}" placeholder="${esc(t('place.find'))}" autocomplete="off"><ul>${all.map(([c, n]) => `<li><a href="?country=${c}#place" data-country="${c}"${c === country ? ' aria-current="true"' : ''}><span>${esc(n)}</span></a></li>`).join('')}</ul></div>`);
  const sheet = document.getElementById('lands'), find = sheet.querySelector('input'), rows = [...sheet.querySelectorAll('li')];
  const plain = (s) => s.toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), keys = all.map((a) => ` ${plain(a[2])}`);
  const only = () => { let q = plain(find.value.trim()); while (q.length > 1 && !keys.some((k) => k.includes(q))) q = q.slice(0, -1); /* spelt another way: the start of the word still finds it */ rows.forEach((li, i) => { li.hidden = !!q && !keys[i].includes(q); }); };
  find.addEventListener('input', only);
  find.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); rows.find((li) => !li.hidden)?.firstElementChild.click(); } });
  sheet.addEventListener('toggle', (e) => { if (e.newState === 'closed') { find.value = ''; only(); } });
  sheet.addEventListener('click', (e) => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); sheet.hidePopover(); settle(a.dataset.country); });
}
const day = (on, month) => new Date(`${on}T12:00`).toLocaleDateString(L().code, { day: 'numeric', month, year: 'numeric' });
function about() {
  const who = { iphone: 'iPhone', samsung: 'Samsung', google: 'Android', gemini: 'Gemini', yahoo: 'Yahoo', uk: 'NCSC (UK)', sg: 'CSA (Singapore)' };
  const one = (id) => `<div class="group"><h3>${esc(t(`${id}.name`))}</h3><ul class="checked">${Object.entries(FIXES[id].checked).map(([k, c]) => `<li>${k === 'official' ? '' : `<strong><bdi>${esc(who[k] || t(`place.${k}`))}</bdi></strong>`}${c.version ? ` <bdi>${esc(c.version)}</bdi>` : ''} ${c.urls.map((u) => `<a href="${esc(u)}" rel="noopener"><bdi>${esc(new URL(u).hostname.replace(/^www\./, ''))}</bdi></a>`).join(' &nbsp; ')}<small>${esc(day(c.on, 'short'))}</small></li>`).join('')}</ul></div>`;
  const src = Object.entries(GROUPS).map(([g, ids]) => `<details class="sources"><summary>${esc(t(`group.${g}`))}</summary>${ids.filter((id) => FIXES[id]).map(one).join('')}</details>`);
  main.innerHTML = `<div class="read column wrap nk-textpage"><h1>${head(t('help.title'))}</h1><p>${prose(t('help.free'))}</p><p>${prose(t('help.checked', { date: day('2026-12-25', 'long') }))}</p>${translated()}${src.join('')}</div>`;
}

function privacy() { main.innerHTML = `<div class="read column wrap nk-textpage"><h1>${head(t('privacy.title'))}</h1><p>${prose(t('search.note'))}</p><p>${prose(t('privacy.text'))}</p>${translated()}</div>`; }

// --- Getting about -----------------------------------------------------------------------------------------------------------------
let first = true;
function show() {
  film?.stop(); film = null; synth?.cancel(); if (!document.querySelector('.answer')) doing = null; main.classList.remove('found'); world?.stop(); world = null; document.getElementById('lands')?.remove();
  const h = decodeURIComponent(location.hash.slice(1)), [id, n] = h.split('-');
  const pages = { words: allWords, ask, told, danger, good, place, about, privacy, shortcuts: cuts };
  const same = FIXES[id] && doing?.id === id && main.contains(doing.box) && doing.kind === kind && doing.lang === lang;
  if (visited.at(-2) === h) visited.pop(); else if (visited.at(-1) !== h) visited.push(h);
  if ((id === 'shortcuts' || id === 'cut') && !cutsReady()) { loadCuts().then(() => { if (location.hash.slice(1).startsWith(id) && cutsReady()) show(); }).catch(() => { location.hash = 'subjects'; }); return; }
  if ((id === 'words' || id === 'word') && !(explains() && termsReady())) { if (explains()) loadTerms().then(() => { if (location.hash.slice(1) === h && termsReady()) show(); }).catch(() => { location.hash = 'subjects'; }); else location.replace('#subjects'); return; }
  if (id === 'word' && WORDS[n]) oneWord(n); else if (id === 'word') allWords(); else if (id === 'cut' && CUTS[n]?.[kind]) cut(n); else if (id === 'cut') cuts(); else if (FIXES[id]) fix(id, Math.min(Math.max(1, +n || 1), stepsOf(id).length + 1)); else if (GROUPS[id]) topic(id); else if (pages[id]) pages[id](); else if (h !== 'main') home();
  const named = FIXES[id] ? t(`${id}.name`) : h && main.querySelector('h1')?.textContent; document.title = named && !main.querySelector('.find') ? `${named} | Phone Help` : 'Phone Help';
  if (same) return;
  if (!first && !(FIXES[id] && n > 1)) scrollTo(0, 0); if (!first) main.focus({ preventScroll: true }); first = false;
  if (id === 'subjects') { main.querySelector('.set').classList.add('all'); document.getElementById(id).scrollIntoView(); } // simple mode holds them back until asked
}
// --- Simple mode ------------------------------------------------------------------------------------------------------------------
// Off until someone turns it on, and one tap either way: on the front page, and in Settings from anywhere.
document.addEventListener('click', (e) => {
  const b = e.target.closest?.('[data-simple-switch]'); if (!b) return;
  const onPage = main.contains(b); // the shared head script has already flipped and saved it
  doing = null; first = true; show(); // drawn again where it stands, with the pictures moving or at rest
  if (onPage) main.querySelector('[data-simple-switch]')?.focus({ preventScroll: true });
});

// The first version saved '1' here: rewritten once as the shared choice. No redraw, the page is not drawn yet.
try {
  if (localStorage.getItem('simple') === '1') {
    localStorage.setItem('simple', 'on'); root.setAttribute('data-simple', '');
    document.cookie = `simple=on${/(^|\.)hatethespurs\.com$/.test(location.hostname) ? '; Domain=.hatethespurs.com' : ''}; Path=/; Max-Age=31536000; SameSite=Lax`;
  }
} catch {}

// Six questions are enough to read at once. The others open below them, and the first of those is read next.
main.addEventListener('click', (e) => { const b = e.target.closest('[data-rest]'); if (!b) return; const set = b.closest('.set'); set.classList.add('all'); set.querySelectorAll('.row')[6]?.focus({ preventScroll: true }); });
document.addEventListener('click', (e) => { const b = e.target.closest?.('[data-country][data-then]'); if (!b) return; country = b.dataset.country; store.set('country', country); store.set('zone', zone); doing = null; if (location.hash === `#${b.dataset.then}`) show(); else location.hash = b.dataset.then; });
document.addEventListener('click', (e) => { const b = e.target.closest?.('[data-go]'); if (!b) return; ready = b.dataset.ready || null; tried = b.dataset.tried || null; location.hash = b.dataset.go; });
document.querySelectorAll('.nk-top__brand,.nk-nav__home').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); a.closest('[popover]')?.hidePopover?.(); if (location.hash && location.hash !== '#') location.hash = ''; else show(); }));
{ // How questions are kept has its own page, under the one about the pictures
  const about = document.querySelector('.nk-nav a[href="#about"]'), row = about?.cloneNode(true);
  if (row) { row.href = '#privacy'; row.querySelector('svg').innerHTML = '<rect x="5" y="10.500" width="14" height="10" rx="2"/><path d="M8 10.500V7.500a4 4 0 0 1 8 0v3"/>'; about.before(row); }
}
document.querySelectorAll('.nk-nav a[href="#about"], .nk-nav a[href="#privacy"]').forEach((a) => a.addEventListener('click', () => a.closest('[popover]')?.hidePopover?.()));
// Tapping an answer while still typing counts as having asked, and so does "None of these".
main.addEventListener('click', (e) => {
  const text = document.querySelector('#q')?.value; if (!text || !asked || !shown.length || !e.target.closest('#found a')) return;
  if (heard !== text) tell(text, shown);
  if (e.target.closest('[data-none]')) tell(text, shown, true);
});
main.addEventListener('click', (e) => { if (e.target.closest('a[href="#ask"]') && !document.querySelector('#q')?.value) { asked = null; tried = null; } if (e.target.closest('a[href="#ask"]')) ready = null; });
addEventListener('hashchange', show);
addEventListener('resize', () => { film?.fit?.(); mend(); });
new MutationObserver(() => { mend(); document.fonts.ready.then(mend); }).observe(main, { childList: true });
document.fonts.addEventListener('loadingdone', mend);
document.addEventListener('visibilitychange', () => { if (document.hidden) film?.pause?.(); });

// Some languages need marks between or inside words so that lines break in the right places. Google-ის stays in one piece.
const SHAPE = { my: closed, km: khmer, lo: lao, ka: (s) => s.replace(/-(?=[ა-ჰ])/g, '-\u2060') };
const shaped = (w, code) => (SHAPE[code] ? JSON.parse(SHAPE[code](JSON.stringify(w))) : w);

// The shared bar, its Settings screen and the footer are written in English: their words follow the page.
const SHARED = { '.skip': 'nav.skip', '.nk-nav-btn__word': 'nav.menu', '.nk-nav__home span': 'nav.home', '.nk-nav .nk-feedback span': 'nav.feedback', '.nk-foot .nk-feedback': 'nav.feedback', '.nk-nav a[href="#about"] span': 'help.title', '.nk-nav a[href="#privacy"] span': 'privacy.title',
  '.nk-nav .nk-family-link__label': 'nav.sites', '.nk-foot__credit-link:not(.nk-feedback)': 'nav.credits', '.nk-settings__row span': 'nav.settings', '.nk-prefs__bar strong': 'nav.settings', '.nk-prefs__back': 'step.back', '[data-simple-switch].nk-settings__choice span': 'simple.mode',
  '[data-theme-choice=auto] span': 'prefs.auto', '[data-theme-choice=light] span': 'prefs.light', '[data-theme-choice=dark] span': 'prefs.dark',
  '[data-text-choice=standard] span': 'prefs.standard', '[data-text-choice=large] span': 'prefs.large', '[data-text-choice=largest] span': 'prefs.largest' };
function shared() {
  for (const [where, key] of Object.entries(SHARED)) { const e = document.querySelector(where); if (e) { e.dataset.en ??= e.textContent; e.textContent = lang === 'en' && !where.includes('privacy') ? e.dataset.en : t(key); } }
  // Each group's heading is also the name a screen reader says for the group.
  for (const [choice, key] of [['theme', 'prefs.mode'], ['text', 'prefs.size']]) {
    const g = document.querySelector(`[data-${choice}-choice]`)?.closest('[role=group]'); if (g) g.ariaLabel = g.querySelector('.nk-settings__label').textContent = t(key);
  }
  const prefs = document.querySelector('.nk-prefs'), nav = document.querySelector('.nk-nav'), sites = document.querySelector('.nk-nav .nk-family-link');
  if (prefs) prefs.ariaLabel = t('nav.settings'); if (nav) nav.ariaLabel = t('nav.menu'); if (sites) sites.title = t('nav.sites');
}
async function speak(code) {
  lang = langs.some((l) => l.code === code) ? code : 'en';
  words = lang === 'en' ? english : shaped(await json(`lang/${lang}.json`).catch(() => ({})), lang);
  root.lang = lang; root.dir = L().dir;
  shared();
  // The feedback form is on another address, so the link says which language to show it in.
  document.querySelectorAll('a.nk-feedback').forEach((a) => { a.href = `${a.href.split('?')[0]}?lang=${lang}`; });
  const menu = document.querySelector('.nk-nav-btn'), about = document.querySelector('.nk-nav a[href="#about"]');
  if (menu) menu.ariaLabel = menu.title = t('nav.menu'); if (about) about.ariaLabel = about.title = t('help.title');
  const own = document.querySelector('.nk-nav a[href="#privacy"]'); if (own) own.ariaLabel = own.title = t('privacy.title');
  said({ code: lang, name: L().name, language: t('place.language'), search: t('place.search'), close: t('place.close') });
}
// The phone in the hand, when the browser says; Android first otherwise.
async function guessPhone() {
  const ua = navigator.userAgent; if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'iphone';
  if (/Android/.test(ua)) { if (/SM-|Samsung/i.test(ua)) return 'samsung'; try { const m = await navigator.userAgentData?.getHighEntropyValues(['model']); if (/^SM-/i.test(m?.model || '')) return 'samsung'; } catch { /* the browser keeps it to itself */ } return 'google'; }
  return null;
}
const start = async () => {
  [langs, english] = await Promise.all([json('lang/languages.json'), json('lang/en.json')]);
  const q = new URLSearchParams(location.search), has = (c) => { const s = String(c || '').toLowerCase(), b = /^zh-(hant|tw|hk|mo)/.test(s) ? 'zh-Hant' : s.split('-')[0]; return langs.find((l) => l.code.toLowerCase() === s || l.code === ({ tl: 'fil', zh: 'zh-Hans' }[b] || b))?.code; };
  const device = (navigator.languages || []).map(has).find(Boolean);
  // A language chosen in the menu or footer changes the page where it stands, and wins over one in the address.
  said = picker(async (code) => {
    await speak(code); store.set('lang', lang);
    const u = new URL(location); if (u.searchParams.has('lang')) { u.searchParams.delete('lang'); history.replaceState(null, '', u); }
    first = true; show();
  }, device);
  await speak(has(q.get('lang')) || has(store.get('lang')) || device || 'en');
  country = [q.get('country')?.toLowerCase(), store.get('zone') === zone && store.get('country')].find((c) => PLACES[c]) || countryOf(zone); // their own choice first, until they travel; else where the phone's clock is set: no question asked, nothing sent
  kind = [q.get('phone'), store.get('phone')].find((k) => ['iphone', 'samsung', 'google'].includes(k)) || await guessPhone();
  known = !!kind; kind ||= 'samsung';
  show();
};
start();
export { ICONS };
