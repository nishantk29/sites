// "How it works": one explainer per kind of device, linked from every catalog model of that kind. A new kind is one
// entry in HOW, its drawing in public/ink/how-<slug>.js and a line in tools/ink/how.mjs.
import { MARKS as ESPRESSO } from '../public/ink/how-espresso.js';

const HOW = [
  {
    category: 'Espresso Machine',
    slug: 'espresso-machine',
    art: 'how-espresso',
    name: 'an espresso machine',
    marks: ESPRESSO,
    // The part of the 640 by 480 sheet the drawing fills, so it shows as large as it can.
    view: [66, 44, 540, 428],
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

// The drawing with its numbers on it. The ink is the still; public/ink/how-play.js moves it.
function figure(h) {
  const marks = h.marks.map(([x, y], i) => `<g class="how__mark"><circle cx="${x}" cy="${y}" r="21"/><text x="${x}" y="${y + 9}" font-size="27">${i + 1}</text></g>`).join('');
  return `<figure class="how__fig">
  <svg class="how__art" data-how="${h.art}" viewBox="${h.view.join(' ')}" role="img" aria-label="${h.label}"><use href="/art/${h.art}.svg#ink"/>${marks}</svg>
  <button class="nk-btn nk-btn--secondary how__replay" type="button" hidden>Watch it work</button>
</figure>`;
}

export function howPage(h, models, esc) {
  const list = (items) => items.map(([a, b]) => `<li><strong>${a}</strong> <span>${b}</span></li>`).join('');
  const body = `<section class="top">
  <h1>${howTitle(h)}</h1>
  <p class="lead">${h.lead}</p>
</section>
<div class="how">
${figure(h)}
<ol class="how__steps">${list(h.steps)}</ol>
</div>
<section class="block" aria-labelledby="how-wrong"><h2 id="how-wrong">If your coffee comes out wrong</h2><ul class="how__notes">${list(h.fixes)}</ul></section>
<section class="block" aria-labelledby="how-first"><h2 id="how-first">Who made it first</h2><ol class="how__dates">${list(h.history)}</ol><p class="sub">${h.others}</p></section>
${models.length ? `<section class="block" aria-labelledby="how-man"><h2 id="how-man">Find your manual</h2><ul class="links">${models.map((e) => `<li><a href="/m/${e.brandSlug}/${e.modelSlug}">${esc(e.brand)} ${esc(e.model)}</a></li>`).join('')}</ul></section>` : ''}
<section class="block" aria-labelledby="how-src"><h2 id="how-src">Sources</h2><ul class="links">${h.sources.map(([name, url]) => `<li><a href="${url}" rel="noopener noreferrer">${name}</a></li>`).join('')}</ul></section>`;
  return { title: `${howTitle(h)} | Manuals`, description: `${howTitle(h)}: a drawing with each part explained in plain words.`, body };
}
