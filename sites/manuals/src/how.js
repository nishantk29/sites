// "How it works": one explainer per kind of device, linked from every catalog model of that kind. A new kind is its words
// in src/how/<slug>.js, a line here, and its drawing in public/ink/how-<slug>.js; then run `npm run build-ink`.
import { GROUPS } from './groups.js';
import { FRAMES } from './generated/how-frames.js';
import espresso from './how/espresso-machine.js';
import washer from './how/washing-machine.js';
import fridge from './how/refrigerator.js';
import dishwasher from './how/dishwasher.js';
import television from './how/television.js';
import vacuum from './how/vacuum-cleaner.js';
import microwave from './how/microwave-oven.js';
import camera from './how/camera.js';
import laptop from './how/laptop.js';
import phone from './how/smartphone.js';
import headphones from './how/headphones.js';
import router from './how/wifi-router.js';
import printer from './how/inkjet-printer.js';
import cooler from './how/air-conditioner.js';
import thermostat from './how/thermostat.js';
import drill from './how/cordless-drill.js';
import speaker from './how/speaker.js';
import doorbell from './how/video-doorbell.js';
import plug from './how/smart-plug.js';
import watch from './how/smartwatch.js';
import bulb from './how/smart-bulb.js';
import mic from './how/microphone.js';
import gameConsole from './how/game-console.js';
import door from './how/door-sensor.js';
import engine from './how/car-engine.js';
import cooker from './how/pressure-cooker.js';
import mower from './how/lawn-mower.js';
import robot from './how/robot-vacuum.js';
import purifier from './how/air-purifier.js';
import mixer from './how/mixer.js';
import board from './how/single-board-computer.js';
import tracker from './how/tracker.js';
import keys from './how/keyboard.js';
import reader from './how/e-reader.js';
import stick from './how/streaming-stick.js';
import styler from './how/hair-styler.js';
import hub from './how/smart-hub.js';
import display from './how/smart-display.js';
import monitor from './how/monitor.js';
import bank from './how/power-bank.js';
import audio from './how/audio-interface.js';
import drums from './how/drum-machine.js';
import thermometer from './how/thermometer.js';
import blender from './how/blender.js';
import coffee from './how/coffee-maker.js';
import oven from './how/oven.js';
import dryer from './how/clothes-dryer.js';
import receiver from './how/receiver.js';
import disc from './how/disc-player.js';
import projector from './how/projector.js';
import camcorder from './how/camcorder.js';
import turntable from './how/turntable.js';
import vcr from './how/vcr.js';
import sewing from './how/sewing-machine.js';
import processor from './how/food-processor.js';
import scanner from './how/scanner.js';
import landline from './how/landline-phone.js';
import cassette from './how/cassette-deck.js';
import heater from './how/water-heater.js';
import dj from './how/dj-controller.js';

export const HOW = [washer, dryer, fridge, dishwasher, television, projector, disc, vcr, stick, display, gameConsole, phone, landline, reader, watch, bank, laptop, monitor, keys, board, printer, scanner, router, headphones, speaker, receiver, turntable, cassette, mic, audio, camera, camcorder, engine, vacuum, robot, purifier, styler, sewing, microwave, oven, cooker, blender, processor, coffee, cooler, heater, thermostat, thermometer, hub, doorbell, door, bulb, plug, tracker, drill, mower, dj, mixer, drums, espresso].map((h) => ({ ...h, art: `how-${h.slug}`, ...FRAMES[h.slug] }));

export const howFor = (category) => HOW.find((h) => h.categories.includes(category)) ?? null;
export const howBySlug = (slug) => HOW.find((h) => h.slug === slug) ?? null;
export const howTitle = (h) => `How ${h.name} works`;

// Group names that do not read well in the middle of a sentence as they are, and how many models a page lists.
const KINDS = { cars: 'car', tv: 'TV and game', dj: 'DJ and music', phones: 'phone and wearable' };
const SHOWN = 8;

