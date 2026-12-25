// Odo the locksmith, and the four small machines that keep the rooms. Forward is x, up is y. Odo is drawn afresh for
// every picture so that knees and elbows bend; the machines are made once and moved about.
import { Shape, MADE as M, hex, tone, mat } from './shape.js';
import { IVORY, INK, RED, GOLD, TOOL, key, hook } from './things.js';

const { move, turnX, turnY, turnZ, size, chain } = mat, mix = (a, b, t) => a + (b - a) * t;
const ODO = { coat: IVORY, apron: hex('#A2522A'), legs: hex('#33406B'), boot: hex('#2A211F'), skin: hex('#C48A60'), hair: hex('#33201B'), scarf: RED };
const COPY = { coat: hex('#2A2C36'), apron: hex('#5A606E'), legs: hex('#1B1D25'), boot: hex('#111218'), skin: hex('#D5DCE4'), hair: hex('#0F1014'), scarf: hex('#8E98A8') };

// h: { walk, moving, swing (18 to 0), guard, reach, hurt, lost, has: tools carried }
export function odo(s, h, t, calm, copy = false) {
  const c = copy ? COPY : ODO, go = h.moving, w = h.walk * 5.4, bob = Math.abs(Math.sin(w)) * 0.035 * go + (calm ? 0 : Math.sin(t * 2.2) * 0.006 * (1 - go)), lean = 0.10 * go + (h.swing ? 0.12 : 0), fall = h.lost ? Math.min(1, h.lost / 22) : 0;
  s.with(chain(move(0, 0.05 * fall, 0), turnZ(-1.35 * fall)));
  for (const d of [-1, 1]) { const a = Math.sin(w + (d > 0 ? Math.PI : 0)) * 0.75 * go, lift = Math.max(0, Math.cos(w + (d > 0 ? Math.PI : 0))) * 0.09 * go, k = [Math.sin(a) * 0.13 + 0.03, 0.22 + lift, d * 0.085], f = [Math.sin(a) * 0.2, 0.06 + lift, d * 0.085]; s.tube([[0, 0.36 + bob, d * 0.07, 0.075], [...k, 0.062], [...f, 0.052]], c.legs, M.cloth, { sides: 9 }); s.tube([[f[0] - 0.03, f[1] - 0.01, f[2], 0.055], [f[0] + 0.09, f[1] - 0.018, f[2], 0.045]], c.boot, 0, { sides: 8, gloss: 70 }); }
  s.with(chain(move(0, 0.34 + bob, 0), turnZ(-lean), size(1.08)));
  s.lathe([[0.19, -0.05], [0.185, 0.02], [0.155, 0.12], [0.165, 0.27], [0.13, 0.35], [0.06, 0.38]], c.coat, M.cloth, { sides: 20, gloss: 15 });
  s.with(size(1.05, 1, 1)).lathe([[0.194, -0.045], [0.188, 0.02], [0.160, 0.12], [0.162, 0.2]], c.apron, M.cloth, { sides: 12, from: -1.05, to: 1.05, gloss: 45 }).done(); s.lathe([[0.166, 0.10], [0.174, 0.11], [0.172, 0.145], [0.164, 0.15]], INK, 0, { sides: 18, gloss: 70 }); s.at(0.165, 0.125, 0).ball(0.028, GOLD, M.metal, { sides: 8, rows: 6 }).done();
  s.lathe([[0.09, 0.33], [0.115, 0.35], [0.112, 0.39], [0.075, 0.41]], c.scarf, M.cloth, { sides: 14 });
  // the ring of keys, slung across the back
  s.with(chain(move(-0.21, 0.16, 0), turnZ(-0.30 - Math.sin(w * 2) * 0.05 * go), turnY(Math.PI / 2))); s.ring(0.165, 0.198, -0.016, 0.016, copy ? c.scarf : GOLD, M.metal, { steps: 26, gloss: 100 }); for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k - 2.5) * 0.42 + Math.sin(w * 2 + k) * 0.10 * go; s.with(chain(move(Math.cos(a) * 0.18, Math.sin(a) * 0.18, 0), turnZ(a + Math.PI / 2))); key(s, copy ? c.apron : k % 2 ? hex('#C9D6E0') : GOLD, 0.5, 2); s.done(); } s.done();
  // arms: the pick in one hand, the bar or the lamp in the other
  const sw = h.swing ? 1 - h.swing / 18 : -1, reach = h.reach ? Math.sin(h.reach / 14 * Math.PI) : 0, sweep = sw >= 0 ? mix(-1.7, 1.5, Math.min(1, Math.max(0, (sw - 0.12) / 0.45))) : 0, arm = Math.sin(w) * 0.12 * go;
  { const S = [0, 0.30, 0.17], H = sw >= 0 ? [Math.cos(sweep) * 0.36, 0.20, 0.10 + Math.sin(sweep) * -0.34] : [mix(0.13 + arm, 0.36, reach), mix(0.10, 0.18, reach), mix(0.25, 0.10, reach)], E = [(S[0] + H[0]) / 2 - 0.02, (S[1] + H[1]) / 2 - 0.05, (S[2] + H[2]) / 2 + 0.05]; s.tube([[...S, 0.068], [...E, 0.055], [...H, 0.045]], c.coat, M.cloth, { sides: 9 }); s.at(...H).ball(0.05, c.skin, 0, { sides: 9, rows: 7 }).done(); s.with(chain(move(...H), turnY(sw >= 0 ? sweep * 0.9 : 0.25), turnZ(sw >= 0 ? 0.05 : -0.45 + reach * 0.4), size(sw >= 0 ? 1.15 : 0.8))); hook(s, copy ? c.apron : undefined); s.done(); }
  { const S = [0, 0.30, -0.17], H = h.guard ? [0.27, 0.24, -0.04] : [0.10 - arm, 0.11, -0.26], E = [(S[0] + H[0]) / 2 - 0.02, (S[1] + H[1]) / 2 - 0.05, (S[2] + H[2]) / 2 - 0.05]; s.tube([[...S, 0.068], [...E, 0.055], [...H, 0.045]], c.coat, M.cloth, { sides: 9 }); s.at(...H).ball(0.05, c.skin, 0, { sides: 9, rows: 7 }).done(); if (h.guard) { s.with(chain(move(0.33, 0.25, 0), turnY(Math.PI / 2), turnX(0.2))); TOOL.bar(s); s.done(); } else if (h.has?.includes('lamp')) { s.with(chain(move(H[0] + 0.02, H[1] - 0.15, H[2]), size(0.72))); TOOL.lamp(s); s.done(); } else if (h.has?.includes('bar')) { s.with(chain(move(H[0], H[1] - 0.02, H[2]), turnZ(-0.5), size(0.75))); TOOL.bar(s); s.done(); } }
  // head: hair, a nose, and a loupe on a band
  s.with(chain(move(0.015, 0.53, 0), turnZ(lean * 0.6))); s.with(size(1, 1.05, 0.96)).ball(0.148, c.skin, 0, { sides: 18, rows: 12, gloss: 25 }).done(); s.at(-0.035, 0.03, 0).ball(0.152, c.hair, M.cloth, { sides: 18, rows: 12 }).done(); s.at(0.145, -0.02, 0).ball(0.03, tone(c.skin, 0.93), 0, { sides: 8, rows: 6 }).done();
  for (const z of [-0.055, 0.055]) s.at(0.132, 0.022, z).ball(0.017, copy ? hex('#FFFFFF') : INK, copy ? M.glow : 0, { sides: 7, rows: 5, gloss: 120 }).done();
  s.with(turnZ(0.32)).lathe([[0.158, 0.03], [0.164, 0.045], [0.158, 0.07]], c.boot, 0, { sides: 20 }).done(); s.with(chain(move(0.135, 0.115, 0.035), turnZ(-0.75))).lathe([[0.055, -0.02], [0.06, 0.05], [0.05, 0.06], [0.045, 0.05]], copy ? c.scarf : GOLD, M.metal, { sides: 14, gloss: 100 }).lathe([[0.045, 0.045], [0, 0.055]], hex('#BFE8F2'), M.metal, { sides: 12, gloss: 127 }).done();
  s.done(); s.done(); s.done(); return s;
}

