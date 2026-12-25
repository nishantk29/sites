// The Old Works: inside. Buff walls over a bottle green dado, tall windows with the last of the sky in them, dark green
// machines banded with brass, black iron floors.
import { shade, smooth, tone, vary } from './mesh.js';
import { dice, range, rgb, ridge } from './shapes.js';
import { beds } from './gorge.js';

export const WORKS = {
  sky: { d0: rgb('#FFD894'), d1: rgb('#F39A72'), d2: rgb('#B4607A'), n0: rgb('#4C4A86'), n1: rgb('#2A2F69'), n2: rgb('#121A45') },
  storm: { d0: rgb('#D9B48E'), d1: rgb('#A3727E'), d2: rgb('#5E4A70'), n0: rgb('#3E3F78'), n1: rgb('#232959'), n2: rgb('#0E153A') },
  hillFar: shade('#C77F7C', '#2B3266'), hillNear: shade('#8E5A6C', '#1C2350'),
  wall: shade('#DDBD90', '#363862'), wallLow: shade('#C9A47C', '#2C2F58'), rib: shade('#EBCFA3', '#42446F'), ribDim: shade('#B8926F', '#262A51'),
  dado: shade('#3B6A5C', '#17304A'), dadoLow: shade('#27493F', '#0F2138'), sash: shade('#5B4A46', '#1A1F45'), beamwork: shade('#4B4A4C', '#181D41'),
  engine: shade('#3F7363', '#1B3A52'), engineLit: shade('#5E9480', '#2B5268'), engineDim: shade('#2A5147', '#122A40'), brass: shade('#D9A24A', '#96744F'), brassDim: shade('#A87436', '#6C5247'),
  grass: shade('#5D5A60', '#2C3360'), grassLit: shade('#8F8A8A', '#4B548A'), grassDark: shade('#3D3B45', '#1B2149'),
  stone: shade('#8A5A4C', '#2F2D58'), stoneB: shade('#7B4F46', '#29284F'), stoneC: shade('#9A6753', '#383460'), mortar: shade('#55383A', '#1A1B3E'),
  earth: shade('#55383A', '#1A1B3E'), deep: shade('#2A1F2C', '#0C1030'),
  door: shade('#2F6470', '#28486A'), trim: shade('#B9523C', '#6A3A50'), trimDark: shade('#8E3B31', '#4A2A43'), pane: shade('#5A4A58', '#1A2146'), frame: shade('#FBEBCB', '#8088AE'),
  wood: shade('#4E4A50', '#22284F'), woodLit: shade('#7A7478', '#3C4474'), iron: shade('#3A3644', '#1B2142'),
  girder: shade('#3F7363', '#1B3A52'), girderLit: shade('#5E9480', '#2B5268'), olive: shade('#77864F', '#2C5050'), oliveB: shade('#93A05C', '#3B645A'),
  bramble: shade('#5B4A3C', '#33294A'), thorn: shade('#E8A552', '#DE9560'), copper: shade('#D07B45', '#C27A52'), glassware: shade('#8FD6CF', '#86CFE0'),
};

const BAY = 236, SILL = 40, SPRING = -170; // one window to a bay; where its sill is and where its arch begins

