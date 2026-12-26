// Picks the visitor's language. A link with ?lang= wins, then the choice they made before, then their device's list.
// Only the English address moves people on: a shared address in another language always opens as sent.
const links = [...document.querySelectorAll('.lang-sheet a[data-lang]')];
const has = links.map((a) => a.dataset.lang);
const match = (tag) => {
  const t = tag.toLowerCase();
  if (t === 'tl' || t.startsWith('tl-')) return has.find((c) => c === 'fil');
  if (t.startsWith('zh')) return has.find((c) => c === (/hant|tw|hk|mo/.test(t) ? 'zh-Hant' : 'zh-Hans'));
  return has.find((c) => c.toLowerCase() === t) || has.find((c) => c === t.split('-')[0]);
};
const store = { get: () => { try { return localStorage.getItem('lang'); } catch { return null; } }, set: (v) => { try { localStorage.setItem('lang', v); } catch { /* a private window: the choice lasts for this visit */ } } };

for (const a of links) a.addEventListener('click', () => store.set(a.dataset.lang));
const here = document.documentElement.lang;
const asked = new URLSearchParams(location.search).get('lang');
if (asked) store.set(asked);
const wanted = [asked, store.get(), ...navigator.languages].filter(Boolean).map(match).find(Boolean);
// An offline app can answer another language's address with the English page; moving on from there would loop.
const elsewhere = has.some((c) => location.pathname.startsWith(`/${c}/`));
if (here === 'en' && !elsewhere && wanted && wanted !== 'en') location.replace(links.find((a) => a.dataset.lang === wanted).href);

// The sheet: the visitor's own language (from their device) goes to the top, and a long list gets a search box.
const list = document.querySelector('.lang-sheet ul');
const find = document.querySelector('.lang-find');
const yours = navigator.languages.map(match).find(Boolean);
if (list && yours) list.prepend(links.find((a) => a.dataset.lang === yours).parentElement);
if (find && links.length > 8) {
  find.hidden = false;
  const shown = () => [...list.children].filter((li) => !li.hidden);
  find.addEventListener('input', () => {
    const q = find.value.trim().toLocaleLowerCase();
    for (const li of list.children) li.hidden = !li.textContent.toLocaleLowerCase().includes(q);
  });
  find.addEventListener('keydown', (e) => { if (e.key === 'Enter') shown()[0]?.firstElementChild.click(); });
}
