// Puts a river on every page of the guide. Each page is complete without it: the front page's plans are links and its
// gates a plain list, and the other pages are words on coloured land.
import { River } from './river.js';
import { WORDS, start, the, today } from './flow.js';

const $ = (q, el = document) => el.querySelector(q);
const $$ = (q, el = document) => [...el.querySelectorAll(q)];
const put = (el, style) => Object.assign(el.style, style);
const make = (tag, props, ...kids) => {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...kids);
  return el;
};

const compass = $('[data-compass]');
if (compass) north(compass);
const hero = $('[data-hero]');
if (hero) frontPage(hero);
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

/** The front page: pick a plan, open its gates, and see how far the water gets. */
function frontPage(box) {
  const plans = JSON.parse($('#plans-data').textContent);
  const picks = $$('[data-plan]', box);
  const gates = $('[data-gates]', box);
  const told = $('[data-told]', box);
  const street = $('[data-street]', box);
  let plan;
  let open = [];

  const river = new River($('canvas', box), { measure, place });
  // With no drawing the page stays as it was served: a plain line of gates, and plans that are links.
  if (!river.g) return;
  box.classList.add('is-live');
  document.fonts?.ready.then(() => river.resize());

  function measure(r) {
    const n = plan ? plan.route.length : 0;
    if (r.phone) {
      const top = box.getBoundingClientRect().top;
      const space = $('.up-space', box).getBoundingClientRect();
      const a = space.top - top + (r.w > 600 ? 158 : 128);
      const b = space.bottom - top - (r.w > 600 ? 154 : 134);
      // The gates and "Your street" are evenly spaced, with the street where the river leaves.
      Object.assign(r, { len: r.h, base: r.w * (r.w > 600 ? 0.38 : 0.26), half: r.w > 600 ? 54 : 42, amp: r.w * 0.05, mouth: 1e6, turn: [a - 6, b + 6] });
      r.gates = Array.from({ length: n }, (_, i) => a + (b - a) * (n < 2 ? 0.5 : i / (n - 1)));
      return;
    }
    // The first name starts on the page's own left edge and the last one ends inside the right, in line with the bar.
    const edge = gates.parentElement.getBoundingClientRect();
    const inset = edge.left - box.getBoundingClientRect().left;
    const names = $$('.up-gate', gates);
    const first = Math.max(110, inset + (names[0]?.offsetWidth ?? 0) / 2);
    const last = Math.min(r.w * 0.79, inset + edge.width - (names.at(-1)?.offsetWidth ?? 0) / 2);
    Object.assign(r, { len: r.w, base: r.h * 0.55, half: Math.min(66, r.h * 0.085), amp: r.h * 0.045, mouth: r.w * 0.8, turn: null });
    r.gates = Array.from({ length: n }, (_, i) => first + (last - first) * (n < 3 ? 0.7 : 1) * (i / Math.max(1, n - 1)));
  }

  function place(r) {
    if (!plan) return;
    // The list fills its parent. Its own box can still be on the move here when reduced motion turns every change into a 1 ms one.
    const outer = gates.parentElement.getBoundingClientRect();
    const inner = box.getBoundingClientRect();
    const dx = inner.left - outer.left;
    const dy = inner.top - outer.top;
    const labels = $$('.up-gate', gates);
    const leaves = $$('.up-leaf', gates);
    // On a phone every name starts on one line down the page, clear of the river at its widest.
    const bank = r.vertical ? Math.max(...r.gates.map((s) => r.point(s).x + r.point(s).half)) + 22 : 0;
    r.gates.forEach((s, i) => {
      const p = r.point(s);
      const above = !r.vertical && i % 2 === 0;
      labels[i].classList.toggle('is-above', above);
      const left = r.vertical ? bank : p.x;
      const top = r.vertical ? p.y : p.y + (above ? -1 : 1) * (p.half + 15);
      put(labels[i], { left: `${left + dx}px`, top: `${top + dy}px`, maxWidth: r.vertical ? `${r.w - left - 16}px` : '' });
      r.leaves(s, open[i] ? 1 : 0).forEach((style, k) => {
        put(leaves[i * 2 + k], { ...style, left: `${parseFloat(style.left) + dx}px`, top: `${parseFloat(style.top) + dy}px` });
      });
    });
    // The street is where the river ends: below the last gate on a phone, past its mouth on a wide screen.
    if (r.vertical) {
      // ...and stays inside the space above the words that follow.
      const last = r.gates.at(-1);
      const room = $('.up-space', box).getBoundingClientRect().bottom - inner.top - last;
      put(street, { maxWidth: `${Math.min(190, r.w - bank - 12)}px`, left: `${bank + dx}px`, top: `${last + Math.min(100, room - street.offsetHeight / 2 - 2) + dy}px` });
    } else {
      const p = r.point(r.w * 0.9);
      // Centred past the mouth, and never past the page's right edge.
      street.style.maxWidth = '';
      put(street, { left: `${Math.min(r.w * 0.9 + dx, outer.width - street.offsetWidth / 2)}px`, top: `${p.y + p.half * 2.4 + dy}px` });
    }
  }

  function flow() {
    const shut = open.indexOf(false);
    river.goal = shut < 0 ? Infinity : shut;
    river.touched = performance.now();
    place(river);
    river.wake();
  }

  function say(title, text, ...links) {
    told.replaceChildren(make('b', { textContent: title }), make('p', { textContent: text }));
    told.append(...links.filter(Boolean).map((link) => make('a', link)));
  }
  const readOn = () => ({ href: plan.href, textContent: 'Read what it would take' });

  // A gate that really opened is a link to where that is recorded; a shut one is a button you can try.
  const state = (step, i) => `${step.place}: ${step.yes ? `${WORDS.true}, see source` : open[i] ? 'your try' : WORDS[step.yes]}`;
  const source = (step) => (step.url ? { href: step.url, textContent: `Source: ${step.from}` } : readOn());
  const tried = () => open.some((o, i) => o !== (plan.route[i].yes === true));
  function intro() {
    const now = today(plan.route);
    say(now.title, `${plan.now} ${now.also} Checked ${plan.checked}.`.replace(/ +/g, ' '), readOn());
  }

  /** Draws the gates as open[] has them: real yeses solid, your own tries hollow. */
  function show() {
    $$('.up-gate', gates).forEach((gate, i) => {
      const step = plan.route[i];
      if (!step.yes) gate.setAttribute('aria-pressed', open[i]);
      gate.parentElement.classList.toggle('is-try', open[i] && !step.yes);
      $('small', gate).textContent = state(step, i);
    });
  }

  function back() {
    open = start(plan.route);
    show();
    flow();
    intro();
  }

  function press(i) {
    const step = plan.route[i];
    open[i] = !open[i];
    show();
    flow();
    const held = plan.route[open.indexOf(false)];
    const undo = tried() ? { href: plan.href, textContent: 'Back to today', role: 'button', onclick: (e) => { e.preventDefault(); back(); } } : null;
    if (!open[i]) say(`${step.name}: ${WORDS[step.yes]}`, step.note, source(step), undo);
    else if (!held) say('Every gate is open', 'This is your try, not what has happened. The plan would reach your street.', source(step), undo);
    else say(`${step.name}: your try`, `It has not said yes. The water would go on to ${the(held.name)}.`, source(step), undo);
  }

  function pick(id) {
    plan = plans[id];
    open = start(plan.route);
    picks.forEach((a) => a.setAttribute('aria-pressed', a.dataset.plan === id));
    gates.replaceChildren(...plan.route.map((step, i) => {
      const tag = step.yes ? ['a', { className: 'up-gate', href: step.url, rel: 'noopener' }] : ['button', { type: 'button', className: 'up-gate', onclick: () => press(i) }];
      const button = make(...tag, step.name, make('small', { textContent: state(step, i) }));
      return make('li', {}, make('i', { className: 'up-leaf' }), make('i', { className: 'up-leaf' }), button);
    }));
    show();
    intro();
    river.front = -200;
    river.resize();
    flow();
  }

  picks.forEach((a) => {
    a.setAttribute('role', 'button');
    a.addEventListener('click', (e) => { e.preventDefault(); pick(a.dataset.plan); });
    a.addEventListener('keydown', (e) => { if (e.key === ' ') { e.preventDefault(); pick(a.dataset.plan); } });
  });

  pick(picks[0].dataset.plan);
}

