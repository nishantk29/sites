// Demo wiring only: a 13-card hand dealt from a seeded shuffle, a stock, a discard and the curtain, at three widths.
import { standardDeck, shuffle, deal, toggleSelection } from '../index.js';
import { renderHand as drawHand, renderPile as drawPile, renderCurtain as drawCurtain } from '../dom.js';

const SEED = 'demo-table';
const deck = shuffle(standardDeck(), SEED);
const { hands, rest } = deal(deck, { players: 3, perHand: 13 });
const stock = rest.slice(0, 20);
const discard = rest.slice(20, 23);
const selected = new Map(); // size -> Set of card ids

function cardWidthFor(width) {
  return width >= 900 ? 88 : 64;
}

function draw(size) {
  const table = document.querySelector(`[data-size="${size}"]`);
  const hand = table.querySelector(`[data-hand="${size}"]`);
  const sel = selected.get(size) ?? new Set();
  const width = hand.clientWidth || 358;
  drawHand(hand, hands[0], {
    selected: sel,
    cardWidth: cardWidthFor(width),
    onTap: (id) => {
      selected.set(size, toggleSelection(sel, id));
      draw(size);
    },
  });
  table.querySelector(`[data-count="${size}"]`).textContent = `${sel.size} selected`;
  drawPile(table.querySelector('[data-pile="stock"]'), stock, { label: 'Stock', faceDown: true });
  drawPile(table.querySelector('[data-pile="discard"]'), discard, { label: 'Discard' });
  drawCurtain(table.querySelector(`[data-curtain="${size}"]`), {
    name: 'Sam',
    onReveal: () => {
      table.querySelector(`[data-curtain="${size}"]`).textContent = '';
    },
  });
}

for (const size of ['phone', 'laptop', 'tv']) draw(size);

let timer;
window.addEventListener('resize', () => {
  clearTimeout(timer);
  timer = setTimeout(() => ['phone', 'laptop', 'tv'].forEach(draw), 120);
});
