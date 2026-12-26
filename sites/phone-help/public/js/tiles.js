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
// How far the ink of a drawing reaches, so that every picture starts at the edge its name starts at and stands on the same line.
const reach = (name) => {
  const box = [100, 0, 0]; // left, right, bottom
  for (const s of DRAWINGS[name]) { const w = (parseFloat(s.slice(1)) || 0) / 2; for (const [, x, y] of s.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)) { box[0] = Math.min(box[0], x - w); box[1] = Math.max(box[1], +x + w); box[2] = Math.max(box[2], +y + w); } }
  return box;
};
const at = (name, x, floor, size, yellow = YELLOW.includes(name)) => { // x: where its ink starts. floor: where it stands.
  const [left, right, bottom] = reach(name), k = size / 100;
  return { end: x + (right - left) * k, svg: `<g transform="translate(${(x - left * k).toFixed(1)} ${(floor - bottom * k).toFixed(1)}) scale(${k})">${brush(DRAWINGS[name], yellow ? { paper: 'var(--pop)' } : {})}</g>` };
};
export function tile(id) {
  const [a, b] = (TILES[id] || MORE[id].tile).split(' ');
  const one = at(a, 1, b ? 154 : 162, b ? 136 : 150, b ? false : undefined), two = b && at(b, one.end - 8, 164, 74, true);
  return `<svg viewBox="0 0 ${Math.ceil((two || one).end) + 1} 166" aria-hidden="true" focusable="false">${one.svg}${two ? two.svg : ''}</svg>`;
}
