// Everything in a level that stands still, drawn once: far hills, villages, walls, houses, trees and poles.
import { Mesh, shade, vary, tone, smooth } from './mesh.js';
import { T } from '../core/build.js';
import { cableRuns, dice, folds, range, rgb, ridge } from './shapes.js';
import { GORGE, gorgeBackdrop, gorgeBlock, gorgeGround } from './gorge.js';
import { ledge, PASS, passBackdrop, passBlock, passGround } from './pass.js';
import { grate, WORKS, worksBackdrop, worksGround } from './works.js';

// The Terraces: apricot evening over plum hills, going to ink. Warm walls, one red.
export const TERRACE = {
  sky: { d0: rgb('#FFCF86'), d1: rgb('#EE9B77'), d2: rgb('#4F7088'), n0: rgb('#3F4274'), n1: rgb('#222C5C'), n2: rgb('#0A1230') },
  storm: { d0: rgb('#C99A7C'), d1: rgb('#8A6A78'), d2: rgb('#2E3E58'), n0: rgb('#343A66'), n1: rgb('#1A2248'), n2: rgb('#080E26') },
  far: [shade('#DE9A88', '#333A6C'), shade('#B97883', '#293161'), shade('#8C5C73', '#1F2853')],
  hill: shade('#6A4A66', '#18214A'), hillLine: shade('#80586F', '#212C5A'), hillTree: shade('#4E3A59', '#111A3D'),
  near: shade('#4A3954', '#121A3E'), nearLine: shade('#5C4760', '#1B2650'), nearTree: shade('#352E47', '#0C1433'),
  grass: shade('#A7A650', '#3B6156'), grassLit: shade('#D5C267', '#53806A'), grassDark: shade('#6F7A41', '#25453F'),
  stone: shade('#A9785F', '#3C436C'), stoneB: shade('#96695A', '#343B63'), stoneC: shade('#BC8B69', '#475079'), mortar: shade('#6E4B4D', '#232A50'),
  earth: shade('#5B3E48', '#1D2347'), deep: shade('#2C2238', '#0B1230'),
  wall: shade('#F3D9B0', '#6A74A0'), wallShade: shade('#D8B08C', '#4B5482'), trim: shade('#B9523C', '#5A3350'), trimDark: shade('#8E3B31', '#432643'),
  door: shade('#2F6470', '#24405F'), pane: shade('#5A4A58', '#1A2146'), frame: shade('#FBEBCB', '#8088AE'),
  farWall: shade('#A97C78', '#2A3463'), farRoof: shade('#8A5463', '#232B58'),
  wood: shade('#6B4536', '#3A3553'), woodLit: shade('#8F6146', '#4E4766'), iron: shade('#3A3644', '#1B2142'),
  olive: shade('#77864F', '#2C5050'), oliveB: shade('#93A05C', '#3B645A'), cypress: shade('#3F5A46', '#17343E'), cypressB: shade('#54704D', '#21444A'),
  girder: shade('#8E3B31', '#432643'), girderLit: shade('#B9523C', '#5A3350'),
  bramble: shade('#5E2B45', '#3B1F4A'), thorn: shade('#E0607A', '#D8567E'),
  copper: shade('#D07B45', '#C27A52'), glassware: shade('#8FD6CF', '#86CFE0'),
};
export const WARM = [1, 0.72, 0.36];

