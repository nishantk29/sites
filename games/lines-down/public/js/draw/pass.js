// The Pass: rose light on snow, blue shadow, slate under it, log huts with a stove each.
import { shade, smooth, tone, vary } from './mesh.js';
import { rgb } from './shapes.js';
import { beds, pine } from './gorge.js';

export const PASS = {
  sky: { d0: rgb('#FFD3BE'), d1: rgb('#C79CC0'), d2: rgb('#5A62A2'), n0: rgb('#41568F'), n1: rgb('#212F66'), n2: rgb('#0B1338') },
  storm: { d0: rgb('#C9C4DA'), d1: rgb('#8F93BC'), d2: rgb('#4B588E'), n0: rgb('#4A5A8C'), n1: rgb('#2A3768'), n2: rgb('#111A42') },
  lit: [shade('#FBE3DA', '#5A72A8'), shade('#F6D6D4', '#4A619A'), shade('#E9C6D0', '#3B5089')],
  dim: [shade('#C3AFCF', '#40568E'), shade('#A595C2', '#33477E'), shade('#8579AF', '#28396D')],
  bare: shade('#6C6494', '#25346A'), haze: shade('#EBCBD0', '#4B6299'),
  snow: shade('#FFF6EE', '#A9BBE0', { lit: 120 }), snowDim: shade('#D5C6DE', '#6379B0', { lit: 130 }),
  ice: shade('#BFE6EE', '#6FA6D6'), iceDeep: shade('#6FA9C9', '#2F5C9C'), iceLit: shade('#FFFFFF', '#D3EBFF'),
  wall: shade('#8E5C40', '#4A4468'), wallShade: shade('#6E4433', '#352F54'), trim: shade('#D86A3C', '#8E4856'), trimDark: shade('#A84C31', '#653650'),
  grass: shade('#FFF6EE', '#A9BBE0'), grassLit: shade('#FFFFFF', '#CBD9F2'), grassDark: shade('#CDBBD6', '#5C71A8'),
  stone: shade('#6F6A92', '#33427A'), stoneB: shade('#625D86', '#2B396E'), stoneC: shade('#7F7AA0', '#3C4C86'), mortar: shade('#47436B', '#1B2755'),
  earth: shade('#47436B', '#1B2755'), deep: shade('#2B2A50', '#0C1539'),
  door: shade('#2E7A7C', '#28527A'), pane: shade('#4B4562', '#1C2752'), frame: shade('#FFEBD0', '#93A2CC'),
  wood: shade('#6B4538', '#36335A'), woodLit: shade('#99684A', '#514C78'), iron: shade('#38354E', '#1A2450'),
  girder: shade('#A6452F', '#6E3440'), girderLit: shade('#D66B47', '#914850'),
  fir: shade('#3E5A70', '#1B2F62'), firLit: shade('#547489', '#27407A'), firFar: shade('#8C88B4', '#2D4079'), firNear: shade('#5D5C8C', '#1D2C60'),
  olive: shade('#5C6F86', '#2B4072'), oliveB: shade('#7489A0', '#3A5288'),
  bramble: shade('#5B2F4A', '#3A2450'), thorn: shade('#E8738A', '#D85E84'),
  copper: shade('#D07B45', '#C27A52'), glassware: shade('#C9ECF0', '#A3D6F2'),
};

// One mountain: a lit side and a shaded side, meeting along a crooked ridge, with bare rock showing where it is steep.
function peak(m, r, P, i, x, base, h, w, foot) {
  const top = [x, base - h], line = [top, [x + w * (0.05 + r() * 0.05), base - h * 0.7], [x - w * (0.02 + r() * 0.07), base - h * 0.42], [x + w * (0.1 + r() * 0.08), base - h * 0.16], [x + w * 0.04, foot]];
  m.fill([...line, [x - w * 1.25, foot], [x - w, base], [x - w * 0.5, base - h * (0.44 + r() * 0.08)]], P.lit[i]);
  m.fill([...line, [x + w * 1.25, foot], [x + w, base], [x + w * 0.56, base - h * (0.4 + r() * 0.12)]], P.dim[i]);
  for (let j = 0; j < 5; j++) { const u = 0.2 + j * 0.14 + r() * 0.05, y = base - h * (1 - u), a = x + w * u * (0.34 + r() * 0.3), l = 0.07 + r() * 0.09; m.fill([[a, y], [a + w * l * 0.62, y + h * l], [a + w * l * 0.5, y + h * l * 1.25], [a - w * 0.012, y + h * l * 0.3]], tone(P.dim[i], 0.88)); }
}
function fir(m, r, k, k2, snow, x, y, h, sway) { // a pine with snow lying on each bough
  pine(m, k, k2, x, y, h, sway, r);
  for (let i = 0; i < 5; i++) { const a = i / 5, y0 = y - h * (0.12 + a * 0.66), w = h * (0.21 - a * 0.145) * 0.94, t = y0 - h * (0.25 - a * 0.03), c = vary(snow, { sway: sway * a }); m.fill([[x - w, y0 + h * 0.03], [x - w * 0.42, y0 - h * 0.1], [x, t], [x + w * 0.3, y0 - h * 0.12], [x + w * 0.1, y0 - h * 0.06], [x - w * 0.2, y0 - h * 0.075], [x - w * 0.5, y0 - h * 0.005]], c); }
}

