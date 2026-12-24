// Finds the right help from everyday words, on the page itself: no server, nothing sent, nothing saved.
// A question is broken into words, short runs of letters and shared ideas, so misspellings, mixed languages and Hindi,
// Malayalam, Gujarati or Arabic typed in English letters all leave familiar pieces. Each piece has learned how strongly it
// points at each problem (data/search.json, made by search/train.mjs from thousands of example questions).

export const SHOWN = ['ring', 'text', 'dark', 'frozen', 'battery', 'charge', 'storage', 'slow', 'wifi', 'data', 'hot', 'sleep', 'torch', 'ear', 'language', 'update', 'block', 'scam', 'link', 'details', 'password', 'lost', 'vpn', 'ai', 'talk', 'email'];

export function normalise(s) {
  return String(s).normalize('NFKD').replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g, '').normalize('NFC').toLowerCase()
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/['’`]/g, '')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
}

// Romanised words have no fixed spelling: nahi, nahin and nahee should meet.
const roman = (w) => (/^[a-z0-9]+$/.test(w)
  ? w.replace(/ph/g, 'f').replace(/w/g, 'v').replace(/ee|ii|y$/g, 'i').replace(/oo|uu/g, 'u').replace(/(.)\1+/g, '$1').replace(/z/g, 'j').replace(/(?<=[bcdgjkt])h/g, '').replace(/in$/, 'i')
  : w);

// Ideas shared by all the languages (data/concepts.json): "awaaz", "صوت" and "noise" all mean sound. A listed beginning is
// enough, because Hindi, Malayalam, Gujarati and Arabic words take endings.
let CONCEPTS = [];
export function setConcepts(json) {
  CONCEPTS = Object.entries(json).map(([name, list]) => {
    const all = [...new Set(normalise(list).split(' ').filter(Boolean).map(roman))];
    return { name, exact: new Set(all), starts: all.filter((w) => w.length >= 4 || (w.length >= 3 && !/^[a-z0-9]+$/.test(w))) };
  });
}
const near = (a, b) => { // one letter wrong, missing or swapped
  if (Math.abs(a.length - b.length) > 1 || a[0] !== b[0]) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  let x = a.length - 1, y = b.length - 1; while (x >= i && y >= i && a[x] === b[y]) { x--; y--; }
  return x - i < 1 && y - i < 1 || (x - i === 1 && y - i === 1 && a[i] === b[y] && a[x] === b[i]);
};
const conceptsIn = (w) => {
  const bare = /^(ال|وال|بال)/.test(w) && w.length > 5 ? w.replace(/^(وال|بال|ال)/, '') : w;
  const hit = CONCEPTS.filter((c) => c.exact.has(w) || c.exact.has(bare) || c.starts.some((s) => w.startsWith(s) || bare.startsWith(s))).map((c) => c.name);
  return hit.length || w.length < 5 ? hit : CONCEPTS.filter((c) => c.starts.some((s) => s.length > 4 && near(w, s))).map((c) => c.name);
};

export function features(text) {
  const f = new Map();
  const add = (k, v) => f.set(k, (f.get(k) || 0) + v);
  const words = normalise(text).split(' ').filter(Boolean).map(roman);
  words.forEach((w, i) => {
    add(`w:${w}`, 1.4);
    if (i) add(`b:${words[i - 1]} ${w}`, 0.8);
    const p = `^${w}$`;
    for (const n of [3, 4]) for (let j = 0; j + n <= p.length; j++) add(p.slice(j, j + n), n === 3 ? 0.45 : 0.55);
  });
  const ideas = [...new Set(words.flatMap(conceptsIn))].sort();
  ideas.forEach((c, i) => {
    add(`c:${c}`, c === 'not' ? W.not : W.idea);
    for (const d of ideas.slice(i + 1)) add(`c:${c}+${d}`, W.pair);
  });
  return f;
}
const W = { idea: 7, pair: 5, not: 1 };

// data/search.json: the problems, and for each piece its rarity and the problems it points at, as "piece\trarity\tproblem weight …".
export function loadIndex({ names, pieces }) {
  const map = new Map();
  for (const line of pieces.split('\n')) {
    const [piece, rarity, list] = line.split('\t');
    const n = list ? list.split(' ').map(Number) : [];
    map.set(piece, [rarity / 10, n]);
  }
  return { names, map };
}

// Every problem with how likely it is, from 0 to 1, best first. Empty when nothing in the question is familiar.
export function rank({ names, map }, text) {
  const sum = new Array(names.length).fill(0);
  let len = 0;
  for (const [k, v] of features(text)) {
    const [rarity, list] = map.get(k) || [];
    if (!rarity) continue;
    len += (v * rarity) ** 2;
    for (let i = 0; i < list.length; i += 2) sum[list[i]] += v * rarity * list[i + 1];
  }
  if (!len) return [];
  const e = sum.map((x) => Math.exp(x / Math.sqrt(len))), all = e.reduce((x, y) => x + y);
  return names.map((intent, i) => ({ intent, score: e[i] / all })).sort((x, y) => y.score - x.score);
}

