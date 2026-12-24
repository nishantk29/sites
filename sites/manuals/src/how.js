// "How it works": one explainer per kind of device, linked from every catalog model of that kind. A new kind is one
// entry in HOW, its drawing in public/ink/how-<slug>.js and a line in tools/ink/how.mjs.
import { MARKS as ESPRESSO, espresso } from '../public/ink/how-espresso.js';

// A 3 by 2 box, with a little room, round everything a drawing inked. The pen writes moves from where it is in small
// letters, so the path is walked to find where it goes.
function frame(path) {
  const xs = [], ys = [];
  let x = 0, y = 0, sx = 0, sy = 0;
  for (const [, cmd, rest] of path.matchAll(/([a-z])([^a-z]*)/gi)) {
    const n = (rest.match(/-?(\d+(\.\d+)?|\.\d+)/g) || []).map(Number), rel = cmd !== cmd.toUpperCase();
    if (cmd === 'z' || cmd === 'Z') { [x, y] = [sx, sy]; continue; }
    const size = { m: 2, l: 2, q: 4, c: 6 }[cmd.toLowerCase()];
    for (let i = 0; i < n.length; i += size) {
      const [ox, oy] = rel ? [x, y] : [0, 0];
      for (let k = 0; k < size; k += 2) { xs.push(ox + n[i + k]); ys.push(oy + n[i + k + 1]); }
      [x, y] = [xs.at(-1), ys.at(-1)];
      if (cmd.toLowerCase() === 'm') [sx, sy] = [x, y];
    }
  }
  const left = Math.min(...xs), top = Math.min(...ys), across = Math.max(...xs) - left, down = Math.max(...ys) - top;
  const wide = Math.max(across, down * 1.5, 110) + 14;
  return [left + across / 2 - wide / 2, top + down / 2 - wide / 3, wide, wide / 1.5].map(Math.round).join(' ');
}

const HOW = [
  {
    category: 'Espresso Machine',
    slug: 'espresso-machine',
    art: 'how-espresso',
    name: 'an espresso machine',
    marks: ESPRESSO,
    // The part of the 640 by 480 sheet the drawing fills, so it shows as large as it can.
    view: [66, 44, 540, 428],
    // Which part's close look goes with each fault, counting the steps from 0.
    close: ESPRESSO.map((_, i) => frame(espresso(0, 0, i).path)),
    fixClose: [5, 4, 3],
    label: 'A pump espresso machine with its side cut away, showing the tank, pump, valve, heating coil, coffee, cup and steam wand.',
    lead: 'It pushes very hot water through finely ground coffee, hard and fast. This is the common home machine with an electric pump.',
    steps: [
      ['Water tank', 'Cold water waits here.'],
      ['Pump', 'A magnet flicks a small piston back and forth 50 or 60 times a second. That is the hum you hear.'],
      ['Relief valve', 'The pump can push harder than coffee needs, often up to 15 bar. This spring valve opens and sends the extra back to the tank, so the coffee gets about 9 bar. That is nine times the pressure of the air around you.'],
      ['Heating coil', 'Water warms as it runs through a hot tube, to about 90 to 96 °C (195 to 205 °F). Just below boiling, so it does not scorch the coffee.'],
      ['Coffee', 'Fine grounds are pressed into a metal basket with a handle, called the portafilter. The packed coffee pushes back against the water, and that builds the pressure.'],
      ['Cup', 'A shot takes about 20 to 30 seconds. The pressure leaves a tan foam on top, called crema.'],
      ['Steam wand', 'For milk, the heater runs hotter and turns water into steam. The steam heats the milk and whips air into it.'],
    ],
    fixes: [
      ['It runs out fast and tastes thin or sour', 'The water is getting through too easily. Grind finer, or use a little more coffee.'],
      ['It only drips and tastes bitter', 'The water is stuck. Grind coarser, or press less hard.'],
      ['It has slowly got weaker over months', 'Minerals from tap water can coat the inside of the heater and narrow the pipes. Descale it the way your manual says.'],
    ],
    history: [
      ['1884', 'Angelo Moriondo of Turin patented a steam coffee machine. It made coffee in bulk, not cup by cup.'],
      ['1901', 'Luigi Bezzera of Milan patented a machine that made single cups.'],
      ['1947', 'Achille Gaggia patented a lever and spring that pushed water through much harder. That brought the crema.'],
      ['1961', 'The Faema E61 let an electric pump do the pushing.'],
    ],
    others: 'Café machines use bigger boilers and a different pump. Lever machines, pod machines and stovetop moka pots work in other ways. Your manual has the details of yours.',
    sources: [
      ['Specialty Coffee Association: water heat, pressure and shot time', 'https://sca.coffee/sca-news/25-magazine/issue-3/defining-ever-changing-espresso-25-magazine-issue-3-zyx36'],
      ['Kaffeemacher: how a vibration pump works', 'https://kaffeemacher.ch/en/blogs/kaffeewissen/vibration-pump-rotary-pump'],
      ['Isegoria: the pump and the relief valve', 'https://theisegoria.github.io/espresso-machines'],
      ['Smithsonian: the long history of the espresso machine', 'https://www.smithsonianmag.com/arts-culture/the-long-history-of-the-espresso-machine-126012814/'],
      ['Gaggia: our history', 'https://www.gaggia.com/our-history'],
      ['Koku Coffee: espresso machines from 1884 to today', 'https://kokucoffee.com/history-of-espresso-machines/'],
    ],
  },
];