export function worksBackdrop({ far, mid, hills, near }, P, r, L) {
  const layer = (m, par, f) => f(m, -900, L.w * par + 900);
  layer(far, 0.05, (m, a, b) => range(m, a, b, 20, ridge(r, 120, 1.9), P.hillFar, tone(P.hillFar, 1.06)));
  layer(mid, 0.13, (m, a, b) => { const f = ridge(r, 80, 1.7); range(m, a, b, 50, f, P.hillNear, tone(P.hillNear, 0.9)); for (let x = a; x < b; x += 210) { const y = 50 + f(x); for (const s of [-1, 1]) m.line([[x + s * 9, y + 4], [x + s * 2, y - 62]], 1.6, P.sash); for (const q of [-58, -47]) m.line([[x - 13, y + q], [x + 13, y + q]], 1.4, P.sash); } }); // the line, going down the valley
  layer(hills, 0.28, (m, a0, b) => { // the wall, built round its windows
    const a = Math.floor(a0 / BAY) * BAY, top = -1500, half = 62;
    for (let x = a, i = 0; x < b; x += BAY, i++) {
      const c = x + BAY / 2, n = 14, arch = (u) => SPRING - Math.sqrt(Math.max(0, 1 - u * u)) * half;
      m.box(x, top, c - half - x, SILL - top, P.wall, P.wallLow); m.box(c + half, top, x + BAY - c - half, SILL - top, P.wall, P.wallLow);
      for (let j = 0; j < n; j++) { const u = -1 + 2 * j / n, v = -1 + 2 * (j + 1) / n; m.quad([c + u * half, top], [c + v * half, top], [c + v * half, arch(v)], [c + u * half, arch(u)], P.wall, tone(P.wall, 0.97)); }
      m.box(x, SILL, BAY, 62, P.wallLow, tone(P.wallLow, 0.94)); m.box(x, 102, BAY, 1600, P.dado, P.dadoLow); m.box(x, 98, BAY, 7, P.brassDim);
      const hood = []; for (let j = 0; j <= 18; j++) { const q = Math.PI * (1 + j / 18); hood.push([c + Math.cos(q) * (half + 5), SPRING + Math.sin(q) * (half + 5)]); } m.line([[c - half - 5, SILL], ...hood, [c + half + 5, SILL]], 9, P.rib);
      m.box(c - half - 14, SILL, half * 2 + 28, 9, P.rib, P.ribDim);
      for (const u of [-0.5, 0, 0.5]) m.line([[c + u * half, SILL], [c + u * half, arch(u)]], u ? 2 : 3.4, P.sash); for (let y = SILL - 42; y > SPRING - 20; y -= 42) m.line([[c - half, y], [c + half, y]], 2, P.sash); m.line([[c - half, SPRING], [c + half, SPRING]], 3.4, P.sash);
      m.box(x - 13, top, 26, 1700, P.rib, P.ribDim); m.box(x + 9, top, 4, 1700, P.ribDim); m.box(x - 19, -262, 38, 12, P.rib, P.ribDim); // a pilaster between bays
      if (i % 3 === 1) { m.box(c - 1, -640, 2, 330, P.beamwork); m.fill([[c - 20, -300], [c - 7, -313], [c + 7, -313], [c + 20, -300]], P.dado); m.disc(c, -299, 7, vary(P.frame, { sw: Math.max(1, c / 0.28), lit: 60 }), 14); }
    }
    m.box(a, -250, b - a, 9, P.beamwork); // the crane rail
    for (let x = a + 420; x < b; x += 1300 + r() * 500) { // a travelling crane
      m.box(x - 90, -286, 180, 24, P.brass, P.brassDim); for (const s of [-70, 70]) m.disc(x + s, -256, 9, P.beamwork, 16); m.box(x - 24, -304, 48, 20, P.beamwork); for (const s of [-5, 5]) m.line([[x + s, -262], [x + s, -150]], 1.8, P.beamwork); m.box(x - 11, -152, 22, 16, P.brassDim); m.ring(x, -126, 9, 4, P.beamwork, 14, -1.2, 3.4);
    }
  });
  layer(near, 0.52, (m, a, b) => { // the engines, asleep in a row
    for (let x = a + r() * 200; x < b; x += 470 + r() * 330) (r() < 0.62 ? engine : boiler)(m, P, x, 232, 96 + r() * 34, r);
    m.box(a, 230, b - a, 1700, P.dadoLow, P.deep); m.box(a, 226, b - a, 8, P.brassDim);
    for (let x = a; x < b; x += 54) m.line([[x, 226], [x, 190]], 2.4, P.beamwork); m.line([[a, 190], [b, 190]], 3, P.brassDim); m.line([[a, 208], [b, 208]], 1.8, P.beamwork);
  });
}
function engine(m, P, x, y, R, r) { // a generator: a half drum in a green case, a shaft, and its exciter
  m.box(x - R * 1.35, y - R * 0.3, R * 2.7, R * 0.32, P.engineDim);
  const drum = []; for (let i = 0; i <= 24; i++) { const a = Math.PI * (1 + i / 24); drum.push([x + Math.cos(a) * R, y - R * 0.3 + Math.sin(a) * R]); }
  m.fillDown(drum, P.engineLit, P.engineDim, y - R * 1.3, y - R * 0.3);
  for (const [q, w, k] of [[0.94, 6, P.brass], [0.66, 4, P.engineDim], [0.4, 9, P.brassDim]]) m.ring(x, y - R * 0.3, R * q, w, k, 26, Math.PI, Math.PI * 2);
  for (let i = 1; i < 12; i++) { const a = Math.PI * (1 + i / 12); m.disc(x + Math.cos(a) * R * 0.8, y - R * 0.3 + Math.sin(a) * R * 0.8, 3, P.brassDim, 8); }
  m.box(x + R, y - R * 0.52, R * 0.9, R * 0.16, P.brassDim); m.box(x + R * 1.7, y - R * 0.86, R * 0.66, R * 0.86, P.engine, P.engineDim); m.box(x + R * 1.7, y - R * 0.86, R * 0.66, 5, P.brass);
  m.disc(x + R * 2.03, y - R * 0.52, R * 0.17, P.frame, 18); m.ring(x + R * 2.03, y - R * 0.52, R * 0.17, 3, P.brass, 18); m.line([[x + R * 2.03, y - R * 0.52], [x + R * 2.1, y - R * 0.62]], 2, P.trim);
  if (r() < 0.8) { const u = x - R * 1.15; m.line(smooth([[u, y - 6], [u, y - R * 1.5], [u - 10, y - R * 1.75], [u - 36, y - R * 1.8]], 5, true), 13, P.brassDim); m.line([[u - 30, y - R * 1.8], [u - 34, y - 760]], 13, P.brassDim); for (const q of [0.5, 1.1]) m.box(u - 10, y - R * q, 20, 6, P.brass); }
}
function boiler(m, P, x, y, R, r) { // tall tanks with domed heads and a pipe between them
  for (const [d, h, w] of [[0, 1.9, 0.42], [R, 1.5, 0.36]]) {
    const c = x + d, q = R * w, t = y - R * h; m.fillDown(smooth([[c - q, y], [c - q, t + q * 0.6], [c - q * 0.6, t + q * 0.12], [c, t], [c + q * 0.6, t + q * 0.12], [c + q, t + q * 0.6], [c + q, y]], 3), P.engineLit, P.engineDim, t, y);
    for (let v = t + q; v < y - 10; v += R * 0.42) { m.box(c - q - 2, v, q * 2 + 4, 6, P.brassDim); for (let u = -q + 5; u < q; u += 9) m.disc(c + u, v + 3, 1.2, P.beamwork, 6); }
    m.disc(c, t + q * 1.7, q * 0.32, P.frame, 16); m.ring(c, t + q * 1.7, q * 0.32, 3, P.brass, 16);
  }
  m.line(smooth([[x, y - R * 1.86], [x + 6, y - R * 2.2], [x + R * 0.5, y - R * 2.28], [x + R * 0.94, y - R * 2.1], [x + R, y - R * 1.46]], 5, true), 10, P.brass);
}

