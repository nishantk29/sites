// Bas, drawn afresh for every picture so that knees, elbows and coat-tails bend instead of hinging. Forward is x, up is y.
import { MADE as M, hex, tone, mat } from './shape.js';
import { SMALL } from '../core/step.js';

export const COAT = hex('#CC4327'), CREAM = hex('#E9DCC2'), BOOT = hex('#2A2833'), CAP = hex('#22304D'), SKIN = hex('#C58B66'), HAIR = hex('#2B2023'), SCARF = hex('#F1BD45'), BRASS = hex('#E0AC48');
const mix = (a, b, t) => a + (b - a) * t, near = (a, b, k) => a + (b - a) * k;

export function makeBas() {
  let walk = 0, tuck = 0, air = 0, hang = 0, tilt = 0, scarf = null, land = 0;
  // a strip of cloth through points, w wide at each end, seen from both sides
  function cloth(s, pts, wide, c, z = 0) {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], a = mix(wide[0], wide[1], i / (pts.length - 1)) / 2, b = mix(wide[0], wide[1], (i + 1) / (pts.length - 1)) / 2, w = Math.sin(i * 1.3) * 0.02;
      s.quad([x0, y0, z + a], [x1, y1, z + b + w], [x1, y1, z - b + w], [x0, y0, z - a], c, 0, null, 20); s.quad([x0, y0 - 0.02, z - a], [x1, y1 - 0.02, z - b + w], [x1, y1 - 0.02, z + b + w], [x0, y0 - 0.02, z + a], tone(c, 0.8), 0, null, 20);
    }
  }
  // h: { x, y, v, vx, vy, mode, tuck, slope, a (how far round a wheel or a hook), done, daze }
  function draw(s, h, t, dt, calm) {
    const run = h.mode === 'run', flying = h.mode === 'air', still = h.v < 0.6 && run || h.mode === 'lift' || h.mode === 'spin';
    walk += (run || h.mode === 'wheel' ? h.v : 0) * dt / 60 / (0.42 + h.v * 0.028); if (land > 0) land = Math.max(0, land - dt / 14);
    tuck = near(tuck, h.tuck ? 1 : 0, 1 - 0.62 ** dt); air = near(air, flying ? 1 : 0, 1 - 0.7 ** dt); hang = near(hang, h.mode === 'hook' || h.mode === 'climb' ? 1 : 0, 1 - 0.6 ** dt);
    const want = h.mode === 'wheel' ? h.a : h.mode === 'hook' ? h.a * 0.7 : flying ? Math.max(-0.45, Math.min(0.4, h.vy / 34)) * (h.tuck ? 1.6 : 0.6) : Math.atan(h.slope || 0) * 0.85; tilt = Math.abs(want - tilt) > 3 ? want : near(tilt, want, 1 - 0.6 ** dt);
    s.with(mat.chain(mat.move(h.x, h.y, 0), mat.turnZ(tilt)));
    const pace = Math.min(1, h.v / 12), idle = still ? 1 : 0, lean = mix(mix(0.12 + pace * 0.28, -0.04, idle), 0.1, hang) * (1 - tuck) - tuck * 0.85, bob = Math.abs(Math.sin(walk)) * 0.09 * pace * (1 - tuck) * (1 - air);
    const hip = [mix(0, -0.12, tuck), mix(mix(0.84, 0.88, air) + bob - land * 0.16 + (idle ? Math.sin(t * 2.4) * 0.006 : 0), 0.33, tuck)], up = (d, o = 0) => [hip[0] + Math.sin(lean) * d + Math.cos(lean) * o, hip[1] + Math.cos(lean) * d - Math.sin(lean) * o];
    const chest = up(0.42), neck = up(0.6), head = up(0.8, 0.03 + tuck * 0.12);
    // legs: how far the thigh swings, and how far the knee folds
    for (const d of [0, 1]) {
      const p = walk + d * Math.PI, z = d ? 0.1 : -0.1, sw = Math.sin(p), lift = Math.max(0, Math.cos(p)); let th = (0.16 + sw * (0.55 + pace * 0.45)) * (1 - idle), kn = (0.18 + lift * (0.75 + pace * 1.05)) * (1 - idle);
      const rise = h.vy > 0; th = mix(th, d ? (rise ? 1.25 : 0.75) : (rise ? -0.45 : 0.15), air); kn = mix(kn, d ? (rise ? 1.5 : 0.5) : (rise ? 0.7 : 0.35), air); th = mix(th, d ? 1.35 : 1.75, tuck); kn = mix(kn, d ? 0.12 : 1.9, tuck); th = mix(th, d ? 0.5 : -0.1, hang); kn = mix(kn, d ? 0.9 : 0.4, hang);
      const knee = [hip[0] + Math.sin(th) * 0.43, hip[1] - Math.cos(th) * 0.43], sh = th - kn, ankle = [knee[0] + Math.sin(sh) * 0.4, knee[1] - Math.cos(sh) * 0.4], ft = sh + 1.45 - Math.max(0, -sw) * 0.5 * (1 - air) * (1 - tuck);
      if (!air && !tuck && ankle[1] < 0.07) ankle[1] = 0.07;
      s.tube([[hip[0], hip[1] + 0.03, z * 0.85, 0.125], [mix(hip[0], knee[0], 0.5), mix(hip[1], knee[1], 0.5), z, 0.112], [knee[0], knee[1], z, 0.088], [mix(knee[0], ankle[0], 0.35), mix(knee[1], ankle[1], 0.35), z, 0.084]], tone(CREAM, d ? 1 : 0.84), 0, { sides: 12, gloss: 15 });
      s.tube([[mix(knee[0], ankle[0], 0.3), mix(knee[1], ankle[1], 0.3), z, 0.092], [mix(knee[0], ankle[0], 0.75), mix(knee[1], ankle[1], 0.75), z, 0.08], [ankle[0], ankle[1], z, 0.072], [ankle[0] + Math.sin(ft) * 0.09, ankle[1] - Math.cos(ft) * 0.09 + 0.0, z, 0.07], [ankle[0] + Math.sin(ft) * 0.2, ankle[1] - Math.cos(ft) * 0.2, z, 0.052]], BOOT, 0, { sides: 12, gloss: 70 });
    }
    // coat, with two tails that lift as he gets faster
    s.tube([[hip[0], hip[1] - 0.05, 0, 0.175], [...up(0.12), 0, 0.17], [...up(0.3), 0, 0.195], [...chest, 0, 0.205], [...up(0.53), 0, 0.15]], COAT, 0, { sides: 18, gloss: 25 });
    const blow = mix(0.25 + pace * 0.75, 1.05, air) * (1 - tuck * 0.5) * (1 - idle * 0.8);
    for (const d of [0, 1]) { const pts = []; for (let i = 0; i <= 5; i++) { const q = i / 5, wave = calm ? 0 : Math.sin(t * 13 - i * 0.9 + d) * 0.05 * q * pace, a = 0.2 + blow * (0.95 + q * 0.35); pts.push([hip[0] - 0.12 - Math.sin(a) * 0.66 * q, hip[1] + 0.05 - Math.cos(a) * 0.66 * q + wave]); } cloth(s, pts, [0.2, 0.27], tone(COAT, d ? 1 : 0.86), d ? 0.09 : -0.09); }
    // satchel and strap, with the watch on the outside of it
    const bag = up(0.02, -0.02); s.tube([[...up(0.52, 0.05), -0.1, 0.022], [...up(0.36, 0.2), 0.05, 0.022], [...up(0.1, 0.12), 0.19, 0.022]], tone(BOOT, 1.4), 0, { sides: 6, caps: false }); s.with(mat.chain(mat.move(bag[0], bag[1], 0.23), mat.turnZ(-lean * 0.6 + (calm ? 0 : Math.sin(walk * 2) * 0.12 * pace)))); s.box(-0.17, -0.15, -0.05, 0.17, 0.12, 0.05, hex('#7A4A2C'), 0, { e: 0.03, gloss: 45 }); s.disc(0.105, 0.062, BRASS, M.metal, { sides: 20, gloss: 110 }); s.disc(0.082, 0.066, hex('#FFF3D6'), M.glow, { sides: 20 }); s.done();
    // arms
    for (const d of [0, 1]) {
      const z = d ? 0.235 : -0.235, p = walk + (d ? 0 : Math.PI), sw = Math.sin(p); let a = lean * 0.4 + sw * (0.35 + pace * 0.65) * (1 - idle), e = (1.35 + sw * 0.35) * (1 - idle) + 0.2 * idle;
      a = mix(a, d ? 1.7 : -1.2, air * (h.vy > 0 ? 0.85 : 0.6)); e = mix(e, d ? 0.7 : 0.5, air); a = mix(a, d ? -1.0 : 1.2, tuck); e = mix(e, 0.5, tuck); a = mix(a, 2.95, hang); e = mix(e, 0.12, hang); if (h.done) { a = mix(a, d ? 2.7 : 0.1, 1); e = 0.25; }
      const S = [...up(0.5), z], E = [S[0] + Math.sin(a) * 0.29, S[1] - Math.cos(a) * 0.29], H = [E[0] + Math.sin(a + e) * 0.27, E[1] - Math.cos(a + e) * 0.27], c = tone(COAT, d ? 1.05 : 0.8);
      s.tube([[S[0], S[1], z * 0.8, 0.095], [mix(S[0], E[0], 0.5), mix(S[1], E[1], 0.5), z, 0.082], [E[0], E[1], z * 1.04, 0.072], [mix(E[0], H[0], 0.75), mix(E[1], H[1], 0.75), z, 0.062]], c, 0, { sides: 12, gloss: 25 }); s.tube([[mix(E[0], H[0], 0.72), mix(E[1], H[1], 0.72), z, 0.045], [H[0], H[1], z, 0.055]], SKIN, 0, { sides: 10 });
    }
    // neck, head, flat cap
    s.tube([[...neck, 0, 0.075], [...up(0.7, 0.02), 0, 0.07]], SKIN, 0, { sides: 10 }); s.with(mat.chain(mat.move(head[0], head[1], 0), mat.turnZ(-lean * 0.55 - tuck * 0.15 - tilt * 0.35)));
    s.with(mat.size(1, 1.08, 0.92)).ball(0.165, SKIN, 0, { sides: 20, rows: 14, gloss: 30 }).done(); s.at(-0.035, 0.02, 0).with(mat.size(1, 1, 0.98)).ball(0.166, HAIR, 0, { sides: 18, rows: 12, gloss: 45 }).done().done(); s.at(0.155, -0.02, 0).ball(0.035, tone(SKIN, 0.95), 0, { sides: 8, rows: 6 }).done();
    for (const z of [-0.062, 0.062]) s.at(0.146, 0.03, z).ball(0.019, hex('#17151C'), 0, { sides: 8, rows: 6, gloss: 120 }).done();
    s.with(mat.chain(mat.move(-0.005, 0.085, 0), mat.turnZ(-0.12))); s.lathe([[0.172, -0.02], [0.2, 0.02], [0.195, 0.07], [0.13, 0.115], [0.02, 0.13]], CAP, 0, { sides: 20, gloss: 20 }); s.with(mat.chain(mat.move(0.13, -0.005, 0), mat.size(0.13, 0.022, 0.13))).ball(1, tone(CAP, 0.85), 0, { sides: 16, rows: 8 }).done(); s.done(); s.done();
    s.with(mat.chain(mat.move(...up(0.6), 0), mat.turnZ(-lean))).lathe([[0.1, -0.05], [0.135, -0.03], [0.14, 0.03], [0.1, 0.055]], SCARF, 0, { sides: 14 }).done();
    s.done();
    // the scarf trails through the air behind, each piece dragged by the one before
    const c = Math.cos(tilt), n = Math.sin(tilt), tie = up(0.6, -0.08), X = h.x + tie[0] * c - tie[1] * n, Y = h.y + tie[0] * n + tie[1] * c, LINK = 0.17;
    if (!scarf || Math.hypot(scarf[0][0] - X, scarf[0][1] - Y) > 4) scarf = Array.from({ length: 7 }, (_, i) => [X - i * LINK, Y]);
    scarf[0] = [X, Y]; for (let i = 1; i < scarf.length; i++) { const q = scarf[i], p = scarf[i - 1]; q[0] -= (0.05 + pace * 0.05) * dt; q[1] += (calm ? -0.02 : Math.sin(t * 15 - i * 1.1) * 0.022 * (0.3 + pace) - 0.022) * dt; const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; q[0] = p[0] + dx / l * LINK; q[1] = p[1] + dy / l * LINK; }
    cloth(s, scarf, [0.13, 0.19], SCARF, 0.03);
  }
  return { draw, thud: (k) => { land = Math.min(1, k); }, high: () => mix(1.75, SMALL, tuck), reset() { scarf = null; tilt = 0; tuck = 0; } };
}

