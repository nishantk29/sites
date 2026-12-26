// Lines Down: the home page, the list of levels, and the way into and out of a level (js/playing.js).
import { homeHtml, startMascot } from './home.js';
import { backStack, guardLeave, mountMenu, confirmSheet, painted } from './play.js';
import { makePlay, insulator, clock, h } from './playing.js';
import { makeProgress } from './progress.js';
import { makeSound } from './sound.js';
import { LEVELS, WORLDS, worldOf } from './levels/index.js';

const app = document.getElementById('app');
const LINES = {
  'low-terrace': 'A storm has put out the whole valley. Ines is the last lineworker on shift.',
  'washing-day': 'Nobody had time to bring the washing in.',
  'mill-race': 'The mill wheels never stopped turning. Ride them.',
  'the-bailiff': 'The birds have been taking the copper. This one calls it rent.',
  'ferry-cable': 'The river took the road. The ferry hook still runs.',
  'cable-cars': 'Built for mail and goats. They sink under a person.',
  'under-the-bridge': 'The painters left their ropes behind. So use them.',
  'the-toll': 'A heron has the bridge. Nobody crosses without paying.',
  'snow-fence': 'Above the trees the snow has buried the posts.',
  'hut-to-hut': 'Every hut has a stove. It’s a long way between them.',
  penstock: 'The water still comes down. Nobody has been here to shut it off.',
  'turbine-hall': 'The belts run and the blades turn, and none of it for anyone.',
  'live-side': 'Half the wires in here are carrying. Watch which half.',
  'the-collector': 'Every coil the valley lost is in one nest.',
  whiteout: 'The only way over is through it.',
  'the-auditor': 'An owl keeps the count up here. It dislikes changes.',
};
const progress = makeProgress(), sound = makeSound(progress.all);
const bench = new URLSearchParams(location.search).get('bench') || '';
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.fx === 'off';
const at = (id) => LEVELS.findIndex((l) => l.id === id);
const open = (i) => i === 0 || progress.of(LEVELS[i - 1].id).done || progress.of(LEVELS[i].id).done;
const upNext = () => { const i = LEVELS.findIndex((l) => !progress.of(l.id).done); return i < 0 ? 0 : i; };
let now = null; // the level on screen

const stack = backStack({ onBack: (depth, screen) => show(depth === 0 ? 'home' : screen === 'play' ? 'levels' : screen || 'home') });
guardLeave({ inProgress: () => !!now?.busy(), goHome: async () => { await stack.reset(); show('home'); } });

// run: true picks up a saved run at its last pole
function play(i, { run = false, push = true } = {}) {
  now?.close();
  const L = LEVELS[i], q = progress.of(L.id), saved = run ? progress.all.run : null;
  const next = i + 1 < LEVELS.length ? i + 1 : null;
  now = makePlay({
    level: L, line: LINES[L.id], next, ending: worldOf(L).ending(next !== null), progress, sound, calm: calm(), bench,
    from: { lit: q.lit, glass: q.glass.length ? q.glass : undefined, ...(saved ? { post: saved.post, falls: saved.falls, time: saved.time } : {}) },
    on: { next: () => play(next, { push: false }), again: () => { progress.drop(); play(i, { push: false }); }, levels: toLevels, noPicture: () => { now = null; app.replaceChildren(sorry()); } },
  });
  app.replaceChildren(now.root);
  if (push) stack.push('play');
  mountMenu({
    mount: now.bar, stack,
    config: { items: ['home', 'newRound', 'help'], labels: { newRound: 'Start the level again' }, hints: { newRound: 'Bulbs you lit stay lit' }, extra: [{ id: 'levels', label: 'Choose level' }] },
    ctx: () => ({ inProgress: !!now?.busy(), roundOver: true }),
    on: { newRound: () => { progress.drop(); play(i, { push: false }); }, levels: toLevels },
  });
  sound.open(); // here, inside the tap, or an iPhone keeps it silent
  const shown = now; globalThis.linesDown = undefined;
  painted().then(() => { if (now === shown && now.start()) globalThis.linesDown = bench ? now.hand : undefined; });
}
async function toLevels() { await stack.reset(); show('levels'); stack.push('levels'); }

const sorry = () => h('main', { class: 'ld-page', id: 'main' }, h('h1', {}, 'This browser can’t draw the game'),
  h('p', {}, 'Lines Down needs WebGL 2, which is turned off or missing here. A newer version of Safari, Chrome, Edge or Firefox will play it.'),
  h('a', { class: 'f-btn f-btn--primary', href: '/' }, 'Back to Lines Down'));

const screens = {
  home() {
    const run = progress.all.run, begun = progress.begun(), i = upNext(), all = LEVELS.every((l) => progress.of(l.id).done);
    const main = document.adoptNode(new DOMParser().parseFromString(homeHtml({
      title: 'Lines Down',
      tagline: 'Ride the wires and light the towns back up.',
      facts: ['1 player', `${LEVELS.length} levels`, 'Plays offline'],
      primary: run && at(run.id) >= 0 ? { label: `Carry on in ${LEVELS[at(run.id)].name}`, act: 'resume', detail: `From pole ${run.post + 1} of ${LEVELS[at(run.id)].posts.length}` } : { label: !begun ? 'Start' : all ? 'Play again' : `Play ${LEVELS[i].name}`, act: 'play' },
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
      const words = !ok ? `Finish ${LEVELS[i - 1].name} first` : q.lit.length || q.done ? `${q.lit.length} of ${L.bulbs.length} bulbs lit${q.done ? `, best time ${clock(q.time)}` : ''}` : `${L.bulbs.length} bulbs to light`;
      return h('li', {}, h('button', { class: 'ld-stop', type: 'button', disabled: !ok, 'data-lit': q.done, onclick: () => play(i, { run }) },
        h('img', { src: `/art/${L.id}.webp`, alt: '', width: 640, height: 360, loading: i > 1 ? 'lazy' : 'eager' }),
        h('span', { class: 'ld-stop__name' }, L.name), h('span', { class: 'ld-stop__words' }, words),
        h('span', { class: 'ld-glasses', role: 'img', 'aria-label': `${q.glass.filter(Boolean).length} of ${L.glass.length} glass insulators` }, L.glass.map((g, n) => insulator(g.colour, q.glass[n])))));
    };
    return h('main', { class: 'ld-page', id: 'main', tabindex: '-1' }, h('h1', {}, 'Choose a level'),
      h('p', {}, 'Each level hides three glass insulators. Bulbs you light stay lit.'),
      WORLDS.flatMap((w) => [h('h2', { class: 'ld-world' }, w.name), h('ol', { class: 'ld-route' }, w.levels.map((L) => stop(L, at(L.id))))]),
      progress.begun() ? h('button', { class: 'f-btn f-btn--secondary ld-erase', type: 'button', onclick: erase }, 'Erase my progress') : null);
  },
};
async function erase() {
  if (!(await confirmSheet({ title: 'Erase your progress?', body: 'Every level goes dark again. This can’t be undone.', ok: 'Erase it', cancel: 'Keep it', danger: true, stack }))) return;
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
