// The Gorge: pale cliffs over a green river, pines, thin waterfalls, and an iron-red bridge a long way up.
import { shade, smooth, tone, vary } from './mesh.js';
import { rgb } from './shapes.js';

export const GORGE = {
  sky: { d0: rgb('#FBE3B4'), d1: rgb('#9CC4AE'), d2: rgb('#2F6473'), n0: rgb('#2A5A6C'), n1: rgb('#123750'), n2: rgb('#061529') },
  storm: { d0: rgb('#A9AE98'), d1: rgb('#56757A'), d2: rgb('#1E3B4C'), n0: rgb('#2B4C5C'), n1: rgb('#123044'), n2: rgb('#050F1F') },
  peak: shade('#8FB0A6', '#26536A'), snow: shade('#F3EAD0', '#5F8FA3'), haze: shade('#A9C7B4', '#2C5D70'),
  wall: shade('#F0DDBB', '#6B8296'), wallShade: shade('#CDB18F', '#48627B'), trim: shade('#2E6B66', '#1D4A58'), trimDark: shade('#1F4D4D', '#143746'),
  crag: [shade('#93B3A6', '#235066'), shade('#56807C', '#1A4056'), shade('#30565A', '#102C40')],
  cragLit: [shade('#C6CFAE', '#30667C'), shade('#8AA48C', '#26546A'), shade('#4C7468', '#193E53')],
  fall: shade('#EAF3E6', '#7FB0C0'), pineFar: shade('#4C6A5C', '#143A4B'), pineNear: shade('#2F4A43', '#0C2838'),
  grass: shade('#7E9A55', '#2E6460'), grassLit: shade('#B9C774', '#47877A'), grassDark: shade('#4B6A44', '#1C4748'),
  stone: shade('#C9B391', '#4A6478'), stoneB: shade('#B49C7C', '#3F586D'), stoneC: shade('#DAC6A2', '#577388'), mortar: shade('#94806A', '#33495C'),
  earth: shade('#55564B', '#182D3E'), deep: shade('#1F3336', '#081826'),
  door: shade('#A83F2B', '#7A3A40'), pane: shade('#46564F', '#122C3C'), frame: shade('#FBEBCB', '#8AA0B2'),
  wood: shade('#6A4C38', '#33404F'), woodLit: shade('#94714F', '#4B5D6C'), iron: shade('#34393C', '#152736'),
  girder: shade('#A6452F', '#6E3440'), girderLit: shade('#D66B47', '#914850'),
  pine: shade('#37594A', '#123543'), pineLit: shade('#54785A', '#1E4C55'), trunk: shade('#5A4334', '#24323F'),
  olive: shade('#5F7D4E', '#24534F'), oliveB: shade('#83A05F', '#35706A'),
  bramble: shade('#5B2F4A', '#3A2450'), thorn: shade('#E8738A', '#D85E84'),
  copper: shade('#D07B45', '#C27A52'), glassware: shade('#B7E6D6', '#8FD8DE'),
  water: shade('#3E7F78', '#0F3F50', { lit: 90, a: 232 }), waterDeep: shade('#173F45', '#071F2E', { lit: 40, a: 255 }),
};

export function pine(m, k, k2, x, y, h, sway = 0, r = Math.random) {
  m.quad([x - h * 0.022, y - h * 0.5], [x + h * 0.022, y - h * 0.5], [x + h * 0.03, y + 4], [x - h * 0.03, y + 4], tone(k, 0.7));
  const n = 5;
  for (let i = 0; i < n; i++) { // boughs that droop, narrower toward the top
    const a = i / n, y0 = y - h * (0.12 + a * 0.66), w = h * (0.21 - a * 0.145) * (0.9 + r() * 0.2), t = y0 - h * (0.25 - a * 0.03), c = vary(k, { sway: sway * a }), top = vary(k2, { sway: sway * (a + 0.2) });
    m.tri([x - w, y0 + h * 0.035], [x, t], [x, y0 - h * 0.02], tone(k2, 0.98), top, c); m.tri([x + w, y0 + h * 0.035], [x, t], [x, y0 - h * 0.02], c, top, c);
    m.tri([x - w * 0.6, y0 + h * 0.01], [x - w * 0.25, y0 + h * 0.045], [x, y0 - h * 0.05], c); m.tri([x + w * 0.6, y0 + h * 0.01], [x + w * 0.25, y0 + h * 0.045], [x, y0 - h * 0.05], c);
  }
}

