// A lock in real time, sixty steps a second. The puzzle itself is in logic.js; here are walking, striking, guarding,
// the small machines that guard the rooms, and the moment when the whole floor turns and everybody waits for it.
import { WAYS, fresh, copy, grid, look, shut, blockAt, pull, light, dial, moves, wants, offer, act, pushes, push, enter, holds } from './logic.js';
import { WARDENS, wake, wardenStep, wardenStruck, wardenUse, wardenOffer } from './wardens.js';

export const PINS = 5, R = 0.28, WALK = 0.068;
const TURNS = 58, LIFTS = 36, SWING = 18;
export const FOES = { clicker: { hp: 2, r: 0.3 }, tumbler: { hp: 2, r: 0.32 }, sentry: { hp: 3, r: 0.36 }, thrower: { hp: 2, r: 0.34 } };
export const angle = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
export const toward = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
export const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const roll = (s) => { s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0; return s.seed / 4294967296; };

export function begin(p, { pins = PINS, from = null } = {}) {
  const s = {
    t: 0, mode: 'play', L: from ? thaw(p, from.L) : fresh(p), pins: pins, max: pins, seed: 7, kills: 0, turn: null, shots: [], events: [], boss: null, check: true, clock: 0, prompt: { use: null, tool: null },
    odo: { x: p.start[0], y: p.start[1], a: 0, d: 0, vx: 0, vy: 0, hurt: 0, swing: 0, guard: false, shove: 0, walk: 0, use: false, tool: false, back: 0, bx: 0, by: 0 },
    foes: p.foes.map((f, n) => foe(f, n)), loose: p.pins.map((i) => ({ x: i % p.w, y: Math.floor(i / p.w), t: 0, keep: i })), mark: from?.mark ?? -1, at: from?.at || null, out: p.start, seen: [], lost: 0, deeds: from?.deeds || 0, falls: from?.falls || 0,
  };
  if (from) { s.foes = s.foes.filter((f) => !from.down.includes(f.n)); s.loose = s.loose.filter((q) => !s.L.done[`p${q.keep}`]); s.down = [...from.down]; s.seen = [...from.seen]; atMark(p, s); } else s.down = [];
  s.save = freeze(s); return s;
}
const foe = (f, n) => ({ ...f, n, hp: FOES[f.kind].hp, a: f.dir * Math.PI / 2, hx: f.x, hy: f.y, t: (n * 37) % 60, mode: 'wait', hurt: 0, kx: 0, ky: 0, awake: false });
// what is kept between visits: the puzzle, who is down, and the bench to start from
export function freeze(s) { const { grid: _g, ...L } = copy(s.L); return { L, mark: s.mark, at: s.at, down: [...s.down], seen: [...s.seen], deeds: s.deeds, falls: s.falls }; }
const thaw = (p, L) => ({ ...fresh(p), ...copy({ ...L, grid: null }), grid: null });
export function atMark(p, s) {
  let at = s.at || p.start; if (!s.at && s.mark >= 0) { const q = grid(p, s.L); for (let j = 0; j < p.n; j++) if (q.from[j] === s.mark) at = [j % p.w, Math.floor(j / p.w)]; }
  Object.assign(s.odo, { x: at[0], y: at[1], vx: 0, vy: 0, hurt: 60, swing: 0, back: 0, guard: false }); s.pins = s.max; s.shots = []; s.boss = null; s.check = true; s.tile = null;
  for (const f of s.foes) Object.assign(f, { mode: 'wait', awake: false, hp: FOES[f.kind].hp });
}
// back to how the lock was when the last bench was reached
export function rewind(p, s) { const n = begin(p, { pins: s.max, from: s.save }); n.events.push({ k: 'rewind' }); return n; }

