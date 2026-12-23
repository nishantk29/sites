// Breakwall: a paddle, a ball and a wall of bricks. Original rules text, art and tuning.
import { W, H, PAL, clamp, rng, label, levelSeed } from '../engine.js';

export const meta = {
  id: 'breakwall', name: 'Breakwall', accent: PAL.clay,
  how: ['Slide your finger to move the paddle.', 'Tap to send the ball.', 'Catch falling capsules: W widens, M splits the ball, S slows it, L adds a life.'],
  keyHelp: 'Keys: arrows move the paddle, Space sends the ball.',
  levels: true,
  keys: { left: ['ArrowLeft', 'a'], right: ['ArrowRight', 'd'], launch: [' ', 'ArrowUp', 'Enter'] },
  buttons: [{ act: 'left', label: 'Left', hold: true }, { act: 'launch', label: 'Launch' }, { act: 'right', label: 'Right', hold: true }],
};

export const COLS = 8, BW = 40, BH = 16, TOP = 70, PAD_Y = 500;
const ROW_COLORS = [PAL.clay, PAL.barley, PAL.pine, PAL.sky, PAL.lilac, PAL.iron, PAL.paper];

// Level n is the same wall every time (seeded). Shapes change with the seed; two-hit bricks arrive at level 5, three-hit at 20,
// unbreakable steel at 30 (never more than a third of a row, never a full row, so the ball can always get through).
export const SHAPES = ['solid', 'checker', 'pyramid', 'stripes', 'arch', 'columns'];
export function buildWall(level) {
  const r = rng(levelSeed('breakwall', level));
  const rows = Math.min(4 + Math.floor(level / 6), 9), shape = SHAPES[Math.floor(r() * SHAPES.length)], out = [];
  const steel = level >= 30 ? Math.min(0.3, 0.1 + (level - 30) / 800) : 0;
  for (let row = 0; row < rows; row++) {
    let steelInRow = 0;
    for (let c = 0; c < COLS; c++) {
      const mid = Math.abs(c - 3.5);
      const keep = shape === 'solid' ? true : shape === 'checker' ? (row + c) % 2 === 0 : shape === 'pyramid' ? mid <= (rows - row) * 0.8 + 0.5
        : shape === 'stripes' ? row % 2 === 0 || c % 3 !== 1 : shape === 'arch' ? !(row > 1 && mid < 1.5) : c % 3 !== 1;
      if (!keep) continue;
      let hp = level >= 20 && r() < 0.4 ? 3 : level >= 5 && r() < 0.5 ? 2 : 1;
      let isSteel = false;
      if (steel && row > 0 && steelInRow < 2 && r() < steel) { isSteel = true; steelInRow++; hp = 999; }
      out.push({ x: 20 + c * BW, y: TOP + row * (BH + 2), w: BW - 2, h: BH, hp, row, steel: isSteel });
    }
    const mine = out.filter((b) => b.row === row);
    if (mine.length && mine.every((b) => b.steel)) { const b = mine[mine.length - 1]; b.steel = false; b.hp = 1; }
  }
  if (out.filter((b) => !b.steel).length < 8) for (let c = 0; c < COLS; c++) out.push({ x: 20 + c * BW, y: TOP + rows * (BH + 2), w: BW - 2, h: BH, hp: 1, row: rows, steel: false });
  return out;
}
export const brickScore = (b, level) => (b.row < 2 ? 20 : 10) * (1 + (level - 1) * 0.5) | 0;
export const ballSpeed = (level) => Math.min(4 + level * 0.35, 7.5);

// Circle against a rectangle: null when apart, else which axis to bounce on.
export function ballRect(ball, r) {
  const nx = clamp(ball.x, r.x, r.x + r.w), ny = clamp(ball.y, r.y, r.y + r.h);
  const dx = ball.x - nx, dy = ball.y - ny;
  if (dx * dx + dy * dy > ball.r * ball.r) return null;
  if (dx === 0 && dy === 0) { // centre inside: bounce on the shallower axis
    const ox = Math.min(ball.x - r.x, r.x + r.w - ball.x), oy = Math.min(ball.y - r.y, r.y + r.h - ball.y);
    return ox < oy ? 'x' : 'y';
  }
  return Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
}
// Leaving the paddle: the further from the centre, the flatter the angle. Returns a velocity of the given speed, always upward.
export function paddleBounce(ball, paddle, speed) {
  const t = clamp((ball.x - paddle.x) / (paddle.w / 2), -1, 1);
  const a = t * (Math.PI / 3); // up to 60 degrees off vertical
  return { vx: Math.sin(a) * speed, vy: -Math.cos(a) * speed };
}

