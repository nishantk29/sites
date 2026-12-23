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