// One tall buttress of rock: a lit face, a shaded face, a few ledges and cracks.
function crag(m, r, x, w, top, foot, k, lit, trees) {
  const cut = x + w * (0.34 + r() * 0.26), lean = w * 0.05, a = [x - lean * 2, foot], b = [x, top + 12 + r() * 16], c = [x + w * 0.16, top + r() * 5], d = [cut, top - 3 - r() * 9], e = [x + w * 0.88, top + r() * 9], f = [x + w, top + 18 + r() * 24], g = [x + w + lean * 2, foot], q = [cut + w * 0.06, foot];
  m.fill([a, b, c, d, q], lit); m.fill([d, e, f, g, q], k);
  for (let y = top + 34 + r() * 30; y < foot - 20; y += 38 + r() * 60) { // ledges
    const u = x - 1 + r() * w * 0.2, v = cut - r() * w * 0.12; m.quad([u, y], [v, y - 2 - r() * 3], [v, y + 3], [u + 5, y + 5 + r() * 3], tone(k, 1.02));
    if (r() < 0.6) { const p = cut + 4 + r() * w * 0.2; m.quad([p, y + 9], [p + w * (0.15 + r() * 0.24), y + 6], [p + w * 0.24, y + 11], [p + 2, y + 13], tone(k, 0.86)); }
  }
  for (let i = 0; i < 1; i++) { const u = x + w * (0.12 + r() * 0.8), y = top + 20 + r() * 80; m.line([[u, y], [u + (r() - 0.5) * 8, y + 40 + r() * 60], [u + (r() - 0.5) * 12, y + 90 + r() * 90]], [2.4, 0.6], tone(k, 0.84)); }
  if (trees) for (let u = x + 6; u < x + w - 4; u += trees.gap * (0.5 + r())) pine(m, trees.k, tone(trees.k, 1.16), u, top + 8, trees.h * (0.6 + r() * 0.7), 0, r);
  return { cut, top };
}
function waterfall(m, r, P, x, y, foot, w) {
  m.quad([x - w * 0.4, y], [x + w * 0.4, y], [x + w * 0.7, foot], [x - w * 0.7, foot], vary(P.fall, { a: 225 }), vary(P.fall, { a: 70 }));
  for (let i = 0; i < 4; i++) { const u = x + (r() - 0.5) * w, v = y + r() * (foot - y) * 0.6; m.line([[u, v], [u + 1, v + 34 + r() * 50]], 1.3, vary(P.fall, { a: 170 })); }
}

// spray hanging in the bottom of the gorge, so each wall stands clear of the one behind
function mist(m, a, b, y0, y1, k) { m.quad([a, y0], [b, y0], [b, y1], [a, y1], MIST(0), MIST(k)); }
const MIST = (a) => shade('#BFD8C4', '#336478', { a, lit: 0 });

