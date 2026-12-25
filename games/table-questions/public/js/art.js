// One small picture for each level, drawn for this game: a mug to warm up, a book for stories, a lamp for the deep ones,
// a duck for silly, and the front page's cubes for the mix. Solid shapes with one lit side and one in shade.
const INK = '#1B1230';
const PAPER = '#FBF8F1';
const SHADE = '#D9D0E4';

const cube = (x, y, s, face, side, top, mark, ink) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 14 12 2h46L46 14z" fill="${top}"/><path d="M46 14 58 2v42L46 58z" fill="${side}"/><path d="M0 14h46v44H0z" fill="${face}"/><g fill="none" stroke="${ink}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">${mark}</g></g>`;
const ASK = '<path d="M15 30q0-8 8-8t8 7q0 5-8 9v3M23 50v.1"/>';
const BANG = '<path d="M23 22v17M23 50v.1"/>';

const ART = {
  warmup: `<path d="M84 44h14q12 0 12 13T96 70H84" fill="none" stroke="${SHADE}" stroke-width="9"/><path d="M24 34h64v40q0 18-18 18H42q-18 0-18-18z" fill="${PAPER}"/><path d="M72 34h16v40q0 18-18 18h-9q11-4 11-18z" fill="${SHADE}"/><path d="M24 34h64v8H24z" fill="${INK}"/><path d="M42 26q-7-7 0-13M58 26q-7-7 0-13M74 26q-7-7 0-13" fill="none" stroke="${PAPER}" stroke-width="5" stroke-linecap="round"/>`,
  stories: `<path d="M6 30q28-12 54 0 26-12 54 0v58q-28-10-54 2-26-12-54-2z" fill="${INK}"/><path d="M12 24q26-10 48 2v56q-24-11-48-2z" fill="${PAPER}"/><path d="M108 24q-26-10-48 2v56q24-11 48-2z" fill="${SHADE}"/><path d="M22 38q14-4 28 2M22 50q14-4 28 2M22 62q9-3 17-1M70 40q14-6 28-2M70 52q14-6 28-2" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`,
  deeper: `<path d="M48 14q12-14 24 0" fill="none" stroke="${INK}" stroke-width="6"/><path d="M34 26 44 12h32l10 14z" fill="${INK}"/><path d="M36 26h48v52H36z" fill="#FFE08A"/><path d="M72 26h12v52H72z" fill="#E9B949"/><path d="M60 36q15 17 0 32-15-15 0-32z" fill="#E4572E"/><path d="M36 26h5v52h-5zm43 0h5v52h-5z" fill="${INK}"/><path d="M30 78h60v14H30z" fill="${INK}"/>`,
  silly: `<path d="M18 62q-10-8-6-22 12 10 30 8h8q-10-8-8-22 3-18 22-18 20 0 21 19 0 9-5 15 24 6 22 26-3 24-38 24H50Q22 92 18 62z" fill="#FFD24A"/><path d="M34 60q18 16 40-2 2 24-20 24-18 0-20-22z" fill="#E9A92B"/><path d="M83 24q16-2 21 6-8 9-22 7z" fill="#E4572E"/><path d="M54 22h13v12H54zm19 0h12v12H73zM67 26h6" fill="${PAPER}" stroke="${INK}" stroke-width="4"/><path d="M61 28v.1M79 28v.1" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
  mix: cube(46, 0, 0.72, INK, '#0B0718', '#3A2C5C', ASK, PAPER) + cube(4, 38, 0.92, PAPER, SHADE, '#FFFFFF', ASK, INK) + cube(62, 44, 0.82, '#FFD24A', '#D9A21B', '#FFE28A', BANG, INK),
};

// An element, so app.js and online.js can drop it straight in. The level is named in words next to it.
export function levelArt(level) {
  const svg = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg" class="qart" viewBox="0 0 120 96" aria-hidden="true" focusable="false">${ART[level] ?? ART.mix}</svg>`, 'image/svg+xml').documentElement;
  return document.adoptNode(svg);
}
