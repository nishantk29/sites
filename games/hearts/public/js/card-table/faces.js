// Drawn card faces for the card games: pips laid out like a real deck, an original king, queen and jack in the game's own
// colours, the curve of a held hand, and the lift of a picked card. DOM only; packages/card-table/felt.css styles it.
// Source of truth: packages/card-table/faces.js. `npm run sync-kit` copies it to the games in CARD_FACE_GAMES.
//
//   node.append(cornerSpans...); dress(node, card);          // the picture, behind the corner index
//   arcHand(box, nodes, layout, cardWidth);                  // after placing a fan: the curve, and which faces are uncovered
//   const up = lifted(app); app.replaceChildren(...); lift(app, up); // a picked card rises instead of jumping
import { calm, EASE } from './motion.js';

const NS = 'http://www.w3.org/2000/svg';

// Each suit fills a 24 by 24 box and takes the card's own ink.
const SUITS = {
  hearts: '<path d="M12 22C4.4 15.6 1.5 11.6 1.5 7.6 1.5 4.3 4 2 6.9 2 9.2 2 11.1 3.4 12 5.6 12.9 3.4 14.8 2 17.1 2 20 2 22.5 4.3 22.5 7.6 22.5 11.6 19.6 15.6 12 22Z"/>',
  diamonds: '<path d="M12 .8C14.8 5.2 17.6 8.8 20.8 12 17.6 15.2 14.8 18.8 12 23.2 9.2 18.8 6.4 15.2 3.2 12 6.4 8.8 9.2 5.2 12 .8Z"/>',
  spades: '<path d="M12 .8C13.2 5 22.2 9.4 22.2 15 22.2 17.9 20 19.7 17.5 19.7 15.6 19.7 14 18.7 13.1 17.1 13.3 19.9 14.2 21.9 15.9 23.200H8.100C9.8 21.9 10.7 19.9 10.9 17.1 10 18.7 8.4 19.7 6.5 19.7 4 19.7 1.8 17.9 1.8 15 1.8 9.4 10.8 5 12 .8Z"/>',
  clubs: '<circle cx="12" cy="6.2" r="5"/><circle cx="6.3" cy="13.9" r="5"/><circle cx="17.7" cy="13.9" r="5"/><circle cx="12" cy="12" r="3"/><path d="M10.9 13C11 18.5 10.1 21.6 8.1 23.200H15.900C13.9 21.6 13 18.5 13.1 13Z"/>',
};

// Court figures, 80 by 110, standing on the bottom edge of the card. fc-a robe, fc-b trim, fc-s face, fc-k hair.
const COURTS = {
  K: `<path class="fc-a" d="M0 110C0 82 14 70 40 70S80 82 80 110Z"/>
    <path class="fc-b" d="M21 73C26 71 32 70 40 70S54 71 59 73L46 101H34Z"/>
    <path class="fc-s" d="M25 34H55V56C55 66 49 72 40 72S25 66 25 56Z"/>
    <path class="fc-k" d="M22 46H27C30 54 34 52 40 52S50 54 53 46H58V58C58 74 50 84 40 84S22 74 22 58Z"/>
    <path class="fc-s" d="M35 60H45C44 64 42 65 40 65S36 64 35 60Z"/>
    <circle class="fc-k" cx="33" cy="45" r="2.2"/><circle class="fc-k" cx="47" cy="45" r="2.2"/>
    <path class="fc-b" d="M20 37 15 8 28 21 40 3 52 21 65 8 60 37Z"/><path class="fc-a" d="M20 31H60V37H20Z"/>
    <circle class="fc-a" cx="40" cy="19" r="3.5"/>`,
  Q: `<path class="fc-k" d="M40 16C20 16 14 30 15 50 16 66 12 80 7 90H73C68 80 64 66 65 50 66 30 60 16 40 16Z"/>
    <path class="fc-a" d="M0 110C1 88 16 78 40 78S79 88 80 110Z"/>
    <path class="fc-s" d="M34 62H46V80C46 86 34 86 34 80Z"/><path class="fc-s" d="M25 36C32 35 38 31 41 26 44 31 49 35 55 36V52C55 63 49 70 40 70S25 63 25 52Z"/>
    <path class="fc-b" d="M22 82C27 90 33 94 40 94S53 90 58 82L64 84C58 96 50 102 40 102S22 96 16 84Z"/>
    <circle class="fc-k" cx="33" cy="48" r="2.2"/><circle class="fc-k" cx="47" cy="48" r="2.2"/><path class="fc-a" d="M35 58C37 57 39 57 40 58 41 57 43 57 45 58 44 62 42 63 40 63S36 62 35 58Z"/>
    <path class="fc-b" d="M17 25 15 9 27 16 40 1 53 16 65 9 63 25C49 17 31 17 17 25Z"/><circle class="fc-a" cx="40" cy="12" r="3"/>`,
  J: `<path class="fc-a" d="M0 110C0 86 14 74 40 74V110Z"/><path class="fc-b" d="M80 110C80 86 66 74 40 74V110Z"/>
    <path class="fc-k" d="M19 32H61V64C56 68 52 66 52 60V44H28V60C28 66 24 68 19 64Z"/>
    <path class="fc-s" d="M34 60H46V78C46 83 34 83 34 78Z"/><path class="fc-s" d="M26 34H54V52C54 63 48 69 40 69S26 63 26 52Z"/>
    <circle class="fc-k" cx="34" cy="47" r="2.2"/><circle class="fc-k" cx="47" cy="47" r="2.2"/><path class="fc-k" d="M35 58H46V60.500H35Z"/>
    <path class="fc-a" d="M15 36C12 20 24 10 42 11 58 12 67 20 65 36 50 30 30 30 15 36Z"/>
    <path class="fc-b" d="M15 36C30 29 50 29 65 36V41C50 34 30 34 15 41Z"/><path class="fc-b" d="M54 19C60 13 62 5 58 0 72 3 77 14 66 25Z"/>`,
};