export const tile = (e) => [Math.round(e.x), Math.round(e.y)];
export const inArena = (p, x, y, edge = 0) => { const [a, b, w, h] = p.lock.arena; return x >= a + edge && y >= b + edge && x <= a + w - 1 - edge && y <= b + h - 1 - edge; };
// can this one not go onto that square, from where it stands?
export function stops(p, s, e, cx, cy) {
  const [x, y] = tile(e); if (cx === x && cy === y) return false;
  const c = look(p, s.L, cx, cy); if (shut(p, s.L, c)) return true;
  if (blockAt(s.L, cx, cy) >= 0) return true;
  if (s.boss && inArena(p, x, y) !== inArena(p, cx, cy)) return true;
  if (e !== s.odo && (c.t?.type === 'gate' || c.kind === 'stair' || inArena(p, cx, cy) !== inArena(p, x, y))) return true;
  const a = look(p, s.L, x, y), rise = c.tall - a.tall; return (rise > 0 || rise < -1) && a.kind !== 'stair' && c.kind !== 'stair';
}
// moves one of them, sliding along walls and round the corners of doorways. Gives back what it ran into.
export function shift(p, s, e, dx, dy, r = R) {
  let hit = 0;
  for (const [ax, ay] of [[dx, 0], [0, dy]]) {
    if (!ax && !ay) continue; const nx = e.x + ax, ny = e.y + ay, sx = Math.sign(ax), sy = Math.sign(ay), ex = sx ? Math.round(nx + sx * r) : 0, ey = sy ? Math.round(ny + sy * r) : 0;
    const a = sx ? [ex, Math.round(e.y - r + 0.01)] : [Math.round(e.x - r + 0.01), ey], b = sx ? [ex, Math.round(e.y + r - 0.01)] : [Math.round(e.x + r - 0.01), ey], A = stops(p, s, e, ...a), B = stops(p, s, e, ...b);
    if (!A && !B) { e.x = nx; e.y = ny; continue; }
    hit |= sx ? 1 : 2; const v = Math.min(0.05, Math.hypot(ax, ay));
    const to = (sx ? ex - sx * (0.5 + r + 0.001) : ey - sy * (0.5 + r + 0.001)), now = sx ? e.x : e.y; if ((to - now) * (sx || sy) >= 0) { if (sx) e.x = to; else e.y = to; } // up to it, never back from it
    if (A !== B) { const way = (A ? 1 : -1) * v, X = sx ? e.x : e.x + way, Y = sx ? e.y + way : e.y; if (![[-r, -r], [r, -r], [-r, r], [r, r]].some(([i, j]) => stops(p, s, e, Math.round(X + i), Math.round(Y + j)))) { e.x = X; e.y = Y; } }
  }
  return hit;
}
// something has just slid in beside this one, a drawn block or a closing gate, and overlaps it: let it out again, gently
function ease(p, s, e, r = R) { const [x, y] = tile(e); for (const [dx, dy] of WAYS) { const over = (dx ? (e.x - x) * dx : (e.y - y) * dy) + r - 0.5; if (over > 0.004 && stops(p, s, e, x + dx, y + dy)) { const v = Math.min(0.05, over); e.x -= dx * v; e.y -= dy * v; } } }
const sees = (p, s, a, b) => { const n = Math.ceil(apart(a, b) * 3); for (let k = 1; k < n; k++) { const x = Math.round(a.x + (b.x - a.x) * k / n), y = Math.round(a.y + (b.y - a.y) * k / n), c = look(p, s.L, x, y); if ((c.kind !== 'void' && shut(p, s.L, c)) || blockAt(s.L, x, y) >= 0) return false; } return true; };

// ---- hurting Odo. from: where the blow comes from. Gives back 'guard' if the bar took it.
export function wound(s, from, { through = false, push: far = 0.16, n = 1 } = {}) {
  const o = s.odo; if (o.hurt > 0 || s.mode !== 'play') return 'no';
  const a = toward(o, from);
  if (o.guard && !through && Math.abs(angle(a - o.a)) < 1.35) { s.events.push({ k: 'clang', x: o.x, y: o.y }); o.back = 8; o.bx = -Math.cos(a) * 0.09; o.by = -Math.sin(a) * 0.09; return 'guard'; }
  s.pins -= n; o.hurt = 80; o.back = 12; o.bx = -Math.cos(a) * far; o.by = -Math.sin(a) * far; o.swing = 0; s.events.push({ k: 'hurt', x: o.x, y: o.y });
  if (s.pins <= 0) { s.mode = 'lost'; s.lost = 0; s.falls++; s.events.push({ k: 'lost' }); } return 'hit';
}
export function shoot(s, from, a, v = 0.085, more = {}) { s.shots.push({ x: from.x + Math.cos(a) * 0.5, y: from.y + Math.sin(a) * 0.5, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, kind: 'bolt', ...more }); s.events.push({ k: 'shoot', x: from.x, y: from.y }); }