function village(m, P, r, x, y, n, size, reach) {
  // small houses stepping up a slope, each with a window or two that comes on when the line is mended this far
  for (let i = 0; i < n; i++) {
    const w = size * (0.8 + r() * 0.6), h = size * (0.8 + r() * 0.8), hx = x + (i - n / 2) * size * 1.05 + r() * 4, hy = y(hx) + size * 0.35;
    m.box(hx, hy - h, w, h, i % 2 ? P.farWall : tone(P.farWall, 0.9), tone(P.farWall, 0.75));
    m.fill([[hx - 1.5, hy - h], [hx + w * 0.5, hy - h - size * 0.38], [hx + w + 1.5, hy - h]], P.farRoof);
    const s = size * 0.2;
    for (let j = 0; j < (w > size ? 2 : 1); j++) m.box(hx + w * (j ? 0.62 : 0.22), hy - h * 0.7, s, s * 1.3, vary(P.pane, { sw: Math.max(1, reach(hx) + r() * 300) }));
  }
}
function cypress(m, k, k2, x, y, h, sway = 0) {
  const w = h * 0.15, body = [[0, 4], [-w * 0.8, -h * 0.12], [-w, -h * 0.34], [-w * 0.62, -h * 0.68], [0, -h], [w * 0.62, -h * 0.68], [w, -h * 0.34], [w * 0.8, -h * 0.12]].map(([a, b]) => [x + a, y + b]);
  m.fillDown(smooth(body, 4), vary(k2, { sway }), vary(k, { sway: 0 }), y - h, y);
}
function olive(m, P, r, x, y, s) {
  m.line(smooth([[x, y + 3], [x + s * 0.08, y - s * 0.3], [x - s * 0.06, y - s * 0.55]], 4, true), [s * 0.16, s * 0.08], P.wood);
  m.line([[x + s * 0.03, y - s * 0.35], [x + s * 0.28, y - s * 0.66]], [s * 0.08, s * 0.05], P.wood);
  const puffs = [[-0.32, -0.66, 0.27], [0.34, -0.72, 0.26], [0, -0.9, 0.34], [-0.14, -0.62, 0.24], [0.16, -0.62, 0.22]];
  for (const [a, b, c] of puffs) m.disc(x + a * s, y + b * s, c * s, vary(P.olive, { sway: s * 0.012 }), 16, c * s * 0.82);
  for (const [a, b, c] of puffs) m.disc(x + (a - 0.05) * s, y + (b - 0.07) * s, c * s * 0.66, vary(P.oliveB, { sway: s * 0.014 }), 14, c * s * 0.48);
  for (let i = 0; i < 70; i++) { // slim leaves break the edge
    const [a, b, c] = puffs[i % 5], q = r() * 6.28, d = 0.45 + r() * 0.62, u = x + (a + Math.cos(q) * c * d) * s, v = y + (b + Math.sin(q) * c * d * 0.82) * s, z = r() * 6.28, l = s * 0.055, k = vary(tone(r() < 0.45 ? P.oliveB : P.olive, 0.82 + r() * 0.42), { sway: s * 0.016 });
    m.fill([[u - Math.cos(z) * l, v - Math.sin(z) * l], [u - Math.sin(z) * l * 0.3, v + Math.cos(z) * l * 0.3], [u + Math.cos(z) * l, v + Math.sin(z) * l], [u + Math.sin(z) * l * 0.3, v - Math.cos(z) * l * 0.3]], k);
  }
}

function tufts(m, P, r, x0, x1, y0, y1) {
  for (let x = x0 + 4; x < x1 - 4; x += 7 + r() * 17) {
    const y = y0 + (y1 - y0) * (x - x0) / (x1 - x0), n = 2 + (r() * 3 | 0);
    for (let i = 0; i < n; i++) { const h = 5 + r() * 9, a = (r() - 0.5) * 9, k = r() < 0.4 ? P.grassLit : P.grass; m.tri([x + i * 2.4 - 1.5, y + 2], [x + i * 2.4 + 1.5, y + 2], [x + i * 2.4 + a, y - h], k, k, vary(k, { sway: 1.8 })); }
    if (r() < 0.1) { const fx = x + 3, fy = y - 11 - r() * 4; m.line([[fx, y], [fx + 1, fy]], 1, P.grassDark); m.disc(fx + 1, fy, 2.1, vary(P.trim, { sway: 1.6 }), 8); }
  }
}

// A dry-stone face: rows of uneven stones that thin out as the wall goes down into the dark.
function stones(m, P, r, x0, x1, y0, y1, rows) {
  const Y = (x) => y0 + (y1 - y0) * (x - x0) / (x1 - x0);
  let depth = 9;
  for (let j = 0; j < rows; j++) {
    const h = 13 + r() * 5;
    for (let x = x0 + 2 - r() * 8; x < x1 - 4;) {
      const w = 15 + r() * 24, a = Math.max(x, x0 + 1.5), b = Math.min(x + w, x1 - 1.5);
      if (b - a > 6 && r() > j * 0.16 - 0.1) {
        const k = tone([P.stone, P.stoneB, P.stoneC][r() * 3 | 0], 1 - j * 0.11), ya = Y(a) + depth, yb = Y(b) + depth, c = 2.6, u = () => (r() - 0.5) * 2.2;
        const p = [[a + c, ya + u()], [b - c, yb + u()], [b, yb + c], [b + u() * 0.4, yb + h - c], [b - c, yb + h + u()], [a + c, ya + h + u()], [a, ya + h - c], [a + u() * 0.4, ya + c]];
        m.fillDown(p, tone(k, 1.07), tone(k, 0.88), ya, ya + h);
      }
      x += w + 2.4;
    }
    depth += h + 2.4;
  }
}

