// Finds the right help from everyday words, on the page itself: no server, nothing sent, nothing saved.
// Each kind of problem has example phrasings in every language (data/phrases.json). A question is compared with all of
// them by its words and by short runs of letters, so misspellings, mixed languages and Hindi, Malayalam, Gujarati or
// Arabic typed in English letters still land close to an example.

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

function features(text) {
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
export const W = { idea: 7, pair: 5, not: 1, near: 0.4 };

export function buildIndex(phrases) {
  const docs = [];
  for (const [intent, langs] of Object.entries(phrases)) for (const list of Object.values(langs)) for (const t of list) docs.push({ intent, f: features(t) });
  const df = new Map();
  for (const d of docs) for (const k of d.f.keys()) df.set(k, (df.get(k) || 0) + 1);
  const idf = (k) => Math.log((docs.length + 1) / ((df.get(k) || 0) + 0.5));
  // Inverted index, so a phone only touches the examples that share something with the question.
  const post = new Map();
  docs.forEach((d, i) => {
    let len = 0;
    for (const [k, v] of d.f) len += (v * idf(k)) ** 2;
    len = Math.sqrt(len) || 1;
    for (const [k, v] of d.f) { if (!post.has(k)) post.set(k, []); post.get(k).push([i, (v * idf(k)) / len]); }
  });
  // The average example of each problem, so many weak likenesses count as well as one strong one.
  const names = Object.keys(phrases);
  const mean = new Map();
  const size = Object.fromEntries(names.map((n) => [n, 0]));
  docs.forEach((d) => { size[d.intent] += 1; });
  for (const [k, list] of post) { const m = {}; for (const [i, w] of list) { const n = docs[i].intent; m[n] = (m[n] || 0) + w / size[n]; } mean.set(k, m); }
  const norm = Object.fromEntries(names.map((n) => [n, 0]));
  for (const m of mean.values()) for (const n in m) norm[n] += m[n] ** 2;
  for (const n of names) norm[n] = Math.sqrt(norm[n]) || 1;
  return { intents: docs.map((d) => d.intent), post, idf, names, mean, norm };
}

// Every intent with a score from 0 to 1, best first.
export function rank(index, text) {
  const q = features(text);
  let len = 0;
  for (const [k, v] of q) len += (v * index.idf(k)) ** 2;
  len = Math.sqrt(len) || 1;
  const sim = new Float32Array(index.intents.length);
  for (const [k, v] of q) for (const [i, w] of index.post.get(k) || []) sim[i] += ((v * index.idf(k)) / len) * w;
  const avg = Object.fromEntries(index.names.map((n) => [n, 0]));
  for (const [k, v] of q) { const m = index.mean.get(k); if (m) for (const n in m) avg[n] += ((v * index.idf(k)) / len) * (m[n] / index.norm[n]); }
  const by = Object.fromEntries(index.names.map((n) => [n, []]));
  sim.forEach((s, i) => by[index.intents[i]].push(s));
  return Object.entries(by).map(([intent, list]) => {
    const [a = 0, b = 0, c = 0, d = 0] = list.sort((x, y) => y - x);
    return { intent, score: W.near * (0.55 * a + 0.2 * b + 0.15 * c + 0.1 * d) + (1 - W.near) * avg[intent] };
  }).sort((x, y) => y.score - x.score);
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

// What the page should do: { kind: 'one', intent } | { kind: 'ask', intents } | { kind: 'none' } | { kind: 'danger' }
export function decide(index, text, { sure = 1.2, floor = 0.05 } = {}) {
  const r = rank(index, text);
  const [a, b] = r;
  if (urgent(text)) return { kind: 'danger', ranked: r };
  if (!a || a.score < floor) return { kind: 'none', ranked: r };
  if (a.intent === 'danger') return a.score > 0.45 && !/phone|mobile|cp\b|फोन|फ़ोन|ഫോൺ|ફોન|جوال|تلفون|هاتف/.test(normalise(text)) ? { kind: 'danger', ranked: r } : decideRest(r.filter((x) => x.intent !== 'danger'), sure, floor);
  return decideRest(r, sure, floor);
}
const TWINS = { wifi: 'data', data: 'wifi', ai: 'talk', talk: 'ai' };
function decideRest(r, sure, floor) {
  const [a, b] = r;
  if (a.score < floor) return { kind: 'none', ranked: r };
  const shown = r.filter((x) => SHOWN.includes(x.intent) && x.score >= floor);
  // Someone may be losing money right now: with a link, a card or a password, a likely scam is always offered as well.
  const risk = ['link', 'details', 'password'].includes(a.intent) && r.find((x) => x.intent === 'scam');
  if (risk && risk.score >= floor && risk.score >= 0.4 * a.score) return { kind: 'ask', intents: [a.intent, 'scam'], ranked: r };
  // Two pairs that people ask about in the same words: Wi-Fi or mobile data, an AI app or talking to one.
  const twin = r.find((x) => x.intent === TWINS[a.intent]);
  if (twin && twin.score >= 0.4 * a.score) return { kind: 'ask', intents: [a.intent, twin.intent], ranked: r };
  // A weak best guess has to be further ahead than a strong one before it is shown alone.
  if (SHOWN.includes(a.intent) && a.score >= (a.score < 0.45 ? 1.75 : sure) * b.score) return { kind: 'one', intent: a.intent, ranked: r };
  // Close call: offer the likely pictures when any of them is near the top, else say plainly that we have none.
  const near = shown.filter((x) => x.score * (SHOWN.includes(a.intent) ? 2 : 1.8) >= a.score).slice(0, 3);
  if (near.length) return { kind: 'ask', intents: near.map((x) => x.intent), ranked: r };
  return { kind: 'none', ranked: r };
}

// Before a question is shown for copying (or, one day, counted), take out anything that could be a code, a card, a phone
// number or an address. Words stay.
export function clean(text) {
  const t = String(text).replace(/\S+@\S+/g, ' ').replace(/https?:\/\/\S+/g, ' ')
    .replace(/[+(]?\p{Nd}(?:[\s().-]*\p{Nd}){3,}/gu, ' ')
    .replace(/((?:password|passcode|pin|otp|cvv|code)\s*(?:is|=|:)\s*)\S+/gi, '$1…').replace(/\s+/g, ' ').trim().slice(0, 300);
  return { text: t, removed: t !== String(text).replace(/\s+/g, ' ').trim().slice(0, 300) };
}
