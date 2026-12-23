// The five creatures, drawn for this game. Each tile is one full colour with its creature in a second one, and each has
// a shape that reads without the colour. Original drawings; no images or fonts from anywhere else.
export const CREATURES = {
  kelp: { name: 'Kelp', many: 'kelp', rule: 'Stack it: 0, 1, 4, 8, 13 by height' },
  mussel: { name: 'Mussel', many: 'mussels', rule: '3 each when touching another' },
  star: { name: 'Starfish', many: 'starfish', rule: '1 per kind of neighbour' },
  urchin: { name: 'Urchin', many: 'urchins', rule: '3 if no urchin beside it' },
  crab: { name: 'Crab', many: 'crabs', rule: '2 per wall or floor it touches' },
};

const spines = Array.from({ length: 16 }, (_, i) => {
  const a = (i * Math.PI) / 8, far = i % 2 ? 17 : 20;
  return `M24 24L${(24 + Math.cos(a) * far).toFixed(1)} ${(24 + Math.sin(a) * far).toFixed(1)}`;
}).join('');

const DRAW = {
  kelp: '<g fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"><path d="M18 44C10 34 26 28 18 18c-4-5-1-10 2-14"/><path d="M32 44c7-8-7-14 0-23 3-4 1-8-1-11"/></g><g fill="currentColor"><path d="M20 30c6-6 10-4 11-3-3 4-7 5-11 3zM16 17c-6-1-9-6-9-8 5 0 9 3 9 8zM31 33c6 0 9-4 10-7-6 0-9 2-10 7zM29 20c-5-2-6-6-6-9 5 2 7 5 6 9z"/></g>',
  mussel: '<g fill="currentColor"><path d="M8 40C6 24 14 9 24 7c3 12-2 30-16 33z"/><path d="M19 42c3-14 12-24 22-23 2 11-7 24-22 23z"/></g><g fill="none" stroke="var(--tile)" stroke-width="1.8" stroke-linecap="round"><path d="M11 36c1-10 6-19 11-24M14 35c4-6 8-13 9-19M23 39c4-8 9-14 15-16M26 39c5-2 9-7 11-12"/></g>',
  star: '<path fill="currentColor" stroke="currentColor" stroke-width="4" stroke-linejoin="round" d="M24 5l5 13 14 1-11 9 4 14-12-8-12 8 4-14-11-9 14-1z"/><g fill="var(--tile)"><circle cx="24" cy="25" r="3"/><circle cx="24" cy="15" r="1.6"/><circle cx="33" cy="22" r="1.6"/><circle cx="30" cy="34" r="1.6"/><circle cx="18" cy="34" r="1.6"/><circle cx="15" cy="22" r="1.6"/></g>',
  urchin: `<path stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="${spines}"/><circle cx="24" cy="24" r="10" fill="currentColor"/><circle cx="24" cy="24" r="4" fill="var(--tile)"/>`,
  crab: '<g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M13 30l-7 2-2 6M14 34l-6 5v4M35 30l7 2 2 6M34 34l6 5v4M15 25l-6-5M33 25l6-5M20 22v-5M28 22v-5"/></g><g fill="currentColor"><ellipse cx="24" cy="30" rx="13" ry="9.5"/><path d="M11 22C3 21 3 10 9 7l1 7 4-6c4 4 3 13-3 14zM37 22c8-1 8-12 2-15l-1 7-4-6c-4 4-3 13 3 14z"/><circle cx="20" cy="16" r="2.6"/><circle cx="28" cy="16" r="2.6"/></g>',
};

export const creatureSvg = (kind) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" aria-hidden="true" focusable="false">${DRAW[kind]}</svg>`;
