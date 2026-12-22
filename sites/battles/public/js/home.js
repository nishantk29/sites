// The home page. It lets a visitor narrow the ten battles by age and by place, with a map that moves to the place,
// and it brings the Cannae mosaic to life in the picture at the top.
const $ = (id) => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion: reduce)');

// --- the ten battles: filters, list and map -------------------------------------------------------------------------
const map = $('map'), rows = [...$('battles').children], filters = $('filters');
const dots = new Map([...map.querySelectorAll('.dot')].map((dot) => [dot.dataset.slug, dot]));
const world = map.dataset.world.split(' ').map(Number);
const chosen = { era: '', region: '' };
let box = world, from = world, goal = world, began = 0;

// Dots and names keep the same size on screen however far the map is zoomed.
function dress() {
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
    const fits = (!chosen.era || row.dataset.era === chosen.era) && (!chosen.region || row.dataset.region === chosen.region);
    row.hidden = !fits;
    any ||= fits;
    const dot = dots.get(row.dataset.slug);
    dot.classList.toggle('is-dim', !fits);
    // Names fit on the map only once it has moved in to one place.
    dot.classList.toggle('is-named', fits && Boolean(chosen.region));
  }
  $('none').hidden = any;
}

filters.hidden = false;
filters.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  const group = button.parentNode;
  for (const other of group.children) other.setAttribute('aria-pressed', String(other === button));
  chosen[group.dataset.filter] = button.dataset.value;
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

// --- the picture: Cannae's mosaic, alive ----------------------------------------------------------------------------
// The still photograph stays underneath, so the page is whole before this loads, without WebGL, and under reduced motion.
async function wake() {
  const canvas = $('hero'), frame = canvas.parentNode;
  if (still.matches) return;
  const [{ view }, { buildArmy }, battle, art] = await Promise.all([
    import('./engine/camera.js'), import('./engine/timeline.js'), import('./cannae/battle.js'), import('./cannae/mosaic.js'),
  ]);
  const scene = art.create(canvas, buildArmy(battle.UNITS));
  if (!scene) return;
  let shift = 0, seen = true, last = 0, clock = 0, lean = 0, want = 0;
  const fit = () => {
    const r = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(frame.clientWidth * r); canvas.height = Math.round(frame.clientHeight * r);
    shift = Number(getComputedStyle(frame).getPropertyValue('--picture-shift')) || 0;
  };
  new ResizeObserver(fit).observe(frame);
  new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; }).observe(frame);
  // The view leans a little towards the pointer.
  frame.parentNode.addEventListener('pointermove', (event) => { want = (event.clientX / innerWidth - 0.5) * -0.3; });
  fit();
  function draw(now) {
    requestAnimationFrame(draw);
    const dt = Math.min(0.25, (now - last) / 1000 || 0);
    last = now;
    if (!seen || document.hidden || still.matches) return;
    clock += dt;
    lean += (want - lean) * (1 - Math.exp(-dt * 2));
    const cam = { x: 0, z: 6, dist: 150, yaw: Math.sin(clock * 0.06) * 0.4 + lean, pitch: 0.62 };
    const { viewProj, eye } = view(cam, canvas.width / canvas.height);
    if (shift) for (let i = 0; i < 16; i += 4) viewProj[i] += shift * viewProj[i + 3];
    scene.draw({ t: 0, clock, viewProj, eye, cam, duration: battle.DURATION });
    canvas.classList.add('is-live');
  }
  requestAnimationFrame(draw);
}
wake();