export function create({ level = 1, rand = rng(Date.now()), sfx = { blip() {} }, calm = false, best = 0 } = {}) {
  const g = { score: 0, over: false, level, lives: 3, best, cleared: false, stars: 0 };
  let paddle = { x: W / 2, w: 64, h: 10 }, idle = 0;
  let balls = [], bricks = buildWall(level), caps = [], fx = { wide: 0, slow: 0 }, hits = [], banner = 90, shake = 0, held = { left: false, right: false };
  const resetBall = () => { balls = [{ x: paddle.x, y: PAD_Y - 9, vx: 0, vy: 0, r: 6, stuck: true }]; };
  resetBall();
  g.info = () => `Level ${g.level}  ${'♥'.repeat(Math.max(0, g.lives))}`;
  g.act = (name, down) => {
    if (name === 'left' || name === 'right') held[name] = down;
    if (name === 'launch' && down) launch();
  };
  const launch = () => {
    for (const b of balls) if (b.stuck) { b.stuck = false; const s = ballSpeed(g.level); b.vx = (rand() - 0.5) * s * 0.6; b.vy = -Math.sqrt(s * s - b.vx * b.vx); sfx.blip(520, 0.05); }
  };
  g.pointer = (x, y, phase) => {
    paddle.x = clamp(x, paddle.w / 2, W - paddle.w / 2);
    if (phase === 'up' && balls.some((b) => b.stuck)) launch();
  };
  g.step = () => {
    if (g.over) return;
    if (banner > 0) banner--;
    if (held.left) paddle.x -= 6;
    if (held.right) paddle.x += 6;
    paddle.w = fx.wide > 0 ? 100 : 64;
    paddle.x = clamp(paddle.x, paddle.w / 2, W - paddle.w / 2);
    if (fx.wide > 0) fx.wide--;
    if (fx.slow > 0) fx.slow--;
    if (shake > 0) shake--;
    hits = hits.filter((h) => --h.t > 0);
    const k = fx.slow > 0 ? 0.65 : 1;
    // Anti-stall: a ball that bounces for ten seconds without breaking anything, or runs almost flat, is turned a little.
    if (++idle > 600) { idle = 0; for (const b of balls) if (!b.stuck) { const sp = Math.hypot(b.vx, b.vy), a = Math.atan2(b.vy, b.vx) + (rand() - 0.5) * 0.5; b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp; } }
    for (const b of balls) if (!b.stuck) { const sp = Math.hypot(b.vx, b.vy); if (sp && Math.abs(b.vy) < sp * 0.25) { b.vy = Math.sign(b.vy || 1) * sp * 0.25; const vx = Math.sqrt(sp * sp - b.vy * b.vy); b.vx = Math.sign(b.vx || 1) * vx; } }
    for (const b of balls) {
      if (b.stuck) { b.x = paddle.x; continue; }
      // sub-step so a fast ball cannot tunnel through a brick
      const n = 2;
      for (let i = 0; i < n; i++) {
        b.x += (b.vx * k) / n; b.y += (b.vy * k) / n;
        if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx); }
        if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx); }
        if (b.y < b.r + 40) { b.y = b.r + 40; b.vy = Math.abs(b.vy); }
        if (b.vy > 0 && b.y + b.r >= PAD_Y && b.y - b.r <= PAD_Y + paddle.h && Math.abs(b.x - paddle.x) <= paddle.w / 2 + b.r) {
          const v = paddleBounce(b, paddle, ballSpeed(g.level));
          b.vx = v.vx; b.vy = v.vy; b.y = PAD_Y - b.r; sfx.blip(300, 0.04);
        }
        for (const br of bricks) {
          const ax = ballRect(b, br);
          if (!ax) continue;
          if (ax === 'x') b.vx = -b.vx; else b.vy = -b.vy;
          if (!br.steel) br.hp--; hits.push({ x: br.x, y: br.y, w: br.w, h: br.h, t: 5 }); // an 80ms flash (5 frames)
          if (br.hp <= 0) {
            idle = 0; g.score += brickScore(br, g.level);
            sfx.blip(700 + br.row * 40, 0.05);
            if (rand() < 0.14) caps.push({ x: br.x + br.w / 2, y: br.y, kind: 'WMSL'[Math.floor(rand() * 4)] });
          } else sfx.blip(260, 0.04);
          break;
        }
        bricks = bricks.filter((br) => br.hp > 0);
      }
    }
    balls = balls.filter((b) => b.y < H + 20);
    if (balls.length === 0) {
      g.lives--;
      if (!calm) shake = 12;
      sfx.blip(120, 0.25, 'sawtooth');
      if (g.lives <= 0) { g.over = true; return; }
      fx.wide = 0; resetBall();
    }
    for (const c of caps) c.y += 2.2;
    for (const c of caps) {
      if (c.y > PAD_Y - 6 && c.y < PAD_Y + 16 && Math.abs(c.x - paddle.x) < paddle.w / 2 + 10) {
        c.dead = true; sfx.blip(880, 0.08);
        if (c.kind === 'W') fx.wide = 600;
        else if (c.kind === 'S') fx.slow = 480;
        else if (c.kind === 'L') g.lives = Math.min(5, g.lives + 1);
        else if (c.kind === 'M') {
          const src = balls.find((b) => !b.stuck) || balls[0];
          if (src && !src.stuck) for (const d of [-0.5, 0.5]) { const s = Math.hypot(src.vx, src.vy), a = Math.atan2(src.vy, src.vx) + d; balls.push({ x: src.x, y: src.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: 6 }); }
        }
      }
    }
    caps = caps.filter((c) => !c.dead && c.y < H + 10);
    if (bricks.every((b) => b.steel)) { g.cleared = true; g.over = true; g.stars = clamp(g.lives, 1, 3); /* caught lives can take it to 5 */ sfx.blip(990, 0.15, 'triangle'); return; }
  };
  g.draw = (c) => {
    c.fillStyle = PAL.ink; c.fillRect(0, 0, W, H);
    c.save();
    if (shake > 0) c.translate((rand() - 0.5) * shake, (rand() - 0.5) * shake);
    for (const b of bricks) {
      c.fillStyle = b.steel ? PAL.iron : ROW_COLORS[b.row % ROW_COLORS.length]; c.fillRect(b.x, b.y, b.w, b.h);
      if (b.steel) { c.fillStyle = PAL.ink; c.fillRect(b.x + 4, b.y + 6, b.w - 8, 4); }
      if (b.hp > 1 && !b.steel) { c.strokeStyle = PAL.ink; c.lineWidth = 2; c.strokeRect(b.x + 3, b.y + 3, b.w - 6, b.h - 6); }
    }
    c.fillStyle = PAL.paper;
    for (const h of hits) c.fillRect(h.x, h.y, h.w, h.h);
    for (const cp of caps) { c.fillStyle = PAL.barley; c.beginPath(); c.roundRect(cp.x - 12, cp.y - 8, 24, 16, 4); c.fill(); label(c, cp.kind, cp.x, cp.y + 1, { size: 15, color: PAL.ink, align: 'center' }); }
    c.fillStyle = fx.wide > 0 ? PAL.barley : PAL.paper; c.beginPath(); c.roundRect(paddle.x - paddle.w / 2, PAD_Y, paddle.w, paddle.h, 3); c.fill();
    c.fillStyle = PAL.paper; for (const b of balls) { c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.fill(); }
    c.restore();
    if (banner > 0 && !g.over) label(c, `Level ${g.level}`, W / 2, 330, { size: 28, align: 'center' });
    if (balls.some((b) => b.stuck) && banner <= 0) label(c, 'Tap to launch', W / 2, 330, { size: 17, align: 'center', color: PAL.iron });
  };
  g.debug = () => ({ bricks: bricks.length, balls: balls.length, ball: balls[0] });
  return g;
}