export function passBackdrop({ far, mid, hills, near }, P, r, L) {
  const layer = (m, par, f) => f(m, -900, L.w * par + 900);
  const fall = (m, a, b, y, k) => m.box(a, y, b - a, 1700, k);
  layer(far, 0.05, (m, a, b) => {
    for (let i = 0; i < 8; i++) { const cx = a + (b - a) * r(), cy = -300 - r() * 260, w = 110 + r() * 200; m.fill(smooth([[cx - w, cy], [cx - w * 0.3, cy - 8 - r() * 6], [cx + w * 0.3, cy - 9], [cx + w, cy], [cx + w * 0.2, cy + 5], [cx - w * 0.5, cy + 4]], 6), vary(shade('#FFE3C8', '#54699F'), { a: 110, lit: 0 })); }
    for (let x = a; x < b; x += 130 + r() * 110) peak(m, r, P, 0, x, 60, 190 + r() * 180, 150 + r() * 80, 80); fall(m, a, b, 78, P.haze);
  });
  layer(mid, 0.13, (m, a, b) => { for (let x = a; x < b; x += 190 + r() * 150) peak(m, r, P, 1, x, 90, 150 + r() * 190, 190 + r() * 90, 130); fall(m, a, b, 128, tone(P.lit[1], 0.96)); });
  layer(hills, 0.28, (m, a, b) => {
    for (let x = a; x < b; x += 260 + r() * 220) { const w = 260 + r() * 160, y = 130, h = 110 + r() * 110; peak(m, r, P, 2, x, y, h, w, 190); }
    fall(m, a, b, 188, tone(P.lit[2], 0.94));
    for (let x = a; x < b; x += 18 + r() * 70) fir(m, r, P.firFar, tone(P.firFar, 1.1), P.lit[2], x, 196 + r() * 60, 34 + r() * 26, 0);
  });
  layer(near, 0.52, (m, a, b) => { // long soft drifts with firs standing in them
    const f = (x) => 236 + Math.sin(x * 0.0061) * 44 + Math.sin(x * 0.0137 + 2) * 18, trees = [];
    for (let x = a; x < b; x += 40 + r() * 150) trees.push([x, 84 + r() * 70]);
    for (const [x, h] of trees) fir(m, r, P.firNear, tone(P.firNear, 1.14), tone(P.lit[2], 1.02), x, f(x) + 8, h, 1);
    for (let x = a; x < b; x += 12) { m.quad([x, f(x)], [x + 12, f(x + 12)], [x + 12, f(x + 12) + 120], [x, f(x) + 120], tone(P.dim[1], 1.12), P.dim[2]); }
    fall(m, a, b, 330, P.dim[2]); // under the drifts' own shading
    for (let x = a; x < b; x += 12) m.quad([x, f(x) + 119], [x + 12, f(x + 12) + 119], [x + 12, 420], [x, 420], P.dim[2]);
  });
}

function cap(m, P, x0, x1, Y, i, thick = 15) { // snow lies on everything flat, round at the ends and heavy along its foot
  const n = Math.max(3, Math.ceil((x1 - x0) / 11)); let last = null;
  for (let j = 0; j <= n; j++) {
    const u = j / n, x = x0 + (x1 - x0) * u, edge = Math.min(1, Math.min(j, n - j) / 1.6), d = (thick + 5 * Math.sin(j * 0.8 + i) + 2.4 * Math.sin(j * 1.9)) * (0.35 + 0.65 * edge), q = [x, Y(x), d];
    if (last) { m.quad([last[0], last[1]], [x, q[1]], [x, q[1] + d], [last[0], last[1] + last[2]], P.snow, P.snowDim); } last = q;
  }
  m.line([[x0, Y(x0) + 0.8], [x1, Y(x1) + 0.8]], 2.6, P.grassLit);
}

