// Turns a symbol into SVG: the tile, the symbol, the colours for light and dark. Used by the build script, the tests
// and the comparison page; the apps only ever see the finished files.
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GRID, centred } from './geometry.mjs';
import { SYMBOLS } from './symbols.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
// The hub's own colour code, so a logo is the colour of the tile on the Game Night front page.
const ctx = { window: {}, self: {} }; ctx.globalThis = ctx;
vm.runInNewContext(fs.readFileSync(path.join(here, '../../../games/hub/public/shelf.js'), 'utf8'), ctx);
const hub = ctx.window.gnShelf;
export const tone = hub.tone, inkOn = hub.inkOn, ratio = hub.ratio;

export const INK = '#1B1A17', CREAM = '#F4EFE6', DARK_TILE = '#2B2824';
const f = (n) => +n.toFixed(2);

// The symbol's own markup, moved so its measured centre sits on the tile centre. `cls` puts the colours in a style block
// (classes g for the strokes, d for the dots, s for the solids) so favicon.svg can switch to the dark colours by itself.
export function glyph(id, colour, cls = false) {
  const shapes = SYMBOLS[id]();
  const { dx, dy } = centred(shapes);
  const strokes = shapes.filter((s) => s.kind === 'stroke').map((s) => s.d).join('');
  const solids = shapes.filter((s) => s.kind === 'solid').map((s) => `<path${cls ? ' class="s"' : ''} d="${s.d}"${cls ? '' : ` fill="${colour}" stroke="${colour}"`}/>`).join('');
  const dots = shapes.filter((s) => s.kind === 'dot').map((s) => `<circle${cls ? ' class="d"' : ''} cx="${f(s.cx)}" cy="${f(s.cy)}" r="${s.r}"${cls ? '' : ` fill="${colour}"`} stroke="none"/>`).join('');
  const inner = `${strokes ? `<path d="${strokes}"/>` : ''}${solids}${dots}`;
  return `<g${cls ? ' class="g"' : ` stroke="${colour}"`} transform="translate(${f(dx)} ${f(dy)})" fill="none" stroke-width="${GRID.stroke}" stroke-linecap="round" stroke-linejoin="round">${inner}</g>`;
}
// style "tile" (the family): the app's colour as the tile, one look in light and in dark, ink on it. style "ink" is the
// alternative shown on the comparison page: a dark tile with the symbol in the app's colour, which has to change in dark.
export function colours(entity, mode, style = 'tile') {
  const c = tone(entity.colour, style === 'ink' && mode === 'dark' ? 'dark' : 'light');
  if (style === 'ink') return { tile: mode === 'dark' ? DARK_TILE : INK, mark: c };
  return { tile: c, mark: INK };
}
export function tileSvg(entity, mode = 'light', { style = 'tile', size, radius = GRID.radius } = {}) {
  const c = colours(entity, mode, style);
  const wh = size ? ` width="${size}" height="${size}"` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg"${wh} viewBox="0 0 64 64"><rect width="64" height="64" rx="${radius}" fill="${c.tile}"/>${glyph(entity.id, c.mark)}</svg>`;
}
// The app's favicon.svg: the same tile, with the dark colours in its own @media block (docs/design-standard.md, "Logo tile").
export function faviconSvg(entity, { style = 'tile' } = {}) {
  const L = colours(entity, 'light', style), D = colours(entity, 'dark', style);
  const rules = (c) => `.t{fill:${c.tile}}.g{stroke:${c.mark}}.d{fill:${c.mark};stroke:none}.s{fill:${c.mark};stroke:${c.mark}}`;
  const same = L.tile === D.tile && L.mark === D.mark; // the family look does not change in dark, so it has no @media block
  const css = same ? rules(L) : `${rules(L)}@media (prefers-color-scheme:dark){${rules(D)}}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><style>${css}</style><rect class="t" width="64" height="64" rx="${GRID.radius}"/>${glyph(entity.id, L.mark, true)}</svg>\n`;
}
