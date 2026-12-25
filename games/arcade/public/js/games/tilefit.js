// Tilefit: drag shapes onto an 8 by 8 board; a full row or column clears. 300 seeded levels: clear a number of lines, or
// free every gem, on boards that start part-filled. Larger shapes join from level 15 and the square block from 30.
// Original code and art.
import { W, H, PAL, rng, levelSeed } from '../engine.js';
import { scene, shade, rr, block, clock, effects } from '../look.js';

export const meta = {
  id: 'tilefit', name: 'Tilefit', accent: '#D9A3C7', field: '#4C2146',
  peek: { at: 0.08, play: (g) => { for (const [x, y] of [[80, 330], [200, 340], [320, 300], [60, 220], [180, 230], [300, 180], [200, 80]]) { g.pointer(x, y, 'down'); g.pointer(x, y, 'up'); if (y > 100) { g.act('place', true); g.act('next', true); } } } },
  how: ['Drag a shape from the tray onto the board. Or tap a shape, tap the board to line it up, and press Place. Fill a whole row or column to clear it.', 'Each level asks for a number of cleared lines, or for every gem freed (a gem goes when its row or column clears).', 'Use all three shapes to get a new tray. If none of them fits anywhere, the level is over.'],
  keyHelp: 'Keys: arrows move, N picks the next shape, Space places.',
  levels: true,
  keys: { left: ['ArrowLeft', 'a'], right: ['ArrowRight', 'd'], up: ['ArrowUp', 'w'], down: ['ArrowDown', 's'], next: ['n', 'Tab'], place: [' ', 'Enter'] },
  buttons: [{ act: 'next', label: 'Next shape' }, { act: 'place', label: 'Place' }],
};

export const N = 8, CELL = 40, OX = 20, OY = 36, TRAY_Y = 372;
const P = (rows) => rows.map((r, y) => [...r].map((ch, x) => (ch === '#' ? [x, y] : null))).flat().filter(Boolean);
export const SMALL = ['#', '##', '#\n#', '###', '#\n#\n#', '##\n##', '##\n#.', '##\n.#', '#.\n##', '.#\n##', '####', '#\n#\n#\n#', '###\n#..', '###\n..#', '#..\n###', '..#\n###', '###\n.#.', '.#.\n###', '##.\n.##', '.##\n##.'].map((s) => P(s.split('\n')));
export const LARGE = ['#####', '#\n#\n#\n#\n#', '###\n#..\n#..', '###\n..#\n..#', '#..\n#..\n###', '..#\n..#\n###'].map((s) => P(s.split('\n')));
export const BLOCK = [P(['###', '###', '###'])];
export const GEM = 2, STONE = 3;
const ROCK = '#8E8494';

