// The tiled wall at the top of Your stops: the first stop's name, and a train across the bridge when one really pulls in.
// The words are on the page as text already; the wall is a picture of them, and the page works the same without it.
import { tileWall } from './wall/wall.js';

// Arsenal, London. Its platforms are still tiled with the name it opened under in 1906.
const AWAY = { id: 'away', name: 'Gillespie Road', colors: ['#db0007', '#ffffff', '#db0007'] };
export const isAway = (text) => /^\s*(arsenal|gillespie r(oa)?d|highbury)\s*$/i.test(text);

const dark = () => {
  const t = document.documentElement.getAttribute('data-theme');
  return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
};

export function initStationWall(box) {
  const S = { stop: null, away: false, wall: null, key: '', seq: 0, ran: '', next: null };
  const note = box.querySelector('.wall-note');

  async function build() {
    const at = S.away ? AWAY : S.stop, w = box.clientWidth;
    if (!at || !w) return;
    const key = [at.name, at.colors.join(), w, box.clientHeight, dark()].join('|');
    if (key === S.key) return;
    S.key = key;
    const mine = ++S.seq, canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    box.prepend(canvas);
    let wall = null;
    try {
      await document.fonts.load('100px "Chau Philomene One"');
      wall = await tileWall(canvas, { name: at.name, colors: at.colors, night: dark(), picture: true, inset: parseFloat(getComputedStyle(box).getPropertyValue('--inset')) || 0, away: S.away });
    } catch { /* no WebGL: the plain drawing stays */ }
    if (mine !== S.seq || !wall) { wall?.destroy(); canvas.remove(); return; }
    S.wall?.destroy();
    for (const old of box.querySelectorAll('canvas')) if (old !== canvas) old.remove();
    S.wall = wall;
    canvas.classList.add('is-laid');
    box.classList.add('has-wall');
    canvas.dispatchEvent(new Event('laid'));
    // The first train shows what the wall does; after that they run on the real timetable.
    if (document.visibilityState === 'visible') setTimeout(() => S.wall === wall && wall.pass({ color: at.colors[0] }), 700);
  }

  setInterval(() => {
    if (S.away || !S.next || !S.wall || document.hidden) return;
    const n = S.next(), left = n ? n.at - Date.now() / 1000 : 99;
    if (left > 4 || left < -8 || S.ran === n.key) return;
    S.ran = n.key;
    S.wall.pass({ color: n.color, dir: n.dir });
  }, 1000);

  box.addEventListener('pointermove', (e) => { const r = box.getBoundingClientRect(); S.wall?.light(e.clientX - r.left, e.clientY - r.top); }, { passive: true });
  for (const name of ['pointerleave', 'pointercancel', 'pointerup']) box.addEventListener(name, (e) => { if (name !== 'pointerup' || e.pointerType !== 'mouse') S.wall?.light(); });
  let wait = 0;
  new ResizeObserver(() => { clearTimeout(wait); wait = setTimeout(build, S.key ? 180 : 0); }).observe(box);
  new MutationObserver(build).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', build);

  document.addEventListener('input', (e) => {
    if (e.target.type !== 'search' || isAway(e.target.value) === S.away) return;
    S.away = !S.away;
    document.body.classList.toggle('is-away', S.away);
    note.textContent = S.away ? 'Arsenal, London. The platform walls still carry the name it opened with in 1906. No transfer from here.' : '';
    build();
    if (S.away) scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });

  return {
    /** stop: { id, name, colors }; next(): the soonest arrival as { at, key, color, dir }, or null. */
    show(stop, next) { S.stop = stop; S.next = next; build(); },
  };
}
