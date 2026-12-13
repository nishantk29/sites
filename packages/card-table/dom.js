// DOM rendering primitives. Each function takes the document as its first argument (defaults to the global one), so
// nothing runs at import time and the module loads in Node.
import { SUIT_GLYPH, isJoker, isRed, cardName } from './cards.js';
import { fanLayout } from './layout.js';

const doc0 = () => globalThis.document;

function el(doc, tag, className, text) {
  const node = doc.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// One card face. Selectable cards are real buttons with aria-pressed; face-down cards are plain, not focusable.
export function cardElement(card, { faceDown = false, selected = false, onTap, doc = doc0() } = {}) {
  if (faceDown) {
    const back = el(doc, 'div', 'ct-card ct-card--back');
    back.setAttribute('role', 'img');
    back.setAttribute('aria-label', 'Face-down card');
    return back;
  }
  const btn = el(doc, 'button', 'ct-card');
  btn.type = 'button';
  btn.dataset.id = card.id;
  btn.setAttribute('aria-label', cardName(card));
  if (onTap) {
    btn.setAttribute('aria-pressed', selected ? 'true' : 'false');
    if (selected) btn.classList.add('ct-card--selected');
    btn.addEventListener('click', () => onTap(card.id));
  } else {
    btn.classList.add('ct-card--static');
    btn.tabIndex = -1;
  }
  if (isRed(card)) btn.classList.add('ct-card--red');
  if (isJoker(card)) {
    btn.classList.add('ct-card--joker');
    btn.append(el(doc, 'span', 'ct-card__joker', 'Joker'));
    return btn;
  }
  const corner = () => {
    const c = el(doc, 'span', 'ct-card__corner');
    c.setAttribute('aria-hidden', 'true');
    c.append(el(doc, 'span', 'ct-card__rank', card.rank), el(doc, 'span', 'ct-card__suit', SUIT_GLYPH[card.suit]));
    return c;
  };
  const top = corner();
  top.classList.add('ct-card__corner--top');
  const bottom = corner();
  bottom.classList.add('ct-card__corner--bottom');
  btn.append(top, el(doc, 'span', 'ct-card__centre', SUIT_GLYPH[card.suit]), bottom);
  return btn;
}

// Fan a hand inside its container. The container's width decides the layout (see layout.js): 390px phones get wrapped
// rows, wide screens get one row. The container is resized to fit the fan so nothing spills out.
export function renderHand(container, cards, { selected = new Set(), onTap, cardWidth = 64, doc = doc0() } = {}) {
  const width = container.clientWidth || cardWidth * Math.max(1, cards.length);
  const layout = fanLayout({ count: cards.length, width, cardWidth });
  container.replaceChildren();
  container.classList.add('ct-hand');
  container.style.height = `${layout.height}px`;
  cards.forEach((card, i) => {
    const node = cardElement(card, { selected: selected.has(card.id), onTap, doc });
    const p = layout.positions[i];
    node.style.left = `${p.x}px`;
    node.style.top = `${p.y}px`;
    node.style.width = `${layout.cardWidth}px`;
    node.style.height = `${layout.cardHeight}px`;
    container.append(node);
  });
  return layout;
}

// A pile shows its top card face up and how many cards are underneath. An empty pile says so.
export function renderPile(container, pile, { label, faceDown = false, doc = doc0() } = {}) {
  container.replaceChildren();
  container.classList.add('ct-pile');
  const caption = el(doc, 'p', 'ct-pile__label', `${label}: ${pile.length} ${pile.length === 1 ? 'card' : 'cards'}`);
  const slot = el(doc, 'div', 'ct-pile__slot');
  const top = pile.length ? pile[pile.length - 1] : null;
  if (top) slot.append(cardElement(top, { faceDown, doc }));
  else slot.append(el(doc, 'p', 'ct-pile__empty', 'Empty'));
  container.append(caption, slot);
  return container;
}

// The curtain hides everything. Its one button is the only action, and it lowers the curtain for the named player.
export function renderCurtain(container, { name, onReveal, doc = doc0() } = {}) {
  container.replaceChildren();
  container.classList.add('ct-curtain');
  container.setAttribute('role', 'region');
  container.setAttribute('aria-label', 'Hand-over');
  const title = el(doc, 'h2', 'ct-curtain__title', `Pass the phone to ${name}`);
  const note = el(doc, 'p', 'ct-curtain__note', 'Cards stay hidden until they show up.');
  const go = el(doc, 'button', 'ct-curtain__go', `I am ${name}`);
  go.type = 'button';
  go.addEventListener('click', () => onReveal && onReveal());
  container.append(title, note, go);
  return container;
}
