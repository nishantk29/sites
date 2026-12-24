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