export function worksGround({ land, back }, P, r, L, deepY, clear) {
  L.land.forEach((g, i) => {
    const w = g.x1 - g.x0, Y = (x) => g.y0 + (g.y1 - g.y0) * (x - g.x0) / w, flat = g.y0 === g.y1, belt = g.look === 'belt' || g.look === 'back';
    land.quad([g.x0, g.y0], [g.x1, g.y1], [g.x1, g.y1 + 330], [g.x0, g.y0 + 330], P.mortar, P.deep); land.quad([g.x0, g.y0 + 330], [g.x1, g.y1 + 330], [g.x1, deepY], [g.x0, deepY], P.deep);
    beds(land, P, r, g.x0, g.x1, Y, 30, 300);
    // an iron girder carries the floor
    land.quad([g.x0 - 2, g.y0], [g.x1 + 2, g.y1], [g.x1 + 2, g.y1 + 28], [g.x0 - 2, g.y0 + 28], P.grass, P.grassDark);
    if (!belt) { land.line([[g.x0 - 3, g.y0 + 2], [g.x1 + 3, g.y1 + 2]], 5, P.grassLit); land.line([[g.x0 - 3, g.y0 + 27], [g.x1 + 3, g.y1 + 27]], 4, P.grass); for (let x = g.x0 + 8; x < g.x1 - 4; x += 16) land.disc(x, Y(x) + 14, 1.7, P.grassLit, 7); }
    if (belt) return;
    if (flat && !(L.arena && g.x1 > L.arena.x0 && g.x0 < L.arena.x1)) { // a rail along the back
      const a = g.x0 + 8, b = g.x1 - 8, n = Math.max(1, Math.round((b - a) / 62)); for (let j = 0; j <= n; j++) { const x = a + (b - a) * j / n; back.line([[x, g.y0], [x, g.y0 - 34]], 2.6, P.iron); back.disc(x, g.y0 - 35, 3, P.brass, 10); } back.line([[a, g.y0 - 33], [b, g.y0 - 33]], 2.4, P.brassDim); back.line([[a, g.y0 - 17], [b, g.y0 - 17]], 1.8, P.iron);
    }
    for (let x = g.x0 + 40 + r() * 60; x < g.x1 - 50; x += 120 + r() * 190) {
      if (!clear(x, 44) || L.tanks.some((q) => x > q.x0 - 30 && x < q.x1 + 30) || L.rotors.some((q) => Math.abs(q.x - x) < q.r + 40) || L.sparks.some((q) => Math.abs(q.x - x) < 60)) continue;
      const y = Y(x), q = r();
      if (q < 0.45) { // a stand pipe with a gauge
        back.line(smooth([[x, y], [x, y - 74], [x + 8, y - 88], [x + 30, y - 90], [x + 40, y - 78], [x + 40, y]], 4, true), 9, P.brassDim); for (const [u, v] of [[0, 12], [0, 58], [40, 12]]) back.box(x + u - 7, y - v - 4, 14, 5, P.brass); back.disc(x + 20, y - 104, 10, P.frame, 18); back.ring(x + 20, y - 104, 10, 2.6, P.iron, 18); back.line([[x + 20, y - 104], [x + 25, y - 110]], 1.6, P.trim); back.line([[x + 20, y - 94], [x + 20, y - 89]], 3, P.iron);
      } else if (q < 0.8) { // a switchboard with lamps that come on
        back.box(x - 26, y - 80, 52, 80, P.engine, P.engineDim); back.box(x - 28, y - 84, 56, 5, P.brass); for (let j = 0; j < 6; j++) back.disc(x - 15 + (j % 3) * 15, y - 66 + (j / 3 | 0) * 16, 4, vary(P.pane, { sw: Math.max(1, x + 40 + j * 26), lit: 80 }), 12); for (const u of [-12, 0, 12]) { back.box(x + u - 1.4, y - 34, 2.8, 14, P.brassDim); back.disc(x + u, y - 35, 2.6, P.trim, 9); }
      } else { for (const [u, v, s] of [[0, 0, 15], [29, 0, 13], [14, -24, 12]]) { back.disc(x + u, y + v - s, s, P.copper, 22); back.ring(x + u, y + v - s, s * 0.72, 1.6, P.brassDim, 20); back.disc(x + u, y + v - s, s * 0.36, P.iron, 14); } } // drums of wire
    }
  });
  if (L.arena?.kind === 'collector') coils(back, P, L.arena);
}