export function passGround({ land, back, front }, P, r, L, deepY, clear) {
  L.land.forEach((g, i) => {
    const w = g.x1 - g.x0, Y = (x) => g.y0 + (g.y1 - g.y0) * Math.max(0, Math.min(1, (x - g.x0) / w)), prev = L.land[i - 1], next = L.land[i + 1], ice = g.look === 'ice';
    land.quad([g.x0, g.y0], [g.x1, g.y1], [g.x1, g.y1 + 330], [g.x0, g.y0 + 330], P.mortar, P.deep); land.quad([g.x0, g.y0 + 330], [g.x1, g.y1 + 330], [g.x1, deepY], [g.x0, deepY], P.deep);
    beds(land, P, r, g.x0, g.x1, Y, ice ? 30 : 8, 300);
    if (ice) {
      land.quad([g.x0, g.y0], [g.x1, g.y1], [g.x1, g.y1 + 32], [g.x0, g.y0 + 32], P.ice, P.iceDeep);
      for (let x = g.x0 + 10; x < g.x1 - 40; x += 34 + r() * 70) { const l = 12 + r() * 26, y = Y(x); land.quad([x + 10, y + 4], [x + 10 + l, Y(x + 10 + l) + 4], [x + l - 6, Y(x + l) + 25], [x - 6, y + 25], vary(P.iceLit, { a: 46 + r() * 50 })); }
      for (let x = g.x0 + 30; x < g.x1 - 30; x += 90 + r() * 130) land.line([[x, Y(x) + 2], [x + 9, Y(x) + 13], [x + 4, Y(x) + 20], [x + 16, Y(x) + 30]], [1.6, 0.6], vary(P.iceLit, { a: 170 }));
      land.line([[g.x0, g.y0 + 1], [g.x1, g.y1 + 1]], 3, P.iceLit);
    } else {
      const lone = (n, x, y) => !n || Math.abs((n.x1 === x ? n.y1 : n.x0 === x ? n.y0 : 1e9) - y) > 4;
      cap(land, P, g.x0 - (lone(prev, g.x0, g.y0) ? 5 : 0), g.x1 + (lone(next, g.x1, g.y1) ? 5 : 0), Y, i, 17);
      for (let x = g.x0 + 12; x < g.x1 - 30; x += 60 + r() * 120) { const l = 20 + r() * 34; land.line(smooth([[x, Y(x) + 6], [x + l / 2, Y(x + l / 2) + 8.4], [x + l, Y(x + l) + 6]], 3, true), [0.5, 2], P.snowDim); }
      for (let x = g.x0 + 10; x < g.x1 - 10; x += 30 + r() * 90) if (r() < 0.5) for (let j = 0; j < 3; j++) front.line([[x + j * 3, Y(x) + 1], [x + j * 3 + (r() - 0.5) * 8, Y(x) - 9 - r() * 9]], [1.5, 0.6], vary(P.woodLit, { sway: 1.2 }));
    }
    for (const [open, x, y, s] of [[!prev || prev.x1 < g.x0 || prev.y1 > g.y0 + 4, g.x0, g.y0, -1], [!next || next.x0 > g.x1 || next.y0 > g.y1 + 4, g.x1, g.y1, 1]]) if (open) for (let d = 44; d < 380; d += 60 + r() * 70) { const o = 9 + r() * 12; land.fill([[x - s * 10, y + d], [x + s * o, y + d + 3], [x + s * (o - 5), y + d + 14], [x - s * 8, y + d + 22]], tone(P.stoneC, Math.max(0.4, 1 - d / 520))); land.fill([[x - s * 10, y + d + 1], [x + s * o, y + d + 4], [x + s * (o - 2), y + d - 2], [x - s * 6, y + d - 5]], P.snow); for (let j = 0; j < 3; j++) land.tri([x + s * (2 + j * 4), y + d + 10], [x + s * (5 + j * 4), y + d + 10], [x + s * (3.5 + j * 4), y + d + 20 + r() * 14], P.ice, P.ice, P.iceLit); }
    if (ice) return;
    for (let x = g.x0 + 24 + r() * 50; x < g.x1 - 24; x += 60 + r() * 140) {
      if (!clear(x, 26) || L.stoves.some((q) => Math.abs(q.x - x) < 90) || L.drifts.some((q) => x > q.x0 - 20 && x < q.x1 + 20)) continue;
      const y = Y(x);
      if (r() < 0.7) { fir(back, r, P.fir, P.firLit, P.snow, x, y + 3, 110 + r() * 80, 1.6); if (r() < 0.5) fir(back, r, tone(P.fir, 0.92), P.firLit, P.snow, x + 34, y + 3, 64 + r() * 40, 1.4); }
      else { const s = 16 + r() * 15; back.fillDown([[x - s, y + 4], [x - s * 0.9, y - s * 0.5], [x - s * 0.3, y - s * 0.95], [x + s * 0.5, y - s * 0.8], [x + s * 1.1, y - s * 0.2], [x + s * 1.2, y + 4]], P.stoneC, P.stoneB, y - s, y); back.fill(smooth([[x - s * 0.95, y - s * 0.45], [x - s * 0.3, y - s * 1.12], [x + s * 0.55, y - s * 0.95], [x + s * 1.02, y - s * 0.3], [x + s * 0.4, y - s * 0.6], [x - s * 0.3, y - s * 0.66]], 3), P.snow); }
    }
  });
  for (const q of L.stoves) shelter(back, P, q);
}

