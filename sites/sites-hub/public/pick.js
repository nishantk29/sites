// "Pick one for me" chooses a site at random, marks its card and moves focus there. Without this script the button stays hidden.
// Keys 1 to 6 (aria-keyshortcuts on each card) open that site, unless a modifier is held or a field has focus.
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
document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || e.target.closest('input, textarea, select, [contenteditable]')) return;
  const card = cards[Number(e.key) - 1];
  if (card) location.href = card.href;
});
