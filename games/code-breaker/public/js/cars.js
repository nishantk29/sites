// The wagons, drawn as SVG strings. Each car differs in name, letter, shape and colour, so colour is never the only clue.
import { CARS } from './engine.js';

const INK = '#14161f';
const wheels = `<g class="ro-steel" fill="${INK}"><circle cx="13" cy="39" r="5"/><circle cx="35" cy="39" r="5"/></g>`;
const bed = `<rect class="ro-steel" x="2" y="31" width="44" height="4" rx="1.5" fill="${INK}"/>`;
const tag = (letter) => `<circle cx="24" cy="21" r="8.5" fill="#fff" stroke="${INK}" stroke-width="1.5"/><text x="24" y="25.2" text-anchor="middle" font-family="Geist,system-ui,sans-serif" font-weight="800" font-size="12" fill="${INK}">${letter}</text>`;
const paint = (d, fill) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>`;

const BODIES = [
  // coal: a hopper heaped high
  paint('M8 13c3-5 7-2 9-6 4-3 6 2 10 0s5 3 9 3l4 3z', '#4a4d5a') + paint('M3 13h42l-7 18H10z', '#f2605f'),
  // milk: a tank
  paint('M10 11h28c5 0 8 4.500 8 10s-3 10-8 10H10c-5 0-8-4.500-8-10s3-10 8-10z', '#8fc2ff') + paint('M19 6h10v5H19z', '#8fc2ff'),
  // post: a closed van with a pitched roof
  paint('M3 14 24 6l21 8z', '#c9342f') + paint('M5 14h38v17H5z', '#f4d14f'),
  // logs: three trunks end on
  `<g fill="#c58a52" stroke="${INK}" stroke-width="1.5"><circle cx="11" cy="23" r="8"/><circle cx="37" cy="23" r="8"/><circle cx="24" cy="20" r="11"/></g>`,
  // hay: stacked bales
  paint('M4 18h19v13H4zM25 18h19v13H25zM14 6h20v12H14z', '#e9c24a'),
  // sheep: a slatted pen with a woolly top
  `<g fill="#fff" stroke="${INK}" stroke-width="1.5"><circle cx="13" cy="12" r="5"/><circle cx="24" cy="10" r="6"/><circle cx="35" cy="12" r="5"/></g>` + paint('M4 14h40v17H4z', '#43c783') + `<path d="M11 14v17M37 14v17" stroke="${INK}" stroke-width="1.5"/>`,
  // ice: a block
  paint('M7 9h34l4 6v16H3V15z', '#c6b2ff') + `<path d="M3 15h42" stroke="${INK}" stroke-width="1.5"/>`,
];

export const carSvg = (id) => `<svg class="ro-car-art" viewBox="0 0 48 45" aria-hidden="true" focusable="false">${BODIES[id]}${tag(CARS[id].letter)}${bed}${wheels}</svg>`;

export const engineSvg = () => `<svg class="ro-engine-art" viewBox="0 0 48 45" aria-hidden="true" focusable="false">`
  + paint('M4 30V18h6V9h6v9h10v12z', '#ffc20e') + paint('M26 30V6h18v24z', '#ffc20e') + paint('M30 11h10v8H30z', '#fff') + paint('M9 5h8v4H9z', INK)
  + `<rect class="ro-steel" x="2" y="30" width="44" height="5" rx="1.5" fill="${INK}"/><g class="ro-steel" fill="${INK}"><circle cx="11" cy="39" r="5"/><circle cx="24" cy="39" r="5"/><circle cx="37" cy="39" r="5"/></g></svg>`;

// The marks beside the three counts: in place, move toward the engine (left), move toward the tail (right).
const MARKS = { home: 'M4 10.5 8.5 15 16 6', forward: 'M16 10H4M9 5l-5 5 5 5', back: 'M4 10h12M11 5l5 5-5 5' };
export const markSvg = (k) => `<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="${MARKS[k]}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

// The yard behind the train: hills, sheds with their lamps lit, and signals. Flat shapes, cropped from the
// middle, standing on the bottom edge. The colours are set in styles.css, so a finished puzzle can turn night into morning.
const win = (x, y) => `<rect class="ro-lit" x="${x}" y="${y}" width="9" height="12"/>`;
export const yardSvg = () => '<svg viewBox="0 0 1600 372" preserveAspectRatio="xMidYMax slice" focusable="false">'
  + '<circle class="ro-moon" cx="800" cy="74" r="30"/>'
  + '<path class="ro-far" d="M0 300 170 206 300 262 470 158 640 268 800 204 960 274 1130 176 1300 262 1440 200 1600 286V372H0z"/>'
  + '<path class="ro-near" d="M0 342 220 278 420 330 610 286 840 338 1060 290 1290 336 1460 296 1600 330V372H0z"/>'
  + '<path class="ro-shed" d="M120 372V292l58-28 58 28v80zM236 372v-56h96v56zM1236 372v-66l40-20 40 20 40-20 40 20 40-20 40 20v66zM700 372v-44h70v44z"/>'
  + win(150, 304) + win(172, 304) + win(194, 304) + win(262, 332) + win(286, 332) + win(1262, 322) + win(1302, 322) + win(1382, 322) + win(1422, 322) + win(716, 342)
  + '<g class="ro-posts"><path class="ro-shed" d="M548 372V226h6v146zM538 226h26v44h-26zM1050 372V214h6v158zM1040 214h26v44h-26z"/><circle class="ro-lit" cx="551" cy="238" r="7"/><circle class="ro-lit" cx="1053" cy="246" r="7"/></g>'
  + '</svg>';
