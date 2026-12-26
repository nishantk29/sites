// Claims in a row down the goal line. Press one and its ball rolls: short of the line is no, on it is it depends, over it is yes.
import { paintBall, rest } from './scene.js';

const WORD = { yes: 'Yes.', no: 'No.', depends: 'It depends.', unsure: 'Can’t check that yet.' };
const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/** How far a ball at `t` (0 well short, 0.5 on the line, 1 well over) sits from the middle of the line, in pixels. It has to
    be wholly past the paint before it counts as over, however narrow the page is. */
export function offset(t, { paint, r, room }) {
  const x = rest(t), clear = paint / 2 + r + 3;
  if (t > 0.42 && t < 0.58) return (x / 0.06) * (paint / 2) * 0.8;
  const past = clear + (Math.abs(x) - 0.2) * r * 5;
  return Math.sign(x) * Math.max(clear, x > 0 ? Math.min(past, room - r - 4) : past);
}

function lane(li) {
  const strip = li.closest('.line').querySelector('.paint').getBoundingClientRect(), b = li.ball.getBoundingClientRect(), r = b.width / 2;
  return { from: li.at || 0, zero: strip.left + strip.width / 2 - (b.left - (li.at || 0) + r), paint: strip.width, r, room: document.documentElement.clientWidth - strip.left - strip.width / 2 };
}
function place(li, x, r) { li.at = x; li.ball.style.transform = `translateX(${x}px)`; paintBall(li.ball, r * Math.min(2, devicePixelRatio || 1), -x / r, { skin: li.skin }); }

function roll(li, t) {
  const o = lane(li), to = o.zero + offset(t, o), mine = (li.turn = (li.turn || 0) + 1);
  if (calm.matches) { place(li, to, o.r); return Promise.resolve(); }
  return new Promise((done) => {
    const t0 = performance.now(), time = 750 + Math.min(500, to * 0.9);
    const step = (now) => { if (mine !== li.turn) return; const k = Math.min(1, Math.max(0, (now - t0) / time)); place(li, to * (1 - (1 - k) ** 3), o.r); if (k < 1) requestAnimationFrame(step); else done(); };
    requestAnimationFrame(step);
  });
}

/** The key on the front page: three balls that lie where a yes, an it depends and a no lie. */
export function rule(list) {
  const settle = () => { for (const li of list.children) { const o = lane(li); if (o.r) place(li, o.zero + offset(+li.dataset.t, o), o.r); } };
  for (const li of list.children) { li.ball = el('canvas', 'ball'); li.ball.setAttribute('aria-hidden', 'true'); li.prepend(li.ball); }
  let wide = 0;
  new ResizeObserver(() => { if (list.clientWidth !== wide) { wide = list.clientWidth; settle(); } }).observe(list);
}

/** Turns a list of links into rows with balls. `ask(claim)` gives the answer; the link stays as the way to the whole of it. */
export function rows(list, ask) {
  for (const li of list.querySelectorAll('li')) {
    const a = li.querySelector('a'), q = a.textContent, button = el('button', 'claim', q), said = el('p', 'said-short');
    button.type = 'button'; said.setAttribute('aria-live', 'polite');
    li.ball = el('canvas', 'ball'); li.ball.setAttribute('aria-hidden', 'true');
    a.textContent = 'See the numbers'; a.setAttribute('aria-label', `See the numbers: ${q}`); a.className = 'why'; a.hidden = true;
    li.replaceChildren(button, li.ball, said, a);
    button.addEventListener('click', async () => {
      said.textContent = 'Checking';
      let answer; try { answer = await ask(q); } catch { said.textContent = 'The match data did not load. Check your connection, then press again.'; return; }
      li.skin = answer.red ? 'red' : 'orange'; li.t = answer.verdict === 'unsure' ? 0 : answer.x; said.textContent = '';
      await roll(li, li.t);
      said.replaceChildren(el('b', '', WORD[answer.verdict]), ` ${answer.say}`); a.hidden = false;
    });
  }
  const settle = () => { for (const li of list.children) if (li.ball) { const r = li.ball.clientWidth / 2; if (!r) continue; if (li.t === undefined) place(li, 0, r); else { const o = lane(li); place(li, o.zero + offset(li.t, o), r); } } };
  let wide = 0;
  new ResizeObserver(() => { if (list.clientWidth !== wide) { wide = list.clientWidth; settle(); } }).observe(list);
}
