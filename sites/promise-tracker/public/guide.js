// Puts a river on every page of the guide. Each page is complete without it: the front page's plans are links, and the other pages are words on coloured land.
import { River } from './river.js';

const $ = (q, el = document) => el.querySelector(q);
const $$ = (q, el = document) => [...el.querySelectorAll(q)];
const make = (tag, props, ...kids) => {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...kids);
  return el;
};

const compass = $('[data-compass]');
if (compass) north(compass);
frontPage();
$$('[data-course]').forEach(course);

/** North, but whose north? Everything it does happens where it is tapped. */
function north(box) {
  const button = $('[data-north]', box);
  const says = $('[data-north-says]', box);
  const asks = says.textContent;
  box.hidden = false;
  button.onclick = () => {
    const on = button.getAttribute('aria-pressed') !== 'true';
    button.setAttribute('aria-pressed', on);
    box.classList.toggle('is-north', on);
    if (!on) return says.replaceChildren(asks);
    says.replaceChildren(make('b', { textContent: 'North London. ' }), 'The New River opened in 1613 to carry water to London. Its old course runs through Canonbury, next door to Highbury. ', make('a', { href: 'https://en.wikipedia.org/wiki/New_River_(London)', textContent: 'About the New River' }));
  };
}

/** The front page: pick a promise and its answer takes the place of the last one. Without this the names are links. */
function frontPage() {
  const picks = $$('[data-plan]');
  picks.forEach((a) => {
    const pick = (e) => {
      e.preventDefault();
      picks.forEach((p) => p.toggleAttribute('aria-current', p === a));
      a.setAttribute('aria-current', 'true');
      $$('[data-answer]').forEach((box) => { box.hidden = box.dataset.answer !== a.dataset.plan; });
    };
    a.setAttribute('role', 'button');
    a.addEventListener('click', pick);
    a.addEventListener('keydown', (e) => { if (e.key === ' ') pick(e); });
  });
}

/** A river down the left of the page, for the look: the words never depend on it. The page's sections say where the land
 *  changes colour and where a cost divides it. */
function course(box) {
  const fix = $('.up-fix', box);
  box.classList.add('is-live');
  const divide = $('[data-share]', box);
  // Each page's river bends its own way, and the same way every time.
  const phase = [...box.dataset.course].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 628, 7) / 100;

  const river = new River($('canvas', fix), { long: true, phase, measure });
  if (!river.g) return box.classList.remove('is-live');

  function measure(r) {
    const top = box.getBoundingClientRect().top;
    const span = (el) => { const b = el.getBoundingClientRect(); return [b.top - top, b.bottom - top]; };
    Object.assign(r, { len: 1500, base: r.w * (r.phone ? 0.045 : 0.065), half: r.w * (r.phone ? 0.022 : 0.032), amp: r.w * (r.phone ? 0.008 : 0.012), gates: [] });
    const zones = [];
    $$('[data-zone]', box).forEach((el) => {
      const land = el.dataset.zone;
      const [a, b] = span(el);
      if (zones.length && zones.at(-1).land === land) zones.at(-1).to = b;
      else { if (zones.length) zones.at(-1).to = a; zones.push({ land, to: b }); }
    });
    r.zones = zones;
    r.slide = null;
    r.split = divide && !r.phone ? [span(divide)[0] - 60, span(divide)[1] + 60] : null;
    if (divide) r.share = Number(divide.dataset.share);
    scrolled();
  }

  function scrolled() {
    const r = river;
    if (!r || !r.w) return;
    // Measured from the canvas itself: near the end of the page it stops sticking and moves up with the words.
    r.off = Math.max(0, fix.getBoundingClientRect().top - box.getBoundingClientRect().top);
    r.wake();
  }
  addEventListener('scroll', scrolled, { passive: true });
  new ResizeObserver(() => river.resize()).observe(box);
}
