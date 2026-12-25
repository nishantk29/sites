// The picture of each problem in a list: one object large enough to find without reading, and sometimes a second beside it.
// The names are drawings in drawings.js. The answers in more.js bring their own.
import { brush } from './pen.js';
import { DRAWINGS } from './drawings.js';
import { MORE } from './more.js';

export const TILES = {
  ring: 'phone mute', text: 'abc look', dark: 'phone sun', frozen: 'phone stop', scam: 'bank question', ask: 'robot speech',
  battery: 'battery', charge: 'plug bolt', storage: 'full', slow: 'snail', wifi: 'wifi cross', data: 'bars cross', hot: 'phone heat', sleep: 'moon zed', torch: 'torch', ear: 'ear note',
  language: 'speech world', update: 'phone down', block: 'dial stop', lost: 'phone question', link: 'link hook', details: 'card lock', password: 'key', vpn: 'shield world', email: 'mail', ai: 'robot chat', talk: 'mic sound',
  // Subjects
  see: 'eye', calls: 'bell', fix: 'crash', net: 'map', apps: 'photo', day: 'torch', wa: 'speech', safe: 'lock', scams: 'mask', mail: 'mail', aiapps: 'robot',
};
// The second object, the trouble itself, is filled yellow. So are a few that stand alone.
const YELLOW = ['bell', 'torch', 'lock', 'key', 'battery', 'full', 'crash'];
const at = (name, x, y, size, yellow = YELLOW.includes(name)) => `<g transform="translate(${x - size / 2} ${y - size / 2}) scale(${size / 100})">${brush(DRAWINGS[name], yellow ? { paper: 'var(--pop)' } : {})}</g>`;
export function tile(id) {
  const [a, b] = (TILES[id] || MORE[id].tile).split(' ');
  return b ? `<svg viewBox="0 0 200 166" aria-hidden="true" focusable="false">${at(a, 72, 76, 136, false)}${at(b, 161, 124, 74, true)}</svg>` : `<svg viewBox="0 0 166 166" aria-hidden="true" focusable="false">${at(a, 83, 83, 150)}</svg>`;
}
