// The row of raised hands, on the TV and on a phone. A hand is down (out of sight), ready (fingertips over the table's
// edge: someone has answered, nobody knows what) or up (a yes). The edge itself is whatever sits under the row.
import { h, serverNow } from '../ui.js';
import { T, handsUp, counted } from './hands.js';

// One drawing for every hand: four fingers, a thumb, a palm, and an arm long enough to be cut off by the table.
const HAND = '<svg viewBox="0 0 100 420" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false" fill="currentColor">'
  + '<rect x="28" y="17" width="14" height="90" rx="7"/><rect x="45" y="4" width="14" height="100" rx="7"/><rect x="62" y="10" width="14" height="96" rx="7"/><rect x="79" y="30" width="14" height="80" rx="7"/>'
  + '<path d="M28 74H93V116Q93 142 78 146V430H39V146Q28 142 28 120Z"/><rect x="29" y="72" width="15" height="68" rx="7.5" transform="rotate(-27 38 138)"/></svg>';

export function handRow() {
  const el = h('div', { class: 'hd-row', 'aria-hidden': 'true' });
  // `slots` places at the table, the first `ready` with fingertips showing, the first `up` raised.
  return { el, set(slots, ready, up = 0) {
    while (el.children.length > slots) el.lastChild.remove();
    while (el.children.length < slots) { const i = el.children.length; const slot = h('span', { class: 'hd-hand', style: `--v:${[0, 14, 5, 20, 9, 2, 16, 7][i % 8]}` }); slot.innerHTML = HAND; el.append(slot); }
    [...el.children].forEach((s, i) => { s.classList.toggle('is-ready', i < ready); s.classList.toggle('is-up', i < up); });
  } };
}

// Where the count has got to: { up, done }, from the server's clock.
export function counting(g) {
  const ms = serverNow() - (g.until - T.reveal);
  return { up: handsUp(ms, g.yes), done: counted(ms, g.yes) };
}

// Names in a sentence. Each stays whole, so "Priyanka-Louise" never breaks at its hyphen.
export const names = (list) => (list.length ? list.flatMap((n, i) => [h('span', { class: 'hd-name' }, i < list.length - 1 ? `${n},` : n), ' ']) : 'Nobody');
