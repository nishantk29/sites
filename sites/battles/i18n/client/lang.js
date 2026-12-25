// Picks the visitor's language. A link with ?lang= wins, then the choice they made before, then their device's list.
// Only the English address moves people on: a shared address in another language always opens as sent.
const links = [...document.querySelectorAll('.langs a[data-lang]')];
const has = links.map((a) => a.dataset.lang);
const match = (tag) => {
  const t = tag.toLowerCase();
  if (t.startsWith('zh')) return has.find((c) => c === (/hant|tw|hk|mo/.test(t) ? 'zh-Hant' : 'zh-Hans'));
  return has.find((c) => c.toLowerCase() === t) || has.find((c) => c === t.split('-')[0]);
};
const store = { get: () => { try { return localStorage.getItem('lang'); } catch { return null; } }, set: (v) => { try { localStorage.setItem('lang', v); } catch { /* a private window: the choice lasts for this visit */ } } };

for (const a of links) a.addEventListener('click', () => store.set(a.dataset.lang));
const here = document.documentElement.lang;
const asked = new URLSearchParams(location.search).get('lang');
if (asked) store.set(asked);
const wanted = [asked, store.get(), ...navigator.languages].filter(Boolean).map(match).find(Boolean);
if (here === 'en' && wanted && wanted !== 'en') location.replace(links.find((a) => a.dataset.lang === wanted).href);
