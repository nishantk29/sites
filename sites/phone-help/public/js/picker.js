// The shared language picker, in the menu, the footer and one searchable sheet. It changes the words in place, without a reload.
import { ROW, FOOT, SHEET } from './picker-html.js';

/** choose(code) changes the language. Returns said({ code, name, language, search, close }), which puts the picker into the page's words. */
export function picker(choose, yours) {
  document.querySelector('.nk-nav')?.insertAdjacentHTML('beforeend', ROW);
  document.querySelector('.nk-foot__made')?.insertAdjacentHTML('beforebegin', FOOT);
  document.body.insertAdjacentHTML('beforeend', SHEET);
  const sheet = document.getElementById('lang-sheet'), list = sheet.querySelector('ul'), find = sheet.querySelector('.lang-find');
  const links = [...list.querySelectorAll('a')], mine = links.find((a) => a.dataset.lang === yours);
  if (mine) list.prepend(mine.parentElement);
  find.hidden = false;
  const only = () => { const q = find.value.trim().toLocaleLowerCase(); for (const li of list.children) li.hidden = !li.textContent.toLocaleLowerCase().includes(q); };
  find.addEventListener('input', only);
  find.addEventListener('keydown', (e) => { if (e.key === 'Enter') [...list.children].find((li) => !li.hidden)?.firstElementChild.click(); });
  sheet.addEventListener('toggle', (e) => { if (e.newState === 'closed') { find.value = ''; only(); } });
  list.addEventListener('click', (e) => {
    const a = e.target.closest('a'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); sheet.hidePopover?.(); document.getElementById('nk-nav')?.hidePopover?.(); choose(a.dataset.lang);
  });
  return ({ code, name, language, search, close }) => {
    for (const b of document.querySelectorAll('.lang-row, .lang-foot')) { b.setAttribute('aria-label', `${language}: ${name}`); const s = b.querySelector('span'); s.lang = code; s.textContent = name; }
    sheet.querySelector('#lang-title').textContent = language; sheet.querySelector('.lang-close').setAttribute('aria-label', close);
    find.placeholder = search; find.setAttribute('aria-label', search);
    for (const a of links) if (a.dataset.lang === code) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  };
}