// The whole drawing with its numbers on it, each a link to its step. public/ink/how-play.js moves the ink.
function figure(h) {
  const marks = h.marks.map(([x, y], i) => `<a class="how__mark" href="#step-${i + 1}" aria-label="${i + 1}. ${h.steps[i][0]}"><circle class="how__hit" cx="${x}" cy="${y}" r="44"/><circle cx="${x}" cy="${y}" r="21"/><text x="${x}" y="${y + 9}" font-size="27">${i + 1}</text></a>`).join('');
  return `<figure class="how__fig">
  <svg class="how__art" data-how="${h.slug}" viewBox="${h.view}" aria-label="${h.label}"><use href="/art/${h.art}.svg#ink"/>${marks}</svg>
  <button class="nk-btn nk-btn--secondary how__replay" type="button" hidden>Watch it work</button>
</figure>`;
}

// One part by itself, close up, framed on its own ink.
const close = (h, i) => `<svg class="how__close" viewBox="${h.close[i]}" aria-hidden="true" focusable="false"><use href="/art/${h.art}-parts.svg#p${i + 1}"/></svg>`;

export function howPage(h, models, esc) {
  const words = ([a, b]) => `<strong>${a}</strong> <span>${b}</span>`;
  const group = GROUPS.find((g) => g.slug === h.group);
  const manuals = `<li class="how__man" id="how-man"><h2>Find your manual</h2><ul class="links">${models.slice(0, SHOWN).map((e) => `<li><a href="/m/${e.brandSlug}/${e.modelSlug}">${esc(e.model.startsWith(e.brand) ? e.model : `${e.brand} ${e.model}`)}</a></li>`).join('')}<li><a href="/t/${group.slug}">${models.length ? 'More' : 'All'} ${KINDS[group.slug] ?? group.name.toLowerCase().replace(/s$/, '')} manuals</a></li></ul></li>`;
  const body = `<div class="how__top">
<section class="top">
  <h1>${howTitle(h)}</h1>
  <p class="lead">${h.lead}</p>
  <p class="how-link"><a href="#how-man">Find your manual</a></p>
</section>
${figure(h)}
</div>
<ol class="how__steps">${h.steps.map((step, i) => `<li id="step-${i + 1}">${close(h, i)}<p data-n="${i + 1}">${words(step)}</p></li>`).join('')}${manuals}</ol>
<section class="block" aria-labelledby="how-wrong"><h2 id="how-wrong">${h.wrong}</h2><ul class="how__fixes">${h.fixes.map((fix) => `<li>${close(h, fix[2] - 1)}<p>${words(fix)}</p></li>`).join('')}</ul></section>
<section class="block" aria-labelledby="how-first"><h2 id="how-first">Who made it first</h2><ol class="how__dates">${h.history.map((d) => `<li>${words(d)}</li>`).join('')}</ol><p class="sub">${h.others}</p></section>
<details class="how__sources"><summary>Sources</summary><ul class="links">${h.sources.map(([name, url]) => `<li><a href="${url}" rel="noopener noreferrer">${name}</a></li>`).join('')}</ul></details>`;
  return { title: `${howTitle(h)} | Manuals`, description: `${howTitle(h)}: a drawing with each part explained in plain words.`, body };
}

// Every explainer, as pictures with their names.
export const howList = (list = HOW) => `<ul class="types how__list">${list.map((h) => `<li><a href="/how/${h.slug}"><svg class="art" viewBox="${h.view}" aria-hidden="true" focusable="false"><use href="/art/${h.art}.svg#ink"/></svg><span class="types__name">${h.title}</span></a></li>`).join('')}</ul>`;

export const howIndex = () => ({
  title: 'How things work | Manuals',
  description: 'What is inside the machines at home, drawn part by part and explained in plain words.',
  body: `<section class="top"><h1>How things work</h1><p class="lead">Pick a machine and watch it come apart. Each part is numbered and explained in plain words, with what to try when it goes wrong.</p></section>
<section class="block" aria-label="Machines">${howList()}</section>`,
});
