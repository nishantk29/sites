// On the Hour: the home page, the list of hours, and the way into and out of a level (js/playing.js).
import { homeHtml, startMascot } from './home.js';
import { backStack, guardLeave, mountMenu, confirmSheet, painted } from './play.js';
import { makePlay, doorMark, clock, h } from './playing.js';
import { makeProgress } from './progress.js';
import { makeSound } from './sound.js';
import { LEVELS, PARTS } from './levels/index.js';

const app = document.getElementById('app');
const LINES = {
  observatory: 'Bas sets his watch by the stars. The city sets its clocks by Bas.',
  roofs: 'The streets are locked at this hour. The roofs never are.',
  bakers: 'The ovens are lit and every chimney is hot.',
  dock: 'The tide won’t wait to be told the time. The cranes might.',
  trams: 'No tram runs until the depot has the time. Use the rails.',
  bell: 'The bell needs winding. The way up is through the works.',
  aqueduct: 'Someone has opened the sluice early.',
  rush: 'The whole city has come out at once, with carts.',
  exchange: 'Money is made here by the second. They would like the right ones.',
  glasshouse: 'Walk softly. Better still, run.',
  works: 'The belts start at eleven, whoever is standing on them.',
  noon: 'One watch, one run and a gun on the hill that fires at twelve.',
};
const ENDING = 'The gun goes off, and every clock in the city agrees with it. Tomorrow they’ll all be a little wrong again.';
const progress = makeProgress(), sound = makeSound(progress.all);
const bench = new URLSearchParams(location.search).get('bench') || '';
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.fx === 'off';
const at = (id) => LEVELS.findIndex((l) => l.id === id);
const open = (i) => i === 0 || progress.of(LEVELS[i - 1].id).done || progress.of(LEVELS[i].id).done;
const upNext = () => { const i = LEVELS.findIndex((l) => !progress.of(l.id).done); return i < 0 ? 0 : i; };
let now = null; // the level on screen

const stack = backStack({ onBack: (depth, screen) => show(depth === 0 ? 'home' : screen === 'play' ? 'levels' : screen || 'home') });
guardLeave({ inProgress: () => !!now?.busy(), goHome: async () => { await stack.reset(); show('home'); } });

// run: true picks up a saved run at its last clock
function play(i, { run = false, push = true } = {}) {
  now?.close();
  const L = LEVELS[i], q = progress.of(L.id), saved = run ? progress.all.run : null, next = i + 1 < LEVELS.length ? i + 1 : null;
  now = makePlay({
    level: L, line: LINES[L.id], next, ending: next === null ? ENDING : '', progress, sound, calm: calm(), bench,
    from: { door: q.door, ...(saved || {}) },
    on: { next: () => play(next, { push: false }), again: () => { progress.drop(); play(i, { push: false }); }, levels: toLevels, noPicture: () => { now = null; app.replaceChildren(sorry()); } },
  });
  app.replaceChildren(now.root);
  if (push) stack.push('play');
  mountMenu({
    mount: now.bar, stack,
    config: { items: ['home', 'newRound', 'help'], labels: { newRound: 'Start the level again' }, hints: { newRound: 'Doors you reached keep the time' }, extra: [{ id: 'levels', label: 'Choose level' }] },
    ctx: () => ({ inProgress: !!now?.busy(), roundOver: true }),
    on: { newRound: () => { progress.drop(); play(i, { push: false }); }, levels: toLevels },
  });
  sound.open(); // here, inside the tap, or an iPhone keeps it silent
  const shown = now; globalThis.onTheHour = undefined;
  painted().then(() => { if (now === shown && now.start()) globalThis.onTheHour = bench ? now.hand : undefined; });
}
async function toLevels() { await stack.reset(); show('levels'); stack.push('levels'); }

const sorry = () => h('main', { class: 'oh-page', id: 'main' }, h('h1', {}, 'This browser can’t draw the game'),
  h('p', {}, 'On the Hour needs WebGL 2, which is turned off or missing here. A newer version of Safari, Chrome, Edge or Firefox will play it.'),
  h('a', { class: 'f-btn f-btn--primary', href: '/' }, 'Back to On the Hour'));

const screens = {
  home() {
    const run = progress.all.run, begun = progress.begun(), i = upNext(), all = LEVELS.every((l) => progress.of(l.id).done);
    const main = document.adoptNode(new DOMParser().parseFromString(homeHtml({
      title: 'On the Hour',
      tagline: 'Run the right time across the city.',
      facts: ['1 player', `${LEVELS.length} levels`, 'Plays offline'],
      primary: run && at(run.id) >= 0 ? { label: `Carry on at ${LEVELS[at(run.id)].name}`, act: 'resume', detail: `From clock ${run.clock + 1} of ${LEVELS[at(run.id)].clocks.length}` } : { label: !begun ? 'Start' : all ? 'Play again' : `Play ${LEVELS[i].name}`, act: 'play' },
      secondary: [{ label: 'Choose level', act: 'levels' }],
    }), 'text/html').body.firstElementChild);
    main.querySelector('[data-act="play"]')?.addEventListener('click', () => play(i));
    main.querySelector('[data-act="resume"]')?.addEventListener('click', () => play(at(run.id), { run: true }));
    main.querySelector('[data-act="levels"]').addEventListener('click', () => go('levels'));
    return main;
  },
  levels() {
    const stop = (L, i) => {
      const q = progress.of(L.id), ok = open(i), run = progress.all.run?.id === L.id;
      const words = !ok ? `Finish ${LEVELS[i - 1].name} first` : q.done ? `Best time ${clock(q.time)}` : run ? 'You’re part of the way there' : 'Not run yet';
      return h('li', {}, h('button', { class: 'oh-stop', type: 'button', disabled: !ok, 'data-done': q.done, onclick: () => play(i, { run }) },
        h('img', { src: `/art/${L.id}.webp`, alt: '', width: 640, height: 360, loading: i > 1 ? 'lazy' : 'eager' }),
        h('span', { class: 'oh-stop__name' }, L.name), h('span', { class: 'oh-count' }, doorMark(), h('span', { 'aria-label': `${q.door.length} of ${L.doors.length} doors` }, `${q.door.length} of ${L.doors.length}`)),
        h('span', { class: 'oh-stop__words' }, `${L.place}. ${words}`)));
    };
    return h('main', { class: 'oh-page', id: 'main', tabindex: '-1' }, h('h1', {}, 'Choose an hour'),
      h('p', {}, 'Every level has doors waiting for the right time. Once you reach a door it stays reached.'),
      PARTS.flatMap((w) => [h('h2', { class: 'oh-part' }, w.name), h('ol', { class: 'oh-route' }, w.levels.map((L) => stop(L, at(L.id))))]),
      progress.begun() ? h('button', { class: 'f-btn f-btn--secondary', type: 'button', onclick: erase }, 'Erase my progress') : null);
  },
};
async function erase() {
  if (!(await confirmSheet({ title: 'Erase your progress?', body: 'Every door and best time is forgotten. This can’t be undone.', ok: 'Erase it', cancel: 'Keep it', danger: true, stack }))) return;
  Object.assign(progress.all, { levels: {}, run: null }); progress.write(); show('levels');
}

function show(name) {
  now?.close(); now = null;
  app.replaceChildren(screens[name]());
  if (name !== 'home') app.firstElementChild.focus({ preventScroll: true });
  scrollTo(0, 0);
}
function go(name) { show(name); stack.push(name); }
startMascot();
show('home');

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
