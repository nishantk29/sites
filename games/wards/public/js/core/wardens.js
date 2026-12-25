// The twelve wardens. Each one is part of the lock it lives in, and each is beaten by working it, not by hitting harder:
// a warden only takes a blow while it is open, and what opens it is different every time.
import { shift, wound, shoot, angle, toward, apart, roll, inArena, R } from './step.js';

const cx = (p) => p.lock.arena[0] + (p.lock.arena[2] - 1) / 2, cy = (p) => p.lock.arena[1] + (p.lock.arena[3] - 1) / 2;
const say = (s, k, more = {}) => s.events.push({ k, x: s.boss.x, y: s.boss.y, ...more });
const spots = (p, list) => list.map(([x, y, more]) => ({ x: cx(p) + x, y: cy(p) + y, on: 0, ...more }));
const turnTo = (b, a, v) => { b.a += Math.max(-v, Math.min(v, angle(a - b.a))); };
const walk = (p, s, b, a, v) => shift(p, s, b, Math.cos(a) * v, Math.sin(a) * v, Math.min(0.48, b.r));
const mode = (b, m) => { b.mode = m; b.t = 0; };
const open = (s, n, hits = 2) => { const b = s.boss; b.open = n; b.left = hits; mode(b, 'open'); say(s, 'opened'); };
// a ring that spreads over the floor: step back out of reach, or stand your ground with the bar
const ring = (s, x, y, far, v = 0.075) => { s.boss.rings.push({ x, y, r: 0.4, far, v, hit: false }); say(s, 'stomp'); };
function rings(s) { const b = s.boss; b.rings = b.rings.filter((q) => { q.r += q.v; if (!q.hit && Math.abs(apart(q, s.odo) - q.r) < 0.28) { q.hit = true; wound(s, q); } return q.r < q.far; }); }
// something falling: its shadow first
function drops(s) { const b = s.boss; b.drops = b.drops.filter((q) => { if (++q.t < q.n) return true; say(s, 'thud', { x: q.x, y: q.y }); if (apart(q, s.odo) < q.r) wound(s, q, { through: true }); return false; }); }
const drop = (s, x, y, n = 60, r = 0.8) => s.boss.drops.push({ x, y, t: 0, n, r });
const bump = (s, far = 0.2) => { const b = s.boss; if (apart(b, s.odo) < b.r + R - 0.05) return wound(s, b, { push: far }); return 'no'; };