const STEEL = hex('#BCC8D2'), GUN = hex('#4E5763');
export function eyes(s, x, y, w = 0.09, r = 0.032, c = hex('#FFE08A')) { for (const z of [-w, w]) s.at(x, y, z).ball(r, c, M.glow, { sides: 8, rows: 6 }).done(); return s; }
// A cog laid flat: n teeth of height e round a wheel of radius r
export function cog(s, r, n, y0, y1, c, made = M.metal, e = 0.06, hole = 0) {
  const pts = []; for (let k = 0; k < n; k++) for (const [d, q] of [[0, r], [0.22, r + e], [0.5, r + e], [0.72, r]]) { const a = (k + d) / n * Math.PI * 2; pts.push([Math.cos(a) * q, Math.sin(a) * q]); }
  for (let k = 0; k < pts.length; k++) { const a = pts[k], b = pts[(k + 1) % pts.length]; s.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], tone(c, 0.8), made, null, 70); const A = Math.atan2(a[1], a[0]), B = Math.atan2(b[1], b[0]); for (const p of [a, b, [Math.cos(B) * hole, Math.sin(B) * hole], a, [Math.cos(B) * hole, Math.sin(B) * hole], [Math.cos(A) * hole, Math.sin(A) * hole]]) s.v(p[0], y1, p[1], 0, 1, 0, c, made, p[0] * 2, p[1] * 2, 70); }
  return s;
}
export const MACHINE = {
  // a ratchet wheel on four legs that hops after you
  clicker: (s) => { cog(s, 0.27, 11, 0.16, 0.30, GOLD, M.metal, 0.07); s.at(0, 0.30, 0).lathe([[0.2, 0], [0.19, 0.05], [0.1, 0.12], [0, 0.13]], hex('#7E2B22'), M.lacquer, { sides: 20 }).done(); for (const a of [0.7, 2.4, -0.7, -2.4]) s.tube([[Math.cos(a) * 0.2, 0.2, Math.sin(a) * 0.2, 0.035], [Math.cos(a) * 0.36, 0.17, Math.sin(a) * 0.36, 0.028], [Math.cos(a) * 0.38, 0.02, Math.sin(a) * 0.38, 0.022]], GUN, M.metal, { sides: 7 }); s.tube([[0.22, 0.26, 0, 0.06], [0.4, 0.22, 0, 0.03]], STEEL, M.metal, { sides: 8 }); eyes(s, 0.2, 0.38, 0.075, 0.03); },
  // a drum with its pins sticking out, rolling up and down
  tumbler: (s) => { s.with(turnX(Math.PI / 2)).lathe([[0, -0.4], [0.27, -0.4], [0.29, -0.37], [0.29, -0.3], [0.29, -0.3], [0.26, -0.28], [0.26, 0.28], [0.29, 0.3], [0.29, 0.3], [0.29, 0.37], [0.27, 0.4], [0, 0.4]], STEEL, M.metal, { sides: 26, gloss: 80 }).done(); for (let k = 0; k < 14; k++) { const a = k * 2.4, z = (k % 5 - 2) * 0.11; s.at(Math.cos(a) * 0.27, Math.sin(a) * 0.27, z).ball(0.055, RED, M.lacquer, { sides: 8, rows: 6 }).done(); } },
  // a tall pin behind a shield: no way through from the front
  sentry: (s) => { s.lathe([[0.27, 0], [0.29, 0.04], [0.24, 0.10], [0.16, 0.16], [0.17, 0.55], [0.22, 0.62], [0.22, 0.72], [0.14, 0.82], [0.12, 0.92], [0, 0.97]], [STEEL, STEEL, GUN, GUN, GUN, STEEL, STEEL, STEEL, STEEL, STEEL], M.metal, { sides: 22, gloss: 80 }); eyes(s, 0.2, 0.67, 0.07, 0.03, hex('#FF9A5A')); },
  shield: (s) => { s.lathe([[0.36, 0.08], [0.38, 0.12], [0.38, 0.6], [0.36, 0.66], [0.33, 0.66], [0.33, 0.08]], hex('#2F4C86'), M.lacquer, { sides: 16, from: -0.95, to: 0.95, gloss: 110 }); s.lathe([[0.385, 0.32], [0.41, 0.34], [0.41, 0.4], [0.385, 0.42]], GOLD, M.metal, { sides: 16, from: -0.95, to: 0.95 }); s.at(0.4, 0.37, 0).ball(0.075, GOLD, M.metal, { sides: 12, rows: 8 }).done(); },
  // a coiled spring with a cup on top
  thrower: (s) => { s.lathe([[0.3, 0], [0.32, 0.04], [0.28, 0.1], [0, 0.1]], GUN, M.metal, { sides: 22 }); const P = []; for (let k = 0; k <= 44; k++) { const a = k / 44 * Math.PI * 7; P.push([Math.cos(a) * 0.18, 0.1 + k / 44 * 0.42, Math.sin(a) * 0.18, 0.03]); } s.tube(P, STEEL, M.metal, { sides: 6, gloss: 90 }); },
  cup: (s) => { s.lathe([[0.05, 0], [0.24, 0.08], [0.27, 0.2], [0.23, 0.2], [0.17, 0.1], [0, 0.08]], GOLD, M.metal, { sides: 22, gloss: 90 }); s.at(0, 0.18, 0).ball(0.13, RED, M.lacquer, { sides: 14, rows: 10 }).done(); eyes(s, 0.25, 0.1, 0.07, 0.03); },
};
export function placeFoes(out, s, things, time, dt, calm) {
  for (const f of s.foes) {
    const m = out.stand(f.x, f.y), hit = f.hurt > 0 ? { tint: [1, 0.75, 0.5, Math.min(0.7, f.hurt / 16)] } : {}, get = (n) => things.make(`m${n}`, MACHINE[n]), face = turnY(-f.a); out.shade(f.x, f.y, 0.4);
    if (f.kind === 'clicker') { const j = f.mode === 'hop' ? Math.sin(Math.min(1, f.t / 16) * Math.PI) * 0.3 : 0, sq = f.awake && f.mode === 'wait' ? Math.max(0, (f.t - 34) / 24) * 0.2 : 0; out.list.push({ f: get('clicker'), m: chain(m, move(0, j, 0), face, size(1, 1 - Math.min(0.25, sq), 1)), glow: 0.03, ...hit }); }
    else if (f.kind === 'tumbler') { f.spin = (f.spin || 0) - (s.mode === 'play' && f.t !== f.was ? 0.15 * dt : 0); f.was = f.t; out.list.push({ f: get('tumbler'), m: chain(m, move(0, 0.3, 0), face, turnZ(f.spin)), glow: 0.03, ...hit }); }
    else if (f.kind === 'sentry') { const up = f.mode === 'raise' ? Math.min(1, f.t / 20) : 0, open = f.mode === 'open' || f.mode === 'rest' ? 1 : 0, back = f.mode === 'lunge' ? -0.12 : up * 0.12; out.list.push({ f: get('sentry'), m: chain(m, face, turnZ(back)), glow: 0.03 + up * 0.35, ...hit }, { f: get('shield'), m: chain(m, face, turnY(open * 1.5), move(0, up * 0.12, 0)), glow: 0.04, ...hit }); }
    else { const v = Math.min(1, f.t / 105), q = v > 0.75 ? 1 - (v - 0.75) * 1.7 : 1 + Math.max(0, 0.25 - v) * 0.8; out.list.push({ f: get('thrower'), m: chain(m, face, size(1, q, 1)), glow: 0.03, ...hit }, { f: get('cup'), m: chain(m, face, move(0, 0.5 * q, 0)), glow: 0.03 + Math.max(0, v - 0.75) * 1.6, ...hit }); }
  }
}

