// Rally: a paddle duel with the computer over 300 seeded levels. The computer sharpens and the match lengthens with the
// level; a post appears mid-court from level 15 and starts to slide from level 60. Easy, Medium or Hard on the setup step
// softens the computer at every level. Original code and art.
import { W, H, PAL, clamp, rng, label, levelSeed } from '../engine.js';

export const meta = {
  id: 'rally', name: 'Rally', accent: PAL.barley,
  how: ['Slide your finger to move the bottom paddle.', 'Send the ball past the computer at the top. Reach the level\'s target first to clear it; win by more for more stars.', 'The ball gets faster with every return, and the computer tires in a long rally. Hit it near the edge of the paddle to change its angle. Later levels add a post in mid-court.'],
  keyHelp: 'Keys: the left and right arrows move the paddle.',
  levels: true,
  keys: { left: ['ArrowLeft', 'a'], right: ['ArrowRight', 'd'] },
  buttons: [{ act: 'left', label: 'Left', hold: true }, { act: 'right', label: 'Right', hold: true }],
  options: [{ key: 'level', label: 'Computer', def: 'medium', choices: [{ v: 'easy', label: 'Easy' }, { v: 'medium', label: 'Medium' }, { v: 'hard', label: 'Hard' }] }],
  scoreKey: (o) => `rally-${o.level || 'medium'}`,
};

export const TARGET = 7, PW = 64, PH = 10, PY_ME = 500, PY_CPU = 40;
// How the computer moves: top speed (px per frame), how far off its aim it is, and whether it looks ahead.
export const LEVELS = { easy: { speed: 2.3, err: 46, predict: false, react: 20 }, medium: { speed: 3.4, err: 20, predict: true, react: 10 }, hard: { speed: 4.6, err: 7, predict: true, react: 3 } };
export const START_SPEED = 4.2, MAX_SPEED = 8.5;

// The computer for level n: its skill climbs from level 1 to 150; Easy and Medium take some off.
const SOFT = { easy: 0.45, medium: 0.2, hard: 0 };
export function aiFor(n, choice = 'hard') {
  const k = clamp((n - 1) / 150 - (SOFT[choice] ?? 0), 0, 1);
  return { speed: 2.2 + 1.6 * k, err: 46 - 38 * k, predict: k > 0.2, react: Math.round(20 - 17 * k) };
}
// Level n: the target score, serve speed and the post (a bar mid-court the ball bounces off).
export function levelSpec(n) {
  const r = rng(levelSeed('rally', n));
  const pw = Math.min(90, 36 + Math.floor(n / 6));
  const post = n < 15 ? null : { w: pw, x: 20 + Math.floor(r() * (W - 40 - pw)), slide: n >= 60 ? 0.6 + Math.min(1.2, n / 250) : 0 };
  return { target: Math.min(7, 3 + Math.floor(n / 12)), serve: Math.min(5.6, START_SPEED - 0.6 + n / 120), post };
}
export const starsFor = (me, cpu) => (cpu === 0 ? 3 : me - cpu >= 2 ? 2 : 1);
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
  const L = typeof level === 'object' ? level : LEVELS[level] || LEVELS.hard;
  return clamp(x + clamp(aim - x, -L.speed, L.speed), PW / 2, W - PW / 2);
}
// The computer tires in a long rally: after TIRE returns its aim is off to one side by more each time, so a rally always ends.
export const TIRE = 12;
export const tiredness = (returns) => Math.max(0, returns - TIRE) * 6;
export function aiAim(level, ball, rand) {
  const L = typeof level === 'object' ? level : LEVELS[level] || LEVELS.hard;
  const base = ball.vy < 0 ? (L.predict ? predictX(ball, PY_CPU + PH) : ball.x) : W / 2 + (ball.x - W / 2) * 0.3;
  return base + (rand() - 0.5) * 2 * L.err;
}
export function bounce(ball, paddle, dir) {
  const t = clamp((ball.x - paddle.x) / (PW / 2), -1, 1);
  const sp = Math.min(Math.hypot(ball.vx, ball.vy) * 1.05, MAX_SPEED), a = t * (Math.PI / 3.2);
  return { vx: Math.sin(a) * sp, vy: dir * Math.cos(a) * sp };
}
export const matchScore = (me, cpu) => me * 100 + (me >= TARGET ? 200 + (TARGET - cpu) * 50 : 0);

