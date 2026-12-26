// The home screen, loading the map, and moving between home and the drive. The drive itself is drive.js.
// The play helpers (js/play.js, docs/design-standard.md "Play helpers") save the drive, make Back step through screens,
// ask before leaving, and put the game's choices in the menu.
import { homeHtml, startMascot } from './home.js';
import { savedGame, backStack, guardLeave, mountMenu, painted } from './play.js';
import { makeDrive } from './drive.js';
import { makeStage } from './draw/stage.js';
import { clock } from './core/rules.js';
import { EMBLEM } from './art.js';

const app = document.getElementById('app');
const saved = savedGame({ key: 'right-of-way', version: 1 });
const query = new URLSearchParams(location.search);
const PEDAL = 'row:pedal';
let drive = null; // the drive on screen, or null on the home screen
let picture = null; // the canvas and everything drawn once for it, kept between drives

const remember = (v) => { try { localStorage.setItem(PEDAL, v ? '1' : ''); } catch { /* storage blocked */ } };
const pedal = () => { try { return localStorage.getItem(PEDAL) === '1'; } catch { return false; } };
const pedalWords = () => (pedal()
  ? { label: 'Accelerate for me', hint: 'The car speeds up by itself' }
  : { label: 'Use my own accelerator', hint: 'Adds a Go button' });
const page = (html) => document.adoptNode(new DOMParser().parseFromString(html, 'text/html').body.firstElementChild);

let loading = null;
const load = () => (loading ||= fetch('/data/dubai.json')
  .then((r) => { if (!r.ok) throw new Error(`map ${r.status}`); return r.json(); })
  .then((data) => {
    const canvas = document.createElement('canvas');
    canvas.className = 'row-view';
    canvas.setAttribute('aria-label', 'The road ahead, seen from behind your car');
    canvas.setAttribute('role', 'img');
    const stage = makeStage(canvas, data);
    return stage && { canvas, stage };
  })
  .catch((e) => { loading = null; throw e; }));

const stack = backStack({ onBack: () => show('home') });
guardLeave({ inProgress: () => !!drive?.busy(), goHome: async () => { await stack.reset(); show('home'); } });

function sorry(text) {
  return page(`<main class="f-textpage" id="main"><h1>The road didn’t load</h1><p>${text}</p><p><a class="f-btn f-btn--primary" href="/">Try again</a></p></main>`);
}

async function play({ resume = false, push = true } = {}) {
  const record = resume ? saved.load() : null;
  if (!resume) saved.clear();
  close();
  app.replaceChildren(page('<main class="row-wait" id="main"><p role="status">Building the city…</p></main>'));
  if (push) stack.push('play');
  await painted();
  try { picture = picture || await load(); } catch { app.replaceChildren(sorry('Check your connection, then try again.')); return; }
  if (!picture) { app.replaceChildren(sorry('This browser can’t draw the game. A newer version of Safari, Chrome, Edge or Firefox will.')); return; }
  if (!app.querySelector('.row-wait')) return; // left while it was loading
  drive = makeDrive({
    ...picture, pedal: pedal(), saved, resume: record,
    bench: query.has('bench'), showFps: query.has('fps'),
    onAgain: () => play({ push: false }), onHome: home,
  });
  const bar = document.createElement('div');
  bar.className = 'f-playbar row-bar';
  drive.root.append(bar);
  app.replaceChildren(drive.root);
  const choice = { id: 'pedal', ...pedalWords() };
  mountMenu({
    mount: bar, stack,
    config: { items: ['home', 'newRound', 'help'], labels: { newRound: 'Start again' }, hints: { newRound: 'From the Trade Centre' }, extra: [choice] },
    ctx: () => ({ inProgress: !!drive?.busy(), roundOver: true }),
    on: {
      home, newRound: () => play({ push: false }),
      pedal: () => { remember(!pedal()); drive.setPedal(pedal()); Object.assign(choice, pedalWords()); },
    },
  });
  drive.start();
}

function close() {
  drive?.close();
  drive = null;
}
async function home() {
  await stack.reset();
  show('home');
}

function show() {
  close();
  const record = saved.load();
  const main = page(homeHtml({
    title: 'Right of Way',
    tagline: 'Drive Sheikh Zayed Road past the towers of Dubai.',
    emblem: EMBLEM,
    facts: ['1 player', '3.6 km', 'Plays offline'],
    primary: record ? { label: 'Carry on driving', act: 'resume', detail: `${clock(record.t)} on the clock` } : { label: 'Start driving', act: 'play' },
    secondary: record ? [{ label: 'Start again', act: 'play' }] : [],
  }));
  main.querySelector('[data-act="play"]').addEventListener('click', () => play());
  main.querySelector('[data-act="resume"]')?.addEventListener('click', () => play({ resume: true }));
  app.replaceChildren(main);
  window.scrollTo(0, 0);
  load().catch(() => {}); // fetch the map while the home screen is read, so the drive starts at once
}
startMascot();
show();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