// a lean-to with a stove in it
function shelter(m, P, q) {
  const { x, y } = q;
  m.box(x - 46, y - 84, 92, 86, P.wallShade, tone(P.wallShade, 0.86)); for (let j = 0; j < 7; j++) m.box(x - 46, y - 84 + j * 12.2, 92, 1.8, tone(P.wallShade, 0.72));
  for (const s of [-1, 1]) m.box(x + s * 48 - 5, y - 96, 10, 100, P.woodLit, P.wood);
  m.fill([[x - 66, y - 92], [x + 62, y - 112], [x + 66, y - 103], [x - 62, y - 82]], P.trim); m.fill(smooth([[x - 68, y - 92], [x - 30, y - 106], [x + 30, y - 116], [x + 64, y - 120], [x + 67, y - 110], [x, y - 101]], 3), P.snow);
  m.box(x + 12, y - 134, 8, 90, P.iron); m.fill([[x + 7, y - 134], [x + 16, y - 142], [x + 25, y - 134]], P.iron);
  m.box(x - 4, y - 44, 38, 36, P.iron, tone(P.iron, 0.8)); m.box(x - 7, y - 47, 44, 5, tone(P.iron, 1.3)); for (const u of [0, 28]) m.box(x + u - 1, y - 9, 5, 11, P.iron);
}

export function passBlock(m, P, r, b, reach) {
  const w = b.x1 - b.x0, h = b.y1 - b.y0, x = b.x0, y = b.y0;
  if (b.look === 'fence') { // a snow fence: slats on two rails, the snow piled against it
    for (let u = 1; u < w - 4; u += 8) m.box(x + u, y + 5 + (u % 3), 5.6, h - 4, P.woodLit, P.wood); for (const v of [14, h - 14]) m.box(x - 5, y + v, w + 10, 5, P.wood); m.fill(smooth([[x - 6, y + 9], [x - 2, y], [x + w + 2, y], [x + w + 6, y + 9], [x + w / 2, y + 7]], 3), P.snow); return;
  }
  for (let v = 8; v < h; v += 13) { m.box(x, y + v, w, Math.min(13, h - v), tone(P.wall, 1.08), P.wallShade); for (const u of [x - 4, x + w + 4]) m.disc(u, y + v + 6.5, 6, P.woodLit, 12); }
  const n = Math.max(1, Math.round(w / 60)), step = w / n, door = r() * n | 0;
  for (let i = 0; i < n; i++) { const cx = x + step * (i + 0.5), wy = y + 26; if (i === door) { m.box(cx - 14, b.y1 - 52, 28, 52, P.frame); m.box(cx - 11, b.y1 - 49, 22, 49, P.door, tone(P.door, 0.8)); m.disc(cx + 6, b.y1 - 24, 1.7, P.copper, 8); continue; } m.box(cx - 14, wy - 3, 28, 28, P.frame); m.box(cx - 11, wy, 22, 22, vary(P.pane, { sw: Math.max(1, reach + 40 + i * 60) })); m.line([[cx, wy], [cx, wy + 22]], 1.8, P.frame); m.line([[cx - 11, wy + 11], [cx + 11, wy + 11]], 1.8, P.frame); }
  m.box(x - 10, y + 6, w + 20, 7, P.trim, P.trimDark); cap(m, P, x - 12, x + w + 12, () => y, 2, 12);
}
export function ledge(m, P, s) { // a rock shelf with icicles under it
  const w = s.x1 - s.x0; m.fillDown([[s.x0, s.y + 6], [s.x1, s.y + 6], [s.x1 - 6, s.y + 20], [s.x1 - w * 0.3, s.y + 27], [s.x0 + w * 0.3, s.y + 24], [s.x0 + 8, s.y + 19]], P.stoneC, P.stoneB, s.y, s.y + 26);
  for (let x = s.x0 + 14; x < s.x1 - 12; x += 21) m.tri([x - 2.6, s.y + 21], [x + 2.6, s.y + 21], [x, s.y + 31 + (x * 7 % 9)], P.ice, P.ice, P.iceLit); cap(m, P, s.x0 - 4, s.x1 + 4, () => s.y, 1, 10);
}
