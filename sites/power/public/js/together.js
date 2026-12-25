// Follow a day step by step: the steps are read from the lists further down the page, so there is one copy of the words.
const $ = (id) => document.getElementById(id);
const link = $('w-link');
let scene = 'heat';
let at = 0;
const steps = () => [...document.querySelectorAll(`[data-scene="${scene}"] li`)];
const spot = (id) => ({ x: Number($(`n-${id}`).dataset.x), y: Number($(`n-${id}`).dataset.y) });

function show() {
  const list = steps(), li = list[at];
  const { from, to } = li.dataset;
  for (const n of document.querySelectorAll('.web__n')) n.setAttribute('class', `web__n${n.id === `n-${from}` ? ' is-from' : n.id === `n-${to}` ? ' is-to' : ''}`);
  const a = spot(from), b = spot(to);
  const len = Math.hypot(b.x - a.x, b.y - a.y), ux = (b.x - a.x) / len, uy = (b.y - a.y) / len;
  // a line two steps long bows out, so it does not run through whoever stands between
  const bow = len > 200 && (ux === 0 || uy === 0 || Math.abs(ux) === Math.abs(uy)) ? 56 : 0;
  const mid = { x: (a.x + b.x) / 2 - uy * bow * 2, y: (a.y + b.y) / 2 + ux * bow * 2 };
  const end = (p, q) => { const l = Math.hypot(q.x - p.x, q.y - p.y); return `${(p.x + ((q.x - p.x) / l) * 36).toFixed(1)} ${(p.y + ((q.y - p.y) / l) * 36).toFixed(1)}`; };
  link.setAttribute('d', bow ? `M${end(a, mid)}Q${mid.x} ${mid.y} ${end(b, mid)}` : `M${end(a, b)}L${end(b, a)}`);
  $('w-count').textContent = `Step ${at + 1} of ${list.length}`;
  $('w-text').replaceChildren(...[...li.childNodes].map((n) => n.cloneNode(true)));
  $('w-next').textContent = at === list.length - 1 ? 'Start again' : 'Next step';
  $('w-back').disabled = at === 0;
}
$('w-next').addEventListener('click', () => { at = (at + 1) % steps().length; show(); });
$('w-back').addEventListener('click', () => { at = Math.max(0, at - 1); show(); });
document.querySelector('.web__pick').addEventListener('change', (e) => { scene = e.target.value; at = 0; show(); });
$('web').hidden = false;
show();
