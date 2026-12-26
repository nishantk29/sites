// Wards: the home page, the list of locks, and the way into and out of a lock (js/playing.js).
import { homeHtml, startMascot } from './home.js';
import { backStack, guardLeave, mountMenu, confirmSheet, painted } from './play.js';
import { makePlay, keyMark, clock, h } from './playing.js';
import { makeProgress } from './progress.js';
import { makeSound } from './sound.js';
import { LOCKS } from './locks/index.js';
import { ENDING } from './words.js';

const app = document.getElementById('app');
const progress = makeProgress(), sound = makeSound(progress.all);
const bench = new URLSearchParams(location.search).get('bench') || '';
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.fx === 'off';
const at = (id) => LOCKS.findIndex((l) => l.id === id);
const open = (i) => i === 0 || progress.of(LOCKS[i - 1].id).done || progress.of(LOCKS[i].id).done;
const upNext = () => { const i = LOCKS.findIndex((l) => !progress.of(l.id).done); return i < 0 ? 0 : i; };
let now = null; // the lock on screen

const stack = backStack({ onBack: (depth, screen) => show(depth === 0 ? 'home' : screen === 'play' ? 'levels' : screen || 'home') });
guardLeave({ inProgress: () => !!now?.busy(), goHome: async () => { await stack.reset(); show('home'); } });

// run: true picks up a saved run at its last mat
function play(i, { run = false, push = true } = {}) {
  now?.close();
  const L = LOCKS[i], saved = run ? progress.all.run : null, next = i + 1 < LOCKS.length ? i + 1 : null;
  now = makePlay({
    lock: L, next, ending: next === null ? ENDING : '', progress, sound, calm: calm(), bench, from: saved?.from, time0: saved?.time,
    on: { next: () => play(next, { push: false }), again: () => { progress.drop(); play(i, { push: false }); }, levels: toLevels, noPicture: () => { now = null; app.replaceChildren(sorry()); } },
  });
  app.replaceChildren(now.root);
  if (push) stack.push('play');
  mountMenu({
    mount: now.bar, stack,
    config: { items: ['home', 'newRound', 'help'], labels: { newRound: 'Start this lock again' }, hints: { newRound: 'Labels you found stay found' }, extra: [{ id: 'levels', label: 'Choose lock' }] },
    ctx: () => ({ inProgress: !!now?.busy(), roundOver: true }),
    on: { newRound: () => { progress.drop(); play(i, { push: false }); }, levels: toLevels },
  });
  sound.open(); // here, inside the tap, or an iPhone keeps it silent
  const shown = now; globalThis.wards = undefined;
  painted().then(() => { if (now === shown && now.start()) globalThis.wards = bench ? now.hand : undefined; });
}
async function toLevels() { await stack.reset(); show('levels'); stack.push('levels'); }

const sorry = () => h('main', { class: 'wd-page', id: 'main' }, h('h1', {}, 'This browser can’t draw the game'),
  h('p', {}, 'Wards needs WebGL 2, which is turned off or missing here. A newer version of Safari, Chrome, Edge or Firefox will play it.'),
  h('a', { class: 'f-btn f-btn--primary', href: '/' }, 'Back to Wards'));

const screens = {
  home() {
    const run = progress.all.run, begun = progress.begun(), i = upNext(), all = LOCKS.every((l) => progress.of(l.id).done);
    const main = document.adoptNode(new DOMParser().parseFromString(homeHtml({
      title: 'Wards',
      tagline: 'Solve twelve great locks from the inside.',
      facts: ['1 player', `${LOCKS.length} locks`, 'Plays offline'],
      primary: run && at(run.id) >= 0 ? { label: 'Carry on', act: 'resume', detail: `${LOCKS[at(run.id)].name}, where you left it` } : { label: !begun ? 'Start' : all ? 'Play again' : `Play ${LOCKS[i].name}`, act: 'play' },
      secondary: [{ label: 'Choose lock', act: 'levels' }],
    }), 'text/html').body.firstElementChild);
    main.querySelector('[data-act="play"]')?.addEventListener('click', () => play(i));
    main.querySelector('[data-act="resume"]')?.addEventListener('click', () => play(at(run.id), { run: true }));
    main.querySelector('[data-act="levels"]').addEventListener('click', () => go('levels'));
    return main;
  },
  levels() {
    const stop = (L, i) => {
      const q = progress.of(L.id), ok = open(i), run = progress.all.run?.id === L.id;
      const words = !ok ? `Open ${LOCKS[i - 1].name} first` : q.done ? `Opened in ${clock(q.time)}` : run ? 'You’re part of the way in' : 'Not opened yet';
      return h('li', {}, h('button', { class: 'wd-stop', type: 'button', disabled: !ok, onclick: () => play(i, { run }) },
        h('img', { src: `/art/${L.id}.webp`, alt: '', width: 640, height: 480, loading: i > 1 ? 'lazy' : 'eager' }),
        h('span', { class: 'wd-stop__name' }, L.name), h('span', { class: 'wd-count' }, keyMark(), h('span', { 'aria-label': `${q.keys.length} of 3 labelled keys` }, `${q.keys.length} of 3`)),
        h('span', { class: 'wd-stop__words' }, words)));
    };
    return h('main', { class: 'wd-page', id: 'main', tabindex: '-1' }, h('h1', {}, 'Choose a lock'),
      h('p', {}, 'Each lock has three labelled keys hidden inside. Once you find one it stays found.'),
      h('ol', { class: 'wd-route' }, LOCKS.map(stop)),
      progress.begun() ? h('button', { class: 'f-btn f-btn--secondary', type: 'button', onclick: erase }, 'Erase my progress') : null);
  },
};
async function erase() {
  if (!(await confirmSheet({ title: 'Erase your progress?', body: 'Every opened lock, key and best time is forgotten. This can’t be undone.', ok: 'Erase it', cancel: 'Keep it', danger: true, stack }))) return;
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
