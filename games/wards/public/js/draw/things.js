// Everything that stands in a lock and does something: levers, doors, plates, keys, lamps, mirrors and weights.
import { Shape, MADE as M, hex, tone, mat } from './shape.js';
import { METAL, LOOKS, MARKS, linkOf } from './looks.js';
import { holds, look, light, pull } from '../core/logic.js';

const { move, turnX, turnY, turnZ, size, chain } = mat;
const near = (a, b, k) => a + (b - a) * k;
export const IVORY = hex('#F1E6CE'), INK = hex('#1C1A20'), RED = hex('#D8432E'), WOOD = hex('#8A5534'), GOLD = hex('#F0BC55'), FLAME = [1, 0.62, 0.24];

// one letter or mark from the sheet, lying flat and read from below
export function glyph(s, n, cx, cz, w, y, c) {
  const u = (n % 8) / 8, v = Math.floor(n / 8) / 4, e = 0.004, q = [[-1, -1, u + e, v + e], [-1, 1, u + e, v + 0.25 - e], [1, 1, u + 0.125 - e, v + 0.25 - e], [1, -1, u + 0.125 - e, v + e]];
  for (const i of [0, 1, 2, 0, 2, 3]) { const [a, b, U, W] = q[i]; s.v(cx + a * w / 2, y, cz + b * w / 2, 0, 1, 0, c, M.glyph, U, W, 30); }
  return s;
}
// a key standing up, its ring at the top: used for everything from a small key to the ones that open the great doors
export function key(s, c, k = 1, teeth = 2, made = M.metal) {
  s.with(size(k)); s.ring(0.085, 0.14, -0.022, 0.022, c, made, { steps: 24, gloss: 90 }); s.with(turnX(Math.PI)).ring(0.085, 0.14, -0.022, 0.022, c, made, { steps: 24, gloss: 90 }).done();
  s.tube([[0, -0.13, 0, 0.026], [0, -0.44, 0, 0.026]], c, made, { sides: 10, gloss: 90 }); s.lathe([[0.02, -0.19], [0.045, -0.175], [0.045, -0.155], [0.02, -0.14]], c, made, { sides: 12, gloss: 90 });
  for (let i = 0; i < teeth; i++) s.box(0, -0.43 + i * 0.085, -0.018, 0.10 + (i % 2) * 0.035, -0.385 + i * 0.085, 0.018, c, made, { e: 0.006, gloss: 90 });
  return s.done();
}
export function hook(s, c = hex('#D9E1E8')) { return s.tube([[0, 0, 0, 0.022], [0.34, 0.01, 0, 0.018], [0.52, 0.03, 0, 0.015], [0.60, 0.10, 0, 0.012]], c, M.metal, { sides: 7, gloss: 100 }); }
export const TOOL = {
  bar: (s) => s.box(-0.32, -0.035, -0.035, 0.32, 0.035, 0.035, hex('#B9C4CE'), M.metal, { e: 0.015, gloss: 90 }).box(0.24, -0.04, -0.08, 0.33, 0.04, 0.08, RED, M.lacquer, { e: 0.015 }),
  lamp: (s) => s.lathe([[0.10, -0.14], [0.13, -0.12], [0.12, -0.07]], GOLD, M.metal, { sides: 14 }).lathe([[0.075, -0.07], [0.09, 0.02], [0.06, 0.10]], hex('#FFD98A'), M.glow, { sides: 14 }).lathe([[0.11, 0.09], [0.10, 0.12], [0.03, 0.17], [0, 0.18]], GOLD, M.metal, { sides: 14 }).with(move(0, 0.19, 0)).ring(0.05, 0.068, -0.01, 0.01, GOLD, M.metal, { steps: 16 }).done(),
  magnet: (s) => { s.ring(0.09, 0.19, -0.05, 0.05, RED, M.lacquer, { a0: 0, a1: Math.PI, steps: 16 }); for (const x of [-1, 1]) s.box(x * 0.14 - 0.05, -0.12, -0.05, x * 0.14 + 0.05, 0, 0.05, RED, M.lacquer).box(x * 0.14 - 0.05, -0.2, -0.05, x * 0.14 + 0.05, -0.12, 0.05, hex('#DCE4EA'), M.metal); return s; },
  file: (s) => s.box(-0.05, -0.05, -0.02, 0.05, 0.28, 0.02, hex('#AEB8C1'), M.brushed, { e: 0.012 }).tube([[0, -0.08, 0, 0.045], [0, -0.26, 0, 0.055]], WOOD, M.wood, { sides: 10 }),
  mirror: (s) => { s.with(turnX(-0.25)).disc(0.17, 0.02, hex('#E8F4FA'), M.metal, { gloss: 127 }).ring(0.165, 0.205, -0.03, 0.03, GOLD, M.metal, { steps: 26 }).done(); return s.tube([[0, -0.2, 0, 0.03], [0, -0.36, 0, 0.035]], GOLD, M.metal, { sides: 9 }); },
};