export function gorgeBackdrop({ far, mid, hills, near }, P, r, L) {
  const layer = (m, par, f) => f(m, -900, L.w * par + 900);
  layer(far, 0.05, (m, a, b) => {
    for (let i = 0; i < 7; i++) { const cx = a + (b - a) * r(), cy = -300 - r() * 260, w = 100 + r() * 170; m.fill(smooth([[cx - w, cy], [cx - w * 0.3, cy - 9], [cx + w * 0.3, cy - 7], [cx + w, cy + 1], [cx, cy + 5]], 6), vary(shade('#FFF1CC', '#3F7284'), { a: 80, lit: 0 })); }
    for (let x = a; x < b; x += 120 + r() * 90) { // sharp far peaks with snow on the side the light comes from
      const h = 170 + r() * 150, w = 150 + r() * 80, y = 60, t = [x, y - h], k = P.peak;
      m.tri(t, [x + w, y + 60], [x + w * 0.12, y + 60], tone(k, 0.9), k, k); m.tri(t, [x + w * 0.12, y + 60], [x - w, y + 60], k, tone(k, 1.08), tone(k, 1.08));
      m.fill([t, [x + w * 0.2, y - h * 0.72], [x + w * 0.08, y - h * 0.62], [x + w * 0.02, y - h * 0.7], [x - w * 0.08, y - h * 0.56], [x - w * 0.14, y - h * 0.68], [x - w * 0.24, y - h * 0.62]], P.snow);
    }
    m.box(a, 60, b - a, 1700, P.haze);
  });
  const wall = (m, a, b, i, base, low, tall, wide, trees, falls, foot) => {
    for (let x = a; x < b;) {
      const w = wide * (0.6 + r() * 0.8), open = r() < 0.16; // now and then the wall opens and the sky comes through
      const top = base - (open ? low * 0.4 : low + r() * tall), c = crag(m, r, x, w, top, foot, P.crag[i], P.cragLit[i], trees);
      if (r() < falls) waterfall(m, r, P, c.cut + w * 0.1, top + 6, top + 260 + r() * 160, 7 + i * 3);
      x += w * (0.74 + r() * 0.2);
    }
  };
  layer(mid, 0.13, (m, a, b) => { wall(m, a, b, 0, 40, 70, 190, 110, { k: P.pineFar, h: 22, gap: 22 }, 0.2, 520); mist(m, a, b, 60, 470, 210); m.box(a, 469, b - a, 1300, P.haze); });
  layer(hills, 0.28, (m, a, b) => { wall(m, a, b, 1, 90, 40, 200, 170, { k: P.pineFar, h: 38, gap: 30 }, 0.16, 700); mist(m, a, b, 170, 640, 150); m.box(a, 698, b - a, 1300, tone(P.crag[1], 0.8)); });
  layer(near, 0.52, (m, a, b) => { wall(m, a, b, 2, 170, 20, 130, 250, { k: P.pineNear, h: 70, gap: 46 }, 0.1, 900); m.box(a, 898, b - a, 1300, tone(P.crag[2], 0.7)); });
}

// Beds of pale rock, long and flat, with a dark seam under each, thinning out as they go down.
export function beds(m, P, r, x0, x1, Y, from, to) {
  for (let d = from; d < to;) {
    const h = 15 + r() * 17, fade = Math.max(0.3, 1.04 - d / 520);
    for (let x = x0 + 1; x < x1 - 2;) {
      const w = Math.min(x1 - 1.5 - x, 70 + r() * 170), end = x1 - 1.5 - x - w < 18 ? x1 - 1.5 : x + w, k = tone([P.stone, P.stoneB, P.stoneC][r() * 3 | 0], fade * (0.95 + r() * 0.1)), a = Y(x) + d, b = Y(end) + d, c = 3;
      m.fillDown([[x + c, a + r() * 1.5], [end - c - 2, b + r() * 1.5], [end - 2.2, b + c], [end - 2.2 - r() * 3, b + h - 2.4], [x + r() * 3, a + h - 2.4], [x, a + c]], tone(k, 1.05), tone(k, 0.84), Math.min(a, b), Math.max(a, b) + h);
      if (r() < 0.3) { const u = x + (end - x) * (0.2 + r() * 0.5); m.line([[u, Y(u) + d + h * 0.55], [u + 16 + r() * 20, Y(u) + d + h * 0.5]], 1.2, tone(k, 0.82)); }
      x = end;
    }
    d += h;
  }
}
function fern(m, P, r, x, y, s) { for (let i = 0; i < 7; i++) { const a = -1.57 + (i - 3) * 0.38 + (r() - 0.5) * 0.2, l = s * (0.8 + r() * 0.4), k = vary(i % 2 ? P.oliveB : P.olive, { sway: 1.2 }), ex = x + Math.cos(a) * l * 1.1, ey = y + Math.sin(a) * l; m.line(smooth([[x, y + 2], [x + Math.cos(a) * l * 0.55, y + Math.sin(a) * l * 0.85], [ex, ey + Math.abs(i - 3) * 1.6]], 4, true), [s * 0.2, 0.8], k); } }

