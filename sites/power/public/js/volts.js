// The path from plant to socket, one stop at a time. A spark runs along the stretch of line you are on, and stops.
const fig = document.getElementById('volts');
const [line, say, spark] = ['.volts__line', '.volts__say', '.volts__spark'].map((s) => fig.querySelector(s));
const [next, back] = say.querySelectorAll('button');
const stretches = [...line.querySelectorAll('a')], stops = [...fig.querySelectorAll('.volts__stops li')];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const WORDS = [
  ['make', 'The plant makes electricity at a fairly low voltage.'],
  ['up', 'A transformer beside the plant raises the voltage, so less power is lost on the way.'],
  ['carry', 'Tall towers carry it a long way.'],
  ['down', 'Near town, a substation brings the voltage back down.'],
  ['deliver', 'Smaller lines take it along your street.'],
  ['use', 'A small transformer makes the last step down, and it reaches your sockets.'],
];
const RUN = 1600; // how long the spark takes along one stretch, in ms
let at = 0, raf = 0;

function run() {
  const path = stretches[at].querySelector('path'), long = path.getTotalLength(), from = performance.now();
  cancelAnimationFrame(raf);
  const step = (now) => {
    const t = calm.matches ? 1 : Math.min(1, Math.max(0, (now - from) / RUN)), p = path.getPointAtLength(long * t);
    spark.style.left = `${p.x / 6}%`; spark.style.top = `${p.y / 2.4}%`;
    if (t < 1) raf = requestAnimationFrame(step);
  };
  step(from);
}
function show(i) {
  at = i;
  const [id, words] = WORDS[at], more = document.createElement('a'), name = document.createElement('b');
  stretches.forEach((a, k) => { a.classList.toggle('is-now', k === at); a.classList.toggle('is-past', k < at); });
  stops.forEach((li, k) => li.classList.toggle('is-now', k === at));
  name.textContent = stops[at].querySelector('b').textContent; more.href = `#${id}`; more.textContent = 'Read more';
  say.querySelector('.web__count').textContent = `Stop ${at + 1} of ${WORDS.length}`;
  say.querySelector('.web__text').replaceChildren(name, `${words} `, more);
  next.textContent = at === WORDS.length - 1 ? 'Start again' : 'Next stop';
  back.disabled = at === 0;
  run();
}
/** Bring the whole picture on screen, so the words and what moves are seen together. */
const bring = () => { const r = fig.getBoundingClientRect(); if (r.top < 56 || r.bottom > innerHeight) fig.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
next.addEventListener('click', () => { show((at + 1) % WORDS.length); bring(); });
back.addEventListener('click', () => { show(Math.max(0, at - 1)); bring(); });
for (const list of [stretches, stops.map((li) => li.querySelector('a'))]) list.forEach((a, i) => a.addEventListener('click', (e) => { e.preventDefault(); show(i); }));
fig.classList.add('is-live');
say.hidden = spark.hidden = false;
show(0);
