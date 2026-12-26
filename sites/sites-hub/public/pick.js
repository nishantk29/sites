// "Pick one for me" goes to a site at random and focuses its link.
const button = document.getElementById('pick');
const out = document.getElementById('pick-out');
const links = [...document.querySelectorAll('.go')];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let last = -1;
button.hidden = false;
button.addEventListener('click', () => {
  let i;
  do i = Math.floor(Math.random() * links.length); while (links.length > 1 && i === last);
  last = i;
  const link = links[i], site = sites[i], said = (part) => site.querySelector(part).textContent;
  out.textContent = `${out.dataset.label.replace('{0}', said('.site__name'))} ${said('.site__desc')}`;
  site.scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' });
  link.focus({ preventScroll: true });
});

// Marks the site on show in the foot row.
const sites = [...document.querySelectorAll('.site')];
const where = document.querySelector('.where');
const ticks = [...where.querySelectorAll('.tick')];
const count = where.querySelector('.where__count');
// Upright, the row changes as the next site's ground reaches it.
const line = matchMedia('(max-width:59.99rem) and (orientation:portrait)').matches ? 90 : 50;
const seen = new IntersectionObserver(() => {
  const i = Math.max(0, sites.findLastIndex((s) => s.getBoundingClientRect().top < innerHeight * line / 100));
  ticks.forEach((t, n) => (n === i ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current')));
  where.className = `where jump--${sites[i].id}`;
  count.textContent = `${i + 1} of ${sites.length}`;
}, { rootMargin: `-${line}% 0px ${line - 100}% 0px` });
for (const s of sites) seen.observe(s);

// On the live site, Manuals says how big its library is today.
const fact = document.querySelector('#manuals .site__fact');
if (location.hostname === 'sites.hatethespurs.com') fetch('https://manuals.hatethespurs.com/count.json').then((r) => r.json()).then((c) => { fact.textContent = c.words; }).catch(() => {});