function deck(land, front, P, r, g, deepY) { // the boards of the bridge, on iron, on two stone piers
  const w = g.x1 - g.x0;
  for (const x of [g.x0 + 60, (g.x0 + g.x1) / 2, g.x1 - 60]) { land.quad([x - 40, g.y0 + 60], [x + 40, g.y0 + 60], [x + 54, deepY], [x - 54, deepY], P.stoneB, P.deep); beds(land, P, r, x - 42, x + 42, () => g.y0, 76, 420); land.box(x - 50, g.y0 + 58, 100, 16, P.stoneC, P.stone); }
  land.box(g.x0, g.y0 + 12, w, 46, tone(P.girder, 0.7), tone(P.girder, 0.5));
  for (let x = g.x0; x < g.x1 - 20; x += 46) { land.line([[x, g.y0 + 14], [x + 46, g.y0 + 56]], 4, P.girder); land.line([[x + 46, g.y0 + 14], [x, g.y0 + 56]], 4, tone(P.girder, 0.86)); }
  land.box(g.x0 - 6, g.y0 + 52, w + 12, 9, P.girder, tone(P.girder, 0.7)); land.box(g.x0 - 6, g.y0 + 9, w + 12, 9, P.girderLit, P.girder);
  for (let x = g.x0; x < g.x1; x += 21) land.box(x, g.y0, 19.4, 9.5, tone(P.woodLit, 0.94 + r() * 0.16), P.wood);
}