function pole(m, P, x, y, foot, o = {}) {
  // timber pole with a crossarm and two glass insulators; the wire leaves from (x, y)
  const w = 7;
  m.quad([x - w / 2, y - 8], [x + w / 2, y - 8], [x + w * 0.66, foot], [x - w * 0.66, foot], P.wood, tone(P.wood, 0.7));
  m.quad([x - w / 2, y - 8], [x - w / 2 + 2, y - 8], [x - w * 0.66 + 2.4, foot], [x - w * 0.66, foot], P.woodLit, tone(P.woodLit, 0.7));
  m.box(x - 20, y + 5, 40, 5, P.woodLit, P.wood);
  m.line([[x - 14, y + 10], [x - 1, y + 27]], 2, P.iron); m.line([[x + 14, y + 10], [x + 1, y + 27]], 2, P.iron);
  for (const dx of [-15, 15]) insulator(m, P.glassware, x + dx, y + 5, 0.62);
  insulator(m, P.glassware, x, y - 7, 0.8);
}
// a bell of cast glass, as on old telegraph poles
export function insulator(m, k, x, y, s) {
  const hi = tone(k, 1.25), lo = tone(k, 0.72);
  m.fill([[x - 7 * s, y], [x - 6.4 * s, y - 7 * s], [x - 3.8 * s, y - 9 * s], [x - 4.6 * s, y - 12 * s], [x - 3.4 * s, y - 16 * s], [x, y - 17.6 * s], [x + 3.4 * s, y - 16 * s], [x + 4.6 * s, y - 12 * s], [x + 3.8 * s, y - 9 * s], [x + 6.4 * s, y - 7 * s], [x + 7 * s, y]], k);
  m.box(x - 7 * s, y - 2.4 * s, 14 * s, 2.4 * s, lo);
  m.line([[x - 3.6 * s, y - 3.6 * s], [x - 3.4 * s, y - 7 * s]], 1.5 * s, hi, true); m.line([[x - 1.8 * s, y - 11.4 * s], [x - 1.6 * s, y - 14.6 * s]], 1.4 * s, hi, true);
}

function house(m, P, r, b, reach) {
  // a flat-roofed farmhouse: the roof is where you walk
  const w = b.x1 - b.x0, h = b.y1 - b.y0, x = b.x0, y = b.y0;
  m.box(x, y, w, h, P.wall, P.wallShade);
  for (let i = 0; i < w / 34; i++) { const px = x + 8 + r() * (w - 26), py = y + 22 + r() * (h - 34); m.blob([[px, py], [px + 9, py - 3], [px + 17, py + 1], [px + 13, py + 6], [px + 3, py + 6]], tone(P.wallShade, 1.04), 3); }
  m.box(x - 5, y, w + 10, 7, P.trim, P.trimDark); // the coping
  for (let i = 0; i < w / 12; i++) m.box(x + 3 + i * 12, y + 7, 6, 4, P.trimDark);
  const n = Math.max(1, Math.round(w / 70)), step = w / (n + 0.0001), doorAt = r() * n | 0;
  for (let i = 0; i < n; i++) {
    const cx = x + step * (i + 0.5);
    if (i === doorAt && h > 80) {
      m.fill(smooth([[cx - 11, b.y1], [cx - 11, b.y1 - 30], [cx - 7, b.y1 - 38], [cx, b.y1 - 41], [cx + 7, b.y1 - 38], [cx + 11, b.y1 - 30], [cx + 11, b.y1]], 1), P.door);
      m.line([[cx, b.y1], [cx, b.y1 - 40]], 1.2, tone(P.door, 0.7)); m.disc(cx + 4, b.y1 - 17, 1.6, P.copper, 8);
      m.box(cx - 16, b.y1 - 4, 32, 4, P.stoneC);
    }
    const wy = y + (h > 120 ? 40 : 24), ww = 17, wh = 22;
    if (i === doorAt && h <= 120 && h > 80) continue;
    m.box(cx - ww / 2 - 2.5, wy - 2.5, ww + 5, wh + 5, P.frame);
    m.box(cx - ww / 2, wy, ww, wh, vary(P.pane, { sw: Math.max(1, reach + 40 + i * 60) }));
    m.line([[cx, wy], [cx, wy + wh]], 1.6, P.frame); m.line([[cx - ww / 2, wy + wh / 2], [cx + ww / 2, wy + wh / 2]], 1.6, P.frame);
    for (const s of [-1, 1]) m.box(s < 0 ? cx - ww / 2 - 12 : cx + ww / 2 + 3, wy - 1, 9, wh + 2, P.door, tone(P.door, 0.85));
    m.box(cx - ww / 2 - 5, wy + wh + 2, ww + 10, 4, P.trim);
    for (let j = 0; j < 4; j++) m.disc(cx - 9 + j * 6, wy + wh + 0.5, 3.4, vary(j % 2 ? P.olive : P.grassLit, { sway: 0.3 }), 9);
  }
}
function crate(m, P, r, b) {
  const w = b.x1 - b.x0, h = b.y1 - b.y0;
  m.box(b.x0, b.y0, w, h, P.woodLit, P.wood);
  const n = Math.max(2, Math.round(h / 13));
  for (let i = 1; i < n; i++) m.line([[b.x0 + 2, b.y0 + h * i / n], [b.x1 - 2, b.y0 + h * i / n]], 1.4, tone(P.wood, 0.72));
  m.box(b.x0, b.y0, w, 4, tone(P.woodLit, 1.2)); m.box(b.x0, b.y0, 5, h, P.woodLit, P.wood); m.box(b.x1 - 5, b.y0, 5, h, P.woodLit, P.wood);
}