// The page's own scores and the ones matched by meaning (src/meaning.js, live site only), counting the same.
export function blend(own, far) {
  const mine = Object.fromEntries(own.map((x) => [x.intent, x.score]));
  const both = Object.entries(far).map(([intent, s]) => ({ intent, score: Math.sqrt(((own.length ? mine[intent] : 1) + 1e-5) * (s + 1e-5)) }));
  const all = both.reduce((x, y) => x + y.score, 0);
  return both.map((x) => ({ ...x, score: x.score / all })).sort((x, y) => y.score - x.score);
}

// Someone who needs an ambulance or the police sees the number first. Two signs are needed (a person and an injury, or two
// emergency words), or one word that means nothing else, so "phone jammed, please help" stays a phone question.
const ALONE = /ambulan|suicid|आत्महत्या|एम्बुल|एंबुल|اسعاف|انتحر|നെഞ്ച|ആംബുല|ആത്മഹത്യ|એમ્બ્યુ|આપઘાત|magpakamatay|himatay|humihinga|sinasaktan|unconscious|not breathing|cant breathe|7ari2|is3af|theepid|തീ ?പിടി|current lag|करंट लग|शॉक लग|not waking|nasusunog|يتنفس|सांस|साँस|श्वास|શ્વાસ|ശ്വാസ|حريق/;
const GOES = /\b(fell|fall|falling|wont wake|kill|killing|hitting|beating|breaking in|broke in)\b|طاح|गिर गए|गिर गई|مغمي|પડી ગયા|വീണു|pumapasok|sinasaksak|मार रहा|मार डाल|મારે છે|مارتا/;
export function urgent(text) {
  const t = normalise(text);
  if (ALONE.test(t)) return true;
  const ideas = new Set(t.split(' ').map(roman).flatMap(conceptsIn));
  return ideas.has('person') && (ideas.has('help') || GOES.test(t)) && !['sound', 'battery', 'charge', 'device', 'ear', 'app', 'photo'].some((x) => ideas.has(x));
}

// Money or an account may be at stake. When a question might be about one of these, it is always among the choices.
export const RISKY = ['scam', 'link', 'details', 'password'];
// The learned scores can miss a new trick, so the words themselves are read too: talk of cheating, police or a prize, a link,
// something private, or someone asking for a code, a card or money.
function risky(text) {
  const has = new Set(normalise(text).split(' ').map(roman).flatMap(conceptsIn));
  return ['cheat', 'link', 'secret'].some((x) => has.has(x)) || (has.has('ask') && !has.has('wifi') && ['bank', 'card', 'code'].some((x) => has.has(x)));
}
// Pairs that people ask about in the same words: Wi-Fi or mobile data, an AI app or talking to one.
const TWINS = { wifi: 'data', data: 'wifi', ai: 'talk', talk: 'ai' };
export const LIMITS = { sure: 0.65, offer: 0.05, risk: 0.03, twin: 0.03 };

// What the page should do: { kind: 'one', intent } | { kind: 'ask', intents } | { kind: 'none' } | { kind: 'danger' }
export function decide(index, text, { sure, offer, risk, twin } = LIMITS, r = rank(index, text)) {
  if (urgent(text)) return { kind: 'danger', ranked: r };
  const out = (kind, more) => ({ kind, ranked: r, ...more });
  if (!r.length) return out('none');
  if (r[0].intent === 'danger' && r[0].score > sure && !/phone|mobile|cp\b|फोन|फ़ोन|ഫോൺ|ફોન|جوال|تلفون|هاتف/.test(normalise(text))) return out('danger');
  r = r.filter((x) => x.intent !== 'danger');
  const [a] = r, shown = r.filter((x) => SHOWN.includes(x.intent)), at = (id) => r.find((x) => x.intent === id);
  // No clear front runner is a guess, so a scam or an account problem goes among the choices too.
  const unsure = a.score < 0.5;
  const danger = shown.filter((x) => RISKY.includes(x.intent)).filter((x, i) => x.score >= risk || (i === 0 && (unsure || risky(text))));
  if (!SHOWN.includes(a.intent) && a.score >= sure && !danger.length) return out('none');
  const picks = shown.filter((x) => x.score >= offer).slice(0, 3).map((x) => x.intent);
  if (a.score >= sure && !(TWINS[a.intent] && at(TWINS[a.intent]).score >= twin)) picks.length = 1;
  // With a link, a card or a password someone may be losing money right now, so a likely scam is offered as well.
  for (const x of danger.slice(0, 2)) if (!picks.includes(x.intent)) { if (picks.length > 2) picks.pop(); picks.push(x.intent); }
  if (!picks.length) return out('none');
  return picks.length === 1 && picks[0] === a.intent && a.score >= sure ? out('one', { intent: picks[0] }) : out('ask', { intents: picks });
}

// Before a question is shown for copying (or, one day, counted), take out anything that could be a code, a card, a phone
// number or an address. Words stay.
export function clean(text) {
  const t = String(text).replace(/\S+@\S+/g, ' ').replace(/https?:\/\/\S+/g, ' ')
    .replace(/[+(]?\p{Nd}(?:[\s().-]*\p{Nd}){3,}/gu, ' ')
    .replace(/((?:password|passcode|pin|otp|cvv|code)\s*(?:is|=|:)\s*)\S+/gi, '$1…').replace(/\s+/g, ' ').trim().slice(0, 300);
  return { text: t, removed: t !== String(text).replace(/\s+/g, ' ').trim().slice(0, 300) };
}