export function create({ opts = {}, level: n = 1, rand = rng(Date.now()), sfx = { blip() {} }, calm = false, best = 0 } = {}) {
  const level = aiFor(n, LEVELS[opts.level] ? opts.level : 'hard'), spec = levelSpec(n), TGT = spec.target;
  const g = { score: 0, over: false, best, me: 0, cpu: 0, won: false, cleared: false, stars: 0, target: TGT };
  const me = { x: W / 2 }, cpu = { x: W / 2 }, post = spec.post ? { ...spec.post, y: H / 2 - 5, h: 10, dir: 1 } : null;
  let ball, serveT = 60, aim = W / 2, tick = 0, held = {}, flash = 0, toward = 1, trail = [], returns = 0, drift = 0;
  const serve = (dir) => { toward = dir; ball = { x: W / 2, y: H / 2 + (post ? dir * -40 : 0), vx: (rand() - 0.5) * 2, vy: dir * spec.serve, r: 7 }; serveT = 50; trail = []; returns = 0; drift = 0; };
  serve(-1);
  g.info = () => `Level ${n}  You ${g.me}/${TGT}  Computer ${g.cpu}/${TGT}`;
  g.act = (name, down) => { held[name] = down; };
  g.pointer = (x, y, phase) => { if (phase !== 'up') me.x = clamp(x, PW / 2, W - PW / 2); };
  const point = (byMe) => {
    if (byMe) g.me++; else g.cpu++;
    g.score = g.me * 100 + (g.me >= TGT ? 200 + (TGT - g.cpu) * 50 : 0); flash = calm ? 0 : 5; sfx.blip(byMe ? 780 : 160, 0.15, byMe ? 'triangle' : 'sawtooth');
    if (g.me >= TGT || g.cpu >= TGT) { g.over = true; g.won = g.me >= TGT; g.cleared = g.won; if (g.won) g.stars = starsFor(g.me, g.cpu); return; }
    serve(byMe ? 1 : -1);
  };
  g.step = () => {
    if (flash > 0) flash--;
    if (g.over) return;
    if (held.left) me.x -= 6; if (held.right) me.x += 6;
    me.x = clamp(me.x, PW / 2, W - PW / 2);
    tick++;
    if (tick % level.react === 0) aim = aiAim(level, ball, rand) + drift;
    if (post && post.slide) { post.x += post.dir * post.slide; if (post.x < 20 || post.x + post.w > W - 20) post.dir *= -1; }
    cpu.x = aiMove(level, cpu.x, aim);
    if (serveT > 0) { serveT--; return; }
    ball.x += ball.vx; ball.y += ball.vy;
    trail.push({ x: ball.x, y: ball.y }); if (trail.length > 6) trail.shift();
    if (ball.x < ball.r) { ball.x = ball.r; ball.vx = Math.abs(ball.vx); sfx.blip(260, 0.02); }
    if (ball.x > W - ball.r) { ball.x = W - ball.r; ball.vx = -Math.abs(ball.vx); sfx.blip(260, 0.02); }
    if (ball.vy > 0 && ball.y + ball.r >= PY_ME && ball.y - ball.r <= PY_ME + PH && Math.abs(ball.x - me.x) <= PW / 2 + ball.r) {
      const v = bounce(ball, me, -1); ball.vx = v.vx; ball.vy = v.vy; ball.y = PY_ME - ball.r; drift = tiredness(++returns) * (rand() < 0.5 ? -1 : 1); sfx.blip(330, 0.04);
    }
    if (ball.vy < 0 && ball.y - ball.r <= PY_CPU + PH && ball.y + ball.r >= PY_CPU && Math.abs(ball.x - cpu.x) <= PW / 2 + ball.r) {
      const v = bounce(ball, cpu, 1); ball.vx = v.vx; ball.vy = v.vy; ball.y = PY_CPU + PH + ball.r; sfx.blip(400, 0.04);
    }
    if (post && ball.x + ball.r > post.x && ball.x - ball.r < post.x + post.w && Math.abs(ball.y - (post.y + post.h / 2)) < post.h / 2 + ball.r) {
      ball.vy = -ball.vy; ball.vx = clamp(ball.vx + ((ball.x - post.x - post.w / 2) / (post.w / 2)) * 2.5, -6, 6); ball.y = post.y + post.h / 2 + Math.sign(ball.vy) * (post.h / 2 + ball.r + 1); sfx.blip(220, 0.03);
    }
    if (ball.y > H + 10) point(false); else if (ball.y < -10) point(true);
  };
  g.draw = (c) => {
    c.fillStyle = PAL.ink; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(244,239,230,.25)'; c.lineWidth = 2; c.setLineDash([10, 10]); c.beginPath(); c.moveTo(0, H / 2); c.lineTo(W, H / 2); c.stroke(); c.setLineDash([]);
    label(c, String(g.cpu), W / 2, H / 2 - 40, { size: 40, color: 'rgba(244,239,230,.3)', align: 'center' });
    label(c, String(g.me), W / 2, H / 2 + 40, { size: 40, color: 'rgba(244,239,230,.3)', align: 'center' });
    if (post) { c.fillStyle = PAL.iron; c.beginPath(); c.roundRect(post.x, post.y, post.w, post.h, 3); c.fill(); }
    c.fillStyle = PAL.clay; c.beginPath(); c.roundRect(cpu.x - PW / 2, PY_CPU, PW, PH, 3); c.fill();
    c.fillStyle = PAL.barley; c.beginPath(); c.roundRect(me.x - PW / 2, PY_ME, PW, PH, 3); c.fill();
    trail.forEach((p, i) => { c.globalAlpha = (i + 1) / 14; c.fillStyle = PAL.paper; c.beginPath(); c.arc(p.x, p.y, ball.r - 1, 0, 7); c.fill(); });
    c.globalAlpha = 1; c.fillStyle = PAL.paper; c.beginPath(); c.arc(ball.x, ball.y, ball.r, 0, 7); c.fill();
    if (flash > 0) { c.fillStyle = 'rgba(244,239,230,.18)'; c.fillRect(0, 0, W, H); }
  };
  g.debug = () => ({ ball, me, cpu });
  return g;
}
