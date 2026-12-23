// Starfall: a vertical shooter with waves, a boss every fifth wave and upgrades. Original code and art.
import { W, H, PAL, clamp, rng, rectsOverlap, label } from '../engine.js';

export const meta = {
  id: 'starfall', name: 'Starfall', accent: PAL.lilac,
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

export function create({ level = 1, rand = rng(Date.now()), sfx = { blip() {} }, calm = false, best = 0 } = {}) {
  const g = { score: 0, over: false, best, wave: level - 1, lives: 3, cleared: false, stars: 0 };
  const ship = { x: W / 2, y: 480, w: 26, h: 26 };
  let enemies = [], shots = [], bullets = [], ups = [], stars = [], held = {}, fireT = 0, gun = startGun(level), rate = 0, shield = 0, invuln = 0, banner = 0, flash = [], t = 0, shake = 0, target = null;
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
    g.lives--; invuln = 120; gun = Math.max(1, gun - 1); if (!calm) shake = 12; sfx.blip(110, 0.3, 'sawtooth');
    if (g.lives <= 0) g.over = true;
  };
  g.step = () => {
    t++;
    for (const s of stars) { s.y += s.s; if (s.y > H) { s.y = 0; s.x = rand() * W; } }
    if (g.over) return;
    if (banner > 0) banner--;
    if (shake > 0) shake--;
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
      else { e.x += Math.sin((e.t + e.ph * 20) / 40) * e.vx * 1.4; }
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
          e.dead = true; g.score += e.boss ? 1000 + g.wave * 50 : 10 * g.wave; sfx.blip(e.boss ? 200 : 520, e.boss ? 0.3 : 0.05, 'sawtooth');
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
      u.dead = true; sfx.blip(880, 0.1, 'triangle');
      if (u.kind === 'P') gun = Math.min(3, gun + 1); else if (u.kind === 'R') rate = Math.min(3, rate + 1); else shield = 1; g.score += 25;
    }
    ups = ups.filter((u) => !u.dead && u.y < H + 10);
    if (enemies.length === 0 && !g.over) { g.score += g.wave * 100; g.cleared = true; g.over = true; g.stars = Math.max(1, g.lives); }
  };
  g.draw = (c) => {
    c.fillStyle = PAL.ink; c.fillRect(0, 0, W, H);
    c.save();
    if (shake > 0) c.translate((rand() - 0.5) * shake, (rand() - 0.5) * shake);
    c.fillStyle = PAL.iron;
    for (const s of stars) { c.globalAlpha = 0.25 + s.s / 2.4; c.fillRect(s.x, s.y, s.s > 1 ? 2 : 1, s.s > 1 ? 2 : 1); }
    c.globalAlpha = 1;
    for (const e of enemies) {
      c.fillStyle = e.boss ? PAL.clay : PAL.lilac;
      c.beginPath();
      if (e.boss) { c.moveTo(e.x - 45, e.y - 10); c.lineTo(e.x, e.y + 25); c.lineTo(e.x + 45, e.y - 10); c.lineTo(e.x + 25, e.y - 25); c.lineTo(e.x - 25, e.y - 25); }
      else { c.moveTo(e.x - 12, e.y - 9); c.lineTo(e.x + 12, e.y - 9); c.lineTo(e.x, e.y + 11); }
      c.closePath(); c.fill();
      if (e.max > 1) { c.fillStyle = PAL.paper; c.fillRect(e.x - e.w / 2, e.y - e.h / 2 - 7, e.w * (e.hp / e.max), 3); }
    }
    c.fillStyle = PAL.paper; for (const f of flash) { c.beginPath(); c.arc(f.x, f.y, f.r, 0, 7); c.fill(); }
    c.fillStyle = PAL.barley; for (const s of shots) c.fillRect(s.x - 2, s.y - 6, 4, 12);
    c.fillStyle = PAL.clay; for (const b of bullets) { c.beginPath(); c.arc(b.x, b.y, b.w / 2 + 1, 0, 7); c.fill(); }
    for (const u of ups) { c.fillStyle = PAL.pine; c.beginPath(); c.roundRect(u.x - 11, u.y - 11, 22, 22, 4); c.fill(); label(c, u.kind, u.x, u.y + 1, { size: 15, color: PAL.ink, align: 'center' }); }
    if (!g.over && (invuln % 8 < 5 || calm)) {
      c.fillStyle = PAL.paper; c.beginPath(); c.moveTo(ship.x, ship.y - 15); c.lineTo(ship.x + 13, ship.y + 13); c.lineTo(ship.x, ship.y + 7); c.lineTo(ship.x - 13, ship.y + 13); c.closePath(); c.fill();
      if (shield) { c.strokeStyle = PAL.sky; c.lineWidth = 2; c.beginPath(); c.arc(ship.x, ship.y, 20, 0, 7); c.stroke(); }
    }
    c.restore();
    if (banner > 0 && !g.over) label(c, isBossWave(g.wave) ? `Wave ${g.wave}: boss` : `Wave ${g.wave}`, W / 2, 250, { size: 28, align: 'center' });
  };
  g.debug = () => ({ enemies: enemies.length, gun });
  return g;
}