// Somebody standing: a townsperson in a coat. up: an arm in the air
export function person(s, { coat, legs = hex('#3A3B47'), hat = null, skin = SKIN, hair = HAIR, up = false, skirt = false, tall = 1, umbrella = null }) {
  s.with(mat.size(tall)); const c = coat;
  if (skirt) s.lathe([[0.3, 0.1], [0.27, 0.5], [0.17, 0.95]], c, 0, { sides: 16, gloss: 20 }); else for (const z of [-0.09, 0.09]) { s.tube([[0, 0.8, z, 0.1], [0.01, 0.45, z, 0.085], [0, 0.12, z, 0.075]], legs, 0, { sides: 10 }); s.tube([[0, 0.06, z, 0.06], [0.13, 0.05, z, 0.05]], BOOT, 0, { sides: 8 }); }
  s.tube([[0, skirt ? 0.9 : 0.72, 0, 0.185], [0, 1.0, 0, 0.175], [0, 1.25, 0, 0.2], [0, 1.4, 0, 0.14]], c, 0, { sides: 16, gloss: 20 });
  s.tube([[0, 1.36, -0.21, 0.08], [0.03, 1.1, -0.27, 0.07], [0.14, 0.92, -0.22, 0.055]], tone(c, 0.92), 0, { sides: 10 }); s.tube(up ? [[0, 1.36, 0.21, 0.08], [0.1, 1.58, 0.3, 0.07], [0.14, 1.86, 0.27, 0.055]] : [[0, 1.36, 0.21, 0.08], [0.06, 1.12, 0.28, 0.07], [0.26, 1.16, 0.2, 0.055]], tone(c, 1.05), 0, { sides: 10 }); s.at(...(up ? [0.15, 1.92, 0.27] : [0.31, 1.17, 0.19])).ball(0.055, skin, 0, { sides: 8, rows: 6 }).done();
  s.at(0, 1.6, 0); s.tube([[0, -0.18, 0, 0.065], [0, -0.05, 0, 0.065]], skin, 0, { sides: 8 }); s.ball(0.15, skin, 0, { sides: 16, rows: 10, y: 1.08 }); s.at(-0.03, 0.025, 0).ball(0.152, hair, 0, { sides: 16, rows: 10 }).done(); if (hat === 'flat') s.at(0, 0.07, 0).lathe([[0.19, -0.01], [0.19, 0.05], [0.1, 0.1], [0.01, 0.11]], tone(c, 0.6), 0, { sides: 16 }).done(); else if (hat === 'top') s.at(0, 0.09, 0).lathe([[0.25, 0], [0.25, 0.02], [0.15, 0.03], [0.16, 0.26], [0.16, 0.26], [0.01, 0.27]], BOOT, 0, { sides: 18, gloss: 60 }).done(); else if (hat === 'sun') s.at(0, 0.09, 0).lathe([[0.31, -0.02], [0.3, 0.01], [0.15, 0.03], [0.13, 0.12], [0.01, 0.13]], CREAM, 0, { sides: 20 }).done(); else s.at(-0.12, 0.12, 0).ball(0.075, hair, 0, { sides: 10, rows: 8 }).done(); s.done();
  s.done(); return s;
}
export { mat };
