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
  cuts: 'swipe', words: 'abc question', see: 'eye', calls: 'bell', fix: 'crash', net: 'map', apps: 'photo', day: 'torch', wa: 'speech', safe: 'lock', scams: 'mask', mail: 'mail', aiapps: 'robot',
};
// The second object, the trouble itself, is filled yellow. So are a few that stand alone.
const YELLOW = ['bell', 'torch', 'lock', 'key', 'battery', 'full', 'crash'];
// How far the ink of a drawing reaches, so that every picture starts at the edge its name starts at, stands on the same line and is about as big as the next.
export const reach = (name) => {
  const box = [100, 100, 0, 0]; // left, top, right, bottom
  for (const s of DRAWINGS[name]) { const w = (parseFloat(s.slice(1)) || 0) / 2; for (const [, x, y] of s.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)) { box[0] = Math.min(box[0], x - w); box[1] = Math.min(box[1], y - w); box[2] = Math.max(box[2], +x + w); box[3] = Math.max(box[3], +y + w); } }
  return box;
};
// x: where its ink starts. floor: where it stands. size: the side of a square as large as the drawing; most: its greatest height or width.
const at = (name, x, floor, size, most, yellow = YELLOW.includes(name)) => {
  const [left, top, right, bottom] = reach(name), w = right - left, h = bottom - top, k = Math.min(size / Math.sqrt(w * h), most / w, most / h);
  return { end: x + w * k, mid: floor - (h * k) / 2, svg: `<g transform="translate(${(x - left * k).toFixed(1)} ${(floor - bottom * k).toFixed(1)}) scale(${k.toFixed(3)})">${brush(DRAWINGS[name], yellow ? { paper: 'var(--pop)' } : {})}</g>` };
};
// In the grid every first drawing is as tall as the next, so tops and feet line up across a row; only a very wide one is lower.
// middle: for a list with its words beside the picture, not under it.
export const TALL = 158, WIDE = 200, FLOOR = 162;
const even = (name, yellow) => { const [l, t, r, b] = reach(name), k = Math.min(TALL / (b - t), WIDE / (r - l)); return at(name, 1, FLOOR, 1e4, Math.max(r - l, b - t) * k, yellow); };
export function tile(id, middle = false, names = TILES[id] || MORE[id].tile) {
  const [a, b] = names.split(' ');
  const color = b ? false : undefined, one = middle ? at(a, 1, b ? 154 : 162, b ? 100 : 118, b ? 134 : 144, color) : even(a, color);
  const two = b && at(b, one.end - (middle ? 8 : 14), 164, middle ? 54 : 62, middle ? 66 : 76, true);
  return `<svg viewBox="0 ${middle ? Math.round(one.mid - 83) : 0} ${Math.ceil((two || one).end) + 1} 166" aria-hidden="true" focusable="false">${one.svg}${two ? two.svg : ''}</svg>`;
}
