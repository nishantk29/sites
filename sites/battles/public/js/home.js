// The home page. It plays each battle's picture, and lets a visitor narrow the ten by strategy, by age and by place,
// with a map that moves to the place.
import { mountPlates } from './plates.js';

const $ = (id) => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion: reduce)');

// --- the ten battles: filters, list and map -------------------------------------------------------------------------
const map = $('map'), rows = [...$('battles').children], filters = $('filters');
const dots = new Map([...map.querySelectorAll('.dot')].map((dot) => [dot.dataset.slug, dot]));
const world = map.dataset.world.split(' ').map(Number);
const chosen = { plan: '', era: '', region: '' };
let box = world, from = world, goal = world, began = 0;

// Dots and names keep the same size on screen however far the map is zoomed.
function dress() {
  if (!map.clientWidth) return; // Not laid out yet; the observer below calls again once it is.
  const unit = Math.max(box[2] / map.clientWidth, box[3] / map.clientHeight) || 1;
  for (const dot of dots.values()) {
    const circle = dot.firstElementChild, name = dot.lastElementChild, hot = dot.classList.contains('is-hot');
    circle.setAttribute('r', (hot ? 8 : 6) * unit);
    circle.setAttribute('stroke-width', 2 * unit);
    name.setAttribute('font-size', 15 * unit);
    name.setAttribute('stroke-width', 4 * unit);
    const side = dot.dataset.label;
    name.setAttribute('text-anchor', side === 'left' ? 'end' : side === 'above' ? 'middle' : 'start');
    name.setAttribute('x', (side === 'left' ? -12 : side === 'above' ? 0 : 12) * unit);
    name.setAttribute('y', (side === 'above' ? -12 : 5) * unit);
  }
}

function glide(now) {
  const u = still.matches ? 1 : Math.min(1, (now - began) / 450), e = u * u * (3 - 2 * u);
  box = from.map((v, i) => v + (goal[i] - v) * e);
  map.setAttribute('viewBox', box.join(' '));
  dress();
  if (u < 1) requestAnimationFrame(glide);
}

function show() {
  let any = false;
  for (const row of rows) {
    const fits = (!chosen.plan || row.dataset.plan === chosen.plan) && (!chosen.era || row.dataset.era === chosen.era) && (!chosen.region || row.dataset.region === chosen.region);
    row.hidden = !fits;
    any ||= fits;
    const dot = dots.get(row.dataset.slug);
    dot.classList.toggle('is-dim', !fits);
    // Names fit on the map only once it has moved in to one place.
    dot.classList.toggle('is-named', fits && Boolean(chosen.region));
  }
  // No battle in Europe in the 1900s is told here, but there was one night at Anfield.
  const night = !any && chosen.region === 'europe' && chosen.era === 'c20' && !chosen.plan;
  $('night').hidden = !night;
  $('none').hidden = any || night;
}

filters.hidden = false;
filters.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  const group = button.parentNode;
  for (const other of group.children) other.setAttribute('aria-pressed', String(other === button));
  chosen[group.dataset.filter] = button.dataset.value;
  // On a phone the row swipes sideways: bring the word chosen, and a little of the next one, into view.
  group.scrollTo({ left: button.offsetLeft - group.offsetLeft - group.clientWidth / 3, behavior: still.matches ? 'auto' : 'smooth' });
  if (group.dataset.filter === 'region') {
    from = box; goal = (button.dataset.box || map.dataset.world).split(' ').map(Number); began = performance.now();
    requestAnimationFrame(glide);
  }
  show();
});
// Pointing at a battle in the list, or reaching it with the keyboard, picks out its dot.
const heat = (event, on) => {
  const row = event.target.closest('li');
  if (row) { dots.get(row.dataset.slug).classList.toggle('is-hot', on); dress(); }
};
for (const [type, on] of [['pointerover', true], ['pointerout', false], ['focusin', true], ['focusout', false]]) $('battles').addEventListener(type, (event) => heat(event, on));
new ResizeObserver(dress).observe(map);
show();

// The strategies named at the top pick that filter and come down to the list.
for (const link of document.querySelectorAll('[data-pick]')) link.addEventListener('click', () => {
  filters.querySelector(`[data-filter="plan"] [data-value="${link.dataset.pick}"]`).click();
});
mountPlates();
