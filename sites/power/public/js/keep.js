// What happens when supply and use come apart, told one step at a time: two bars and a dial.
const fig = document.getElementById('bal');
const $ = (s) => fig.querySelector(s);
// made and used, as a share of the full bar; where the needle points, from -1 (slower) to 1 (faster); what is going on
export const STEPS = [
  [88, 88, 0, 'Matched', 'Plants make exactly as much as people use. The current swings 60 times a second.'],
  [70, 88, -1, 'A big plant stops', 'Now less is made than used, and the swing slows down.'],
  [80, 88, -0.45, 'Help within seconds', 'Plants that were kept ready push harder. The drop stops and turns round.'],
  [88, 88, 0, 'Backup plants start', 'They fill the rest of the gap, and the dial is back in the middle.'],
  [88, 72, 0.9, 'People switch things off', 'Now more is made than used, and the swing speeds up.'],
  [72, 72, 0, 'Plants turn down', 'Matched again. Operators do this all day, a little at a time.'],
];
const [next, back] = fig.querySelectorAll('button');
let at = 0;
function show() {
  const [made, used, lean, name, words] = STEPS[at], b = document.createElement('b');
  $('.bal__made').style.width = `${made}%`;
  $('.bal__used').style.width = `${used}%`;
  $('.bal__needle').style.transform = `rotate(${lean * 52}deg)`;
  b.textContent = name;
  $('.web__count').textContent = `Step ${at + 1} of ${STEPS.length}`;
  $('.web__text').replaceChildren(b, words);
  next.textContent = at === STEPS.length - 1 ? 'Start again' : 'Next';
  back.disabled = at === 0;
}
/** Bring the whole picture on screen, so the words and what moves are seen together. */
const bring = () => { const r = fig.getBoundingClientRect(); if (r.top < 56 || r.bottom > innerHeight) fig.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
next.addEventListener('click', () => { at = (at + 1) % STEPS.length; show(); bring(); });
back.addEventListener('click', () => { at = Math.max(0, at - 1); show(); bring(); });
fig.hidden = false;
show();
