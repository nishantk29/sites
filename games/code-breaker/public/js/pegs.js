// Peg artwork as SVG strings (no DOM needed). Colour + letter + shape: three independent cues.
import { SYMBOLS } from './engine.js';

const SHAPES = {
  circle: '<circle cx="12" cy="12" r="10.5"/>',
  square: '<rect x="2.5" y="2.5" width="19" height="19" rx="3.5"/>',
  triangle: '<path d="M12 2.2 22.2 20.8H1.8z" stroke-linejoin="round"/>',
  diamond: '<path d="M12 1.2 22.8 12 12 22.8 1.2 12z" stroke-linejoin="round"/>',
  hexagon: '<path d="M12 1.5 21.2 6.75v10.5L12 22.5 2.8 17.25V6.75z" stroke-linejoin="round"/>',
  star: '<path d="M12 1.6l3.1 6.6 7.2.9-5.3 5 1.4 7.2L12 17.7 5.6 21.3 7 14.1 1.7 9.1l7.2-.9z" stroke-linejoin="round"/>',
  cross: '<path d="M8.6 1.8h6.8v6.8h6.8v6.8h-6.8v6.8H8.6v-6.8H1.8V8.6h6.8z" stroke-linejoin="round"/>',
  pentagon: '<path d="M12 1.6 22 8.9l-3.8 12H5.8L2 8.9z" stroke-linejoin="round"/>',
};
// Letter baseline nudges so the glyph sits in the visual centre of each shape.
const LETTER_Y = { circle: 16.4, square: 16.4, triangle: 17.6, diamond: 16.4, hexagon: 16.4, star: 16.6, cross: 16.4, pentagon: 17 };

export function pegSvg(id, { size = 44, label = true } = {}) {
  const s = SYMBOLS[id];
  const title = `${s.name}, letter ${s.letter}, ${s.shape}`;
  return `<svg class="peg-art" viewBox="0 0 24 24" width="${size}" height="${size}" role="img" aria-label="${title}" focusable="false">`
    + `<g fill="${s.color}" stroke="#0B0B0D" stroke-width="1.4" paint-order="stroke">${SHAPES[s.shape]}</g>`
    + (label ? `<text x="12" y="${LETTER_Y[s.shape]}" text-anchor="middle" font-family="Rubik,system-ui,sans-serif" font-weight="800" font-size="11.5" fill="#0B0B0D">${s.letter}</text>` : '')
    + '</svg>';
}

export const emptyPegSvg = (size = 44) => `<svg class="peg-art peg-empty" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2.2 3"/></svg>`;

// Feedback pegs: exact = solid gold disc, misplaced = ivory ring, none = faint dot. Shape and fill both differ.
export const feedbackSvg = (kind, size = 16) => {
  const body = kind === 'exact' ? '<circle cx="8" cy="8" r="6.2" fill="var(--fb-exact)" stroke="var(--fb-edge)" stroke-width="1.4"/>'
    : kind === 'misplaced' ? '<circle cx="8" cy="8" r="5.2" fill="var(--fb-misplaced)" stroke="var(--fb-edge)" stroke-width="1.4"/><circle cx="8" cy="8" r="1.6" fill="var(--fb-edge)"/>'
      : '<circle cx="8" cy="8" r="2.2" fill="var(--fb-none)"/>';
  return `<svg class="fb-art fb-${kind}" viewBox="0 0 16 16" width="${size}" height="${size}" aria-hidden="true" focusable="false">${body}</svg>`;
};

export function feedbackRow(exact, misplaced, slots) {
  const none = slots - exact - misplaced;
  return [...Array(exact).fill('exact'), ...Array(misplaced).fill('misplaced'), ...Array(none).fill('none')].map((k) => feedbackSvg(k)).join('');
}

export const feedbackLabel = (exact, misplaced) => exact + misplaced === 0 ? 'No pegs match' : `${exact} exact, ${misplaced} misplaced`;