// Where each pip sits: a column (-1, 0, 1) and a height from 0 (top) to 1 (bottom), as printed decks have laid them out for centuries.
const L = -1; const M = 0; const R = 1;
const PIPS = {
  2: [[M, 0], [M, 1]],
  3: [[M, 0], [M, 0.5], [M, 1]],
  4: [[L, 0], [R, 0], [L, 1], [R, 1]],
  5: [[L, 0], [R, 0], [M, 0.5], [L, 1], [R, 1]],
  6: [[L, 0], [R, 0], [L, 0.5], [R, 0.5], [L, 1], [R, 1]],
  7: [[L, 0], [R, 0], [M, 0.25], [L, 0.5], [R, 0.5], [L, 1], [R, 1]],
  8: [[L, 0], [R, 0], [M, 0.25], [L, 0.5], [R, 0.5], [M, 0.75], [L, 1], [R, 1]],
  9: [[L, 0], [R, 0], [L, 1 / 3], [R, 1 / 3], [M, 0.5], [L, 2 / 3], [R, 2 / 3], [L, 1], [R, 1]],
  10: [[L, 0], [R, 0], [M, 1 / 6], [L, 1 / 3], [R, 1 / 3], [L, 2 / 3], [R, 2 / 3], [M, 5 / 6], [L, 1], [R, 1]],
};

// The pip places of a number card in the 100 by 150 face, beside the corner index. Pure, so it is tested without a browser.
export const pipsOf = (rank) => (PIPS[rank] || []).map(([col, y]) => ({ x: 68 + col * 17, y: 24 + y * 102, turned: y > 0.5 }));

const use = (suit, x, y, size, turned = false) => `<g class="ct-of-${suit}" transform="${turned ? `rotate(180 ${x} ${y}) ` : ''}translate(${x - size / 2} ${y - size / 2}) scale(${size / 24})">${SUITS[suit]}</g>`;

// Small cards show one large suit (or the court figure); from 60px wide a number card shows every pip (felt.css picks).
// Name the size ('one' or 'all') when it is known, so a small card carries one shape and not the ten it would hide.
export function faceMarkup({ rank, suit }, size = '') {
  if (COURTS[rank]) return `<use class="fc-court" href="#ct-${rank}" x="26" y="49" width="74" height="101"/>`;
  const one = use(suit, 72, 120, 42);
  if (size === 'one') return one;
  const all = rank === 'A' ? use(suit, 60, 90, 62) : pipsOf(rank).map((p) => use(suit, p.x, p.y, 23, p.turned)).join('');
  return size === 'all' ? all : `<g class="fc-one">${one}</g><g class="fc-all">${all}</g>`;
}