function terraceBackdrop({ far, mid, hills, near }, P, r, L) {
  const layer = (m, par, f) => f(m, -900, L.w * par + 900);
  layer(far, 0.05, (m, a, b) => {
    for (let i = 0; i < 9; i++) { // long flat evening clouds
      const cx = a + (b - a) * r(), cy = -250 - r() * 330, w = 90 + r() * 190, k = vary(shade('#FFD9A6', '#4A4E80'), { a: 105, lit: 0 });
      m.fill(smooth([[cx - w, cy], [cx - w * 0.4, cy - 7 - r() * 5], [cx + w * 0.2, cy - 10 - r() * 8], [cx + w, cy - 1], [cx + w * 0.3, cy + 5], [cx - w * 0.5, cy + 5]], 6), k);
    }
    const f = ridge(r, 150, 1.9); range(m, a, b, 10, f, P.far[0], tone(P.far[0], 1.06));
    folds(m, a, b, 10, f, P.far[0], 1.07, 34);
  });
  layer(mid, 0.13, (m, a, b) => { const f = ridge(r, 118, 1.6), g = ridge(r, 112, 2.1); range(m, a, b, 20, f, P.far[1], tone(P.far[1], 1.07)); folds(m, a, b, 20, f, P.far[1], 1.09, 26); range(m, a, b, 50, g, P.far[2], tone(P.far[2], 1.05)); folds(m, a, b, 50, g, P.far[2], 1.1, 24); });
  const stepHill = (f, step) => (x) => { const y = f(x) / step, n = Math.floor(y), q = Math.max(0, Math.min(1, (y - n - 0.36) / 0.28)); return (n + q * q * (3 - 2 * q)) * step; }; // farmed hills go up in soft steps
  layer(hills, 0.28, (m, a, b) => {
    const f = stepHill(ridge(r, 165, 1.9), 17), y = (x) => 85 + f(x);
    range(m, a, b, 85, f, P.hill, tone(P.hill, 0.86), 4);
    for (let j = 1; j < 7; j++) { let run = []; for (let x = a; x <= b; x += 5) { run.push([x, y(x + j * 9) * 0.7 + (85 - 80) * 0.3 + j * 17 + Math.sin(x * 0.02 + j) * 3]); if (run.length > 60 || r() < 0.012) { m.line(run, [2.2, 0.8], P.hillLine); run = []; x += 24 + r() * 50; } } }
    for (let x = a; x < b; x += 190 + r() * 260) village(m, P, r, x, y, 4 + (r() * 4 | 0), 17, (q) => q / 0.28);
    for (let x = a; x < b; x += 26 + r() * 90) cypress(m, P.hillTree, P.hillTree, x, y(x) + 3, 20 + r() * 20);
  });
  layer(near, 0.52, (m, a, b) => {
    const f = stepHill(ridge(r, 120, 2.4), 26), y = (x) => 140 + f(x);
    range(m, a, b, 140, f, P.near, tone(P.near, 0.8), 4);
    for (let j = 1; j < 5; j++) { let run = []; for (let x = a; x <= b; x += 5) { run.push([x, y(x + j * 11) * 0.75 + 20 + j * 26 + Math.sin(x * 0.015 + j) * 4]); if (run.length > 55 || r() < 0.014) { m.line(run, [2.8, 1], P.nearLine); run = []; x += 30 + r() * 60; } } }
    for (let x = a; x < b; x += 420 + r() * 420) village(m, vary(P, { farWall: tone(P.farWall, 0.74), farRoof: tone(P.farRoof, 0.74) }), r, x, y, 2 + (r() * 3 | 0), 27, (q) => q / 0.52);
    for (let x = a; x < b; x += 40 + r() * 130) { if (r() < 0.55) cypress(m, P.nearTree, P.nearTree, x, y(x) + 4, 38 + r() * 40, 0.8); else for (const [u, v, w] of [[-9, -13, 11], [9, -14, 11], [0, -20, 13]]) m.disc(x + u, y(x) + v, w, P.nearTree, 14); }
  });
}
function terraceGround({ land, back, front }, P, r, L, deepY, clear) {
  L.land.forEach((g, i) => {
    const w = g.x1 - g.x0, A = [g.x0, g.y0], B = [g.x1, g.y1], dn = (p, d) => [p[0], p[1] + d];
    land.quad(A, B, dn(B, 95), dn(A, 95), P.mortar, P.earth);
    land.quad(dn(A, 95), dn(B, 95), dn(B, 330), dn(A, 330), P.earth, P.deep);
    land.quad(dn(A, 330), dn(B, 330), [g.x1, deepY], [g.x0, deepY], P.deep);
    stones(land, P, r, g.x0, g.x1, g.y0, g.y1, 4);
    const prev = L.land[i - 1], next = L.land[i + 1];
    // open sides of a wall show their stones all the way down
    for (const [open, x, s] of [[!prev || prev.x1 < g.x0 || prev.y1 > g.y0 + 4, g.x0, 1], [!next || next.x0 > g.x1 || next.y0 > g.y1 + 4, g.x1, -1]]) if (open) {
      const y = s > 0 ? g.y0 : g.y1;
      for (let d = 66, j = 0; d < 420; j++) { const h = 14 + r() * 7, ww = 13 + r() * 14, k = tone([P.stone, P.stoneB, P.stoneC][r() * 3 | 0], Math.max(0.42, 0.92 - d / 620)); const a = x, b = x + s * ww; land.fill([[a, y + d + 2], [b - s * 2, y + d + 1], [b, y + d + h - 3], [b - s * 3, y + d + h], [a, y + d + h]], k); d += h + 2.4; }
    }
    // turf: a thick soft lip that hangs over the stones
    const lip = []; for (let x = g.x0 - 3; x <= g.x1 + 3; x += 8) lip.push([Math.min(x, g.x1 + 3), g.y0 + (g.y1 - g.y0) * (x - g.x0) / w]);
    lip.push([g.x1 + 3, g.y1]);
    for (let j = 1; j < lip.length; j++) { const u = 8 + 3 * Math.sin(j * 1.7 + i), v = 8 + 3 * Math.sin((j - 1) * 1.7 + i); land.quad(lip[j - 1], lip[j], [lip[j][0], lip[j][1] + u], [lip[j - 1][0], lip[j - 1][1] + v], P.grass, P.grassDark); }
    land.line(lip.map(([x, y]) => [x, y + 0.6]), 3, P.grassLit);
    tufts(front, P, r, g.x0, g.x1, g.y0, g.y1);
    // what grows and stands behind the path
    for (let x = g.x0 + 24 + r() * 60; x < g.x1 - 24; x += 60 + r() * 150) {
      if (!clear(x, 26)) continue;
      const y = g.y0 + (g.y1 - g.y0) * (x - g.x0) / w, q = r();
      if (q < 0.4) olive(back, P, r, x, y + 2, 62 + r() * 30);
      else if (q < 0.72) { cypress(back, P.cypress, P.cypressB, x, y + 3, 96 + r() * 60, 2.2); if (r() < 0.5) cypress(back, P.cypress, P.cypressB, x + 20, y + 3, 70 + r() * 30, 2); }
      else if (q < 0.86 && g.y0 === g.y1) { const n = 5 + (r() * 5 | 0); for (let j = 0; j < n; j++) { const sx = x + j * 13; if (sx > g.x1 - 14) break; back.fillDown([[sx, y], [sx + 1, y - 13 - r() * 3], [sx + 10, y - 14 - r() * 3], [sx + 12, y]], tone(P.stoneC, 0.86), tone(P.stoneB, 0.8), y - 16, y); } }
    }
  });
}