export const WARDENS = {
  // charges in a straight line. Let it hit the wall and its latch springs out.
  doorman: {
    name: 'The Doorman', line: 'He holds the door. He has never let go of it.', hp: 6, r: 0.62,
    step(p, s, b, o) {
      const fast = b.hp <= 3;
      if (b.mode === 'rest') { turnTo(b, toward(b, o), 0.05); walk(p, s, b, toward(b, o), 0.022); if (b.t > (fast ? 50 : 80)) { mode(b, 'aim'); say(s, 'aim'); } }
      else if (b.mode === 'aim') { if (b.t < 30) turnTo(b, toward(b, o), 0.09); if (b.t > 44) mode(b, 'charge'); }
      else if (b.mode === 'charge') { const x = b.x, y = b.y; walk(p, s, b, b.a, fast ? 0.165 : 0.14); if (Math.hypot(b.x - x, b.y - y) < 0.06) { say(s, 'slam'); if (fast && b.n++ % 2 === 0) mode(b, 'aim'); else open(s, 120, 2); } }
      else if (b.open <= 0) mode(b, 'rest');
      if (b.mode !== 'open') bump(s, 0.26);
    },
  },
  // sits out of reach on its scale until all three levers are pulled
  weigher: {
    name: 'The Weigher', line: 'It has found you wanting, and it has not started yet.', hp: 6, r: 0.8,
    start: (p, s, b) => { b.lift = 2; b.props = spots(p, [[-4, 3, { k: 'lever' }], [4, 3, { k: 'lever' }], [0, -3, { k: 'lever' }]]); },
    use: (p, s, b, q) => { if (q.on) return; q.on = 1; b.lift -= 2 / 3; if (b.props.every((k) => k.on)) { b.lift = 0; open(s, 190, 2); } },
    step(p, s, b, o) {
      if (b.mode === 'open') { if (b.open > 0) return; b.lift = 2; b.props.forEach((q) => { q.on = 0; }); mode(b, 'rest'); ring(s, b.x, b.y, 3.6); return; }
      const every = b.hp > 4 ? 95 : b.hp > 2 ? 75 : 58; if (b.t % every === 0) drop(s, o.x + (roll(s) - 0.5), o.y + (roll(s) - 0.5), 58, 0.85); if (b.t % 260 === 200) ring(s, b.x, b.y, 3.4);
      if (apart(b, o) < 1.1) wound(s, b);
    },
  },
  // bows to the right key and to nothing else
  usher: {
    name: 'The Usher', line: 'Show your key at the door, please. No, the other one.', hp: 6, r: 0.55,
    start: (p, s, b) => { b.face = 1; b.hold = -1; b.props = spots(p, [[-5, -4, { k: 'stand', n: 0 }], [5, -4, { k: 'stand', n: 1 }], [0, 4, { k: 'stand', n: 2 }]]); },
    use: (p, s, b, q) => { b.hold = q.n; b.props.forEach((k) => { k.on = k === q ? 1 : 0; }); if (q.n === b.face) say(s, 'bow'); },
    shut: (s, b) => b.hold !== b.face,
    step(p, s, b, o) {
      const bowed = b.hold === b.face; b.open = bowed ? 2 : 0; b.left = 1;
      if (b.mode === 'rest') { turnTo(b, toward(b, o), 0.06); if (apart(b, o) > 1.3) walk(p, s, b, b.a, bowed ? 0.026 : 0.036); if (b.t > 60 && apart(b, o) < 2) { mode(b, 'raise'); say(s, 'aim'); } else if (b.t > 150) { mode(b, 'throw'); } }
      else if (b.mode === 'raise') { if (b.t > 40) { mode(b, 'sweep'); say(s, 'sweep'); } }
      else if (b.mode === 'sweep') { if (b.t < 10 && apart(b, o) < 2.1 && Math.abs(angle(toward(b, o) - b.a)) < 1.2) wound(s, b); if (b.t > 46) mode(b, 'rest'); }
      else if (b.mode === 'throw') { if (b.t === 30) for (const k of [-0.35, 0, 0.35]) shoot(s, b, b.a + k); if (b.t > 50) mode(b, 'rest'); }
    },
    struck: (p, s, b) => { b.face = (b.face + 1 + Math.floor(roll(s) * 2)) % 3; b.open = 0; const a = toward(s.odo, b); b.back = [Math.cos(a) * 0.2, Math.sin(a) * 0.2, 12]; say(s, 'newface'); },
  },
  // five pins, one up at a time. Set all five.
  sisters: {
    name: 'The Five Sisters', line: 'They are never all at home at once.', hp: 5, r: 0.45,
    start: (p, s, b) => { b.pins = [[-4, -2], [-2, 1], [0, -2.5], [2, 1], [4, -2]].map(([x, y]) => ({ x: cx(p) + x, y: cy(p) + y, set: false, up: 0 })); b.at = 2; },
    step(p, s, b, o) {
      const q = b.pins[b.at], quick = 5 - b.hp; Object.assign(b, { x: q.x, y: q.y }); b.a = toward(q, o);
      b.pins.forEach((k, i) => { const to = k.set ? 0.35 : i === b.at && b.mode !== 'sink' ? 1 : 0; k.up += (to - k.up) * 0.14; });
      if (b.mode === 'rest') { b.open = b.t > 16 ? 2 : 0; b.left = 1; if (b.t === 40 || (quick > 2 && b.t === 70)) for (const k of quick > 1 ? [-0.4, 0, 0.4] : [-0.2, 0.2]) shoot(s, b, b.a + k, 0.075); if (b.t > 150 - quick * 10) { mode(b, 'sink'); say(s, 'sink'); } }
      else if (b.t > 26) { const left = b.pins.map((k, i) => i).filter((i) => !b.pins[i].set && i !== b.at); if (left.length) b.at = left[Math.floor(roll(s) * left.length)]; mode(b, 'rest'); say(s, 'rise'); }
      for (const k of b.pins) if (k.up > 0.5 && !k.set && apart(k, o) < 0.6) { const a = toward(k, o); shift(p, s, o, Math.cos(a) * 0.08, Math.sin(a) * 0.08); }
    },
    struck: (p, s, b) => { b.pins[b.at].set = true; say(s, 'set'); mode(b, 'sink'); },
  },
  // a gap runs round it, and only the gap can be struck through. Two arms sweep the floor.
  combination: {
    name: 'The Combination', line: 'Left, then right, then left again. Mind the hands.', hp: 6, r: 0.7,
    start: (p, s, b) => { b.gap = 0; b.arm = 1; b.way = 1; },
    shut: (s, b) => Math.abs(angle(toward(b, s.odo) - b.gap)) > 0.62,
    step(p, s, b, o) {
      const v = 0.006 + (6 - b.hp) * 0.0011; b.gap = angle(b.gap - b.way * 0.012); b.arm += b.way * v; b.open = 2; b.left = 1; b.arms = b.hp > 3 ? 1 : 2;
      for (let k = 0; k < b.arms; k++) { const a = b.arm + k * Math.PI, d = apart(b, o), off = angle(toward(b, o) - a); if (d < 4.6 && Math.abs(off) * d < 0.36 && Math.abs(off) < 1) wound(s, { x: o.x - Math.cos(a + b.way * 1.57), y: o.y - Math.sin(a + b.way * 1.57) }, { push: 0.12 }); }
      if (b.t % 150 === 100) for (let k = 0; k < 5; k++) shoot(s, b, b.gap + Math.PI + (k - 2) * 0.5, 0.06); if (apart(b, o) < b.r + R) { const a = toward(b, o); shift(p, s, o, Math.cos(a) * 0.08, Math.sin(a) * 0.08); }
    },
    struck: (p, s, b) => { b.way *= -1; b.gap = angle(b.gap + 1.9 + roll(s) * 2); say(s, 'number'); const a = toward(b, s.odo); Object.assign(s.odo, { back: 10, bx: Math.cos(a) * 0.12, by: Math.sin(a) * 0.12 }); },
  },
  // swims where the water is. Turn the lit valve to leave it on dry land.
  shackle: {
    name: 'The Shackle', line: 'It has been under a long time and would like company.', hp: 6, r: 0.6,
    start: (p, s, b) => { b.deep = 1; b.props = spots(p, [[-5, 0, { k: 'valve', on: 0 }], [5, 0, { k: 'valve', on: 1 }]]); mode(b, 'swim'); },
    use: (p, s, b, q) => { if (q.on || b.mode === 'open') return; b.props.forEach((k) => { k.on = 1; }); b.deep = 0; open(s, 170, 2); say(s, 'drain'); },
    slow: (s) => (s.boss.deep ? 0.72 : 1),
    step(p, s, b, o) {
      b.level = (b.level ?? 1) + ((b.deep ? 1 : 0) - (b.level ?? 1)) * 0.05;
      if (b.mode === 'open') { if (b.open > 0) return; b.deep = 1; b.n++; b.props.forEach((q, i) => { q.on = i === b.n % 2 ? 0 : 1; }); mode(b, 'swim'); say(s, 'flood'); return; }
      if (b.mode === 'swim') { turnTo(b, toward(b, o), 0.045); walk(p, s, b, b.a, b.hp > 3 ? 0.046 : 0.055); if (b.t > 90 && apart(b, o) < 3.4) { mode(b, 'aim'); say(s, 'aim'); } }
      else if (b.mode === 'aim') { if (b.t < 22) turnTo(b, toward(b, o), 0.1); if (b.t > 34) { mode(b, 'leap'); say(s, 'leap'); } }
      else if (b.mode === 'leap') { walk(p, s, b, b.a, 0.15); bump(s, 0.24); if (b.t > 26) { ring(s, b.x, b.y, 1.9); mode(b, 'swim'); } }
    },
  },
  // awake for a while, then asleep until the clock strikes. Do not still be there when it does.
  clerk: {
    name: 'The Night Clerk', line: 'Closed. Come back between the hours.', hp: 8, r: 0.6,
    start: (p, s, b) => { b.hand = 0; },
    step(p, s, b, o) {
      if (b.mode === 'open') { b.hand = 1 - b.open / 150; if (b.open <= 0) { ring(s, b.x, b.y, 3.2, 0.1); mode(b, 'rest'); say(s, 'strike'); } return; }
      const day = b.hp > 4 ? 300 : 260; b.hand = b.t / day; turnTo(b, toward(b, o), 0.06); walk(p, s, b, toward(b, o) + Math.sin(b.t * 0.02) * 1.3, 0.024);
      const every = b.hp > 4 ? 70 : 52; if (b.t % every === every - 1) { const n = b.hp > 4 ? 3 : 5; for (let k = 0; k < n; k++) shoot(s, b, b.a + (k - (n - 1) / 2) * 0.3, 0.07, { kind: 'paper' }); } bump(s);
      if (b.t >= day) { say(s, 'sleep'); open(s, 150, 2); }
    },
  },
  // four drawers. One is open; the shut ones shoot out at you.
  joiner: {
    name: 'The Joiner', line: 'Everything it owns fits inside something else.', hp: 8, r: 0.85,
    start: (p, s, b) => { b.side = 0; b.out = 0; b.x = cx(p); },
    shut: (s, b) => Math.abs(angle(toward(b, s.odo) - b.a - b.side * Math.PI / 2)) > 0.75,
    step(p, s, b, o) {
      b.open = b.mode === 'rest' ? 2 : 0; b.left = 1; const quick = b.hp <= 4;
      if (b.mode === 'rest') { if (b.t > (quick ? 78 : 104)) { mode(b, 'aim'); say(s, 'aim'); } else walk(p, s, b, toward(b, o), 0.014); if (apart(b, o) < b.r + R) { const a = toward(b, o); shift(p, s, o, Math.cos(a) * 0.09, Math.sin(a) * 0.09); } }
      else if (b.mode === 'aim') { if (b.t > 34) { mode(b, 'burst'); say(s, 'burst'); } }
      else if (b.mode === 'burst') { b.out = Math.sin(Math.min(1, b.t / 26) * Math.PI); for (let k = 0; k < 4; k++) if (k !== b.side) { const a = b.a + k * Math.PI / 2, far = b.r + b.out * 2.2, d = apart(b, o), off = angle(toward(b, o) - a); if (Math.abs(off) < 1 && Math.abs(Math.sin(off)) * d < 0.62 && d < far + R) wound(s, b, { push: 0.22 }); } if (b.t > 26) { b.out = 0; mode(b, 'turn'); b.to = b.a + (roll(s) < 0.5 ? 1 : -1) * Math.PI / 2; } }
      else if (b.mode === 'turn') { turnTo(b, b.to, 0.08); if (b.t > 24) mode(b, 'rest'); }
    },
    struck: (p, s, b) => { b.side = (b.side + 2) % 4; say(s, 'shutter'); },
  },
  // reads aloud. Spell the word on its cover to make it stop.
  reader: {
    name: 'The Reader', line: 'It has read every word but one.', hp: 6, r: 0.6, words: ['PAGE', 'WORD', 'INK'],
    start(p, s, b) { b.word = 'PAGE'; b.got = 0; this.lay(p, s, b); },
    lay(p, s, b) { b.got = 0; b.last = -1; const at = [[-4, -3], [4, -3], [-4, 3], [4, 3], [0, -3], [0, 3]], extra = b.word.length < 4 ? 1 : 0, list = [...b.word, ...'SLT'.slice(0, extra)]; for (let k = at.length - 1; k > 0; k--) { const j = Math.floor(roll(s) * (k + 1)); [at[k], at[j]] = [at[j], at[k]]; } b.props = spots(p, list.map((ch, k) => [...at[k], { k: 'letter', ch, flat: true }])); },
    step(p, s, b, o) {
      if (b.mode === 'open') { if (b.open > 0) return; const w = this.words; b.word = w[(w.indexOf(b.word) + 1) % w.length]; this.lay(p, s, b); mode(b, 'rest'); say(s, 'newword'); return; }
      const on = b.props.findIndex((q) => apart(q, o) < 0.55); if (on >= 0 && on !== b.last) { const q = b.props[on]; if (q.on) { /* already read */ } else if (q.ch === b.word[b.got]) { q.on = 1; b.got++; say(s, 'letter', { word: b.got }); if (b.got === b.word.length) { open(s, 170, 2); return; } } else { b.props.forEach((k) => { k.on = 0; }); b.got = 0; say(s, 'wrong'); } } b.last = on;
      turnTo(b, toward(b, o), 0.05); walk(p, s, b, toward(b, o), b.hp > 3 ? 0.028 : 0.036); const every = b.hp > 3 ? 84 : 62; if (b.t % every === every - 1) { shoot(s, b, b.a, 0.07, { kind: 'ink' }); drop(s, o.x + (roll(s) - 0.5) * 1.4, o.y + (roll(s) - 0.5) * 1.4, 60, 0.7); } bump(s);
    },
  },
  // pulls everything towards it. Send it something heavy.
  lodestone: {
    name: 'The Lodestone', line: 'Everything comes to it in the end.', hp: 6, r: 0.75,
    start: (p, s, b) => { b.y = cy(p); b.props = spots(p, [[-4, -3, { k: 'lump' }], [4, -3, { k: 'lump' }], [-4, 3, { k: 'lump' }], [4, 3, { k: 'lump' }]]); b.way = 1; },
    use: (p, s, b, q) => { if (q.vx || q.on) return; const a = b.way > 0 ? toward(q, b) : s.odo.a; q.vx = Math.cos(a) * 0.13; q.vy = Math.sin(a) * 0.13; q.t = 0; say(s, 'lump', { x: q.x, y: q.y }); },
    step(p, s, b, o) {
      for (const q of b.props) {
        if (q.on) { if (--q.on === 1) { q.on = 0; q.x = q.hx; q.y = q.hy; say(s, 'back', { x: q.x, y: q.y }); } continue; } q.hx ??= q.x; q.hy ??= q.y;
        if (q.vx) { q.x += q.vx; q.y += q.vy; q.t++; if (b.way < 0 && apart(q, b) < 2.4 && b.mode !== 'open') { q.vx *= -1; q.vy *= -1; } if (apart(q, b) < b.r + 0.4 && b.mode !== 'open') { q.on = 260; q.vx = q.vy = 0; say(s, 'clamp'); open(s, 150, 2); } if (q.t > 80 || !inArena(p, Math.round(q.x), Math.round(q.y))) { q.on = 40; q.vx = q.vy = 0; } }
      }
      if (b.mode === 'open') { if (b.open <= 0) { mode(b, 'rest'); ring(s, b.x, b.y, 3); } return; }
      const beat = b.hp > 3 ? 210 : 170; if (b.t % beat === 0) { b.way *= -1; say(s, 'flip'); }
      const d = apart(b, o), a = toward(o, b), k = b.way * 0.034 * Math.min(1, 4 / Math.max(1, d)) * (o.guard ? 0.4 : 1); shift(p, s, o, Math.cos(a) * k, Math.sin(a) * k);
      if (b.t % 90 === 60) for (let i = 0; i < 6; i++) shoot(s, b, b.t * 0.7 + i * Math.PI / 3, 0.055, { kind: 'shard' }); bump(s, 0.24);
    },
  },
  // does whatever you do, back to front. Walk it into the glue.
  copyist: {
    name: 'The Copyist', line: 'It does what you do. It does it backwards.', hp: 6, r: 0.4,
    start: (p, s, b) => { b.traps = [[-4, -2], [3, 3], [-2, 3], [4, -1]]; b.n = 0; b.props = [...spots(p, [[-2, -1, { k: 'pillar', solid: true }], [2, 1, { k: 'pillar', solid: true }], [0, -3, { k: 'pillar', solid: true }]]), ...spots(p, [[-4, -2, { k: 'trap', flat: true }]])]; },
    step(p, s, b, o) {
      const trap = b.props.at(-1);
      if (b.mode === 'open') { if (b.open > 0) return; b.n++; const [x, y] = b.traps[b.n % 4]; trap.x = cx(p) + x; trap.y = cy(p) + y; mode(b, 'rest'); ring(s, b.x, b.y, 1.8); return; }
      const tx = 2 * cx(p) - o.x, ty = 2 * cy(p) - o.y, far = Math.hypot(tx - b.x, ty - b.y), k = Math.min(1, 0.075 / (far || 1)), mx = (tx - b.x) * k, my = (ty - b.y) * k, solid = (nx, ny) => b.props.some((q) => q.solid && Math.hypot(nx - q.x, ny - q.y) < 0.75);
      if (!solid(b.x + mx, b.y)) shift(p, s, b, mx, 0, 0.3); if (!solid(b.x, b.y + my)) shift(p, s, b, 0, my, 0.3); if (far > 0.05) b.a = Math.atan2(my, mx);
      if (o.swing === 13) { shoot(s, b, Math.PI - o.a, 0.09, { kind: 'ink' }); } const every = b.hp > 3 ? 130 : 95; if (b.t % every === every - 1) shoot(s, b, toward(b, o), 0.07, { kind: 'ink' });
      if (b.t > 30 && apart(b, trap) < 0.6) open(s, 150, 2); bump(s);
    },
  },
  // three manners, one after another: it charges, then wants a key, then opens and shuts
  founder: {
    name: 'The Founder', line: 'Every lock in Hasp was built to keep this one in.', hp: 12, r: 0.62,
    start(p, s, b) { this.turn(p, s, b); },
    kind: (b) => (b.hp > 8 ? 'doorman' : b.hp > 4 ? 'usher' : 'joiner'),
    turn(p, s, b) { const k = this.kind(b); if (b.as === k) return; b.as = k; b.props = []; b.back = null; b.open = 0; const { hp, x, y } = b; WARDENS[k].start?.(p, s, b); b.hp = hp; b.x = x; b.y = y; if (k === 'usher') b.props = spots(p, [[-3, -3, { k: 'stand', n: 0 }], [3, -3, { k: 'stand', n: 1 }], [0, 3, { k: 'stand', n: 2 }]]); mode(b, 'rest'); say(s, 'change'); },
    use: (p, s, b, q) => WARDENS[b.as].use?.(p, s, b, q),
    shut: (s, b) => WARDENS[b.as].shut?.(s, b) || false,
    step(p, s, b, o) { this.turn(p, s, b); const low = b.hp; const real = b.hp; if (b.as === 'doorman') b.hp = real - 8 > 2 ? 4 : 3; else if (b.as === 'joiner') b.hp = 4; WARDENS[b.as].step(p, s, b, o); b.hp = low; },
    struck: (p, s, b) => WARDENS[b.as].struck?.(p, s, b),
  },
};