export const pool = (n) => [...SMALL, ...(n >= 15 ? LARGE : []), ...(n >= 30 ? BLOCK : [])];
export const fits = (b, sh, x, y) => sh.every(([dx, dy]) => x + dx >= 0 && y + dy >= 0 && x + dx < N && y + dy < N && !b[y + dy][x + dx]);
export const fitsAnywhere = (b, sh) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (fits(b, sh, x, y)) return true; return false; };
// Places a shape and clears full lines; returns { lines, gems }.
export function place(b, sh, x, y) {
  for (const [dx, dy] of sh) b[y + dy][x + dx] = 1;
  const rows = [], cols = [];
  for (let i = 0; i < N; i++) { if (b[i].every(Boolean)) rows.push(i); if (b.every((r) => r[i])) cols.push(i); }
  let gems = 0;
  const wipe = (x2, y2) => { if (b[y2][x2] === GEM) gems++; b[y2][x2] = 0; };
  for (const r of rows) for (let i = 0; i < N; i++) wipe(i, r);
  for (const c of cols) for (let i = 0; i < N; i++) if (b[i][c]) wipe(c, i);
  return { lines: rows.length + cols.length, gems };
}
// Level n. Every row and column of the starting board keeps at least three empty cells, so nothing starts nearly full.
export function levelSpec(n) {
  const r = rng(levelSeed('tilefit', n));
  const job = n >= 6 && n % 3 === 0 ? 'gems' : 'lines';
  const board = Array.from({ length: N }, () => Array(N).fill(0));
  const fill = n < 4 ? 0 : Math.min(10, 4 + Math.floor(n / 20) * 2);
  const gems = job === 'gems' ? Math.min(8, 3 + Math.floor(n / 50)) : 0;
  const room = (x, y) => board[y].filter((c) => !c).length > 3 && board.filter((row) => !row[x]).length > 3;
  let put = 0;
  for (let tries = 0; put < fill + gems && tries < 400; tries++) {
    const x = Math.floor(r() * N), y = Math.floor(r() * N);
    if (board[y][x] || !room(x, y)) continue;
    board[y][x] = put < gems ? GEM : STONE; put++;
  }
  return { job, board, goal: job === 'gems' ? gems : Math.min(24, 4 + Math.floor(n / 8)), seed: levelSeed('tilefit', n), pool: pool(n), par: job === 'gems' ? 4 + gems : 2 + Math.ceil(Math.min(24, 4 + Math.floor(n / 8)) / 2) };
}
export const starsFor = (trays, par) => (trays <= par ? 3 : trays <= par * 1.6 ? 2 : 1);
// True when the three shapes can all go down in some order (each at its first spot that fits, clears included).
export function placeable(b, tray) {
  for (const order of [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]) {
    const c = b.map((row) => row.slice());
    let ok = true;
    for (const i of order) {
      let spot = null;
      for (let y = 0; y < N && !spot; y++) for (let x = 0; x < N && !spot; x++) if (fits(c, tray[i], x, y)) spot = [x, y];
      if (!spot) { ok = false; break; }
      place(c, tray[i], spot[0], spot[1]);
    }
    if (ok) return true;
  }
  return false;
}
// A tray of three that can all be placed on the board as it is when dealt (drawn again, seeded, until it can). Failing
// that, a tray with at least one that fits; failing that, the board is truly full.
export function deal(b, shapes, r) {
  let some = null;
  for (let t = 0; t < 40; t++) {
    const tray = [0, 1, 2].map(() => shapes[Math.floor(r() * shapes.length)]);
    if (placeable(b, tray)) return tray;
    if (!some && tray.some((sh) => fitsAnywhere(b, sh))) some = tray;
  }
  return some || [SMALL[0], SMALL[0], SMALL[0]];
}

