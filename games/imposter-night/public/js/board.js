// The shared canvas: an SVG on a 1000 x 1000 board. renderMarks() draws every committed mark; pad() adds touch drawing
// for the player whose turn it is. Colour is never the only signal: each mark carries its player's number.
import { s } from './dom.js';
import { BOARD, SHAPES, SIZES, shapePath } from './shapes.js';
import { MAX_POINTS } from './engine.js';

export const PALETTE = ['#C62828', '#1565C0', '#2E7D32', '#B45309', '#6A1B9A', '#00695C', '#AD1457', '#4E342E', '#37474F', '#5D6D00'];
export const colorOf = (i) => PALETTE[i % PALETTE.length];
export const STEP = 40; // keyboard nudge for a sticker, in board units

const pathOf = (pts) => `M${pts.map((p) => p.join(' ')).join('L')}`;
const badge = (n, x, y, color) => s('g', { class: 'badge', transform: `translate(${Math.min(Math.max(x, 30), BOARD - 30)} ${Math.min(Math.max(y, 30), BOARD - 30)})` },
  s('circle', { r: 28, fill: color }), s('text', { y: 10, 'text-anchor': 'middle', fill: '#FFFFFF' }, String(n)));

function markEl(m, idx, number) {
  const color = colorOf(idx);
  if (m.kind === 'stroke') return s('g', {}, s('path', { d: pathOf(m.points), class: 'line', stroke: color }), badge(number, ...m.points[0], color));
  if (m.kind === 'shape') return s('g', {}, s('path', { d: shapePath(m.shape, m.x, m.y, m.size), class: 'sticker', stroke: color, fill: color }), badge(number, m.x, m.y, color));
  return null;
}

export function renderMarks(layer, marks, players) {
  layer.replaceChildren(...marks.map((m) => markEl(m, players.findIndex((p) => p.id === m.by), players.findIndex((p) => p.id === m.by) + 1)).filter(Boolean));
}

const svgBase = (label) => s('svg', { viewBox: `0 0 ${BOARD} ${BOARD}`, class: 'canvas', role: 'img', 'aria-label': label },
  s('rect', { width: BOARD, height: BOARD, class: 'paper' }));

// `focus` is a player id: their marks stay bright and everyone else's fade, so you can see what one person added.
export function board(marks, players, label, focus = null) {
  const svg = svgBase(label);
  const layer = s('g'); svg.append(layer);
  renderMarks(layer, marks, players);
  if (focus) marks.filter((m) => m.kind !== 'skip').forEach((m, i) => { if (m.by !== focus) layer.children[i]?.classList.add('faded'); });
  return svg;
}

// Draws the marks again one at a time, in the order they were added. `say` is told who added each one.
export function replay(svg, marks, players, say, wait = 900) {
  const layer = svg.lastChild; const drawn = marks.filter((m) => m.kind !== 'skip');
  layer.replaceChildren(); clearTimeout(svg.replayTimer);
  const step = (i) => {
    if (i >= drawn.length) { say(''); return; }
    const n = players.findIndex((p) => p.id === drawn[i].by);
    layer.append(markEl(drawn[i], n, n + 1));
    say(`${i + 1} of ${drawn.length}: ${players[n]?.name ?? 'Someone'}`);
    svg.replayTimer = setTimeout(() => step(i + 1), wait);
  };
  step(0);
}

export const hasDraft = (d) => (d.mode === 'line' ? d.points.length >= 2 : d.placed);
export const newDraft = () => ({ mode: 'line', points: [], shape: 'star', size: 'medium', x: BOARD / 2, y: BOARD / 2, placed: false });

