// How dice and bids look and read, shared by the pass-the-phone table (app.js) and rooms (online.js).
import { faceWord } from './rules.js';

export const esc = (value) => String(value ?? '').replace(/[&<>"]/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;',
}[char]));

// A die is a picture with a name. Inside a button that already says the face, pass hidden so it is not read twice.
export function dieHtml(face, { small = false, hidden = false } = {}) {
  const dots = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }[face] || [];
  const pips = Array.from({ length: 9 }, (_, index) => `<i class="${dots.includes(index) ? 'on' : ''}"></i>`).join('');
  const label = hidden ? 'aria-hidden="true"' : `role="img" aria-label="${esc(faceWord(1, face))}"`;
  return `<span class="die${small ? ' small' : ''}" ${label}><span class="pips">${pips}</span></span>`;
}

export function diceHtml(faces) {
  return `<span class="dice">${faces.map((face) => dieHtml(face)).join('')}</span>`;
}

// rules.js spells the plural of six as sixs; the screen says sixes.
export function faceName(qty, face) {
  return qty !== 1 && face === 6 ? 'sixes' : faceWord(qty, face);
}

export function bidWords(bid) {
  return `${bid.qty} ${faceName(bid.qty, bid.face)}`;
}