// ---- the floor turns
function change(p, s, list) {
  const moving = list.filter(([k, v]) => s.L.dials[k] !== v), big = moving.some(([k]) => moves(p, k)), ring = moving.some(([k]) => p.groups.some((g) => g.dial === k && !g.high)), was = Object.fromEntries(moving.map(([k]) => [k, s.L.dials[k]]));
  const others = [s.odo, ...s.foes, ...s.loose, ...s.shots]; for (const [k, v] of moving) dial(p, s.L, k, v, null, others);
  s.tile = null; s.check = true; if (big) { s.turn = { t: 0, n: ring ? TURNS : LIFTS, was }; s.mode = 'turn'; s.events.push({ k: ring ? 'turn' : 'lift' }); }
}
// what the two buttons would do here. The square faced comes first, then whatever is within reach at the sides.
function offers(p, s, button) {
  const [x, y] = tile(s.odo), d = s.odo.d;
  if (s.boss) return button === 'use' ? wardenOffer(p, s) : null;
  const front = offer(p, s.L, x, y, d, button); if (front) return { ...front, d };
  for (const k of [1, 3, 2]) { const e = (d + k) % 4, o = offer(p, s.L, x, y, e, button); if (o && !['draw', 'aim'].includes(o.do) && (o.do !== 'wedge')) return { ...o, d: e }; }
  return null;
}
function doIt(p, s, o) {
  if (o.warden) { wardenUse(p, s, o); return; }
  const r = act(p, s.L, o); if (!r) return; s.odo.d = o.d; s.odo.a = o.d * Math.PI / 2; s.odo.reach = 14; s.deeds++; s.check = true;
  const [x, y] = tile(s.odo); s.events.push({ k: r.say, x: x + WAYS[o.d][0], y: y + WAYS[o.d][1], i: r.i }); if (r.dial) change(p, s, r.dial);
}

function strike(p, s) {
  const o = s.odo;
  for (const f of [...s.foes]) {
    const d = apart(o, f); if (d > 0.95 + FOES[f.kind].r || Math.abs(angle(toward(o, f) - o.a)) > 1.15 || f.hurt > 0) continue;
    if (f.kind === 'sentry' && f.mode !== 'open' && f.mode !== 'rest' && Math.abs(angle(toward(f, o) - f.a)) < 1.1) { f.hurt = 10; s.events.push({ k: 'clang', x: f.x, y: f.y }); o.back = 6; o.bx = -Math.cos(o.a) * 0.08; o.by = -Math.sin(o.a) * 0.08; continue; }
    hurtFoe(s, f, o.a);
  }
  if (s.boss) wardenStruck(p, s);
}
function hurtFoe(s, f, a, n = 1) {
  f.hp -= n; f.hurt = 16; f.kx = Math.cos(a) * 0.13; f.ky = Math.sin(a) * 0.13; s.events.push({ k: 'hit', x: f.x, y: f.y });
  if (f.hp <= 0) { s.foes.splice(s.foes.indexOf(f), 1); s.down.push(f.n); s.kills++; s.events.push({ k: 'break', x: f.x, y: f.y, kind: f.kind }); if (s.kills % 3 === 0 && s.pins < s.max) s.loose.push({ x: f.x, y: f.y, t: 0 }); }
}