export function create({ level = 1, sfx = { blip() {} }, calm = false, best = 0 } = {}) {
  const spec = levelSpec(level), r = rng(spec.seed);
  const b = spec.board.map((row) => row.slice());
  const g = { score: 0, over: false, best, level, cleared: false, stars: 0, lines: 0, gems: 0, trays: 1 };
  let tray = deal(b, spec.pool, r), sel = 0, drag = null, cur = { x: 3, y: 3 };
  // each shape keeps its colour from the tray to the board; the board itself only knows full or empty
  const TINTS = ['#D9A3C7', PAL.sky, PAL.pine, PAL.clay, PAL.lilac, '#7FC6C0'];
  const colorOf = (sh) => TINTS[[...SMALL, ...LARGE, ...BLOCK].indexOf(sh) % TINTS.length] || TINTS[0];
  const tint = b.map((row) => row.map(() => TINTS[0])), born = b.map((row) => row.map(() => 1));
  const fx = g.fx = effects(calm), tick = clock();
  let hand = null, dealt = 0;
  g.info = () => `Level ${level}  ${spec.job === 'gems' ? `Gems ${g.gems}/${spec.goal}` : `Lines ${g.lines}/${spec.goal}`}`;
  const firstFree = () => { const i = tray.findIndex(Boolean); return i < 0 ? 0 : i; };
  const doPlace = (i, x, y) => {
    const sh = tray[i];
    if (!sh || !fits(b, sh, x, y)) return false;
    const before = b.map((row) => row.slice());
    const res = place(b, sh, x, y);
    for (const [dx, dy] of sh) { tint[y + dy][x + dx] = colorOf(sh); born[y + dy][x + dx] = calm ? 1 : 0; before[y + dy][x + dx] ||= 1; }
    for (let yy = 0; yy < N; yy++) for (let xx = 0; xx < N; xx++) if (before[yy][xx] && !b[yy][xx]) fx.burst(OX + (xx + 0.5) * CELL, OY + (yy + 0.5) * CELL, before[yy][xx] === GEM ? PAL.barley : before[yy][xx] === STONE ? ROCK : tint[yy][xx], res.lines > 1 ? 5 : 7, 3.6);
    if (res.lines > 1) fx.jolt(3 + res.lines * 2);
    g.score += sh.length + res.lines * res.lines * 10 + res.gems * 25; g.lines += res.lines; g.gems += res.gems;
    sfx.blip(res.lines ? 520 + res.lines * 80 : 240, res.lines ? 0.1 : 0.03, res.lines ? 'triangle' : 'square');
    tray[i] = null;
    if ((spec.job === 'gems' ? g.gems : g.lines) >= spec.goal) { g.cleared = true; g.over = true; g.stars = starsFor(g.trays, spec.par); g.score += g.stars * 100; return true; }
    if (tray.every((t) => !t)) { tray = deal(b, spec.pool, r); g.trays++; dealt = calm ? 1 : 0; }
    if (!tray.some((t) => t && fitsAnywhere(b, t))) { g.over = true; sfx.blip(120, 0.3, 'sawtooth'); }
    sel = firstFree();
    return true;
  };
  const slotX = (i) => 60 + i * 120;
  const shapeSize = (sh) => [Math.max(...sh.map((c) => c[0])) + 1, Math.max(...sh.map((c) => c[1])) + 1];
  // Board cell under a dragged shape, with the shape drawn above the finger so the finger does not hide it.
  const dropCell = (px, py, sh) => { const [w, h] = shapeSize(sh); return { x: Math.round((px - OX) / CELL - w / 2), y: Math.round((py - 90 - OY) / CELL - h / 2) }; };
  // A touch on the board itself lines the picked shape up there, ready for Place.
  const aim = (x, y) => {
    const sh = tray[sel];
    if (!sh) return;
    const [w, h] = shapeSize(sh), at = (v, size) => Math.max(0, Math.min(N - size, Math.round(v - size / 2)));
    cur = { x: at((x - OX) / CELL, w), y: at((y - OY) / CELL, h) };
  };
  g.act = (name, down) => {
    if (!down || g.over) return;
    if (name === 'next') { for (let k = 1; k <= 3; k++) if (tray[(sel + k) % 3]) { sel = (sel + k) % 3; break; } }
    else if (name === 'place') doPlace(sel, cur.x, cur.y);
    else { const d = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[name]; if (d) { cur.x = Math.max(-1, Math.min(N - 1, cur.x + d[0])); cur.y = Math.max(-1, Math.min(N - 1, cur.y + d[1])); } }
  };
  g.pointer = (x, y, phase) => {
    if (phase === 'down') {
      if (y > TRAY_Y - 10) { const i = Math.max(0, Math.min(2, Math.floor(x / 120))); if (tray[i]) { sel = i; drag = { i, x, y, x0: x, y0: y, moved: false }; } } else aim(x, y);
    } else if (phase === 'move' && drag) {
      drag.x = x; drag.y = y;
      if (Math.hypot(x - drag.x0, y - drag.y0) > 12) drag.moved = true;
      if (drag.moved) cur = dropCell(x, y, tray[drag.i]);
    } else if (phase === 'move' && y <= TRAY_Y - 10) aim(x, y);
    else if (phase === 'up' && drag) {
      // a tap only picks the shape; it takes a drag to place it
      if (drag.moved) { const c = dropCell(x, y, tray[drag.i]); doPlace(drag.i, c.x, c.y); }
      drag = null;
    } else if (phase === 'cancel') drag = null;
  };
  g.step = () => {};
  const tile = (c, x, y, s, v, color) => {
    block(c, x + 1, y + 1, s - 2, s - 2, v === GEM ? shade('#4C2146', 0.22) : v === STONE ? ROCK : color);
    if (v !== GEM) return;
    const m = s / 2, gem = (k, fill) => { c.fillStyle = fill; c.beginPath(); c.moveTo(x + m, y + m - k); c.lineTo(x + m + k, y + m); c.lineTo(x + m, y + m + k); c.lineTo(x + m - k, y + m); c.fill(); };
    gem(s * 0.34, PAL.barley); gem(s * 0.17, shade(PAL.barley, 0.5));
  };
  g.draw = (c) => {
    const n = tick();
    scene(c, 'tilefit', (k) => {
      k.fillStyle = meta.field; k.fillRect(0, 0, W, H);
      k.fillStyle = shade(meta.field, -0.4); rr(k, OX - 8, OY - 8, N * CELL + 16, N * CELL + 16, 14);
      k.fillStyle = shade(meta.field, -0.12);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) rr(k, OX + x * CELL + 2, OY + y * CELL + 2, CELL - 4, CELL - 4, 7);
      k.fillStyle = shade(meta.field, 0.07); for (let i = 0; i < 3; i++) rr(k, slotX(i) - 54, TRAY_Y + 6, 108, 146, 14);
    });
    c.save(); fx.shift(c);
    const held = drag && drag.moved, sh = held ? tray[drag.i] : tray[sel];
    if (sh && !g.over) {
      const ok = fits(b, sh, cur.x, cur.y), color = ok ? colorOf(sh) : PAL.clay;
      // under the shape in hand: where it will land, and the rows and columns it would clear
      if (ok) {
        const add = new Set(sh.map(([dx, dy]) => `${cur.x + dx},${cur.y + dy}`)), full = (x, y) => b[y][x] || add.has(`${x},${y}`);
        c.fillStyle = PAL.paper; c.globalAlpha = 0.16;
        for (let i = 0; i < N; i++) {
          if ([...Array(N).keys()].every((x) => full(x, i))) rr(c, OX, OY + i * CELL, N * CELL, CELL, 8);
          if ([...Array(N).keys()].every((y) => full(i, y))) rr(c, OX + i * CELL, OY, CELL, N * CELL, 8);
        }
      }
      for (const [dx, dy] of sh) {
        const x = cur.x + dx, y = cur.y + dy; if (x < 0 || y < 0 || x >= N || y >= N) continue;
        if (ok) { c.globalAlpha = 0.3; c.fillStyle = color; rr(c, OX + x * CELL + 2, OY + y * CELL + 2, CELL - 4, CELL - 4, 7); }
        c.globalAlpha = 0.9; c.strokeStyle = color; c.lineWidth = 2; c.beginPath(); c.roundRect(OX + x * CELL + 3, OY + y * CELL + 3, CELL - 6, CELL - 6, 6); c.stroke();
      }
      c.globalAlpha = 1;
    }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (b[y][x]) {
      if (born[y][x] < 1) born[y][x] = Math.min(1, born[y][x] + n / 10);
      const k = born[y][x], px = OX + x * CELL, py = OY + y * CELL;
      if (k >= 1) tile(c, px, py, CELL, b[y][x], tint[y][x]);
      else { const z = 0.78 + 0.22 * k + Math.sin(k * Math.PI) * 0.1; c.save(); c.translate(px + CELL / 2, py + CELL / 2); c.scale(z, z); tile(c, -CELL / 2, -CELL / 2, CELL, b[y][x], tint[y][x]); c.restore(); }
    }
    if (dealt < 1) dealt = Math.min(1, dealt + n / 16);
    tray.forEach((t, i) => {
      if (i === sel && t && !held && !g.over) { c.strokeStyle = PAL.paper; c.lineWidth = 2.5; c.beginPath(); c.roundRect(slotX(i) - 54, TRAY_Y + 6, 108, 146, 14); c.stroke(); }
      if (!t || (held && drag.i === i)) return;
      const [w, h] = shapeSize(t), s = Math.min(26, 98 / Math.max(w, h * 0.75)), rise = (1 - dealt) ** 2 * (40 + i * 25);
      c.globalAlpha = fitsAnywhere(b, t) ? 1 : 0.35;
      for (const [dx, dy] of t) tile(c, slotX(i) - (w * s) / 2 + dx * s, TRAY_Y + 79 - (h * s) / 2 + dy * s + rise, s, 1, colorOf(t));
      c.globalAlpha = 1;
    });
    if (held) {
      const t = tray[drag.i], [w, h] = shapeSize(t);
      hand ||= { x: drag.x, y: drag.y - 40, k: 0.65 };
      const go = calm ? 1 : 1 - 0.35 ** n;
      hand.x += (drag.x - hand.x) * go; hand.y += (drag.y - 90 - hand.y) * go; hand.k += (1 - hand.k) * go;
      c.save(); c.translate(hand.x, hand.y); c.scale(hand.k, hand.k);
      c.fillStyle = 'rgba(0,0,0,.28)'; for (const [dx, dy] of t) rr(c, (dx - w / 2) * CELL + 3, (dy - h / 2) * CELL + 9, CELL - 2, CELL - 2, 8);
      for (const [dx, dy] of t) tile(c, (dx - w / 2) * CELL, (dy - h / 2) * CELL, CELL, 1, colorOf(t));
      c.restore();
    } else hand = null;
    fx.draw(c);
    c.restore();
  };
  g.board = b;
  g.debug = () => ({ b, tray });
  return g;
}