// The drawing pad. `draft` is a plain object owned by the app, so a redraw of the screen keeps what was drawn.
export function pad({ marks, players, index, draft, onChange, onConfirm }) {
  const svg = svgBase('Shared canvas. Draw one line, or place one sticker.');
  svg.classList.add('live');
  svg.setAttribute('tabindex', '0');
  svg.setAttribute('aria-describedby', 'pad-help');
  const layer = s('g'); const mine = s('g', { class: 'preview' });
  svg.append(layer, mine);
  renderMarks(layer, marks, players);
  const color = colorOf(index);

  const paint = () => {
    mine.replaceChildren();
    if (draft.mode === 'line' && draft.points.length) mine.append(s('path', { d: pathOf(draft.points.length === 1 ? [draft.points[0], draft.points[0]] : draft.points), class: 'line', stroke: color }));
    if (draft.mode === 'sticker' && draft.placed) mine.append(s('path', { d: shapePath(draft.shape, draft.x, draft.y, SIZES[draft.size]), class: 'sticker draft', stroke: color, fill: color }));
  };
  const at = (e) => {
    const r = svg.getBoundingClientRect();
    return [Math.round(Math.min(Math.max(((e.clientX - r.left) / r.width) * BOARD, 0), BOARD)), Math.round(Math.min(Math.max(((e.clientY - r.top) / r.height) * BOARD, 0), BOARD))];
  };
  let drawing = false;
  svg.addEventListener('pointerdown', (e) => {
    e.preventDefault(); svg.focus({ preventScroll: true });
    const p = at(e);
    if (draft.mode === 'line') { drawing = true; draft.points = [p]; try { svg.setPointerCapture(e.pointerId); } catch { /* ignore */ } }
    else { [draft.x, draft.y] = p; draft.placed = true; }
    paint(); onChange();
  });
  svg.addEventListener('pointermove', (e) => {
    if (!drawing) return;
    const p = at(e), last = draft.points[draft.points.length - 1];
    if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 6 || draft.points.length >= MAX_POINTS) return;
    draft.points.push(p); paint();
  });
  const up = () => { if (drawing) { drawing = false; onChange(); } };
  svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
  svg.addEventListener('keydown', (e) => {
    if (draft.mode !== 'sticker') return;
    const d = { ArrowLeft: [-STEP, 0], ArrowRight: [STEP, 0], ArrowUp: [0, -STEP], ArrowDown: [0, STEP] }[e.key];
    if (d) { e.preventDefault(); draft.x = Math.min(Math.max(draft.x + d[0], 0), BOARD); draft.y = Math.min(Math.max(draft.y + d[1], 0), BOARD); draft.placed = true; paint(); onChange(); }
    else if ((e.key === 'Enter' || e.key === ' ') && draft.placed) { e.preventDefault(); onConfirm(); }
  });
  paint();
  return svg;
}

// A player as a pawn, like the ones on the front page: all alike, told apart by the number and colour on the base. The
// imposter's is only drawn in the accent, with a mask, once the round lets everyone see it.
export function pawn(i, { imposter = false } = {}) {
  return s('svg', { viewBox: '0 0 64 92', class: `pawn${imposter ? ' is-imposter' : ''}`, 'aria-hidden': 'true' },
    s('path', { class: 'pawn-body', d: 'M24 32h16q0 18 12 36H12q12-18 12-36z' }), s('path', { class: 'pawn-shade', d: 'M35 32h5q0 18 12 36H41q-5-18-6-36z' }),
    s('rect', { class: 'pawn-body', x: 17, y: 27, width: 30, height: 8, rx: 4 }), s('circle', { class: 'pawn-body', cx: 32, cy: 16, r: 14 }),
    s('path', { class: 'pawn-shade', d: 'M36 2.6a14 14 0 0 1 0 26.8 22 22 0 0 0 0-26.8z' }),
    imposter ? s('path', { class: 'pawn-mask', d: 'M17 12q15-4 30 0 1 9-7 9-5 0-8-5-3 5-8 5-8 0-7-9z' }) : null,
    s('rect', { x: 5, y: 66, width: 54, height: 24, rx: 7, fill: i == null ? 'none' : colorOf(i), class: 'pawn-base' }),
    i == null ? null : s('text', { x: 32, y: 84, 'text-anchor': 'middle', class: 'pawn-number' }, String(i + 1)));
}

// A small icon of a sticker shape for its picker button.
export const shapeIcon = (shape) => s('svg', { viewBox: '0 0 48 48', class: 'shape-icon', 'aria-hidden': 'true' }, s('path', { d: shapePath(shape, 24, 24, 38) }));
export { SHAPES };
