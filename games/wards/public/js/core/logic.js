// The puzzle, with no time in it: what each square of a lock is right now, what a person standing there could do, and
// what happens when they do it. The game walks through this in real time (step.js); the solver in test/ and the hint
// in the game search the very same rules.
//
// A lock is drawn as rows of letters. Parts of it move: a group of squares can slide, turn about a centre or rise,
// and where it stands is set by a number (a "dial") that levers, floor plates and lamps change.
export const WAYS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
export const TOOLS = ['pick', 'bar', 'lamp', 'magnet', 'file', 'mirror'];
const PLAIN = { '#': 'wall', '.': 'floor', ' ': 'void', '@': 'floor', $: 'floor', '+': 'clasp', o: 'floor', i: 'floor', '%': 'grate', '=': 'bench', 1: 'floor', 2: 'floor', 3: 'floor', '*': 'floor', B: 'floor', '/': 'stair' };

// ---- "a=1&b>0|cut:x" : any of the parts between |, every one of the parts between &
const parsed = new Map();
export function holds(cond, L) {
  let c = parsed.get(cond);
  if (!c) parsed.set(cond, c = cond.split('|').map((any) => any.split('&').map((t) => { const m = /^(\w+)(:|!=|=|<|>)(\w+)$/.exec(t); if (!m) throw new Error(`cannot read ${t}`); return [m[1], m[2], m[2] === ':' ? m[3] : Number(m[3])]; })));
  return c.some((all) => all.every(([name, op, v]) => { if (op === ':') return name === 'not' ? !L.cut.includes(v) : L.cut.includes(v); const a = L.dials[name]; return op === '=' ? a === v : op === '!=' ? a !== v : op === '<' ? a < v : a > v; }));
}

// ---- reading a lock's plan once, before play
export function read(lock) {
  const h = lock.map.length, w = Math.max(...lock.map.map((r) => r.length)), n = w * h;
  const p = { lock, w, h, n, base: new Array(n), thing: new Array(n).fill(null), group: new Int16Array(n).fill(-1), start: null, coins: [], labels: [], blocks: [], foes: [], pins: [], warden: null, tall: new Int8Array(n) };
  const put = (x, y, ch) => {
    const i = y * w + x, f = lock.fields?.find((q) => x >= q.box[0] && y >= q.box[1] && x < q.box[0] + q.box[2] && y < q.box[1] + q.box[3]), t = f ? { type: 'letter', ch, dial: f.dial, word: f.word } : lock.key?.[ch], c = [x, y];
    if (t) { p.base[i] = t.on || (t.type === 'gate' && t.floor ? 'floor' : t.type); p.thing[i] = { ...t, i, x, y }; if (['foe', 'tool'].includes(t.type)) p.base[i] = 'floor'; if (t.type === 'foe') { p.foes.push({ kind: t.kind, x, y, dir: t.dir || 0 }); p.thing[i] = null; } return; }
    p.base[i] = PLAIN[ch]; if (!p.base[i]) throw new Error(`${lock.id}: no meaning for "${ch}" at ${x},${y}`);
    if (ch === '@') p.start = c; else if (ch === '$') p.coins.push(i); else if (ch === 'o' || ch === 'i') p.blocks.push({ x, y, iron: ch === 'i' }); else if ('123'.includes(ch)) p.labels[ch - 1] = i; else if (ch === '*') p.pins.push(i); else if (ch === 'B') p.warden = c;
  };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) put(x, y, lock.map[y][x] || ' ');
  for (const [ch, x, y] of lock.add || []) { if (p.base[y * w + x] !== 'floor') throw new Error(`${lock.id}: ${ch} at ${x},${y} lands on ${p.base[y * w + x]}`); put(x, y, ch); }
  for (const [k, x, y, dir] of lock.foes || []) p.foes.push({ kind: k, x, y, dir: dir || 0 });
  for (const [x, y, a, b, t] of lock.tall || []) for (let j = y; j < y + b; j++) for (let i = x; i < x + a; i++) p.tall[j * w + i] = t;
  p.groups = (lock.groups || []).map((g, k) => {
    const cells = [];
    const add = (x, y) => { const i = y * w + x; if (x < 0 || y < 0 || x >= w || y >= h || p.base[i] === 'void') return; if (p.group[i] >= 0) throw new Error(`${lock.id}: ${x},${y} is in two moving parts`); p.group[i] = k; cells.push(i); };
    if (g.ring) { const [cx, cy, a, b] = g.ring; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = Math.max(Math.abs(x - cx), Math.abs(y - cy)); if (d >= a && d <= b) add(x, y); } } else for (const [x, y, gw, gh] of g.box) for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) add(x + i, y + j);
    return { ...g, cells };
  });
  return p;
}

