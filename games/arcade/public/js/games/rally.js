// Rally: a paddle duel with the computer, first to seven. Difficulty is chosen on the setup step. Original code and art.
import { W, H, PAL, clamp, rng, label } from '../engine.js';

export const meta = {
  id: 'rally', name: 'Rally', accent: PAL.barley,
  how: ['Slide your finger or use the arrow keys to move the bottom paddle.', 'Send the ball past the computer at the top. First to seven wins the match.', 'The ball gets faster with every return. Hit it near the edge of the paddle to change its angle.'],
  keys: { left: ['ArrowLeft', 'a'], right: ['ArrowRight', 'd'] },
  buttons: [{ act: 'left', label: 'Left', hold: true }, { act: 'right', label: 'Right', hold: true }],
  options: [{ key: 'level', label: 'Computer', def: 'hard', choices: [{ v: 'easy', label: 'Easy' }, { v: 'medium', label: 'Medium' }, { v: 'hard', label: 'Hard' }] }],
  scoreKey: (o) => `rally-${o.level || 'hard'}`,
};

export const TARGET = 7, PW = 64, PH = 10, PY_ME = 500, PY_CPU = 40;
// How the computer moves: top speed (px per frame), how far off its aim it is, and whether it looks ahead.
export const LEVELS = { easy: { speed: 2.3, err: 46, predict: false, react: 20 }, medium: { speed: 3.4, err: 20, predict: true, react: 10 }, hard: { speed: 4.6, err: 7, predict: true, react: 3 } };
export const START_SPEED = 4.2, MAX_SPEED = 8.5;

// Where the ball will cross the computer's line, folding wall bounces.
export function predictX(ball, y) {
  if (ball.vy >= 0) return W / 2;
  const t = (y - ball.y) / ball.vy;
  let x = ball.x + ball.vx * t;
  const span = W - 2 * ball.r;
  x = ((x - ball.r) % (2 * span) + 2 * span) % (2 * span);
  return (x > span ? 2 * span - x : x) + ball.r;
}
// One computer move: returns the new paddle x. `aim` is the target it chose (re-chosen every `react` frames by the caller).
export function aiMove(level, x, aim) {
  const L = LEVELS[level] || LEVELS.hard;
  return clamp(x + clamp(aim - x, -L.speed, L.speed), PW / 2, W - PW / 2);
}
export function aiAim(level, ball, rand) {
  const L = LEVELS[level] || LEVELS.hard;
  const base = ball.vy < 0 ? (L.predict ? predictX(ball, PY_CPU + PH) : ball.x) : W / 2 + (ball.x - W / 2) * 0.3;
  return base + (rand() - 0.5) * 2 * L.err;
}
export function bounce(ball, paddle, dir) {
  const t = clamp((ball.x - paddle.x) / (PW / 2), -1, 1);
  const sp = Math.min(Math.hypot(ball.vx, ball.vy) * 1.05, MAX_SPEED), a = t * (Math.PI / 3.2);
  return { vx: Math.sin(a) * sp, vy: dir * Math.cos(a) * sp };
}
export const matchScore = (me, cpu) => me * 100 + (me >= TARGET ? 200 + (TARGET - cpu) * 50 : 0);

