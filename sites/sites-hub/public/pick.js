// "Pick one for me" chooses a site at random, goes to it and moves focus to its link. Without this script the button stays hidden.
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
  const link = links[i];
  out.textContent = `How about ${link.dataset.name}? ${link.dataset.desc}`;
  link.closest('.site').scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' });
  link.focus({ preventScroll: true });
});

// Marks the site crossing the middle of the screen in the row at the foot, and says which of how many it is.
const sites = [...document.querySelectorAll('.site')];
const where = document.querySelector('.where');
const ticks = [...where.querySelectorAll('.tick')];
const count = where.querySelector('.where__count');
const seen = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    const i = sites.indexOf(e.target);
    ticks.forEach((t, n) => (n === i ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current')));
    where.className = `where jump--${e.target.dataset.site}`;
    count.textContent = `${i + 1} of ${sites.length}`;
  }
}, { rootMargin: '-50% 0px -50% 0px' });
for (const s of sites) seen.observe(s);

// On the live site, Manuals says how big its library is today; otherwise the line stays as built.
const fact = document.querySelector('#manuals .site__fact');
if (location.hostname === 'sites.hatethespurs.com') fetch('https://manuals.hatethespurs.com/count.json').then((r) => r.json()).then((c) => { fact.textContent = c.words; }).catch(() => {});
