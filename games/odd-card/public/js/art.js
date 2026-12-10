// Original inline SVG art and small HTML helpers.
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Title art: a flat row of red cards with one black card pulled up out of line (the Odd Card).
export function titleArt() {
  const suit = (k, col) => ({
    h: `<path fill="${col}" d="M12 21C4 14 2 9 5 6c3-3 6-1 7 1 1-2 4-4 7-1 3 3 1 8-7 15z"/>`,
    d: `<path fill="${col}" d="M12 2l8 10-8 10-8-10z"/>`,
    c: `<g fill="${col}"><circle cx="12" cy="7" r="5"/><circle cx="6.5" cy="14" r="5"/><circle cx="17.5" cy="14" r="5"/><path d="M10 14h4l2 8H8z"/></g>`,
  })[k];
  const cards = [['Q', 'h', 0, 36], ['7', 'd', 0, 32], ['5', 'h', 0, 38], ['8', 'c', 1, 8], ['9', 'd', 0, 34], ['2', 'h', 0, 38]];
  const gap = 9, wOf = odd => (odd ? 66 : 44), total = cards.reduce((n, c) => n + wOf(c[2]), 0) + (cards.length - 1) * gap;
  let x = (360 - total) / 2;
  const face = ([rank, k, odd, y]) => {
    const w = wOf(odd), h = odd ? 100 : 72, ink = odd ? '#FFF7E6' : '#E5383B', at = x;
    x += w + gap;
    return `<g transform="translate(${at} ${y})"><rect width="${w}" height="${h}" rx="${odd ? 9 : 6}" fill="${odd ? '#111114' : '#FFF7E6'}" stroke="${odd ? '#F5C542' : '#E5383B'}" stroke-width="3"/>
      <text x="${odd ? 10 : 7}" y="${odd ? 30 : 22}" font-size="${odd ? 25 : 18}" font-weight="900" fill="${odd ? '#F5C542' : ink}" font-family="Geist,system-ui,sans-serif">${rank}</text>
      <g transform="translate(${odd ? 12 : 10} ${odd ? 44 : 34}) scale(${odd ? 1.75 : 1})">${suit(k, ink)}</g></g>`;
  };
  return `<svg viewBox="0 0 360 120" role="img" aria-label="Six playing cards in a row: five red, and one black card pulled up out of line, the odd one" class="title-art">
    <rect width="360" height="120" fill="#0E7A4B"/>${cards.map(face).join('')}
  </svg>`;
}

// Drawn UI marks, one stroke weight, drawn in currentColor.
const mark = (d, w = 2.6) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const icons = {
  back: () => mark('<path d="M15 5l-7 7 7 7"/>'),
  menu: () => mark('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  close: () => mark('<path d="M6 6l12 12M18 6L6 18"/>'),
  go: () => mark('<path d="M9 5l7 7-7 7"/>'),
  up: () => mark('<path d="M5 15l7-7 7 7"/>'),
  down: () => mark('<path d="M5 9l7 7 7-7"/>'),
  check: () => mark('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 2.8),
  phone: () => mark('<path d="M7 3h10a1 1 0 011 1v16a1 1 0 01-1 1H7a1 1 0 01-1-1V4a1 1 0 011-1z"/><path d="M11 18h2"/>', 2),
  qr: () => mark('<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h3v3h-3zM19 14v0M14 20h6M20 17v3"/>', 2),
  lock: () => mark('<path d="M7 11V8a5 5 0 0110 0v3"/><path d="M5 11h14v9H5z"/>', 2),
  more: () => mark('<path d="M5 12h.01M12 12h.01M19 12h.01"/>', 3.4),
  star: () => mark('<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8 6.8 19.6l1-5.8L3.5 9.7l5.9-.8z"/>', 2),
};

// Small Odd Card mark (SVG, 64x64) for link cards.
export const oddIcon = () => `<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="14" y="6" width="36" height="52" rx="7" fill="#111114" stroke="#F5C542" stroke-width="3"/><path fill="#FFF7E6" d="M14 26c4-3 8-4 18-4s14 1 18 4l-3 4c-4-2-9-3-15-3s-11 1-15 3zM22 22c0-8 4-13 10-13s10 5 10 13c-4-2-7-3-10-3s-6 1-10 3z"/><circle cx="32" cy="43" r="8" fill="none" stroke="#1FB6B0" stroke-width="4"/><circle cx="32" cy="43" r="2.5" fill="#1FB6B0"/></svg>`;

// Odd, the playing-card mascot. A question mark on the home screen; an exclamation mark on the reveal.
// The pose comes from data-mood. Blink and tap wiggle are one-shot classes, not loops (the play-once rule).
export const oddMascot = (mood = 'idle') => `<svg class="od-mascot" data-mood="${mood}" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
  <g class="od-card"><rect class="od-face" x="26" y="10" width="68" height="92" rx="14"/>
  <ellipse class="od-eye" cx="50" cy="44" rx="4" ry="4.8"/><ellipse class="od-eye" cx="70" cy="44" rx="4" ry="4.8"/>
  <text class="od-q" x="60" y="86" text-anchor="middle">?</text><text class="od-x" x="60" y="86" text-anchor="middle">!</text></g>
  <rect class="od-leg" x="38" y="100" width="10" height="13" rx="5"/><rect class="od-leg" x="72" y="100" width="10" height="13" rx="5"/></svg>`;

// Speech-bubble scenery for behind the page (decorative; see the ambient-background rule in AGENTS.md).
export const oddBubbles = () => {
  const b = '<path d="M8 4h64a4 4 0 0 1 4 4v40a4 4 0 0 1-4 4H30L16 62V52H8a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4z" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="24" cy="28" r="4" fill="currentColor"/><circle cx="40" cy="28" r="4" fill="currentColor"/><circle cx="56" cy="28" r="4" fill="currentColor"/>';
  return ['b1','b2','b3','b4','b5'].map((k) => `<svg class="od-bubble ${k}" viewBox="0 0 80 64" focusable="false">${b}</svg>`).join('');
};

// Shared copy and markup used by both Pass the Phone and Phones mode, so the two cannot drift apart.
export const GRID_NOTE = 'Everyone can see the grid. Word Holders know which word is secret. The Odd Card doesn’t.';
export const oddRoleLine = (n, names, word, category) => `The Odd ${n === 1 ? 'Card was' : 'Cards were'} <b>${names}</b>. The word was <b>${esc(word)}</b> (${esc(category)}).`;
// Falling paper on the winner screen. Decorative; callers pass '' when motion is off.
export const confetti = () => `<div class="confetti" aria-hidden="true">${Array.from({ length: 44 }, (_, i) => `<i style="--x:${Math.round(Math.random() * 100)}%;--col:${['#F5C542', '#E5383B', '#1FB6B0', '#FFF7E6'][i % 4]};--d:${(0.3 + Math.random() * 0.06).toFixed(2)}s;--dl:${(Math.random() * 0.04).toFixed(2)}s;--dx:${Math.round(Math.random() * 120 - 60)}px;--r:${Math.round(360 + Math.random() * 540)}deg"></i>`).join('')}</div>`;