// ---- where a moving part stands: a spot at home to where it is now, and back
export function there(g, v, x, y) {
  if (g.at) { const o = g.at[v] || [0, 0]; return [x + o[0], y + o[1]]; }
  if (g.ring) { const [cx, cy] = g.ring; let dx = x - cx, dy = y - cy; for (let k = ((v * (g.by || 1)) % 4 + 4) % 4; k > 0; k--) [dx, dy] = [-dy, dx]; return [cx + dx, cy + dy]; }
  return [x, y];
}
export const spun = (g, v) => (g.ring ? ((v * (g.by || 1)) % 4 + 4) % 4 : 0);
export function home(g, v, x, y) {
  if (g.at) { const o = g.at[v] || [0, 0]; return [x - o[0], y - o[1]]; }
  if (g.ring) { const [cx, cy] = g.ring; let dx = x - cx, dy = y - cy; for (let k = ((v * (g.by || 1)) % 4 + 4) % 4; k > 0; k--) [dx, dy] = [dy, -dx]; return [cx + dx, cy + dy]; }
  return [x, y];
}

// ---- the state of a puzzle
export function fresh(p) {
  const dials = {}; for (const [k, d] of Object.entries(p.lock.dials || {})) dials[k] = d.start || 0;
  return { dials, cut: '', coins: 0, tools: [...(p.lock.tools || ['pick'])], done: {}, blocks: p.blocks.map((b) => ({ ...b })), bar: null, word: 0, grid: null };
}
export const copy = (L) => ({ ...L, dials: { ...L.dials }, tools: [...L.tools], done: { ...L.done }, blocks: L.blocks.map((b) => ({ ...b })), bar: L.bar ? { ...L.bar } : null, grid: null });
export const code = (L) => `${Object.values(L.dials).join()};${L.cut};${L.coins};${L.tools.length};${Object.keys(L.done).sort().join()};${L.blocks.map((b) => b.y * 99 + b.x).join()};${L.bar ? L.bar.y * 99 + L.bar.x : ''};${L.word}`;

// what is on every square now: { from: the square of the plan showing here, g: which moving part, tall: how high }
export function grid(p, L) {
  if (L.grid) return L.grid;
  const from = new Int32Array(p.n).fill(-1), g = new Int16Array(p.n).fill(-1), tall = new Int8Array(p.n);
  for (let i = 0; i < p.n; i++) if (p.group[i] < 0) from[i] = i;
  p.groups.forEach((q, k) => { const v = L.dials[q.dial] ?? 0; for (const i of q.cells) { const [x, y] = there(q, v, i % p.w, Math.floor(i / p.w)); if (x < 0 || y < 0 || x >= p.w || y >= p.h) continue; const j = y * p.w + x; if (from[j] >= 0 && p.base[from[j]] !== 'void') throw new Error(`${p.lock.id}: part ${k} runs into something at ${x},${y}`); from[j] = i; g[j] = k; if (q.high) tall[j] = q.high[v]; } });
  return L.grid = { from, g, tall };
}
export function look(p, L, x, y) {
  if (x < 0 || y < 0 || x >= p.w || y >= p.h) return { kind: 'void', i: -1, j: -1, tall: 0, g: -1 };
  const q = grid(p, L), j = y * p.w + x, i = q.from[j]; if (i < 0) return { kind: 'void', i: -1, j, tall: 0, g: -1 };
  const t = p.thing[i];
  return { kind: p.base[i], i, j, t, tall: q.tall[j] + p.tall[i], g: q.g[j] };
}
export const blockAt = (L, x, y) => L.blocks.findIndex((b) => b.x === x && b.y === y);
const STOPS = new Set(['wall', 'void', 'lever', 'stand', 'sconce', 'beam', 'lens', 'post', 'pillar']);
// can nothing stand on this square? (blocks are asked about separately)
export function shut(p, L, c) {
  if (STOPS.has(c.kind)) return true;
  if (c.kind === 'clasp' || c.kind === 'grate') return !L.done[c.i];
  if (c.t?.type === 'gate') return !holds(c.t.if, L);
  return false;
}
// which way a sliding floor runs, or -1
export function pull(p, L, c) { if (c.t?.type !== 'pull' || (c.t.if && !holds(c.t.if, L))) return -1; const v = c.t.flip ? L.dials[c.t.flip] : 0; return (c.t.dir + (v ? 2 : 0) + (c.g >= 0 ? spun(p.groups[c.g], L.dials[p.groups[c.g].dial]) : 0)) % 4; }
// may someone step from one square to the next? A drop of one is fine, a climb is not, stairs go both ways.
export function pass(p, L, x, y, d) {
  const a = look(p, L, x, y), b = look(p, L, x + WAYS[d][0], y + WAYS[d][1]); if (shut(p, L, b) || blockAt(L, x + WAYS[d][0], y + WAYS[d][1]) >= 0) return false;
  const rise = b.tall - a.tall; if ((rise > 0 || rise < -1) && a.kind !== 'stair' && b.kind !== 'stair') return false;
  const against = (c) => { const q = pull(p, L, c); return q >= 0 && (q + 2) % 4 === d; }; return !against(a) && !against(b);
}