const WORLDS = {
  terraces: { P: TERRACE, backdrop: terraceBackdrop, ground: terraceGround, block: (m, P, r, b, at) => (b.look === 'cottage' ? house(m, P, r, b, at) : crate(m, P, r, b)) },
  gorge: { P: GORGE, backdrop: gorgeBackdrop, ground: gorgeGround, block: (m, P, r, b, at) => (b.look === 'hut' ? gorgeBlock(m, P, r, b, at) : crate(m, P, r, b)) },
  pass: { P: PASS, backdrop: passBackdrop, ground: passGround, block: (m, P, r, b, at) => (b.look === 'crate' ? crate(m, P, r, b) : passBlock(m, P, r, b, at)) },
  works: { P: WORKS, backdrop: worksBackdrop, ground: worksGround, block: (m, P, r, b) => (b.look === 'gate' ? null : crate(m, P, r, b)) },
};
export const palette = (L) => WORLDS[L.world || 'terraces'].P;

export function scenery(L) {
  const W = WORLDS[L.world || 'terraces'], P = W.P, r = dice(L.id), far = new Mesh(), mid = new Mesh(), hills = new Mesh(), near = new Mesh(), back = new Mesh(), land = new Mesh(16384), front = new Mesh();
  const lamps = []; // windows and posts that light the stones round them once they come on: { x, y, r, k, from }
  const first = -L.start.y; // how high the level begins, so the hills sit right behind it

  W.backdrop({ far, mid, hills, near }, P, r, L);

  // ---- the ground itself
  const deepY = Math.max(...L.land.map((g) => Math.max(g.y0, g.y1))) + 1500;
  const clear = (x, pad) => ![...L.blocks, ...L.brambles, ...L.sheets].some((b) => x > b.x0 - pad && x < b.x1 + pad) && !L.posts.some((p) => Math.abs(p.x - x) < pad + 14) && !(L.end && Math.abs(L.end.x - x) < pad + 70) && !(L.arena && x > L.arena.x0 - 40 && x < L.arena.x1 + 40) && !L.signs.some((s) => Math.abs(s.x - x) < 20);
  W.ground({ land, back, front }, P, r, L, deepY, clear);
  for (const b of L.blocks) { const at = (b.x0 + b.x1) / 2; W.block(land, P, r, b, at); if (b.look === 'cottage' || b.look === 'hut') lamps.push({ x: at, y: b.y0 + 60, r: 150, k: 0.4, from: at + 60 }); }
  for (const s of L.shelves) {
    if (s.look === 'grate') { grate(back, P, s); continue; }
    if (s.look === 'ledge') { ledge(land, P, s); continue; }
    land.box(s.x0, s.y, s.x1 - s.x0, 8, P.woodLit, P.wood); land.box(s.x0, s.y, s.x1 - s.x0, 2.4, tone(P.woodLit, 1.25));
    const foot = groundUnder(L, (s.x0 + s.x1) / 2, s.y);
    for (const x of [s.x0 + 8, s.x1 - 8]) if (foot < Infinity) back.quad([x - 2.6, s.y + 6], [x + 2.6, s.y + 6], [x + 3.4, foot + 4], [x - 3.4, foot + 4], P.wood, tone(P.wood, 0.75));
    if (foot < Infinity) { back.line([[s.x0 + 8, s.y + 30], [s.x1 - 8, s.y + 8]], 2.4, tone(P.wood, 0.85)); } else for (const [a, q] of [[s.x0 + 6, 1], [s.x1 - 6, -1]]) back.line([[a, s.y + 6], [a + q * 12, s.y + 26]], 3, P.wood);
  }
  for (const s of L.sheets) for (const x of [s.x0 - 7, s.x1 + 7]) { const foot = Math.min(groundUnder(L, x, s.y), s.y + 900); back.quad([x - 2.4, s.y - 13], [x + 2.4, s.y - 13], [x + 3, foot + 3], [x - 3, foot + 3], P.woodLit, P.wood); back.disc(x, s.y - 14, 3.6, P.copper, 10); }
  const seen = new Set();
  for (const w of L.wires) for (const [x, y] of [[w.x0, w.y0], [w.x1, w.y1]]) { const k = `${x},${y}`; if (seen.has(k)) continue; seen.add(k); pole(back, P, x, y, Math.min(groundUnder(L, x, y) + 4, y + 1300)); }
  for (const run of cableRuns(L)) for (const [x, y] of [run.a, run.b]) pole(back, P, x, y, Math.min(groundUnder(L, x, y) + 4, y + 1300));
  for (const q of L.ropes) {
    if (q.dx) { const a = Math.min(q.x, q.x + q.dx) - 50, b = Math.max(q.x, q.x + q.dx) + 50; if (!under(L, a, q.y)) for (const x of [a, b]) pole(back, P, x, q.y - 6, Math.min(groundUnder(L, x, q.y) + 4, q.y + 1300)); } else if (!under(L, q.x, q.y)) gallows(back, P, q, Math.min(groundUnder(L, q.x + 74, q.y) + 4, q.y + 1300));
  }
  for (const b of L.spans) bridge(back, lamps, P, b, L);
  for (const b of L.brambles) thicket(land, front, P, r, b);
  for (const p of L.posts) { junction(back, P, p); lamps.push({ x: p.x + 13, y: p.y - 92, r: 210, k: 0.8, from: p.x, halo: true }); }
  if (L.arena && L.arena.kind !== 'collector') for (const x of L.arena.posts) (L.arena.kind === 'owl' ? lantern : bollard)(back, P, x, L.arena.y);
  if (L.arena?.kind === 'owl') beam(back, P, L.arena);
  return { far, mid, hills, near, back, land, front, lamps, first };
}

