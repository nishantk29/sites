// Starfall: a vertical shooter with waves, a boss every fifth wave and upgrades. Original code and art.
import { W, H, PAL, clamp, rng, rectsOverlap, label } from '../engine.js';
import { scene, shade, rr, dot, block, effects, stamp } from '../look.js';

export const meta = {
  id: 'starfall', name: 'Starfall', accent: PAL.lilac, field: '#1D1446',
  peek: { at: 0.12, play: (g) => { for (let i = 0; i < 130; i++) g.step(); } },
  flatPad: true,
  how: ['Drag to steer your ship. It fires by itself.', 'Clear each wave. Every fifth wave is a boss with a lot of armour.', 'Pick up what the enemies drop: P adds shots, R fires faster, S gives a shield.'],
  keyHelp: 'Keys: the arrow keys steer.',
  levels: true,
  keys: { left: ['ArrowLeft', 'a'], right: ['ArrowRight', 'd'], up: ['ArrowUp', 'w'], down: ['ArrowDown', 's'] },
  buttons: [{ act: 'left', label: 'Left', hold: true }, { act: 'up', label: 'Up', hold: true }, { act: 'down', label: 'Down', hold: true }, { act: 'right', label: 'Right', hold: true }],
};

export const isBossWave = (n) => n % 5 === 0;
export function waveSpec(n) {
  if (isBossWave(n)) return { boss: true, count: 1, hp: Math.min(30 + n * 4, 300), speed: 1 + n * 0.03, fireEvery: Math.max(40, 90 - n * 2) };
  return { boss: false, count: Math.min(5 + n * 2, 18), hp: Math.min(1 + Math.floor(n / 4), 10), speed: Math.min(0.7 + n * 0.08, 2.4), fireEvery: Math.max(50, 140 - n * 8) };
}
// Fraction of enemies that drop an upgrade.
export const DROP_RATE = 0.12;
export const shotPattern = (level) => (level <= 1 ? [0] : level === 2 ? [-0.12, 0.12] : [-0.2, 0, 0.2]);

// Level n is wave n: clear it to open the next. Your ship starts with more guns as the waves get harder (one more every 15 levels).
export const startGun = (n) => Math.min(3, 1 + Math.floor(n / 15));

const HULLS = [PAL.lilac, PAL.sky, PAL.clay];
// The flying things, drawn once each: a hull with a darker belly, a dome and an engine.
const invader = (c, x, y, color, hit) => stamp(c, `invader:${color}:${hit}`, x - 17, y - 14, 34, 30, (k) => {
  const p = (a) => { k.beginPath(); a.forEach(([u, v], i) => (i ? k.lineTo(u, v) : k.moveTo(u, v))); k.closePath(); k.fill(); };
  const main = hit ? '#FFFFFF' : color;
  k.fillStyle = shade(color, -0.45); p([[2, 8], [32, 8], [23, 20], [17, 28], [11, 20]]);
  k.fillStyle = main; p([[1, 5], [33, 5], [24, 16], [17, 24], [10, 16]]);
  k.fillStyle = shade(main, 0.35); rr(k, 6, 5, 22, 2.4, 1);
  k.fillStyle = PAL.ink; dot(k, 12.5, 11, 2.6); dot(k, 21.5, 11, 2.6);
  k.fillStyle = '#FFFFFF'; dot(k, 13.2, 11.6, 1); dot(k, 20.8, 11.6, 1);
});
const mothership = (c, x, y, hit) => stamp(c, `boss:${hit}`, x - 54, y - 36, 108, 74, (k) => {
  const main = hit ? '#FFFFFF' : PAL.clay;
  k.fillStyle = shade(PAL.lilac, -0.1); k.beginPath(); k.arc(54, 28, 24, Math.PI, 0); k.fill();
  k.fillStyle = shade(PAL.lilac, 0.45); k.beginPath(); k.arc(47, 24, 6, 0, 7); k.fill();
  k.fillStyle = shade(PAL.clay, -0.5); rr(k, 2, 30, 104, 26, 13);
  k.fillStyle = main; rr(k, 2, 26, 104, 24, 12);
  k.fillStyle = shade(main, 0.35); rr(k, 14, 28, 80, 3.5, 2);
  k.fillStyle = PAL.ink; for (const u of [22, 43, 65, 86]) dot(k, u, 39, 4.6);
  k.fillStyle = PAL.barley; for (const u of [22, 43, 65, 86]) dot(k, u, 39, 2.4);
  k.fillStyle = shade(PAL.clay, -0.3); k.beginPath(); k.moveTo(36, 50); k.lineTo(72, 50); k.lineTo(62, 68); k.lineTo(46, 68); k.fill();
});
const hero = (c, x, y) => stamp(c, 'hero', x - 20, y - 20, 40, 42, (k) => {
  k.fillStyle = shade(PAL.sky, -0.25); k.beginPath(); k.moveTo(20, 12); k.lineTo(37, 34); k.lineTo(20, 29); k.lineTo(3, 34); k.closePath(); k.fill();
  k.fillStyle = PAL.barley; rr(k, 3, 24, 4, 11, 2); rr(k, 33, 24, 4, 11, 2);
  k.fillStyle = PAL.paper; k.beginPath(); k.moveTo(20, 1); k.quadraticCurveTo(29, 15, 26, 33); k.lineTo(14, 33); k.quadraticCurveTo(11, 15, 20, 1); k.fill();
  k.fillStyle = shade(PAL.paper, -0.22); k.beginPath(); k.moveTo(20, 1); k.quadraticCurveTo(29, 15, 26, 33); k.lineTo(20, 33); k.fill();
  k.fillStyle = PAL.ink; k.beginPath(); k.ellipse(20, 17, 3.6, 6, 0, 0, 7); k.fill();
  k.fillStyle = PAL.sky; k.beginPath(); k.ellipse(19, 15.5, 1.8, 3.4, 0, 0, 7); k.fill();
});