// ---- light: every square a beam crosses, and the lenses it reaches. hand: { x, y, d } is someone holding up a mirror
export function light(p, L, hand = null) {
  const path = [], lit = [], q = grid(p, L);
  for (let j = 0; j < p.n; j++) {
    const i = q.from[j], t = i >= 0 ? p.thing[i] : null; if (t?.type !== 'beam' || (t.if && !holds(t.if, L))) continue;
    let x = j % p.w, y = Math.floor(j / p.w), d = (t.dir + (q.g[j] >= 0 ? spun(p.groups[q.g[j]], L.dials[p.groups[q.g[j]].dial]) : 0)) % 4;
    for (let k = 0; k < 80; k++) {
      x += WAYS[d][0]; y += WAYS[d][1]; const c = look(p, L, x, y); path.push([x, y, d]);
      if (c.kind === 'lens') { lit.push(c.i); break; }
      if (c.kind === 'post') { const s = (c.t.turn ? L.dials[c.t.turn] : c.t.way) % 2; d = s ? [3, 2, 1, 0][d] : [1, 0, 3, 2][d]; path.at(-1)[2] = d; continue; } // 0 is \, 1 is /
      if (c.kind !== 'void' && shut(p, L, c)) break;
      if (blockAt(L, x, y) >= 0) break;
      if (hand && hand.x === x && hand.y === y) { if ((hand.d + 2) % 4 === d) break; if (hand.used) break; hand.used = true; d = hand.d; path.at(-1)[2] = d; }
    }
  }
  return { path, lit };
}

// the squares a beam crosses, kept until something moves
function beamed(p, L) { const q = grid(p, L); return q.lit ||= new Set(light(p, L).path.map(([x, y]) => y * p.w + x)); }

// ---- changing a dial. Everyone standing on a part that moves goes with it. Gives back where `who` ends up.
// others: things with x and y (and perhaps an angle, a) that are carried too.
export function dial(p, L, name, v, who, others = []) {
  const q = grid(p, L), old = L.dials[name], move = (x, y) => { const j = Math.round(y) * p.w + Math.round(x), g = q.g[j]; if (g < 0 || p.groups[g].dial !== name) return [x, y]; const [a, b] = home(p.groups[g], old, x, y); return there(p.groups[g], v, a, b); };
  for (const b of L.blocks) [b.x, b.y] = move(b.x, b.y);
  if (L.bar) [L.bar.x, L.bar.y] = move(L.bar.x, L.bar.y);
  for (const o of others) { const g = q.g[Math.round(o.y) * p.w + Math.round(o.x)]; [o.x, o.y] = move(o.x, o.y); if (g >= 0 && p.groups[g].dial === name && p.groups[g].ring) { const k = (spun(p.groups[g], v) - spun(p.groups[g], old) + 4) % 4; if (o.a !== undefined) o.a += k * Math.PI / 2; if (o.d !== undefined) o.d = (o.d + k) % 4; } }
  const out = who ? move(who[0], who[1]) : null; L.dials[name] = v; L.grid = null; return out;
}
export const moves = (p, name) => p.groups.some((g) => g.dial === name);
// The next dial that a plate or a lens wants changed, or null. at: the square someone is standing on.
export function wants(p, L, at) {
  const q = grid(p, L), want = {};
  for (let j = 0; j < p.n; j++) {
    const t = q.from[j] >= 0 ? p.thing[q.from[j]] : null; if (t?.type !== 'plate') continue;
    const x = j % p.w, y = Math.floor(j / p.w), down = (at && at[0] === x && at[1] === y && !t.heavy) || blockAt(L, x, y) >= 0 || (!t.heavy && L.bar && L.bar.x === x && L.bar.y === y);
    want[t.dial] = want[t.dial] || (down ? t.to ?? 1 : 0); if (t.stay && L.dials[t.dial]) want[t.dial] = L.dials[t.dial];
  }
  for (const i of light(p, L).lit) { const t = p.thing[i]; want[t.dial] = 1; }
  for (const [k, v] of Object.entries(want)) if (L.dials[k] !== v) return [k, v];
  return null;
}