export const howFor = (category) => HOW.find((h) => h.category === category) ?? null;
export const howBySlug = (slug) => HOW.find((h) => h.slug === slug) ?? null;
export const howTitle = (h) => `How ${h.name} works`;

// The whole drawing with its numbers on it, each a link to its step. public/ink/how-play.js moves the ink.
function figure(h) {
  const marks = h.marks.map(([x, y], i) => `<a class="how__mark" href="#step-${i + 1}" aria-label="${i + 1}. ${h.steps[i][0]}"><circle class="how__hit" cx="${x}" cy="${y}" r="36"/><circle cx="${x}" cy="${y}" r="21"/><text x="${x}" y="${y + 9}" font-size="27">${i + 1}</text></a>`).join('');
  return `<figure class="how__fig">
  <svg class="how__art" data-how="${h.art}" viewBox="${h.view.join(' ')}" aria-label="${h.label}"><use href="/art/${h.art}.svg#ink"/>${marks}</svg>
  <button class="nk-btn nk-btn--secondary how__replay" type="button" hidden>Watch it work</button>
</figure>`;
}

// One part by itself, close up, framed on its own ink.
const close = (h, i) => `<svg class="how__close" viewBox="${h.close[i]}" aria-hidden="true" focusable="false"><use href="/art/${h.art}.svg#p${i + 1}"/></svg>`;

export function howPage(h, models, esc) {
  const words = ([a, b]) => `<strong>${a}</strong> <span>${b}</span>`;
  const manuals = models.length ? `<li class="how__man" id="how-man"><h2>Find your manual</h2><ul class="links">${models.map((e) => `<li><a href="/m/${e.brandSlug}/${e.modelSlug}">${esc(e.brand)} ${esc(e.model)}</a></li>`).join('')}</ul></li>` : '';
  const body = `<div class="how__top">
<section class="top">
  <h1>${howTitle(h)}</h1>
  <p class="lead">${h.lead}</p>
  ${models.length ? `<p class="how-link"><a href="#how-man">Find your manual</a></p>` : ''}
</section>
${figure(h)}
</div>
<ol class="how__steps">${h.steps.map((step, i) => `<li id="step-${i + 1}">${close(h, i)}<p data-n="${i + 1}">${words(step)}</p></li>`).join('')}${manuals}</ol>
<section class="block" aria-labelledby="how-wrong"><h2 id="how-wrong">If your coffee comes out wrong</h2><ul class="how__fixes">${h.fixes.map((fix, i) => `<li>${close(h, h.fixClose[i])}<p>${words(fix)}</p></li>`).join('')}</ul></section>
<section class="block" aria-labelledby="how-first"><h2 id="how-first">Who made it first</h2><ol class="how__dates">${h.history.map((d) => `<li>${words(d)}</li>`).join('')}</ol><p class="sub">${h.others}</p></section>
<details class="how__sources"><summary>Sources</summary><ul class="links">${h.sources.map(([name, url]) => `<li><a href="${url}" rel="noopener noreferrer">${name}</a></li>`).join('')}</ul></details>`;
  return { title: `${howTitle(h)} | Manuals`, description: `${howTitle(h)}: a drawing with each part explained in plain words.`, body };
}