export function groundUnder(L, x, y) {
  let best = Infinity;
  for (const g of L.land) if (x >= g.x0 && x < g.x1) { const t = g.y0 + (g.y1 - g.y0) * (x - g.x0) / (g.x1 - g.x0); if (t >= y - 2) best = Math.min(best, t); }
  for (const b of L.blocks) if (x >= b.x0 && x <= b.x1 && b.y0 >= y) best = Math.min(best, b.y0);
  return best;
}

function thicket(m, front, P, r, b) {
  for (let i = 0; i < (b.x1 - b.x0) / 7; i++) {
    const x = b.x0 + r() * (b.x1 - b.x0), s = 14 + r() * 20, d = r() < 0.5 ? -1 : 1, y = b.y + 3, k = tone(P.bramble, 0.85 + r() * 0.5);
    const c = smooth([[x - d * s * 0.5, y], [x - d * s * 0.2, y - s * 0.8], [x + d * s * 0.3, y - s * 0.72], [x + d * s * 0.62, y - s * 0.1]], 5, true);
    (i % 3 ? m : front).line(c, [3.4, 1.6], k);
    for (let j = 2; j < c.length - 1; j += 3) { const [u, v] = c[j]; (i % 3 ? m : front).tri([u - 1.4, v], [u + 1.4, v], [u + (r() - 0.5) * 7, v - 7], P.thorn); }
  }
}