// ---- what someone at x, y facing d could do with a button. "use" is the pick's button, "tool" is the other one.
export function offer(p, L, x, y, d, button) {
  const a = look(p, L, x, y), X = x + WAYS[d][0], Y = y + WAYS[d][1], c = look(p, L, X, Y), t = c.t, has = (k) => L.tools.includes(k), level = Math.abs(c.tall - a.tall) < 1 || c.kind === 'lever';
  if (pull(p, L, a) >= 0) return null; // no hands free while the floor is dragging you
  if (button === 'use') {
    if (c.kind === 'lever' && level && !(t.if && !holds(t.if, L))) return { do: 'lever', i: c.i, word: t.word || 'Pull' };
    if (c.kind === 'stand' && L.cut !== t.cut) return { do: 'stand', i: c.i, word: 'Take key' };
    if (c.kind === 'clasp' && !L.done[c.i] && L.coins > 0 && (!t?.if || holds(t.if, L))) return { do: 'clasp', i: c.i, word: 'Unlock' };
    if (c.kind === 'post' && t.turn) return { do: 'post', i: c.i, word: 'Turn' };
    return null;
  }
  if (L.bar && L.bar.x === X && L.bar.y === Y) return { do: 'lift', word: 'Take bar', tool: 'bar' };
  if (has('bar') && !L.bar && c.kind === 'plate' && !t.heavy && blockAt(L, X, Y) < 0 && level) return { do: 'wedge', at: [X, Y], word: 'Wedge', tool: 'bar' };
  if (has('file') && c.kind === 'grate' && !L.done[c.i]) return { do: 'file', i: c.i, word: 'File', tool: 'file' };
  if (has('lamp') && c.kind === 'sconce' && !L.dials[t.dial]) return { do: 'light', i: c.i, word: 'Light', tool: 'lamp' };
  if (has('mirror') && beamed(p, L).has(y * p.w + x)) { const h = { x, y, d }, r = light(p, L, h); if (h.used && r.path.some((q) => q[0] === x && q[1] === y)) { const i = r.lit.find((q) => !L.dials[p.thing[q].dial]); return { do: 'aim', i: i ?? -1, word: 'Aim', tool: 'mirror' }; } }
  if (has('magnet') && L.blocks.length) for (let k = 2; k < 9; k++) { const u = x + WAYS[d][0] * k, v = y + WAYS[d][1] * k, n = blockAt(L, u, v), q = look(p, L, u, v), m = look(p, L, u - WAYS[d][0], v - WAYS[d][1]); if (m.kind !== 'void' && (shut(p, L, m) || m.tall !== a.tall)) break; if (m.kind === 'void') break; if (n >= 0) return L.blocks[n].iron && q.tall === a.tall ? { do: 'draw', n, to: [X, Y], word: 'Pull', tool: 'magnet' } : null; }
  return null;
}
// Does it. Gives back { say: what happened, dial: [[name, value], ...] for the dials that change }.
export function act(p, L, o) {
  const t = o.i >= 0 ? p.thing[o.i] : null;
  if (o.do === 'lever') { const n = p.lock.dials[t.dial].n; const all = [[t.dial, t.set ?? (L.dials[t.dial] + (t.by || 1) + n) % n]]; for (const k of t.also || []) all.push([k, (L.dials[k] + 1) % p.lock.dials[k].n]); return { say: 'lever', i: o.i, dial: all }; }
  if (o.do === 'post') return { say: 'post', i: o.i, dial: [[t.turn, (L.dials[t.turn] + 1) % 2]] };
  if (o.do === 'stand') { L.cut = t.cut; L.grid = null; return { say: 'cut', i: o.i }; }
  if (o.do === 'clasp') { L.coins--; L.done[o.i] = 1; return { say: 'clasp', i: o.i }; }
  if (o.do === 'lift') { L.bar = null; return { say: 'lift' }; }
  if (o.do === 'wedge') { L.bar = { x: o.at[0], y: o.at[1] }; return { say: 'wedge' }; }
  if (o.do === 'file') { L.done[o.i] = 1; return { say: 'file', i: o.i }; }
  if (o.do === 'light') return { say: 'light', i: o.i, dial: [[t.dial, 1]] };
  if (o.do === 'aim') return o.i >= 0 ? { say: 'aim', i: o.i, dial: [[t.dial, 1]] } : { say: 'aim', i: -1 };
  if (o.do === 'draw') { L.grid = null; const b = L.blocks[o.n]; b.x = o.to[0]; b.y = o.to[1]; return { say: 'draw', n: o.n }; }
  return null;
}
// can the block in front be pushed on? Gives back its number, or -1
export function pushes(p, L, x, y, d) {
  const X = x + WAYS[d][0], Y = y + WAYS[d][1], n = blockAt(L, X, Y); if (n < 0 || L.blocks[n].iron) return -1; // iron is too heavy to push
  const a = look(p, L, x, y), b = look(p, L, X, Y), c = look(p, L, X + WAYS[d][0], Y + WAYS[d][1]);
  if (a.tall !== b.tall || c.tall !== b.tall || shut(p, L, c) || ['stair', 'bench'].includes(c.kind) || c.t?.type === 'tool' || blockAt(L, c.j % p.w, Math.floor(c.j / p.w)) >= 0 || (L.bar && L.bar.x === X + WAYS[d][0] && L.bar.y === Y + WAYS[d][1])) return -1;
  return n;
}
export function push(L, n, d) { L.grid = null; L.blocks[n].x += WAYS[d][0]; L.blocks[n].y += WAYS[d][1]; }
// Stepping onto a square: picks up what lies there, and counts letters. Gives back what happened.
export function enter(p, L, x, y) {
  const c = look(p, L, x, y), out = []; if (c.i < 0) return out;
  if (!L.done[c.i]) {
    if (p.coins.includes(c.i)) { L.done[c.i] = 1; L.coins++; out.push({ say: 'coin', i: c.i }); }
    if (p.labels.includes(c.i)) { L.done[c.i] = 1; out.push({ say: 'label', i: c.i, n: p.labels.indexOf(c.i) }); }
    if (c.t?.type === 'tool') { L.done[c.i] = 1; if (!L.tools.includes(c.t.tool)) L.tools.push(c.t.tool); out.push({ say: 'tool', i: c.i, tool: c.t.tool }); }
  }
  if (c.t?.type === 'letter' && !L.dials[c.t.dial]) { const w = c.t.word; if (c.t.ch === w[L.word]) L.word++; else L.word = c.t.ch === w[0] ? 1 : 0; out.push({ say: 'letter', i: c.i, word: L.word }); if (L.word === w.length) { out.push({ say: 'spelled', dial: [[c.t.dial, 1]] }); L.word = 0; } }
  return out;
}
export const special = (p, L, c, all = true) => c.i >= 0 && ((!L.done[c.i] && (p.coins.includes(c.i) || (all && p.labels.includes(c.i)) || c.t?.type === 'tool')) || c.t?.type === 'plate' || c.t?.type === 'letter');