const MOVES = {
  clicker(p, s, f, d) {
    if (f.mode === 'hop') { shift(p, s, f, Math.cos(f.a) * 0.085, Math.sin(f.a) * 0.085, 0.3); if (++f.t > 16) { f.mode = 'wait'; f.t = 0; } return; }
    f.a += angle(toward(f, s.odo) - f.a) * 0.12; if (++f.t > 44 + (f.n % 3) * 8 && d < 6.5) { f.mode = 'hop'; f.t = 0; s.events.push({ k: 'hop', x: f.x, y: f.y }); }
  },
  tumbler(p, s, f) { const x = f.x, y = f.y; shift(p, s, f, Math.cos(f.a) * 0.045, Math.sin(f.a) * 0.045, 0.32); if (Math.hypot(f.x - x, f.y - y) < 0.03) f.a += Math.PI; f.t++; },
  sentry(p, s, f, d) {
    f.t++; const want = angle(toward(f, s.odo) - f.a);
    if (f.mode === 'open') { if (f.t > 80) { f.mode = 'wait'; f.t = 0; } return; }
    if (f.mode === 'raise') { if (f.t > 34) { f.mode = 'lunge'; f.t = 0; s.events.push({ k: 'lunge', x: f.x, y: f.y }); } return; }
    if (f.mode === 'lunge') { shift(p, s, f, Math.cos(f.a) * 0.11, Math.sin(f.a) * 0.11, 0.34); if (f.t > 11) { f.mode = 'rest'; f.t = 0; } return; }
    if (f.mode === 'rest') { if (f.t > 40) { f.mode = 'wait'; f.t = 0; } return; }
    f.a += Math.max(-0.028, Math.min(0.028, want)); if (Math.abs(want) < 0.9 && d > 1.1) shift(p, s, f, Math.cos(f.a) * 0.022, Math.sin(f.a) * 0.022, 0.34);
    if (d < 1.7 && Math.abs(want) < 0.4 && f.t > 30) { f.mode = 'raise'; f.t = 0; }
  },
  thrower(p, s, f, d) { f.t++; f.a += Math.max(-0.05, Math.min(0.05, angle(toward(f, s.odo) - f.a))); if (f.t > 105) { f.t = 0; if (d < 8) shoot(s, f, f.a); } },
};
function foes(p, s) {
  for (const f of [...s.foes]) {
    const d = apart(f, s.odo); if (f.hurt > 0) { f.hurt--; if (Math.abs(f.kx) + Math.abs(f.ky) > 0.004) { shift(p, s, f, f.kx, f.ky, 0.3); f.kx *= 0.82; f.ky *= 0.82; } if (f.hurt > 4) continue; }
    if (f.kind === 'tumbler' ? d > 11 : !f.awake) { if (f.kind !== 'tumbler' && (s.t + f.n) % 6 === 0 && d < 6 && sees(p, s, f, s.odo)) f.awake = true; if (f.kind !== 'tumbler' || d > 11) continue; }
    MOVES[f.kind](p, s, f, d);
    if (apart(f, s.odo) < FOES[f.kind].r + R - 0.04) { const w = wound(s, f); if (w === 'guard') { f.hurt = 14; const a = toward(s.odo, f); f.kx = Math.cos(a) * 0.12; f.ky = Math.sin(a) * 0.12; if (f.kind === 'sentry') { f.mode = 'open'; f.t = 0; } } }
  }
}
function shots(p, s) {
  s.shots = s.shots.filter((b) => {
    b.x += b.vx; b.y += b.vy; b.t++; const [x, y] = tile(b), c = look(p, s.L, x, y);
    if (b.t > (b.life || 260) || (c.kind !== 'void' && shut(p, s.L, c)) || blockAt(s.L, x, y) >= 0) { s.events.push({ k: 'spent', x: b.x, y: b.y }); return false; }
    if (b.ours) { for (const f of s.foes) if (apart(b, f) < 0.5) { hurtFoe(s, f, Math.atan2(b.vy, b.vx), 2); return false; } return true; }
    if (apart(b, s.odo) < 0.36 + (b.r || 0)) {
      const w = wound(s, { x: b.x - b.vx * 4, y: b.y - b.vy * 4 }); if (w === 'no') return true;
      if (w === 'guard' && s.L.tools.includes('mirror') && b.kind === 'bolt') { b.ours = true; b.vx *= -1.3; b.vy *= -1.3; b.t = 0; return true; } return false;
    }
    return true;
  });
}