export function gorgeGround({ land, back, front }, P, r, L, deepY, clear) {
  L.land.forEach((g, i) => {
    if (g.look === 'deck') { deck(land, front, P, r, g, deepY); return; }
    const w = g.x1 - g.x0, Y = (x) => g.y0 + (g.y1 - g.y0) * Math.max(0, Math.min(1, (x - g.x0) / w)), prev = L.land[i - 1], next = L.land[i + 1];
    land.quad([g.x0, g.y0], [g.x1, g.y1], [g.x1, g.y1 + 330], [g.x0, g.y0 + 330], P.mortar, P.deep); land.quad([g.x0, g.y0 + 330], [g.x1, g.y1 + 330], [g.x1, deepY], [g.x0, deepY], P.deep);
    beds(land, P, r, g.x0, g.x1, Y, 5, 300);
    // an open end is a cliff: a few beds stick out of it, and roots hang over
    for (const [open, x, s] of [[!prev || prev.x1 < g.x0 || prev.y1 > g.y0 + 4, g.x0, -1], [!next || next.x0 > g.x1 || next.y0 > g.y1 + 4, g.x1, 1]]) if (open) {
      const y = s < 0 ? g.y0 : g.y1; for (let d = 26; d < 420; d += 26 + r() * 50) { const o = 3 + r() * 8, h = 12 + r() * 12, k = tone(P.stoneC, Math.max(0.3, 0.98 - d / 520)); land.fill([[x - s * 14, y + d], [x + s * o, y + d + 2], [x + s * (o - 2), y + d + h - 3], [x - s * 10, y + d + h]], k); if (r() < 0.35 && d < 200) fern(back, P, r, x + s * o, y + d + 2, 13); }
      for (let j = 0; j < 4; j++) { const u = x - s * (j * 9 - 4); front.line(smooth([[u, y + 3], [u + s * 3, y + 14 + r() * 12], [u + s * (r() * 6), y + 26 + r() * 26]], 3, true), [2.6, 0.7], vary(P.grassDark, { sway: 1 })); }
    }
    // moss, thick and rounded over the edge
    const n = Math.ceil(w / 9); let last = null;
    for (let j = 0; j <= n; j++) { const x = g.x0 - 3 + (w + 6) * j / n, y = Y(x), d = 7 + 4 * Math.sin(j * 0.9 + i) + 2 * Math.sin(j * 2.3), q = [x, y, d]; if (last) land.quad([last[0], last[1]], [x, y], [x, y + d], [last[0], last[1] + last[2]], P.grass, P.grassDark); last = q; }
    land.line([[g.x0 - 3, g.y0 + 0.6], [g.x1 + 3, g.y1 + 0.6]], 3, P.grassLit);
    for (let x = g.x0 + 6; x < g.x1 - 6; x += 12 + r() * 30) { const y = Y(x); if (r() < 0.24) fern(front, P, r, x, y, 9 + r() * 6); else for (let j = 0; j < 3; j++) { const h = 4 + r() * 6, k = r() < 0.4 ? P.grassLit : P.grass; front.tri([x + j * 2.6 - 1.5, y + 2], [x + j * 2.6 + 1.5, y + 2], [x + j * 2.6 + (r() - 0.5) * 7, y - h], k, k, vary(k, { sway: 1.5 })); } }
    for (let x = g.x0 + 20 + r() * 50; x < g.x1 - 20; x += 50 + r() * 130) {
      if (!clear(x, 24)) continue;
      const y = Y(x), q = r();
      if (q < 0.62) { pine(back, P.pine, P.pineLit, x, y + 3, 110 + r() * 90, 2.4, r); if (r() < 0.55) pine(back, tone(P.pine, 0.9), tone(P.pineLit, 0.9), x + 30, y + 3, 70 + r() * 40, 2, r); }
      else if (q < 0.82) { const s = 17 + r() * 16; back.fillDown([[x - s, y + 4], [x - s * 0.9, y - s * 0.5], [x - s * 0.3, y - s * 0.95], [x + s * 0.5, y - s * 0.8], [x + s * 1.1, y - s * 0.2], [x + s * 1.2, y + 4]], P.stoneC, P.stoneB, y - s, y); back.line([[x - s * 0.86, y - s * 0.46], [x - s * 0.28, y - s * 0.92], [x + s * 0.48, y - s * 0.78]], 3.6, P.grass); fern(back, P, r, x + s * 1.2, y, 15); }
      else for (let j = 0; j < 3; j++) fern(back, P, r, x + j * 15, y + 1, 17 + r() * 9);
    }
  });
  const y = L.water; // the river, drawn over the feet of everything that stands in it
  front.quad([-900, y], [L.w + 900, y], [L.w + 900, y + 170], [-900, y + 170], P.water, P.waterDeep); front.box(-900, y + 170, L.w + 1800, deepY - y, P.waterDeep);
}

export function gorgeBlock(m, P, r, b, reach) { // a ferry house of upright boards under a flat tin roof
  const w = b.x1 - b.x0, h = b.y1 - b.y0, x = b.x0, y = b.y0;
  m.box(x, y, w, h, P.trim, P.trimDark);
  for (let i = 0; i < w / 11; i++) m.box(x + i * 11, y + 6, 9.6, h - 6, tone(P.trim, 0.94 + r() * 0.2), P.trimDark);
  m.box(x - 7, y, w + 14, 7, P.girderLit, P.girder); m.box(x - 7, y + 7, w + 14, 3, tone(P.trimDark, 0.8));
  const n = Math.max(1, Math.round(w / 62)), step = w / n, door = r() * n | 0;
  for (let i = 0; i < n; i++) {
    const cx = x + step * (i + 0.5), wy = y + 22;
    if (i === door && h > 60) { m.box(cx - 13, b.y1 - 44, 26, 44, P.frame); m.box(cx - 10.5, b.y1 - 41.5, 21, 41.5, P.door, tone(P.door, 0.8)); m.disc(cx + 6, b.y1 - 20, 1.6, P.copper, 8); continue; }
    m.box(cx - 13, wy - 3, 26, 26, P.frame); m.box(cx - 10, wy, 20, 20, vary(P.pane, { sw: Math.max(1, reach + 40 + i * 60) })); m.line([[cx, wy], [cx, wy + 20]], 1.6, P.frame); m.line([[cx - 10, wy + 10], [cx + 10, wy + 10]], 1.6, P.frame);
  }
}