// a junction post: a short pole, a box with a door, and a lamp that comes on when you reach it
function junction(m, P, p) {
  const { x, y } = p;
  m.quad([x - 3.4, y - 104], [x + 3.4, y - 104], [x + 4.4, y + 4], [x - 4.4, y + 4], P.iron, tone(P.iron, 0.8));
  m.line(smooth([[x, y - 100], [x + 5, y - 108], [x + 13, y - 104]], 4, true), 3, P.iron);
  m.fill([[x + 5, y - 97], [x + 9, y - 104], [x + 17, y - 104], [x + 21, y - 97]], P.trim);
  m.disc(x + 13, y - 95, 5.4, vary(P.frame, { sw: Math.max(1, p.x - 80), lit: 60 }), 14);
  m.box(x - 9, y - 58, 18, 26, P.door, tone(P.door, 0.8)); m.box(x - 9, y - 58, 18, 3, P.copper); m.disc(x + 4, y - 44, 1.8, P.copper, 8);
}

// the Auditor's three lamps, and the beam it sits on with a row of small ones to count by
function lantern(m, P, x, y) {
  m.quad([x - 4, y - 66], [x + 4, y - 66], [x + 6, y + 4], [x - 6, y + 4], P.iron, tone(P.iron, 0.8)); m.box(x - 12, y - 6, 24, 9, P.iron); m.box(x - 14, y - 70, 28, 5, P.copper);
  for (const u of [-12, 9]) m.box(x + u, y - 100, 3, 30, P.copper); m.fill([[x - 18, y - 99], [x - 8, y - 112], [x + 8, y - 112], [x + 18, y - 99]], P.trim); m.ring(x, y - 117, 5, 2.4, P.copper, 14);
}
function beam(m, P, A) {
  const x = (A.x0 + A.x1) / 2, y = A.y - 4.7 * T;
  for (const s of [-1, 1]) { m.quad([x + s * 118 - 6, y - 40], [x + s * 118 + 6, y - 40], [x + s * 126 + 7, A.y + 4], [x + s * 126 - 7, A.y + 4], P.wood, tone(P.wood, 0.72)); m.line([[x + s * 74, y + 8], [x + s * 119, y + 52]], 5, P.wood); }
  m.box(x - 136, y, 272, 11, P.woodLit, P.wood); m.box(x - 136, y, 272, 2.6, tone(P.woodLit, 1.24));
}

