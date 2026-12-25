// Draws a train side on as a wall of small glazed tiles, at one scale for every train (2 tiles to a foot), so
// their lengths can be compared. Plain SVG: no script, sharp at any size, and it follows light and dark by CSS.
export const W = 176;
export const H = 34;

const BODY = { steel: ['s0', 's1'] };

// `hero` crops to the car and adds a city of tiled towers above it, for the one big picture at the top of a page.
export function car(art, { hero = false } = {}) {
  const g = Array.from({ length: H }, () => Array(W).fill(null));
  const put = (x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i >= 0 && i < W && j >= 0 && j < H) g[j][i] = c; };
  const len = art.ft * 2, x0 = Math.round((W - len) / 2), top = art.roof === 'arch' ? 7 : 6;
  const paint = BODY[art.body] ? null : art.body;
  const body = paint ? 'p' : art.bright ? 's0' : 's1';
  // roof, body, floor line
  put(x0 + 3, top - 1, len - 6, 1, 'r'); put(x0 + 1, top, len - 2, 2, 'r');
  put(x0, top + 2, len, 27 - top - 2, body);
  if (art.ribbed) for (let y = 21; y < 27; y += 2) put(x0, y, len, 1, paint ? 'p' : 's2');
  if (art.stripe) put(x0, 21, len, 2, 'a');
  const windowRow = (x, w) => { if (w >= 4) { put(x, 11, w, 8, 'f'); put(x + 1, 12, w - 2, 6, 'g'); } };
  const bay = len / art.doors;
  const doorW = art.ft > 70 && art.doors === 2 ? 8 : 10;
  const doors = Array.from({ length: art.doors }, (_, i) => Math.round(x0 + (i + 0.5) * bay - doorW / 2));
  // passenger windows in every gap between doors
  const gaps = [x0 + 5, ...doors.flatMap((d) => [d - 2, d + doorW + 2]), x0 + len - 5];
  for (let k = 0; k < gaps.length; k += 2) {
    const from = gaps[k], to = gaps[k + 1], room = to - from;
    if (room < 5) continue;
    const each = art.windows === 'many' ? 8 : Math.min(16, room);
    const n = Math.max(1, Math.floor((room + 2) / (each + 2))), w = Math.floor((room - (n - 1) * 2) / n);
    for (let i = 0; i < n; i++) windowRow(from + i * (w + 2), w);
  }
  for (const d of doors) {
    put(d, 9, doorW, 18, 'd'); put(d + doorW / 2, 9, 1, 18, 'f');
    put(d + 1, 11, doorW / 2 - 2, 8, 'g'); put(d + doorW / 2 + 2, 11, doorW / 2 - 3, 8, 'g');
  }
  if (art.front) { put(x0, 8, 3, 17, 'n'); put(x0 + len - 3, 8, 3, 17, 'n'); }
  // under the floor: equipment boxes and two trucks of two wheels
  put(x0 + 1, 27, len - 2, 1, 'u');
  put(x0 + Math.round(len * 0.36), 28, Math.round(len * 0.28), 2, 'u');
  for (const c of [x0 + Math.round(len * 0.16), x0 + Math.round(len * 0.84)]) {
    put(c - 9, 28, 18, 1, 'u');
    for (const wx of [c - 8, c + 3]) { put(wx + 1, 28, 3, 1, 'w'); put(wx, 29, 5, 2, 'w'); put(wx + 1, 31, 3, 1, 'w'); }
  }
  if (art.pole) { const c = x0 + Math.round(len * 0.7); put(c - 6, 0, 13, 1, 'w'); for (let i = 0; i < 4; i++) { put(c - 4 + i, 1 + i, 1, 1, 'w'); put(c + 4 - i, 1 + i, 1, 1, 'w'); } }
  put(0, 32, W, 1, 'l');
  const up = hero ? 30 : 0, wide = hero ? Math.max(130, len + 10) : W, left = Math.round((W - wide) / 2);
  if (hero) {
    let n = 11;
    const rnd = () => (n = (n * 48271) % 2147483647) / 2147483647;
    g.unshift(...Array.from({ length: up }, () => Array(W).fill(null)));
    for (let x = left; x < left + wide;) {
      const w = 6 + Math.floor(rnd() * 9), h = 8 + Math.floor(rnd() * 24);
      for (let y = up + 6 - h; y < up + 4; y++) for (let i = x; i < x + w - 1 && i < W; i++) g[y][i] = (y % 3 === 1 && (i - x) % 3 === 1 && rnd() < 0.7) ? 'o' : 'c';
      x += w;
    }
  }

  // one path per colour, built from runs of equal tiles
  const runs = {};
  g.forEach((row, y) => {
    for (let x = 0; x < W;) {
      const c = row[x];
      let n = 1;
      while (x + n < W && row[x + n] === c) n++;
      if (c) runs[c] = (runs[c] || '') + `M${x} ${y}h${n}v1h-${n}z`;
      x += n;
    }
  });
  const style = [paint && `--p:${paint}`, art.stripe && `--a:${art.stripe}`, art.front && `--n:${art.front}`].filter(Boolean).join(';');
  const draw = (list) => list.map(([c, d]) => `<path class="t-${c}" d="${d}"/>`).join('');
  const still = Object.entries(runs).filter(([c]) => c === 'c' || c === 'o' || c === 'l');
  const paths = Object.entries(runs).filter(([c]) => c !== 'c' && c !== 'o' && c !== 'l');
  return `<svg class="car" viewBox="${left} 0 ${wide} ${H + up}"${style ? ` style="${style}"` : ''} aria-hidden="true" focusable="false"><rect class="t-bg" width="${W}" height="${H + up}"/>${draw(still)}<g class="car__body">${draw(paths)}</g><rect x="${left}" width="${wide}" height="${H + up}" fill="url(#glaze)"/></svg>`;
}

// The glaze: grout between tiles and a slightly different shade on each, so flat colour reads as laid tile.
export function glaze() {
  let n = 7, cells = '';
  const rnd = () => (n = (n * 48271) % 2147483647) / 2147483647;
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const v = rnd() - 0.5;
    cells += `<rect x="${x}" y="${y}" width="1" height="1" fill="${v > 0 ? '#fff' : '#000'}" opacity="${(Math.abs(v) * 0.22).toFixed(3)}"/>`;
  }
  let grid = '';
  for (let i = 0; i < 8; i++) grid += `M${i} 0v8M0 ${i}h8`;
  return `<svg width="0" height="0" class="glaze" aria-hidden="true" focusable="false"><defs><pattern id="glaze" width="8" height="8" patternUnits="userSpaceOnUse">${cells}<path class="t-grout" d="${grid}"/></pattern></defs></svg>`;
}
