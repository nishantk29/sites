// "Pick one for me" chooses a site at random, marks its card and moves focus there. Without this script the button stays hidden.
const button = document.getElementById('pick');
const out = document.getElementById('pick-out');
const cards = [...document.querySelectorAll('.card')];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let last = -1;
button.hidden = false;
button.addEventListener('click', () => {
  let i;
  do i = Math.floor(Math.random() * cards.length); while (cards.length > 1 && i === last);
  last = i;
  const card = cards[i];
  for (const c of cards) c.classList.remove('is-pick');
  card.classList.add('is-pick');
  out.textContent = `How about ${card.dataset.name}? ${card.dataset.desc}`;
  card.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' });
  card.focus({ preventScroll: true });
});

// Previews follow a hand-picked theme on every toggle. The shared theme script rewrites a source's media to "all" or
// "not all" the first time, then no longer recognises it, so each dark source carries data-scheme and is set here.
const shots = [...document.querySelectorAll('.card__shot source[data-scheme]')];
new MutationObserver(() => {
  const t = document.documentElement.dataset.theme;
  if (t) for (const s of shots) s.media = s.dataset.scheme === t ? 'all' : 'not all';
}).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