// two coils on the last floor, each with its breaker, and the nest above
function coils(m, P, A) {
  A.posts.forEach((x, i) => {
    const y = A.y; m.box(x - 21, y - 10, 42, 12, P.iron); m.box(x - 5, y - 104, 10, 96, P.engineDim);
    for (let j = 0; j < 9; j++) { m.box(x - 13, y - 22 - j * 9, 26, 7, P.copper, P.brassDim); m.box(x - 13, y - 22 - j * 9, 26, 2, tone(P.copper, 1.25)); }
    m.disc(x, y - 112, 15, P.brass, 24, 11); m.disc(x - 4, y - 116, 5, tone(P.brass, 1.25), 12, 3);
    const b = A.boxes[i]; m.box(b - 3, y - 26, 6, 28, P.iron); m.box(b - 11, y - 54, 22, 30, P.trim, P.trimDark); m.box(b - 13, y - 57, 26, 4, P.brass); m.line([[b, y + 1], [x, y + 1]], 4, P.iron);
  });
  const x = (A.x0 + A.x1) / 2, y = A.y - 238; for (const s of [-1, 1]) m.line([[x + s * 66, y], [x + s * 30, y - 900]], 2.4, P.iron);
  const q = dice('nest'); for (let i = 0; i < 90; i++) { const a = q() * 3.14, d = 60 + q() * 26, u = x + Math.cos(a) * d * 1.08, v = y - 6 + Math.sin(a) * d * 0.5, t = a + 1.57 + (q() - 0.5), l = 16 + q() * 24; m.line(smooth([[u - Math.cos(t) * l, v - Math.sin(t) * l * 0.6], [u + (q() - 0.5) * 8, v + 4], [u + Math.cos(t) * l, v + Math.sin(t) * l * 0.6]], 4, true), 1.6 + q() * 2.2, tone(q() < 0.6 ? P.copper : P.brass, 0.6 + q() * 0.6)); }
  for (let i = 0; i < 5; i++) { const u = x - 44 + i * 22; m.ring(u, y + 15 - Math.abs(i - 2) * 5, 11, 4, i % 2 ? P.copper : P.brass, 18); }
}
export function grate(m, P, s) {
  const w = s.x1 - s.x0; m.box(s.x0, s.y, w, 9, P.woodLit, P.wood); m.box(s.x0, s.y, w, 2.6, P.grassLit); for (let x = s.x0 + 6; x < s.x1 - 4; x += 9) m.box(x, s.y + 4, 4, 3.4, tone(P.wood, 0.7));
  for (const [a, q] of [[s.x0 + 5, 1], [s.x1 - 5, -1]]) { m.line([[a, s.y + 8], [a + q * 13, s.y + 26]], 3, P.wood); m.line([[a, s.y], [a, s.y - 420]], 1.4, P.iron); }
}