// ---- the search. Finds the shortest run of deeds from where someone stands to a square that satisfies `goal`.
// Clocks move by waiting, which costs a step. Gives back a list of { x, y, d, do }, null if
// there is no way, or undefined if it gave up looking after `most` places.
export function search(p, L0, at, goal, { most = 150000, all = null, labels = false } = {}) {
  const settle = (L, x, y) => { for (let k = 0; k < 12; k++) { const w = wants(p, L, [x, y]); if (!w) return [x, y]; [x, y] = dial(p, L, w[0], w[1], [x, y]); } return null; };
  const start = copy(L0); let here = settle(start, at[0], at[1]); if (!here) return null;
  const list = [{ L: start, x: here[0], y: here[1], up: null, deed: null }], seen = new Set(), clocks = Object.entries(p.lock.dials || {}).filter(([, d]) => d.clock);
  for (let n = 0; n < list.length && list.length < most; n++) {
    const s = list[n], { L } = s, reach = [s.y * p.w + s.x], mark = new Map([[reach[0], -1]]);
    // everywhere that can be walked to without setting anything off
    // someone holding a plate down lets it up by stepping off, so that is a deed of its own
    const holding = look(p, L, s.x, s.y).kind === 'plate' && !(L.bar && L.bar.x === s.x && L.bar.y === s.y);
    if (!holding) for (let k = 0; k < reach.length; k++) { const j = reach[k], x = j % p.w, y = Math.floor(j / p.w); if (k && special(p, L, look(p, L, x, y), labels)) continue; for (let d = 0; d < 4; d++) { const u = x + WAYS[d][0], v = y + WAYS[d][1], m = v * p.w + u; if (mark.has(m) || !pass(p, L, x, y, d)) continue; mark.set(m, j); reach.push(m); } }
    const id = `${code(L)}/${Math.min(...reach)}/${reach.length}/${clocks.length || special(p, L, look(p, L, s.x, s.y), labels) ? s.y * p.w + s.x : ''}`; if (seen.has(id)) continue; seen.add(id); if (all) all.push(s);
    const trail = () => { const out = []; for (let q = s; q.deed; q = q.up) out.push(q.deed); return out.reverse(); };
    const add = (L2, x, y, deed) => { const q = settle(L2, x, y); if (q) list.push({ L: L2, x: q[0], y: q[1], up: s, deed }); };
    for (const j of reach) if (goal(p, L, j % p.w, Math.floor(j / p.w))) return [...trail(), { do: 'walk', x: j % p.w, y: Math.floor(j / p.w) }];
    for (const j of reach) {
      const x = j % p.w, y = Math.floor(j / p.w), c = look(p, L, x, y), hot = j !== reach[0] && special(p, L, c, labels);
      if (hot || (j === reach[0] && !s.deed && special(p, L, c, labels))) { const M = copy(L), hits = enter(p, M, x, y); let q = [x, y]; for (const e of hits) for (const [k, v] of e.dial || []) q = dial(p, M, k, v, q); add(M, q[0], q[1], { do: 'enter', x, y }); if (hot) continue; }
      for (let d = 0; d < 4; d++) {
        for (const button of ['use', 'tool']) { const o = offer(p, L, x, y, d, button); if (!o || (o.do === 'aim' && o.i < 0)) continue; const M = copy(L), r = act(p, M, o); let q = [x, y]; for (const [k, v] of r.dial || []) q = dial(p, M, k, v, q); add(M, q[0], q[1], { do: o.do, x, y, d, button, i: o.i }); }
        const b = pushes(p, L, x, y, d); if (b >= 0) { const M = copy(L); push(M, b, d); add(M, x, y, { do: 'push', x, y, d }); }
      }
    }
    if (holding) for (let d = 0; d < 4; d++) if (pass(p, L, s.x, s.y, d)) add(copy(L), s.x + WAYS[d][0], s.y + WAYS[d][1], { do: 'step', x: s.x + WAYS[d][0], y: s.y + WAYS[d][1] });
    // waiting: where someone stands when a door shuts decides which side of it they are on, so try each side once
    for (const [k, d] of clocks) {
      if (d.unless && holds(d.unless, L)) continue; const v = (L.dials[k] + 1) % d.n, been = new Set();
      for (const j of reach) {
        if (gated(look(p, L, j % p.w, Math.floor(j / p.w)))) continue; const M = copy(L), q = dial(p, M, k, v, [j % p.w, Math.floor(j / p.w)]), from = q[1] * p.w + q[0]; if (been.has(from)) continue;
        const near = [from]; been.add(from); for (let n2 = 0; n2 < near.length; n2++) { const x = near[n2] % p.w, y = Math.floor(near[n2] / p.w); for (let e = 0; e < 4; e++) { const m = (y + WAYS[e][1]) * p.w + x + WAYS[e][0]; if (!been.has(m) && pass(p, M, x, y, e)) { been.add(m); near.push(m); } } }
        add(M, q[0], q[1], { do: 'wait', x: j % p.w, y: Math.floor(j / p.w), dial: k, to: v });
      }
    }
  }
  return list.length < most ? null : undefined;
}
const gated = (c) => c.t?.type === 'gate'; // nobody waits in a doorway