export function create({ level = 1, rand = rng(Date.now()), sfx = { blip() {} }, calm = false, best = 0 } = {}) {
  const g = { score: 0, over: false, best, wave: level - 1, lives: 3, cleared: false, stars: 0 };
  const ship = { x: W / 2, y: 480, w: 26, h: 26 };
  let enemies = [], shots = [], bullets = [], ups = [], stars = [], held = {}, fireT = 0, gun = startGun(level), rate = 0, shield = 0, invuln = 0, banner = 0, flash = [], t = 0, target = null;
  const fx = g.fx = effects(calm);
  for (let i = 0; i < 40; i++) stars.push({ x: rand() * W, y: rand() * H, s: 0.4 + rand() * 1.2 });
  const startWave = () => {
    g.wave++; banner = 100;
    const sp = waveSpec(g.wave);
    if (sp.boss) enemies = [{ x: W / 2, y: -60, w: 90, h: 50, hp: sp.hp, max: sp.hp, boss: true, vx: sp.speed * 1.5, t: 0, fe: sp.fireEvery, ty: 90 }];
    else for (let i = 0; i < sp.count; i++) { const col = i % 6, row = Math.floor(i / 6); enemies.push({ x: 40 + col * 56, y: -30 - row * 44, w: 24, h: 22, hp: sp.hp, max: sp.hp, vx: sp.speed, t: i * 9, fe: sp.fireEvery, ty: 60 + row * 44, ph: i }); }
  };
  startWave();
  g.info = () => `Wave ${g.wave}  ${'♥'.repeat(Math.max(0, g.lives))}`;
  g.act = (name, down) => { held[name] = down; };
  g.pointer = (x, y, phase) => { target = phase === 'up' || phase === 'cancel' ? null : { x, y: clamp(y - 50, 300, H - 40) }; };
  const hurt = () => {
    if (invuln > 0) return;
    if (shield > 0) { shield = 0; invuln = 60; sfx.blip(200, 0.1); return; }
    g.lives--; invuln = 120; gun = Math.max(1, gun - 1); fx.jolt(12); fx.burst(ship.x, ship.y, PAL.paper, 16, 5); sfx.blip(110, 0.3, 'sawtooth');
    if (g.lives <= 0) g.over = true;
  };
  g.step = () => {
    t++;
    for (const s of stars) { s.y += s.s; if (s.y > H) { s.y = 0; s.x = rand() * W; } }
    if (g.over) return;
    if (banner > 0) banner--;
    if (invuln > 0) invuln--;
    flash = flash.filter((f) => --f.t > 0);
    const sp = 5;
    if (target) { ship.x += clamp(target.x - ship.x, -9, 9); ship.y += clamp(target.y - ship.y, -9, 9); }
    if (held.left) ship.x -= sp; if (held.right) ship.x += sp; if (held.up) ship.y -= sp; if (held.down) ship.y += sp;
    ship.x = clamp(ship.x, 16, W - 16); ship.y = clamp(ship.y, 300, H - 30);
    if (--fireT <= 0) {
      fireT = Math.max(7, 16 - rate * 3);
      for (const a of shotPattern(gun)) shots.push({ x: ship.x, y: ship.y - 14, vx: a * 9, vy: -9, w: 4, h: 12 });
      sfx.blip(900, 0.015, 'square', 0.015);
    }
    shots.forEach((s) => { s.x += s.vx; s.y += s.vy; });
    shots = shots.filter((s) => s.y > -20 && s.x > -10 && s.x < W + 10);
    for (const e of enemies) {
      e.t++;
      if (e.y < e.ty) e.y += e.boss ? 1 : 1.6;
      else if (e.boss) { e.x += e.vx; if (e.x < 60 || e.x > W - 60) e.vx = -e.vx; }
      else { e.x += Math.sin((e.t + e.ph * 6) / 40) * e.vx * 1.4; }
      e.x = clamp(e.x, e.w / 2, W - e.w / 2);
      if (e.y >= 0 && e.t % e.fe === (e.boss ? 0 : (e.ph * 13) % e.fe)) {
        if (e.boss) for (const a of [-0.35, -0.12, 0.12, 0.35]) bullets.push({ x: e.x, y: e.y + 20, vx: Math.sin(a) * 3, vy: Math.cos(a) * 3, w: 8, h: 8 });
        else bullets.push({ x: e.x, y: e.y + 12, vx: (ship.x - e.x) * 0.004, vy: 2.6 + g.wave * 0.05, w: 6, h: 10 });
      }
    }
    bullets.forEach((b) => { b.x += b.vx; b.y += b.vy; });
    bullets = bullets.filter((b) => b.y < H + 10 && b.x > -10 && b.x < W + 10);
    for (const s of shots) for (const e of enemies) {
      if (!s.dead && rectsOverlap({ x: s.x - 2, y: s.y - 6, w: 4, h: 12 }, { x: e.x - e.w / 2, y: e.y - e.h / 2, w: e.w, h: e.h })) {
        s.dead = true; e.hp--; flash.push({ x: e.x, y: e.y, r: e.w / 2, t: 5 });
        if (e.hp <= 0) {
          e.dead = true; fx.burst(e.x, e.y, e.boss ? PAL.clay : HULLS[e.ph % HULLS.length], e.boss ? 50 : 10, e.boss ? 8 : 3.6); fx.ring(e.x, e.y, PAL.paper, e.boss ? 90 : 26); if (e.boss) fx.jolt(14); g.score += e.boss ? 1000 + g.wave * 50 : 10 * g.wave; sfx.blip(e.boss ? 200 : 520, e.boss ? 0.3 : 0.05, 'sawtooth');
          if (e.boss || rand() < DROP_RATE) ups.push({ x: e.x, y: e.y, kind: 'PRS'[Math.floor(rand() * 3)] });
        }
      }
    }
    shots = shots.filter((s) => !s.dead); enemies = enemies.filter((e) => !e.dead);
    const hit = { x: ship.x - 9, y: ship.y - 9, w: 18, h: 18 };
    for (const b of bullets) if (rectsOverlap({ x: b.x - b.w / 2, y: b.y - b.h / 2, w: b.w, h: b.h }, hit)) { b.dead = true; hurt(); }
    for (const e of enemies) if (rectsOverlap({ x: e.x - e.w / 2, y: e.y - e.h / 2, w: e.w, h: e.h }, hit)) hurt();
    bullets = bullets.filter((b) => !b.dead);
    ups.forEach((u) => { u.y += 1.6; });
    for (const u of ups) if (Math.abs(u.x - ship.x) < 20 && Math.abs(u.y - ship.y) < 22) {
      u.dead = true; fx.ring(u.x, u.y, PAL.pine, 36); sfx.blip(880, 0.1, 'triangle');
      if (u.kind === 'P') gun = Math.min(3, gun + 1); else if (u.kind === 'R') rate = Math.min(3, rate + 1); else shield = 1; g.score += 25;
    }
    ups = ups.filter((u) => !u.dead && u.y < H + 10);
    if (enemies.length === 0 && !g.over) { g.score += g.wave * 100; g.cleared = true; g.over = true; g.stars = Math.max(1, g.lives); }
  };
  g.draw = (c, part = 1) => {
    const back = 1 - part;
    scene(c, 'starfall', (k) => {
      k.fillStyle = meta.field; k.fillRect(0, 0, W, H);
      k.fillStyle = shade(meta.field, 0.06); dot(k, 290, 150, 120); k.fillStyle = shade(meta.field, 0.12); dot(k, 300, 135, 84);
      k.fillStyle = shade(meta.field, 0.09); dot(k, 40, 470, 60); k.fillStyle = shade(meta.field, 0.16); k.beginPath(); k.ellipse(40, 470, 96, 14, -0.35, 0, 7); k.fill(); k.fillStyle = shade(meta.field, 0.09); k.beginPath(); k.arc(40, 470, 60, Math.PI * 0.89, Math.PI * 1.89); k.fill();
    });
    c.save(); fx.shift(c);
    c.fillStyle = PAL.paper;
    for (const s of stars) { c.globalAlpha = 0.25 + s.s / 2.4; const d = s.s > 1.1 ? 1.5 : 0.9; dot(c, s.x, s.y - s.s * back, d); }
    c.globalAlpha = 1;
    for (const e of enemies) {
      const hit = flash.some((f) => Math.abs(f.x - e.x) < 9 && Math.abs(f.y - e.y) < 9);
      if (e.boss) mothership(c, e.x, e.y, hit); else invader(c, e.x, e.y, HULLS[e.ph % HULLS.length], hit);
      if (e.max > 1 && e.hp < e.max) { const w = e.boss ? 90 : 26, y = e.y - (e.boss ? 46 : 21); c.fillStyle = shade(meta.field, -0.5); rr(c, e.x - w / 2, y, w, 5, 3); c.fillStyle = e.boss ? PAL.clay : PAL.pine; rr(c, e.x - w / 2, y, Math.max(5, w * (e.hp / e.max)), 5, 3); }
    }
    c.fillStyle = PAL.barley; for (const s of shots) rr(c, s.x - 2 - s.vx * back, s.y - 8 - s.vy * back, 4, 15, 2);
    for (const b of bullets) { const x = b.x - b.vx * back, y = b.y - b.vy * back; c.fillStyle = '#FF8F6B'; dot(c, x, y, b.w / 2 + 2.5); c.fillStyle = '#FFE3D2'; dot(c, x, y, b.w / 2 - 0.8); }
    for (const u of ups) { const y = u.y - 1.6 * back; block(c, u.x - 13, y - 13, 26, 26, PAL.pine, { r: 8 }); label(c, u.kind, u.x, y - 0.5, { size: 15, color: PAL.ink, align: 'center' }); }
    if (!(g.over && g.lives <= 0) && (invuln % 8 < 5 || calm)) {
      const f = calm ? 9 : 9 + (t % 6) * 1.4;
      c.fillStyle = PAL.clay; c.beginPath(); c.moveTo(ship.x - 5, ship.y + 13); c.lineTo(ship.x, ship.y + 14 + f); c.lineTo(ship.x + 5, ship.y + 13); c.fill();
      hero(c, ship.x, ship.y);
      if (shield) { c.strokeStyle = PAL.sky; c.lineWidth = 3; c.beginPath(); c.arc(ship.x, ship.y, 25, 0, 7); c.stroke(); }
    }
    fx.draw(c);
    c.restore();
    if (banner > 0 && !g.over && !g.still) { c.globalAlpha = Math.min(1, banner / 15); label(c, isBossWave(g.wave) ? `Wave ${g.wave}: boss` : `Wave ${g.wave}`, W / 2, 250, { size: 28, align: 'center' }); c.globalAlpha = 1; }
  };
  g.debug = () => ({ enemies: enemies.length, gun });
  return g;
}