function svg(markup, box, cls) {
  const el = document.createElementNS(NS, 'svg');
  el.setAttribute('viewBox', box); el.setAttribute('class', cls); el.setAttribute('aria-hidden', 'true'); el.setAttribute('focusable', 'false');
  el.innerHTML = markup;
  return el;
}

// The court figures are drawn once and every card points at them. A suit is one small path, which is quicker to copy than to point at.
function sprite() {
  if (document.getElementById('ct-sprite')) return;
  const all = Object.entries(COURTS).map(([k, v]) => `<symbol id="ct-${k}" viewBox="0 0 80 110">${v}</symbol>`).join('');
  const el = svg(all, '0 0 0 0', 'ct-sprite');
  el.id = 'ct-sprite';
  document.body.append(el);
}

// Each picture is built once and copied, and a card covered in a hand gets none at all: a deal draws thirteen cards in one
// frame, and on a slow phone that frame must not be late.
const drawn = new Map(); // picture name -> the finished element to copy
function copy(name, build) {
  if (!drawn.has(name)) drawn.set(name, build());
  return drawn.get(name).cloneNode(true);
}
if (typeof document !== 'undefined') setTimeout(sprite, 400); // ready before the first deal, not during it
const faceOf = new WeakMap(); // card element -> its card and the size of picture now on it
function paint(node, size = '') {
  const face = faceOf.get(node);
  if (!face || face.size === size) return;
  const { card } = face;
  if (face.size !== null) node.querySelector('.ct-art')?.remove(); // the hand changed width: the other picture fits now
  face.size = size;
  node.prepend(copy(`${card.rank} ${card.suit} ${size}`, () => svg(faceMarkup(card, size), '0 0 100 150', 'ct-art')));
}
let waiting = [];
function paintWaiting() {
  const nodes = waiting; waiting = [];
  nodes.forEach((node) => { if (!node.closest('.ct-hand')) paint(node); });
}

// Put the picture on a card that already has its corner index, and draw the index suit as a shape too.
// A card in a hand waits for arcHand, which knows whether anything covers it.
export function dress(node, card) {
  sprite();
  node.classList.add('ct-face');
  // The lower corner never shows on a drawn card, so it gets no shape.
  node.querySelectorAll('.ct-card__corner:not(.ct-card__corner--bottom) .ct-card__suit').forEach((s) => s.replaceChildren(copy(card.suit, () => svg(SUITS[card.suit], '0 0 24 24', 'ct-suit'))));
  faceOf.set(node, { card, size: null });
  if (!waiting.length) queueMicrotask(paintWaiting);
  waiting.push(node);
  return node;
}

// The curve of a held hand: each card's turn in degrees and its drop in px. Pure, so it is tested without a browser.
export function arcOf(col, count, step) {
  if (count < 3) return { turn: 0, drop: 0 };
  const spread = Math.min(14, count * 1.3); // degrees from the first card to the last
  const at = col - (count - 1) / 2;
  const turn = (at * spread) / (count - 1);
  const radius = (step * (count - 1)) / (2 * Math.sin((spread * Math.PI) / 360));
  return { turn, drop: radius * (1 - Math.cos((turn * Math.PI) / 180)) };
}

// Curve a placed fan, and mark the cards nothing covers: only those show their picture, so an overlapped hand stays clean.
// flat keeps the rows level (short phones, where every pixel of height is spoken for).
export function arcHand(box, nodes, layout, flat = getComputedStyle(box).getPropertyValue('--ct-flat').trim() === '1') {
  const w = layout.cardWidth - 8; // inside the card's padding, as felt.css sizes a card outside a hand
  box.style.setProperty('--ct-w', `${w}px`);
  for (const [cls, on] of [['s', w <= 44], ['l', w >= 84 && w < 112], ['xl', w >= 112]]) box.classList.toggle(`ct-hand--${cls}`, on);
  let deepest = 0;
  nodes.forEach((node, i) => {
    const p = layout.positions[i];
    const row = layout.positions.filter((q) => q.y === p.y);
    const col = i - layout.positions.indexOf(row[0]);
    const { turn, drop } = flat ? { turn: 0, drop: 0 } : arcOf(col, row.length, layout.step);
    deepest = Math.max(deepest, drop);
    node.style.rotate = turn ? `${turn.toFixed(2)}deg` : '';
    node.style.marginTop = drop ? `${drop.toFixed(1)}px` : '';
    const under = p.y + layout.cardHeight > layout.positions.at(-1).y + 10 && p.y < layout.positions.at(-1).y; // the next row lies over it
    const open = !under && (col === row.length - 1 || layout.step >= layout.cardWidth * 0.84);
    node.classList.toggle('ct-face--open', open);
    if (open) paint(node, w >= 60 ? 'all' : 'one');
  });
  if (deepest) box.style.height = `${layout.height + deepest}px`;
}

