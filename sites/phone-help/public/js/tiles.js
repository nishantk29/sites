// The front page picture of each problem: one big thing on its own colour, so that it can be found without reading.
// [drawing, x, y, size, turn] on a field 276 wide whose middle is 138, 132.
import { big, props as P } from './props.js';
import { cardFront } from './draw.js';
import { MORE } from './more.js';
import { draw } from './shows.js';

const WHITE = '#fff', INK = '#17162b';
const slash = (c, edge) => `<path d="M-78-78L78 78" stroke="${edge}" stroke-width="40"/><path d="M-78-78L78 78" stroke="${c}" stroke-width="17" stroke-linecap="round"/>`;
const phone = (glass = '#8fd0ff', on = '') => `<rect x="-56" y="-104" width="112" height="208" rx="22" fill="${INK}"/><rect x="-47" y="-94" width="94" height="188" rx="14" fill="${glass}"/>${on}`;

export const TILES = {
  battery: [[P.battery(), 138, 134, 1.3, 10]],
  charge: [[P.plug(), 96, 96, 1.150, -10], [P.bolt().replace('#ffc64a', INK), 212, 118, 1.350, 6]],
  storage: [[phone('#ffb81c', `<g fill="${INK}"><rect x="-36" y="46" width="72" height="34" rx="7"/><rect x="-36" y="6" width="34" height="34" rx="7"/><rect x="2" y="6" width="34" height="34" rx="7"/><rect x="-36" y="-34" width="72" height="34" rx="7"/><rect x="-36" y="-74" width="34" height="34" rx="7"/><rect x="2" y="-74" width="34" height="34" rx="7"/></g>`), 138, 134, 1.080, 9]],
  slow: [[P.snail(), 134, 138, 1.250, -3]],
  wifi: [[big('wifi', 210, WHITE), 138, 122, 1], [slash('#ffb81c', 'var(--c)'), 138, 136, 1]],
  data: [[big('bars', 200, INK), 138, 128, 1], [P.cross(), 84, 72, 0.9]],
  hot: [[phone('#ffb81c'), 138, 150, 0.95, -8], [P.heat().replace('#e3342f', '#fff'), 134, 132, 1.250, -8]],
  sleep: [[phone('#0b0a1e', `<g transform="scale(.62)">${P.moon()}</g>`), 118, 138, 1.050, -8], [P.zed(), 222, 62, 0.85, -8]],
  torch: [['<path d="M-46-34L-88-112Q0-150 88-112L46-34z" fill="#ffd66b"/><path d="M-48-34H48V-8L26 20V120a10 10 0 0 1-10 10H-16a10 10 0 0 1-10-10V20L-48-8z" fill="#fff"/><path d="M10-34H48V-8L26 20V120a10 10 0 0 1-10 10H4z" fill="#c9cede"/><rect x="-9" y="42" width="18" height="34" rx="9" fill="#17162b"/>', 132, 148, 1.050, 28]],
  ear: [[big('ear', 220, WHITE), 138, 130, 1, -8], [P.sound(INK), 232, 92, 0.5, -10]],
  language: [[P.bubble(INK, '<text text-anchor="middle" y="24" font-size="70" font-weight="800" fill="#fff">A</text>'), 104, 88, 0.95], [P.bubble(WHITE, '<text text-anchor="middle" y="24" font-size="66" font-weight="800" fill="#17162b">अ</text>', true), 178, 186, 0.95]],
  update: [[phone(WHITE, big('down', 88, '#0a6d7b')), 138, 134, 1.080, 8]],
  block: [[`<circle r="104" fill="#fff"/><circle r="104" fill="none" stroke="#b3201a" stroke-width="24"/>${big('phone', 116, INK)}<path d="M-72 72L72-72" stroke="#fff" stroke-width="40"/><path d="M-73 73L73-73" stroke="#b3201a" stroke-width="22"/>`, 138, 132, 1]],
  lost: [[P.pin(), 138, 146, 1.550]],
  link: [[P.bubble(WHITE, '<g fill="none" stroke="#17162b" stroke-width="13" stroke-linecap="round"><path d="M-10-20H-34a20 20 0 0 0 0 40H-10M10-20H34a20 20 0 0 1 0 40H10M-20 0H20"/></g>'), 138, 112, 1.200], [P.hook(), 214, 196, 0.8]],
  details: [[cardFront(), 128, 126, 0.78, -9], [P.lock(), 214, 186, 0.85]],
  password: [[P.key(), 142, 134, 1.550, -34]],
  vpn: [[P.tube(), 138, 132, 0.66], [phone(), 34, 132, 0.52, -4], [P.planet(), 244, 132, 0.82]],
  email: [[P.mail(), 138, 134, 1.550, -7]],
  ai: [[P.bubble(WHITE, big('gem', 84, '#6a45d8')), 128, 106, 1.150], [P.person('#8a5a3b', '#1d3fa6'), 226, 214, 0.6]],
  talk: [[big('mic', 170, WHITE), 100, 134, 1], [P.sound('#ffc64a'), 196, 134, 1.050]],
};
// The answers in more.js: a big drawing, and a small one on a round of the darker colour, turned a little each time.
const made = (id, ink) => {
  const [a, b] = MORE[id].tile.split(' '), turn = [-7, 6, -4, 8][id.length % 4];
  return b ? `<g transform="translate(112 112) rotate(${turn})">${draw(a, 176, ink, 'var(--shade)')}</g><g transform="translate(212 204)"><circle r="54" fill="${ink}"/>${draw(b, 66, 'var(--c)', ink)}</g>` : `<g transform="translate(138 132) rotate(${turn})">${draw(a, 206, ink, 'var(--shade)')}</g>`;
};
const frame = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 276 264" aria-hidden="true" focusable="false"><circle cx="138" cy="132" r="128" fill="var(--shade)" opacity=".6"/>${inner}</svg>`;
export const tile = (id, ink = INK) => frame(TILES[id] ? TILES[id].map(([d, x, y, s = 1, r = 0]) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${d}</g>`).join('') : made(id, ink));
