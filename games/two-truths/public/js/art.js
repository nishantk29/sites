// The front page's three cubes again, and the winners' blocks. Solid faces: one lit, one in shade. Fixed text only here;
// players' names go in as text nodes.
const INK = '#0F1D16';
const PAPER = '#FBF8F1';
const cube = (x, y, s, [face, side, top, ink], mark) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 14 12 2h46L46 14z" fill="${top}"/><path d="M46 14 58 2v42L46 58z" fill="${side}"/><path d="M0 14h46v44H0z" fill="${face}"/><g fill="none" stroke="${ink}" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"><path d="${mark}"/></g></g>`;
const WHITE = [PAPER, '#CFD6C6', '#FFFFFF', INK];
const DARK = ['#224434', INK, '#3C6A54', '#D9E36B'];
const CUBES = cube(2, 34, 0.86, WHITE, 'M17 28l7-5v27') + cube(56, 38, 0.8, WHITE, 'M15 30q1-8 8-8t8 7q0 6-16 21h17') + cube(34, 0, 0.72, DARK, 'M15 30q0-8 8-8t8 7q0 5-8 9v3M23 50v.1');

export function cubes() {
  const svg = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg" class="card-art" viewBox="0 0 106 88" aria-hidden="true" focusable="false">${CUBES}</svg>`, 'image/svg+xml').documentElement;
  return document.adoptNode(svg);
}

const el = (cls, ...kids) => { const n = document.createElement('div'); n.className = cls; n.append(...kids); return n; };

// The first three on blocks, tallest in the middle; people level on points stand on blocks of one height. The list
// beside it says the same in words, so screen readers skip this.
export function podium(rows) {
  const top = rows.slice(0, 3);
  const box = el('podium', ...[top[1], top[0], top[2]].filter(Boolean).map((r) => {
    const b = el(`podium__spot podium__spot--${Math.min(r.place, 3)}`, el('podium__name', r.name), el('podium__block', String(r.place)));
    return b;
  }));
  box.setAttribute('aria-hidden', 'true');
  return box;
}