// hands: { x, y } from -1 to 1, use and tool held or not
export function step(p, s, hands) {
  s.events.length = 0; s.t++;
  if (s.mode === 'turn') { if (++s.turn.t >= s.turn.n) { s.turn = null; s.mode = 'play'; s.events.push({ k: 'settled' }); } return s; }
  if (s.mode === 'lost') { if (++s.lost > 80) { s.mode = 'play'; const { dials, blocks, bar } = copy(s.save.L); Object.assign(s.L, { dials, blocks, bar, word: 0, grid: null }); atMark(p, s); // what was found is kept, the moving parts go back
    s.events.push({ k: 'again' }); } return s; }
  if (s.mode === 'won') return s;
  const o = s.odo, L = s.L, use = hands.use && !o.use, tool = hands.tool && !o.tool; o.use = !!hands.use; o.tool = !!hands.tool;
  for (const k of ['hurt', 'reach']) if (o[k] > 0) o[k]--;
  // clocks
  for (const [k, d] of Object.entries(p.lock.dials || {})) if (d.clock && !(d.unless && holds(d.unless, L)) && !s.boss) { s.clock++; const left = d.clock - s.clock; if (left === 90 && moves(p, k)) s.events.push({ k: 'soon' }); if (left <= 0) { s.clock = 0; s.events.push({ k: 'tick' }); change(p, s, [[k, (L.dials[k] + 1) % d.n]]); if (s.mode === 'turn') return s; } }
  // walking
  let mx = hands.x || 0, my = hands.y || 0; const m = Math.hypot(mx, my); if (m > 1) { mx /= m; my /= m; }
  const speed = WALK * (o.guard ? 0.5 : 1) * (o.swing > 6 ? 0.35 : 1) * (s.boss?.slow?.(s) || 1);
  if (m > 0.18 && !o.guard && o.swing < 8) { o.a += angle(Math.atan2(my, mx) - o.a) * 0.45; const near = ((Math.round(Math.atan2(my, mx) / (Math.PI / 2)) % 4) + 4) % 4; if (Math.abs(angle(Math.atan2(my, mx) - o.d * Math.PI / 2)) > 0.9) o.d = near; }
  if (o.back > 0) { o.back--; shift(p, s, o, o.bx, o.by); o.bx *= 0.88; o.by *= 0.88; } else if (m > 0.18) { const x = o.x, y = o.y; shift(p, s, o, mx * speed, my * speed); o.walk += Math.hypot(o.x - x, o.y - y); }
  ease(p, s, o);
  const [hx, hy] = tile(o), on = look(p, L, hx, hy), q = pull(p, L, on); if (q >= 0) { const across = m > 0.3 && Math.abs(WAYS[q][0] ? my : mx) > Math.abs(WAYS[q][0] ? mx : my), v = across ? 0.012 : 0.078; shift(p, s, o, WAYS[q][0] * v, WAYS[q][1] * v); if (s.t % 20 === 0) s.events.push({ k: 'drag' }); }
  // leaning on a block
  const lean = m > 0.6 && Math.max(Math.abs(mx), Math.abs(my)) > 0.8 * Math.min(1, m) ? o.d : -1, n = lean >= 0 && !s.boss ? pushes(p, L, hx, hy, lean) : -1, close = n >= 0 && Math.abs((WAYS[lean][0] ? o.x - L.blocks[n].x : o.y - L.blocks[n].y)) < 0.84 && Math.abs(WAYS[lean][0] ? o.y - hy : o.x - hx) < 0.36;
  o.shove = close ? o.shove + 1 : 0; if (o.shove > 18) { push(L, n, lean); o.shove = 4; s.check = true; s.deeds++; s.events.push({ k: 'push', x: o.x, y: o.y }); }
  // buttons
  s.prompt.use = offers(p, s, 'use'); s.prompt.tool = offers(p, s, 'tool');
  if (use && !o.swing) { if (s.prompt.use) doIt(p, s, s.prompt.use); else { o.swing = SWING; s.events.push({ k: 'swing' }); } }
  else if (tool && s.prompt.tool) { doIt(p, s, s.prompt.tool); o.busy = true; }
  if (!hands.tool) o.busy = false;
  const arm = L.tools.includes('bar') && !L.bar; const was = o.guard; o.guard = !!hands.tool && !o.busy && arm && o.swing < 4 && o.back <= 0; if (o.guard && !was) s.events.push({ k: 'guard' });
  if (o.swing > 0) { o.swing--; if (o.swing === SWING - 5) strike(p, s); }
  if (s.mode === 'turn') return s;
  // stepping onto things
  const key = `${Math.round(o.x)},${Math.round(o.y)}`;
  if (key !== s.tile) {
    s.tile = key; s.check = true; const [x, y] = tile(o), c = look(p, L, x, y);
    for (const e of enter(p, L, x, y)) { s.events.push({ k: e.say, x, y, ...e }); if (e.dial) change(p, s, e.dial); }
    if (c.kind === 'bench' && s.mode === 'play' && !s.boss) { s.events.push({ k: 'bench', x, y, news: s.mark !== c.i || s.pins < s.max }); s.mark = c.i; s.at = null; s.pins = s.max; s.save = freeze(s); }
    if (!inArena(p, x, y, 0)) s.out = [x, y]; // the warden's door saves too, so that losing to it never means the whole lock again
    else if (!s.boss && inArena(p, x, y, p.lock.keeper ? 0 : 1)) { s.at = s.out; s.save = freeze(s); s.events.push({ k: 'door' }); L.bar = null; L.grid = null; wake(p, s); }
  }
  if (s.check && s.mode === 'play' && !s.boss) { s.check = false; const w = wants(p, L, tile(o)); if (w) { s.events.push({ k: w[1] ? 'press' : 'release', dial: w[0] }); change(p, s, [w]); } }
  s.loose = s.loose.filter((l) => { l.t++; if (apart(l, o) > 0.6 || s.pins >= s.max) return l.keep !== undefined || l.t < 900; s.pins++; if (l.keep !== undefined) L.done[`p${l.keep}`] = 1; s.events.push({ k: 'pin', x: l.x, y: l.y }); return false; });
  if (s.mode !== 'play') return s;
  if (s.boss) wardenStep(p, s); else foes(p, s);
  shots(p, s); return s;
}
export { WARDENS, light };