export function wake(p, s) {
  const kind = p.lock.warden, w = WARDENS[kind], at = p.lock.keeper || p.warden || [cx(p), cy(p)];
  const b = s.boss = { kind, x: at[0], y: at[1], a: Math.PI / 2, r: w.r, hp: w.hp, max: w.hp, mode: 'rest', t: 0, n: 0, open: 0, left: 0, hurt: 0, intro: 110, props: [], rings: [], drops: [], slow: w.slow };
  w.start?.(p, s, b); s.shots = []; s.loose = s.loose.filter((q) => q.keep !== undefined); s.events.push({ k: 'warden', kind });
}
export function wardenOffer(p, s) {
  const w = WARDENS[s.boss.kind]; if (!w.use) return null; let best = null, near = 1.25;
  for (const q of s.boss.props) { if (q.flat || q.solid || (q.on && q.k !== 'stand') || (q.on && q.k === 'stand')) continue; const d = apart(q, s.odo); if (d < near) { near = d; best = q; } }
  return best ? { warden: true, q: best, word: { lever: 'Pull', valve: 'Turn', stand: 'Take key', lump: 'Shove' }[best.k] } : null;
}
export function wardenUse(p, s, o) { s.odo.reach = 14; s.odo.a = toward(s.odo, o.q); s.events.push({ k: o.q.k === 'stand' ? 'cut' : 'lever', x: o.q.x, y: o.q.y }); WARDENS[s.boss.kind].use(p, s, s.boss, o.q); }
export function wardenStruck(p, s) {
  const b = s.boss, w = WARDENS[b.kind], o = s.odo; if (b.dead || b.intro > 0 || b.hurt > 0) return; const d = apart(o, b); if (d > 0.95 + b.r || Math.abs(angle(toward(o, b) - o.a)) > 1.15) return;
  if (b.open <= 0 || b.left <= 0 || b.lift > 0 || w.shut?.(s, b)) { say(s, 'clang'); const a = toward(b, o); Object.assign(o, { back: 7, bx: Math.cos(a) * 0.09, by: Math.sin(a) * 0.09 }); return; }
  b.hp--; b.left--; b.hurt = 22; say(s, 'hit'); if (b.hp > 0 && b.left <= 0 && b.open > 20 && b.mode === 'open') b.open = 20;
  if (b.hp <= 0) { b.dead = 1; s.shots = []; b.rings = []; b.drops = []; say(s, 'beaten'); return; } w.struck?.(p, s, b);
}
export function wardenStep(p, s) {
  const b = s.boss, w = WARDENS[b.kind], o = s.odo;
  if (b.dead) { if (++b.dead > 130) { s.mode = 'won'; s.events.push({ k: 'won' }); } return; }
  if (b.intro > 0) { b.intro--; return; }
  b.t++; if (b.hurt > 0) b.hurt--; if (b.open > 0) b.open--; if (b.back) { shift(p, s, b, b.back[0], b.back[1], 0.45); if (--b.back[2] <= 0) b.back = null; }
  w.step(p, s, b, o); rings(s); drops(s);
  const [ax, ay, aw, ah] = p.lock.arena; b.x = Math.max(ax, Math.min(ax + aw - 1, b.x)); b.y = Math.max(ay, Math.min(ay + ah - 1, b.y));
  // nobody walks through the furniture
  for (const q of b.props) if (!q.flat && !q.on && !q.vx) { const d = apart(q, o); if (d < 0.68) { const a = toward(q, o); shift(p, s, o, Math.cos(a) * (0.68 - d), Math.sin(a) * (0.68 - d)); } }
}