export function makeThings(p, gfx) {
  const lock = p.lock, metal = METAL[lock.metal], skin = LOOKS[lock.id], wall = hex(skin.wall), dark = tone(metal, 0.45), models = {}, kept = [];
  const keep = (s) => { const f = gfx.keep(s); kept.push(f); return f; }, make = (name, fn) => (models[name] ||= (() => { const s = new Shape(2000); fn(s); return keep(s); })());
  const plinth = (s, h = 0.34, r = 0.27) => s.lathe([[r + 0.05, 0], [r + 0.05, 0.05], [r, 0.075], [r - 0.05, 0.10], [r - 0.07, h - 0.08], [r, h - 0.05], [r, h - 0.05], [r, h - 0.015], [r - 0.02, h], [0, h]], metal, M.metal, { sides: 24, gloss: 85 });
  const alight = new Map(), ease = (k, to, v) => { const a = alight.get(k) ?? to, b = a + (to - a) * v; alight.set(k, b); return b; };
  const terms = (cond) => cond.split('|')[0].split('&').map((t) => /^(\w+)(:|!=|=|<|>)(\w+)$/.exec(t).slice(1)); // what a door is waiting for
  const list = [], pulls = [], letters = new Shape(8000);
  p.thing.forEach((t, i) => { if (!t) return; if (t.type === 'letter') { const { x, y } = t; letters.box(x - 0.45, -0.02, y - 0.45, x + 0.45, 0.035, y + 0.45, IVORY, M.lacquer, { e: 0.03, skip: 'd' }); glyph(letters, t.ch.charCodeAt(0) - 65, x, y, 0.82, 0.04, INK); } else if (t.type === 'pull') pulls.push(i); else list.push(i); });
  p.base.forEach((k, i) => { if (!p.thing[i] && (k === 'bench' || k === 'clasp' || k === 'grate')) list.push(i); });
  const words = letters.n ? keep(letters) : null, found = [...p.coins, ...p.labels, ...list.filter((i) => p.thing[i]?.type === 'tool')];
  // a door runs between the walls on either side of it
  const across = (i) => { const x = i % p.w, y = Math.floor(i / p.w), solid = (a, b) => ['wall', 'gate', 'clasp', 'grate', 'lens'].includes(p.base[b * p.w + a]) || !!p.thing[b * p.w + a]?.if; return (solid(x - 1, y) ? 1 : 0) + (solid(x + 1, y) ? 1 : 0) >= (solid(x, y - 1) ? 1 : 0) + (solid(x, y + 1) ? 1 : 0); };

  // g(i): the matrix that puts something at home square i where it is now. y(i): how high its floor is
  function place(out, s, G, time, dt, calm) {
    const L = s.L, k = Math.min(1, dt * 0.16), { lamps, dots } = out, put = (f, m, more = {}) => out.list.push({ f, m, ...more });
    if (words) put(words);
    for (const i of pulls) { const t = p.thing[i], x = i % p.w, y = Math.floor(i / p.w), c = look(p, L, x, y), d = pull(p, L, c); put(make('belt', (q) => { for (const [a, b, u, v] of [[-1, -1, 0.5, 0], [-1, 1, -0.5, 0], [1, 1, -0.5, 1], [-1, -1, 0.5, 0], [1, 1, -0.5, 1], [1, -1, 0.5, 1]]) q.v(a * 0.47, 0.03, b * 0.47, 0, 1, 0, dark, M.belt, u, v, 60); }), chain(G(i), turnY(-(d < 0 ? t.dir : d) * Math.PI / 2)), { glow: calm ? 0 : 0.9, flat: true }); }
    const lit = new Set(light(p, L).lit);
    for (const i of list) {
      const t = p.thing[i], kind = p.base[i], m = G(i);
      if (kind === 'bench') { // a round mat to work on: the brass ring lights where you last stopped
        const on = ease(`b${i}`, s.mark === i ? 1 : 0, k); put(make('mat', (q) => q.lathe([[0.46, 0], [0.46, 0.03], [0.43, 0.045], [0.36, 0.045], [0.36, 0.045], [0.35, 0.03], [0, 0.03]], [metal, metal, metal, metal, hex('#2F7A55'), hex('#2F7A55'), hex('#2F7A55')], M.cloth, { sides: 36 })), m);
        put(make('halo', (q) => q.with(turnX(-Math.PI / 2)).ring(0.37, 0.42, 0.045, 0.052, hex('#FFE1A0'), M.glow, { steps: 40 }).done()), m, { glow: 0.12 + on * 1.3, flat: true }); if (on > 0.05) { lamps.push([m[12], m[13] + 0.7, m[14], 3.2, ...FLAME.map((v) => v * on * 0.9)]); dots.push(m[12], m[13] + 0.1, m[14], 2.2, 1, 0.7, 0.3, 0.16 * on); }
        continue;
      }
      if (kind === 'lever') {
        const n = lock.dials[t.dial].n, v = ease(`l${i}`, L.dials[t.dial] / Math.max(1, n - 1), Math.min(1, k * 1.6)), c = linkOf(lock, t.dial); put(make('leverbase', (q) => { plinth(q, 0.3, 0.3); q.box(-0.2, 0.29, -0.045, 0.2, 0.315, 0.045, INK, M.lacquer); }), m);
        put(make(`arm${t.dial}`, (q) => { q.tube([[0, 0, 0, 0.035], [0, 0.42, 0, 0.028]], hex('#D5DEE5'), M.metal, { sides: 9, gloss: 100 }); q.at(0, 0.48, 0).ball(0.105, c, M.lacquer, { sides: 18, rows: 12, gloss: 120 }).done(); }), chain(m, move(0, 0.26, 0), turnZ(0.62 - v * 1.24)), t.if && !holds(t.if, L) ? { tint: [0.02, 0.02, 0.02, 0.6] } : { glow: 0.12 });
      } else if (kind === 'stand') {
        const has = L.cut === t.cut; put(make(`stand${t.cut}`, (q) => { plinth(q, 0.42, 0.27); [...t.cut].forEach((ch, n) => glyph(q, MARKS[ch], (n - (t.cut.length - 1) / 2) * 0.2, 0.0, 0.24, 0.425, INK)); }), m); if (!has) { put(greatKey(t.cut), chain(m, move(0, 1.05 + (calm ? 0 : Math.sin(time * 2 + i) * 0.03), 0), turnY(calm ? 0.5 : time * 0.9)), { glow: 0.25 }); dots.push(m[12], m[13] + 0.9, m[14], 1.6, 1, 0.75, 0.35, 0.12); }
      } else if (t?.type === 'gate' || kind === 'clasp' || kind === 'grate') {
        const shut = kind === 'clasp' || kind === 'grate' ? !L.done[i] : !holds(t.if, L), v = ease(`g${i}`, shut ? 0 : 1, k * 0.8), way = across(i) ? 0 : Math.PI / 2, mm = chain(m, turnY(way));
        if (t?.raft) { put(make('raft', (q) => { for (let n = -1; n <= 1; n++) q.box(-0.47, -0.1, n * 0.31 - 0.14, 0.47, 0, n * 0.31 + 0.14, WOOD, M.wood, { e: 0.03 }); for (const x of [-0.3, 0.3]) q.box(x - 0.05, 0, -0.45, x + 0.05, 0.03, 0.45, metal, M.metal, { e: 0.01 }); }), chain(m, move(0, -0.34 * (1 - v), 0))); continue; }
        if (t?.wet) continue;
        if (kind === 'grate') { if (v < 0.97) put(make('grate', (q) => { q.box(-0.5, 0.48, -0.06, 0.5, 0.58, 0.06, dark, M.metal, { e: 0.02 }); for (let n = 0; n < 5; n++) q.tube([[-0.4 + n * 0.2, 0, 0, 0.035], [-0.4 + n * 0.2, 0.5, 0, 0.035]], hex('#7D8790'), M.metal, { sides: 8 }); q.box(-0.5, 0.2, -0.03, 0.5, 0.26, 0.03, dark, M.metal, { e: 0.01 }); }), chain(mm, move(0, -0.62 * v, 0))); continue; }
        if (v > 0.985) { put(make('sill', (q) => q.box(-0.5, 0, -0.13, 0.5, 0.012, 0.13, dark, M.metal, { skip: 'd' })), mm); continue; }
        const y = -0.66 * v, body = make(kind === 'clasp' ? 'clasp' : 'gate', (q) => { q.box(-0.5, 0, -0.15, 0.5, 0.64, 0.15, tone(metal, 0.9), M.metal, { e: 0.05, gloss: 80 }); for (const z of [-1, 1]) for (const x of [-0.25, 0.25]) q.box(x - 0.19, 0.1, z * 0.15 - 0.02, x + 0.19, 0.5, z * 0.15 + 0.02, wall, M.lacquer, { e: 0.03 }); if (kind === 'clasp') { q.at(0, 0.32, 0.16).disc(0.17, 0.03, hex('#FFD98A'), M.metal, { gloss: 110 }).disc(0.055, 0.036, INK, 0).box(-0.03, -0.12, 0.03, 0.03, 0, 0.037, INK).done(); q.with(turnX(-Math.PI / 2)).at(0, 0, 0.64).disc(0.12, 0.008, hex('#FFD98A'), M.metal, { gloss: 110 }).disc(0.05, 0.012, INK, 0).box(-0.025, -0.1, 0.01, 0.025, 0, 0.014, INK).done().done(); } });
        put(body, chain(mm, move(0, y, 0)));
        if (kind === 'clasp' && !t?.if) continue; const T = terms(t.if);
        T.forEach(([a, op, b], n) => { const on = holds(`${a}${op}${b}`, L), xx = (n - (T.length - 1) / 2) * 0.34, up = chain(m, move(way ? 0 : xx, y + 0.645, way ? xx : 0)); if (op === ':') { put(make(`mark${b}`, (q) => { [...b].forEach((ch, z) => { const X = (z - (b.length - 1) / 2) * 0.3; q.at(X, 0, 0).lathe([[0.17, 0], [0.17, 0.02], [0.15, 0.03], [0, 0.03]], IVORY, M.lacquer, { sides: 24 }).done(); glyph(q, MARKS[ch], X, 0, 0.26, 0.036, INK); }); }), up); } else { const c = lock.dials[a]?.clock ? hex('#FFE1A0') : linkOf(lock, a); put(make(`gem${a}`, (q) => q.lathe([[0.13, 0], [0.13, 0.03], [0.10, 0.035]], metal, M.metal, { sides: 20 }).with(size(1, 0.7, 1)).ball(0.095, c, M.lacquer, { sides: 18, rows: 10, gloss: 125 }).done()), up, { glow: on ? 1.2 : 0.08 }); if (t.beat !== undefined) put(make(`beat${t.beat}`, (q) => { for (let z = 0; z <= t.beat; z++) q.at((z - t.beat / 2) * 0.13, 0.1, 0.2).ball(0.045, IVORY, M.lacquer, { sides: 8, rows: 6 }).done(); }), up); } });
      } else if (kind === 'plate') {
        const down = s.press?.has(i), v = ease(`p${i}`, down ? 1 : 0, Math.min(1, k * 2)), c = linkOf(lock, t.dial); put(make(`plate${t.dial}${t.heavy ? 1 : 0}`, (q) => { q.box(-0.44, -0.02, -0.44, 0.44, 0.02, 0.44, dark, M.metal, { e: 0.015, skip: 'd' }); q.box(-0.36, 0.02, -0.36, 0.36, 0.09, 0.36, c, M.lacquer, { e: 0.025, gloss: 100 }); if (t.heavy) { q.box(-0.22, 0.09, -0.22, 0.22, 0.1, 0.22, INK, M.lacquer, { skip: 'd' }); q.box(-0.15, 0.1, -0.15, 0.15, 0.108, 0.15, c, M.lacquer, { skip: 'd' }); } else q.at(0, 0.09, 0).lathe([[0.16, 0], [0.16, 0.012], [0, 0.012]], INK, M.lacquer, { sides: 22 }).done(); }), chain(m, move(0, -0.06 * v, 0)), { glow: 0.06 + v * 0.7 });
      } else if (kind === 'sconce') {
        const on = ease(`s${i}`, L.dials[t.dial] ? 1 : 0, k); put(make('sconce', (q) => { plinth(q, 0.5, 0.2); q.lathe([[0.08, 0.48], [0.26, 0.6], [0.27, 0.64], [0.24, 0.64], [0.07, 0.54]], metal, M.metal, { sides: 24, gloss: 90 }); }), m); if (on > 0.02) flame(out, m[12], m[13] + 0.66, m[14], on, time + i, calm);
      } else if (kind === 'beam') {
        const live = !t.if || holds(t.if, L); put(make('lamphouse', (q) => { plinth(q, 0.2, 0.3); q.box(-0.26, 0.2, -0.22, 0.2, 0.62, 0.22, metal, M.metal, { e: 0.05, gloss: 80 }); q.with(chain(move(0.2, 0.4, 0), turnZ(-Math.PI / 2))).lathe([[0.17, 0], [0.19, 0.1], [0.15, 0.12]], dark, M.metal, { sides: 20 }).lathe([[0.15, 0.1], [0, 0.13]], hex('#FFF3C8'), M.glow, { sides: 18 }).done(); q.at(0, 0.62, 0).lathe([[0.12, 0], [0.1, 0.08], [0, 0.1]], dark, M.metal, { sides: 16 }).done(); }), chain(m, turnY(-t.dir * Math.PI / 2)), { glow: live ? 2 : 0 });
      } else if (kind === 'lens') {
        const on = ease(`e${i}`, lit.has(i) || L.dials[t.dial] ? 1 : 0, k); put(make(`lens${t.dial}`, (q) => { q.lathe([[0.42, -0.02], [0.42, 0.62], [0.36, 0.67], [0.3, 0.67]], metal, M.metal, { sides: 26, gloss: 80 }); q.at(0, 0.6, 0).ball(0.31, linkOf(lock, t.dial), M.lacquer, { sides: 24, rows: 14, gloss: 127 }).done(); }), m, { glow: 0.1 + on * 1.6 }); if (on > 0.05) dots.push(m[12], m[13] + 0.7, m[14], 2.6, 1, 0.85, 0.5, 0.3 * on);
      } else if (kind === 'post') {
        const w = t.turn ? L.dials[t.turn] : t.way || 0, v = ease(`t${i}`, w, Math.min(1, k * 1.6)); put(make('postbase', (q) => plinth(q, 0.24, 0.3)), m); put(make('mirrorpost', (q) => { q.box(-0.36, 0.24, -0.05, 0.36, 0.78, 0.05, t.turn ? linkOf(lock, t.turn) : metal, M.lacquer, { e: 0.03 }); for (const z of [-1, 1]) q.box(-0.3, 0.29, z * 0.05 - 0.012, 0.3, 0.73, z * 0.05 + 0.012, hex('#EAF6FC'), M.metal, { gloss: 127 }); }), chain(m, turnY(-Math.PI / 4 + v * Math.PI / 2)));
      }
    }
    for (const i of found) { if (L.done[i]) continue; const m = G(i), t = p.thing[i], bob = calm ? 0 : Math.sin(time * 2.4 + i) * 0.04, spin = turnY(calm ? 0.4 : time * 1.1 + i);
      if (t) { put(make('pedestal', (q) => plinth(q, 0.3, 0.26)), m); put(tool(t.tool), chain(m, move(0, 0.78 + bob, 0), turnY(calm ? 0.5 : Math.sin(time) * 0.7), size(1.15)), { glow: 0.3 }); dots.push(m[12], m[13] + 0.8, m[14], 2.4, 1, 0.8, 0.4, 0.2); }
      else if (p.coins.includes(i)) { put(make('smallkey', (q) => key(q, GOLD, 1)), chain(m, move(0, 0.66 + bob, 0), spin, size(1.35)), { glow: 0.35 }); dots.push(m[12], m[13] + 0.5, m[14], 1.5, 1, 0.75, 0.3, 0.16); }
      else { put(labelled(), chain(m, move(0, 0.7 + bob, 0), spin, size(1.35)), { glow: 0.3 }); dots.push(m[12], m[13] + 0.5, m[14], 1.5, 0.8, 0.9, 1, 0.14); } }
    L.blocks.forEach((b, n) => { const e = blocks[n] ||= { x: b.x, y: b.y }; if (Math.hypot(b.x - e.x, b.y - e.y) > 9 || s.mode === 'turn') { e.x = b.x; e.y = b.y; } e.x = near(e.x, b.x, Math.min(1, k * 1.7)); e.y = near(e.y, b.y, Math.min(1, k * 1.7)); const c = b.iron ? hex('#59616B') : tone(metal, 1.05); put(make(b.iron ? 'iron' : 'weight', (q) => { q.box(-0.42, 0.01, -0.42, 0.42, 0.62, 0.42, c, b.iron ? M.brushed : M.metal, { e: 0.07, gloss: b.iron ? 50 : 85, topMade: M.brushed }); if (b.iron) for (const x of [-1, 1]) q.box(x * 0.3 - 0.1, 0.62, -0.3, x * 0.3 + 0.1, 0.64, 0.3, RED, M.lacquer, { skip: 'd' }); else { q.at(0, 0.62, 0).lathe([[0.26, 0], [0.26, 0.02], [0.22, 0.025], [0.22, 0.01], [0, 0.01]], wall, M.lacquer, { sides: 26 }).done(); q.with(move(0, 0.66, 0)).ring(0.1, 0.15, -0.03, 0.03, c, M.metal, { a0: 0, a1: Math.PI, steps: 14 }).done(); } }), out.stand(e.x, e.y, b)); });
    if (L.bar) put(tool('bar'), chain(out.stand(L.bar.x, L.bar.y), move(0, 0.16, 0), turnY(0.6), size(1.2)));
    for (const q of s.loose) if (s.t - 0 > -1) put(make('pin', (z) => z.lathe([[0.07, 0], [0.09, 0.03], [0.09, 0.2], [0.05, 0.24], [0.05, 0.38], [0.07, 0.42], [0.05, 0.47], [0, 0.48]], GOLD, M.metal, { sides: 16, gloss: 100 })), chain(out.stand(q.x, q.y), move(0, 0.1 + (calm ? 0 : Math.abs(Math.sin(time * 3 + q.x)) * 0.08), 0)), { glow: 0.35 });
    // the beams themselves
    const { path } = light(p, L); for (let n = 0; n < path.length; n++) { const [x, y, d] = path[n], m = out.stand(x, y); put.call(null, beam(), chain(m, move(0, 0.4, 0), turnY(-d * Math.PI / 2))); out.clear.push(out.list.pop()); }
  }
  const blocks = [];
  const greatKey = (cut) => make(`key${cut}`, (q) => { key(q, hex('#FFD98A'), 1.35, 1 + cut.charCodeAt(0) - 96); q.box(-0.17, -0.1, -0.012, 0.17, 0.1, 0.012, IVORY, 0, { skip: 'd' }); [...cut].forEach((ch, n) => { const x = (n - (cut.length - 1) / 2) * 0.17; for (const z of [1, -1]) { q.with(chain(move(x * z, 0, z * 0.018), turnY(z > 0 ? 0 : Math.PI), turnX(Math.PI / 2))); glyph(q, MARKS[ch], 0, 0, 0.19, 0, INK); q.done(); } }); });
  const labelled = () => make('labelkey', (q) => { key(q, hex('#C9D6E0'), 1, 3); q.with(chain(move(0.1, 0.05, 0), turnZ(-0.5))).box(0.02, -0.09, -0.008, 0.3, 0.09, 0.008, IVORY, 0).done(); });
  const tool = (t) => make(`tool${t}`, (q) => (TOOL[t] ? TOOL[t](q) : hook(q)));
  const beam = () => make('beamlight', (q) => { for (const up of [0, 1]) for (const [x, e, u, v] of [[-0.5, -1, -1, 0], [0.5, -1, -1, 1], [0.5, 1, 1, 1], [-0.5, -1, -1, 0], [0.5, 1, 1, 1], [-0.5, 1, 1, 0]]) q.v(x, up ? e * 0.09 : 0, up ? 0 : e * 0.11, 0, 1, 0, hex('#FFE9A8'), M.beam, u, v); });
  function flame(out, x, y, z, on, t, calm) { const f = calm ? 1 : 0.9 + Math.sin(t * 11) * 0.06 + Math.sin(t * 23) * 0.04; out.lamps.push([x, y + 0.5, z, 5.4, ...FLAME.map((v) => v * 1.7 * on * f)]); out.dots.push(x, y + 0.12, z, 0.8, 1, 0.8, 0.4, on, x, y + 0.24, z, 0.5, 1, 0.55, 0.2, on * f, x, y + 0.2, z, 3.4, 1, 0.55, 0.2, 0.28 * on * f); }
  return { place, make, tool, greatKey, metal, wall, flame, drop() { for (const f of kept) gfx.drop(f); }, still() { alight.clear(); blocks.length = 0; } };
}

