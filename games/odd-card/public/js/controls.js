// Shared form pieces for the setup carousel, the Phones lobby and the seat order sheet: help text under a setting, the
// clue laps stepper and the seat list. No state of its own beyond which help is open and which seat button was last
// pressed, so a screen that repaints keeps both.
import { esc, icons } from './art.js';
import * as E from './engine.js';

const inBrowser = typeof document !== 'undefined'; // the unit tests import this file in Node

// ---- help text ------------------------------------------------------------------------------------------
// The kit's help (docs/design-standard.md, "Help"): a short line that is always visible, linked to its control with
// aria-describedby, and an optional "?" (a <details>, so it opens with Enter or Space and needs no script) for the longer text.
const helpOpen = new Set();
export function helpHTML(id, short, more = '', label = '') {
  const toggle = more ? `<details class="f-help" data-help="${id}"${helpOpen.has(id) ? ' open' : ''}><summary aria-label="More about ${esc(label)}"><span aria-hidden="true">?</span></summary><p id="${id}-more">${more}</p></details>` : '';
  return `<div class="helpline${more ? ' has-more' : ''}"><p class="f-help" id="${id}">${short}</p>${toggle}</div>`;
}
// A repaint replaces the page, so remember which help is open and draw it open again.
if (inBrowser) document.addEventListener('toggle', e => {
  const id = e.target.dataset?.help;
  if (id) { if (e.target.open) helpOpen.add(id); else helpOpen.delete(id); }
}, true);

// ---- clue laps -------------------------------------------------------------------------------------------
// A number setting, so it is a stepper like the target (design standard: never a button group for a number).
export const stepLaps = (laps, by) => Math.min(E.MAX_LAPS, Math.max(E.MIN_LAPS, (laps ?? E.DEFAULT_LAPS) + by));
export const lapsWord = n => (n === 1 ? 'lap' : 'laps');

// ---- seat order ------------------------------------------------------------------------------------------
// seats: [{ id, name }] in seat order. `attr` routes a press to its screen (data-su=..., data-pa=..., data-act=...).
// Without `attr` the list is read-only (a phone that is not the Host's). Each player has an up and a down button
// (outlined, 44px), so the order can be changed by touch or keyboard.
const MOVE = { '-1': ['up', 'up'], 1: ['down', 'down'] };
// One up or down button. Exported so the lobby can put the same two buttons on each player's row.
export function seatMoveButton(p, i, n, dir, attr) {
  const off = dir === -1 ? i === 0 : i === n - 1, [word, icon] = MOVE[dir];
  return `<button type="button" class="f-btn f-btn--secondary seat-move" ${attr} data-seat-id="${esc(p.id)}" data-dir="${dir}" aria-label="Move ${esc(p.name)} ${word}" ${off ? 'disabled' : ''}>${icons[icon]()}</button>`;
}
export function seatingHTML(seats, { attr = '', label = 'Seat order', who = '' } = {}) {
  const n = seats.length;
  const rows = seats.map((p, i) => `<li class="seat-row"><span class="seat-no" aria-hidden="true">${i + 1}</span><span class="seat-name">${esc(p.name)}${who && p.id === who ? ' <span class="seat-you">(you)</span>' : ''}</span>${attr ? seatMoveButton(p, i, n, -1, attr) + seatMoveButton(p, i, n, 1, attr) : ''}</li>`).join('');
  return `<ol class="f-list seat-list" aria-label="${esc(label)}">${rows}</ol>`;
}

// After a press the screen repaints. Keep the keyboard where it was (the same button, or its twin when the player is
// now at the end of the list), and say what happened for a screen reader.
let lastMove = null;
if (inBrowser) document.addEventListener('click', e => {
  const b = e.target.closest?.('.seat-move');
  if (b && !b.disabled) lastMove = { id: b.dataset.seatId, dir: b.dataset.dir, name: b.getAttribute('aria-label').replace(/^Move | (up|down)$/g, '') };
}, true);
export function afterSeatingRender() {
  if (!lastMove) return;
  const m = lastMove; lastMove = null;
  const pick = dir => [...document.querySelectorAll('.seat-move')].find(x => x.dataset.seatId === m.id && x.dataset.dir === dir && !x.disabled);
  (pick(m.dir) || pick(String(-m.dir)))?.focus({ preventScroll: true });
  const row = [...document.querySelectorAll('.seat-row')].findIndex(li => li.querySelector(`[data-seat-id="${CSS.escape(m.id)}"]`));
  const live = document.getElementById('seat-live');
  if (live && row >= 0) live.textContent = `${m.name} is now in seat ${row + 1}.`;
}