export function create({ opts = {}, rand = rng(Date.now()), sfx = { blip() {} }, calm = false, best = 0 } = {}) {
  const level = LEVELS[opts.level] ? opts.level : 'hard';
  const g = { score: 0, over: false, best, me: 0, cpu: 0, won: false };
  const me = { x: W / 2 }, cpu = { x: W / 2 };
  let ball, serveT = 60, aim = W / 2, tick = 0, held = {}, flash = 0, toward = 1, trail = [];
  const serve = (dir) => { toward = dir; ball = { x: W / 2, y: H / 2, vx: (rand() - 0.5) * 2, vy: dir * START_SPEED, r: 7 }; serveT = 50; trail = []; };
  serve(-1);
  g.info = () => `You ${g.me}  Computer ${g.cpu}`;
  g.act = (name, down) => { held[name] = down; };
  g.pointer = (x, y, phase) => { if (phase !== 'up') me.x = clamp(x, PW / 2, W - PW / 2); };
  const point = (byMe) => {
    if (byMe) g.me++; else g.cpu++;
    g.score = matchScore(g.me, g.cpu); flash = calm ? 0 : 5; sfx.blip(byMe ? 780 : 160, 0.15, byMe ? 'triangle' : 'sawtooth');
    if (g.me >= TARGET || g.cpu >= TARGET) { g.over = true; g.won = g.me >= TARGET; return; }
    serve(byMe ? 1 : -1);
  };
  g.step = () => {
    if (flash > 0) flash--;
    if (g.over) return;
    if (held.left) me.x -= 6; if (held.right) me.x += 6;
    me.x = clamp(me.x, PW / 2, W - PW / 2);
    tick++;
    if (tick % LEVELS[level].react === 0) aim = aiAim(level, ball, rand);
    cpu.x = aiMove(level, cpu.x, aim);
    if (serveT > 0) { serveT--; return; }
    ball.x += ball.vx; ball.y += ball.vy;
    trail.push({ x: ball.x, y: ball.y }); if (trail.length > 6) trail.shift();
    if (ball.x < ball.r) { ball.x = ball.r; ball.vx = Math.abs(ball.vx); sfx.blip(260, 0.02); }
    if (ball.x > W - ball.r) { ball.x = W - ball.r; ball.vx = -Math.abs(ball.vx); sfx.blip(260, 0.02); }
    if (ball.vy > 0 && ball.y + ball.r >= PY_ME && ball.y - ball.r <= PY_ME + PH && Math.abs(ball.x - me.x) <= PW / 2 + ball.r) {
      const v = bounce(ball, me, -1); ball.vx = v.vx; ball.vy = v.vy; ball.y = PY_ME - ball.r; sfx.blip(330, 0.04);
    }
    if (ball.vy < 0 && ball.y - ball.r <= PY_CPU + PH && ball.y + ball.r >= PY_CPU && Math.abs(ball.x - cpu.x) <= PW / 2 + ball.r) {
      const v = bounce(ball, cpu, 1); ball.vx = v.vx; ball.vy = v.vy; ball.y = PY_CPU + PH + ball.r; sfx.blip(400, 0.04);
    }
    if (ball.y > H + 10) point(false); else if (ball.y < -10) point(true);
  };
  g.draw = (c) => {
    c.fillStyle = PAL.ink; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(244,239,230,.25)'; c.lineWidth = 2; c.setLineDash([10, 10]); c.beginPath(); c.moveTo(0, H / 2); c.lineTo(W, H / 2); c.stroke(); c.setLineDash([]);
    label(c, String(g.cpu), W / 2, H / 2 - 40, { size: 40, color: 'rgba(244,239,230,.3)', align: 'center' });
    label(c, String(g.me), W / 2, H / 2 + 40, { size: 40, color: 'rgba(244,239,230,.3)', align: 'center' });
    c.fillStyle = PAL.clay; c.beginPath(); c.roundRect(cpu.x - PW / 2, PY_CPU, PW, PH, 3); c.fill();
    c.fillStyle = PAL.barley; c.beginPath(); c.roundRect(me.x - PW / 2, PY_ME, PW, PH, 3); c.fill();
    trail.forEach((p, i) => { c.globalAlpha = (i + 1) / 14; c.fillStyle = PAL.paper; c.beginPath(); c.arc(p.x, p.y, ball.r - 1, 0, 7); c.fill(); });
    c.globalAlpha = 1; c.fillStyle = PAL.paper; c.beginPath(); c.arc(ball.x, ball.y, ball.r, 0, 7); c.fill();
    if (flash > 0) { c.fillStyle = 'rgba(244,239,230,.18)'; c.fillRect(0, 0, W, H); }
  };
  g.debug = () => ({ ball, me, cpu });
  return g;
}