// the posts the Bailiff can be tricked into: old oak capped with copper
function bollard(m, P, x, y) {
  m.quad([x - 14, y - 66], [x + 14, y - 66], [x + 17, y + 6], [x - 17, y + 6], P.woodLit, P.wood);
  for (const d of [-7, 1, 8]) m.line([[x + d, y - 60], [x + d * 1.15, y + 2]], 1.6, tone(P.wood, 0.75));
  m.box(x - 17, y - 74, 34, 11, P.copper, tone(P.copper, 0.75)); m.box(x - 17, y - 74, 34, 2.6, tone(P.copper, 1.3));
  m.box(x - 16.5, y - 24, 33, 5, P.iron);
}

const under = (L, x, y) => L.spans.some((b) => x > b.x0 && x < b.x1 && y >= b.y - 40);
// a mast with an arm for one hanging line
function gallows(m, P, q, foot) {
  const x = q.x + 74, y = q.y - 4;
  m.quad([x - 5, y - 16], [x + 5, y - 16], [x + 7, foot], [x - 7, foot], P.wood, tone(P.wood, 0.7)); m.quad([x - 5, y - 16], [x - 2.6, y - 16], [x - 4, foot], [x - 7, foot], P.woodLit, tone(P.woodLit, 0.7));
  m.box(q.x - 12, y - 7, 98, 7, P.woodLit, P.wood); m.line([[x - 40, y], [x - 2, y + 40]], 4, P.wood); m.disc(q.x, y, 4.6, P.copper, 12);
}

// The iron bridge seen from below: two chords, a lattice between them, and lamps that come on with the line.
function bridge(m, lamps, P, b, L) {
  const deep = 74, n = Math.round((b.x1 - b.x0) / 92), w = (b.x1 - b.x0) / n, top = b.y - deep;
  for (let i = 0; i < n; i++) { const x = b.x0 + i * w; m.line([[x, top], [x + w, b.y]], 5, tone(P.girder, 0.72)); m.line([[x + w, top], [x, b.y]], 5, tone(P.girder, 0.86)); }
  for (let i = 0; i <= n; i++) { const x = b.x0 + i * w; m.box(x - 4, top, 8, deep, P.girder, tone(P.girder, 0.8)); for (const q of [top + 9, b.y - 5]) m.fill([[x - 13, q - 7], [x + 13, q - 7], [x + 13, q + 7], [x - 13, q + 7]], tone(P.girder, 0.92)); }
  for (const [q, h] of [[top - 6, 14], [b.y - 12, 16]]) { m.box(b.x0 - 10, q, b.x1 - b.x0 + 20, h, tone(P.girder, 1.08), tone(P.girder, 0.76)); m.box(b.x0 - 10, q, b.x1 - b.x0 + 20, 3, P.girderLit); }
  for (let x = b.x0 + 6; x < b.x1; x += 15) for (const q of [top + 2, b.y - 4]) m.disc(x, q, 1.6, tone(P.girder, 0.66), 6);
  for (let x = b.x0; x < b.x1; x += 46) m.box(x, top - 44, 3, 40, tone(P.girder, 0.8)); m.box(b.x0 - 10, top - 47, b.x1 - b.x0 + 20, 4, P.girder);
  for (let i = 1; i < n; i += 3) { const x = b.x0 + i * w; m.fill([[x - 9, b.y + 12], [x - 4, b.y + 3], [x + 4, b.y + 3], [x + 9, b.y + 12]], P.iron); m.disc(x, b.y + 13, 5, vary(P.frame, { sw: Math.max(1, x - 60), lit: 60 }), 12); lamps.push({ x, y: b.y + 14, r: 230, k: 0.55, from: x, halo: true }); }
  for (const x of [b.x0 + 4, b.x1 - 4]) { // the towers it stands on
    const foot = Math.min(groundUnder(L, x, b.y) + 30, b.y + 1400); for (const s of [-1, 1]) m.quad([x + s * 15 - 5, top], [x + s * 15 + 5, top], [x + s * 30 + 6, foot], [x + s * 30 - 6, foot], P.girder, tone(P.girder, 0.7));
    for (let y = b.y + 10, j = 0; y < foot - 60; y += 74, j++) { const a = 15 + 15 * (y - top) / (foot - top), c = 15 + 15 * (y + 74 - top) / (foot - top); m.line([[x - a, y], [x + c, y + 74]], 4, tone(P.girder, 0.75)); m.line([[x + a, y], [x - c, y + 74]], 4, tone(P.girder, 0.75)); m.box(x - a, y - 3, a * 2, 6, tone(P.girder, 0.9)); }
  }
}