/** A river down the page. The page's own sections say where the gates stand, where the land changes and where it divides. */
function course(box) {
  const fix = $('.up-fix', box);
  box.classList.add('is-live');
  const marks = $$('[data-gate]', box);
  const leaves = marks.flatMap(() => [make('i', { className: 'up-leaf' }), make('i', { className: 'up-leaf' })]);
  fix.append(...leaves);
  const divide = $('[data-share]', box);
  // Each page's river bends its own way, and the same way every time.
  const phase = [...box.dataset.course].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 628, 7) / 100;

  const river = new River($('canvas', fix), { long: true, phase, measure });
  if (!river.g) return box.classList.remove('is-live');

  function measure(r) {
    const top = box.getBoundingClientRect().top;
    const span = (el) => { const b = el.getBoundingClientRect(); return [b.top - top, b.bottom - top]; };
    Object.assign(r, { len: 1500, base: r.phone ? r.w * 0.115 : r.w / 2, half: r.phone ? r.w * 0.085 : Math.min(130, r.w * 0.085), amp: r.w * (r.phone ? 0.03 : 0.032) });
    r.gates = marks.map((el) => { const [a, b] = span(el); return (a + b) / 2; });
    const zones = [];
    $$('[data-zone]', box).forEach((el) => {
      const land = el.dataset.zone;
      const [a, b] = span(el);
      if (zones.length && zones.at(-1).land === land) zones.at(-1).to = b;
      else { if (zones.length) zones.at(-1).to = a; zones.push({ land, to: b }); }
    });
    r.zones = zones;
    const leave = $('.up-leave', box);
    r.slide = r.phone && leave ? [span(leave)[0] - 230, r.w * 0.125] : null;
    r.split = divide && !r.phone ? [span(divide)[0] - 60, span(divide)[1] + 60] : null;
    if (divide) r.share = Number(divide.dataset.share);
    scrolled();
  }

  function scrolled() {
    const r = river;
    if (!r || !r.w) return;
    // Measured from the canvas itself: near the end of the page it stops sticking and moves up with the words.
    r.off = Math.max(0, fix.getBoundingClientRect().top - box.getBoundingClientRect().top);
    // Open only where the body has said yes.
    r.gates.forEach((s, i) => r.leaves(s, 'yes' in marks[i].dataset ? 1 : 0).forEach((style, k) => put(leaves[i * 2 + k], style)));
    r.wake();
  }
  addEventListener('scroll', scrolled, { passive: true });
  new ResizeObserver(() => river.resize()).observe(box);
}