// A picked card rises (and a dropped one settles) although the whole screen was drawn again.
export const lifted = (root) => new Set([...root.querySelectorAll('.ct-hand .ct-card--selected[data-id]')].map((el) => el.dataset.id));
export function lift(root, was) {
  if (calm()) return;
  root.querySelectorAll('.ct-hand .ct-card[data-id]').forEach((el) => {
    const up = el.classList.contains('ct-card--selected');
    if (up === was.has(el.dataset.id) || typeof el.animate !== 'function') return;
    const high = `0px -${getComputedStyle(el).getPropertyValue('--ct-lift') || '14px'}`;
    el.animate([{ translate: up ? '0px 0px' : high }, { translate: up ? high : '0px 0px' }], { duration: 160, easing: EASE });
  });
}

// Picking a card changes the status line and the buttons, not the table. Taking thirteen drawn cards off the page and putting
// them back made that frame late on a slow phone, so repaint() keeps every part that would come out the same.
// What makes two parts the same: their words, classes, card ids and states, leaving out what faces.js and a pick add.
const ADDED = /^(ct-face|ct-face--open|ct-card--selected|ct-hand--\w+)$/;
export function sameAs(a, b) {
  if (a.tagName !== b.tagName || a.dataset?.id !== b.dataset?.id || a.disabled !== b.disabled) return false;
  const plain = (el) => [...el.classList].filter((c) => !ADDED.test(c)).join(' ');
  if (plain(a) !== plain(b)) return false;
  for (const k of ['aria-label', 'aria-current', 'role']) if (a.getAttribute(k) !== b.getAttribute(k)) return false;
  // Drawn pictures and suit shapes are not words: the card's own label already names it.
  if (a.classList.contains('ct-card')) return true;
  if (a.children.length !== b.children.length) return false;
  return a.children.length ? [...a.children].every((el, i) => sameAs(el, b.children[i])) : a.textContent === b.textContent;
}

const holdsHand = (el) => el.classList.contains('ct-hand') || !!el.querySelector('.ct-hand');
function keep(a, b) {
  if (a.classList.contains('ct-hand')) {
    [...a.children].forEach((card, i) => {
      const up = b.children[i];
      card.classList.toggle('ct-card--selected', up.classList.contains('ct-card--selected'));
      if (up.hasAttribute('aria-pressed')) card.setAttribute('aria-pressed', up.getAttribute('aria-pressed'));
    });
    return;
  }
  [...b.children].forEach((el, i) => {
    const old = a.children[i];
    if (holdsHand(old)) keep(old, el);
    else if (el.querySelector('button,input,select') || el.matches('button,input,select') || !sameAs(old, el)) old.replaceWith(el); // buttons always, for their new actions
  });
}

// Bring the drawn screen `old` up to date with the freshly built `next`. False means they differ too much: put `next` in whole.
export function repaint(old, next) {
  const hand = old?.querySelector('.ct-hand'), fresh = next.querySelector('.ct-hand');
  if (!hand || !fresh || old.className !== next.className || !sameAs(hand, fresh)) return false;
  for (let a = hand.parentElement, b = fresh.parentElement; ; a = a.parentElement, b = b.parentElement) {
    if (!a || !b || a.className !== b.className || a.children.length !== b.children.length) return false;
    if (a === old || b === next) { if (a !== old || b !== next) return false; break; }
  }
  if (old.querySelectorAll('.ct-hand').length !== 1 || next.querySelectorAll('.ct-hand').length !== 1) return false;
  const path = (el, top) => { const at = []; for (let n = el; n !== top; n = n.parentElement) at.unshift([...n.parentElement.children].indexOf(n)); return at.join(); };
  if (path(hand, old) !== path(fresh, next)) return false;
  keep(old, next);
  return true;
}
