// The armies on the ground: finds what every man is doing at a moment (ranks.js), picks the full or the far-off model for him
// and draws them all, first their long shadows and then themselves. strokes.js swings the joints.
import { buildModels, near as carve, FLOATS } from './figures.js';
import { orders, stand, drillBook, track, walked, gait, heading, volley, roles, mounted, CYCLE, ROUND } from './ranks.js';
import { TROOP_VS, TROOP_FS, SPAN } from './strokes.js';

const EACH = 16; // numbers for one figure: place and size, way and stride, act, own
const SIZE = { foot: 1.2, light: 1.15, guardFoot: 1.3, horse: 1.12, heavy: 1.18, guardHorse: 1.2, gun: 1.25, staff: 1.3 };
const TRADE = { '': 0, taken: 1, drum: 2, officer: 3, flag: 4, gunner: 5, lance: 6 };
const NEAR = 420;      // how many figures a frame may be drawn in full
const CLOSE = 260000;  // how many corners the carved ones nearest the reader may take, and from what part of the picture's height
const TALL = 0.105;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), PI = Math.PI;

export function mountTroops(gl, { program, army, extras = [], heightAt, isWet, fires, taken, duration }) {
  const { data: shape, parts } = buildModels(), names = Object.keys(parts), number = new Map(names.map((n, i) => [n, i]));
  // Shadows are thrown by the far-off model, except that the colours throw their own.
  const thrown = names.map((n) => (n.endsWith(':flag') ? parts[n] : parts[`${n.replace(/:(officer|drum|gunner)$/, '')}:far`] ?? parts[n]));
  const model = (side, kind, role = '') => number.get(`${side}-${kind}${role && `:${role}`}`) ?? number.get(`${side}-foot${role && `:${role}`}`);
  const most = army.reduce((n, u) => n + u.figures.length * (u.kind === 'gun' ? 8 : 1), extras.length + 8);
  const rough = new Float32Array(most * EACH), sorted = new Float32Array(most * EACH), big = new Float32Array(most), part = new Uint16Array(most), distant = new Uint16Array(most);
  const kinds = names.length, tally = new Uint16Array(kinds * 2), start = new Uint16Array(kinds * 2), fill = new Uint16Array(kinds * 2), xy = [0, 0], next = [0, 0];

  for (const u of army) {
    u.book = drillBook(u); u.path = track(u, duration); u.roles = roles(u); u.horse = mounted(u.kind);
    u.models = u.figures.map((f, i) => (u.kind === 'gun' ? model(u.side, 'gun') : u.kind === 'staff' ? model('france', i ? 'staff' : 'chief') : model(u.side, u.kind, u.roles[i])));
    u.distant = u.kind === 'gun' ? model(u.side, 'gun') : model(u.side, u.kind, 'far');
    u.lost = u.figures.filter((f, i) => { f.i = i; return f.falls !== Infinity; }).sort((a, b) => a.falls - b.falls);
    const from = u.taken ? taken(u.taken) : Infinity, tall = SIZE[u.kind];
    u.figures.forEach((f, i) => {
      if (f.falls === Infinity) return;
      const o = orders(u, f.falls); stand(o, f, i, xy);
      const [x, z] = xy, way = (o.pose.a * PI) / 180 + f.jx * 1.4, y = heightAt(x, z), side = f.luck > 0.55 ? 1 : -1;
      // The slope he lies along, from the ground under his head.
      const hx = x - Math.sin(way) * side * tall, hz = z + Math.cos(way) * side * tall;
      f.end = { x, z, y, way, slope: -side * Math.atan2(heightAt(hx, hz) - y, tall), out: isWet(x, z) ? 'gone' : f.falls >= from && f.luck > 0.2 ? 'taken' : 'fallen' };
    });
  }

  const buffer = (data, use) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, use); return b; };
  // Models go to the graphics chip in 16 bytes a corner: place as three short numbers, then the normal, the colour and the joint.
  const load = (v) => {
    const n = v.length / FLOATS, bytes = new ArrayBuffer(n * 16), place = new Int16Array(bytes), way = new Int8Array(bytes), dye = new Uint8Array(bytes);
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const at = i * FLOATS + k; place[i * 8 + k] = Math.round((v[at] / SPAN) * 32767); way[i * 16 + 8 + k] = Math.round(clamp(v[at + 3], -1, 1) * 127); dye[i * 16 + 12 + k] = Math.round(v[at + 6] * 255); if (!k) dye[i * 16 + 15] = v[at + 9]; }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); buffer(dye, gl.STATIC_DRAW);
    [[0, 3, gl.SHORT, true, 0], [1, 3, gl.BYTE, true, 8], [2, 3, gl.UNSIGNED_BYTE, true, 12], [3, 1, gl.UNSIGNED_BYTE, false, 15]].forEach(([i, size, type, whole, at]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, type, whole, 16, at); });
    for (let i = 4; i < 8; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); }
    gl.bindVertexArray(null); return vao;
  };
  const vao = load(shape), men = buffer(sorted, gl.DYNAMIC_DRAW);
  // The carved models, each made the first time a man of its kind comes close: its own list of corners, or null where there is none.
  // Only one is made in a frame, so that arriving in a crowd of many kinds never holds the picture up.
  let made = false, waiting = false;
  const carved = names.map(() => undefined), carvedOf = (i) => { if (carved[i] === undefined && !made) { made = !names[i].endsWith(':far'); const v = names[i].endsWith(':far') ? null : carve(names[i]); carved[i] = v && { vao: load(v), count: v.length / FLOATS }; } return carved[i]; };
  // The rest are made ahead of time, one in every quiet moment while the opening is read.
  const wanted = [...new Set(army.flatMap((u) => u.models))], quiet = globalThis.requestIdleCallback ?? ((f) => setTimeout(f, 40));
  const prepare = () => { const i = wanted.find((k) => carved[k] === undefined); if (i === undefined) return; made = false; carvedOf(i); setTimeout(() => quiet(prepare), 120); };
  setTimeout(() => quiet(prepare), 600);
  const paint = program(TROOP_VS, TROOP_FS);

  let n = 0, vp = null, tallness = 1; const shots = []; let shotCount = 0;
  // Whether anything within `room` of a spot can reach the picture, or throw a shadow into it.
  const seen = (x, y, z, room) => {
    const w = vp[3] * x + vp[7] * y + vp[11] * z + vp[15] + room; if (w < 1) return false;
    const cy = vp[1] * x + vp[5] * y + vp[9] * z + vp[13], far = room * 3.6;
    return Math.abs(vp[0] * x + vp[4] * y + vp[8] * z + vp[12]) < w + far && cy < w + far && cy > -w - far;
  };
  function add(kind, far, x, y, z, size, way, stride, legs, slope, aim, thrust, ram, fell, luck, trade, kick, ink) {
    const w = vp[3] * x + vp[7] * y + vp[11] * z + vp[15]; if (w < 1 || n >= most) return;
    const k = n * EACH; rough[k] = x; rough[k + 1] = y; rough[k + 2] = z; rough[k + 3] = size; rough[k + 4] = way; rough[k + 5] = stride; rough[k + 6] = legs; rough[k + 7] = slope;
    rough[k + 8] = aim; rough[k + 9] = thrust; rough[k + 10] = ram; rough[k + 11] = fell; rough[k + 12] = luck; rough[k + 13] = trade; rough[k + 14] = kick; rough[k + 15] = ink;
    // One who only throws a shadow into the picture, from beside or behind the eye, needs no fine drawing.
    const beside = Math.abs(vp[0] * x + vp[4] * y + vp[8] * z + vp[12]) - w > size * Math.hypot(vp[0], vp[4], vp[8]) || w < 1.6;
    part[n] = kind; distant[n] = far; big[n] = beside ? 0 : (size * tallness) / w; n++;
  }
  const shot = (x, y, z, dx, dz, age, seed, size) => { const s = shots[shotCount] ?? (shots[shotCount] = {}); shotCount++; s.x = x; s.y = y; s.z = z; s.dx = dx; s.dz = dz; s.age = age; s.seed = seed; s.size = size; };

  function fallen(u, f, i, t, tall) {
    const e = f.end, since = t - f.falls, luck = f.luck;
    if (e.out === 'gone') { if (since < 1.8) add(u.models[i], u.distant, e.x, e.y - since * 0.75, e.z, tall, e.way, 0, 0, 0, 0, 0, 0, 0.25 * clamp(since), luck, 1, 0, 0); return; }
    if (u.kind === 'gun') { add(u.models[i], u.distant, e.x, e.y, e.z, tall, e.way, 0, 0, 0.12 * (luck - 0.5), 0, 0, 0, 0, luck, 0, 0, 0.12); return; }
    if (e.out === 'taken') { add(u.models[i], u.distant, e.x, e.y, e.z, tall * 0.97, e.way + 2 * luck, 0, 0, 0, 0, 0, 0, 0, luck, TRADE.taken, 0, 0.16); return; }
    add(u.models[i], u.distant, e.x, e.y, e.z, tall, e.way, f.phase, 0, e.slope, 0, 0, 0, clamp(since / 0.9), luck, 0, 0, 0.12 + 0.40 * clamp(since / 26));
  }
  // A gun with its four men; on the road two horses draw it, trail first.
  function battery(u, f, i, t, x, z, way, speed, firing, stride) {
    const s = Math.sin(way), c = Math.cos(way), tall = SIZE.gun, spot = (a, b) => [x + a * c - b * s, z + a * s + b * c], rolling = speed > 0.12;
    const at = firing && !rolling ? (t + i * 1.9 + f.luck) % 6.5 : 4, back = at < 1.4 ? Math.exp(-at * 2.2) * Math.min(1, at * 14) : 0, [gx, gz] = spot(0, back * 0.55);
    add(u.models[i], u.distant, gx, heightAt(gx, gz), gz, tall, rolling ? way + PI : way, rolling ? -stride * 2 : back * 2, 0, rolling ? 0 : Math.atan2(heightAt(...spot(0, 0.8)) - heightAt(...spot(0, -0.5)), -1.3) * 0.7, 0, 0, 0, 0, f.luck, 0, 0, 0);
    if (rolling) for (const k of [-0.3, 0.3]) { const [hx, hz] = spot(k, -1.75); add(number.get('team'), number.get('team:far'), hx, heightAt(hx, hz), hz, 1.1, way, stride + k * 4, gait(speed), 0, 0, 0, 0, 0, clamp(f.luck + k), 0, 0, 0); }
    const crew = model(u.side, 'foot', 'gunner'), far = model(u.side, 'foot', 'far');
    for (let k = 0; k < 4; k++) {
      const side = k % 2 ? 1 : -1, [mx, mz] = spot(side * (k < 2 ? 0.62 : 0.72), k < 2 ? -0.35 : 0.75), busy = firing && !rolling ? (k < 2 ? clamp(Math.sin((at - 2.2) * 1.5)) : clamp(Math.sin((at - 1) * 2)) * 0.8) : 0;
      add(crew, far, mx, heightAt(mx, mz), mz, 1.12, way + (rolling ? 0 : (-side * PI) / 2.4 * (k < 2 ? 1 : 0.7)), stride * 2.6 + k, gait(speed), 0, 0, busy, 0, 0, (f.luck * 7 + k * 0.29) % 1, TRADE.gunner, 0, 0);
    }
    if (at < 2.6 && firing && !rolling) { const [px, pz] = spot(0, -1.0); shot(px, heightAt(px, pz) + 0.85, pz, s, -c, at, f.phase + i, 2.4); }
  }

  /** Every figure for time t. Returns the shots whose smoke still hangs at a muzzle. */
  function muster(t, viewProj, high, open) {
    n = shotCount = 0; vp = viewProj; tallness = high * 1.74; const live = fires.filter((f) => t >= f.t0 && t <= f.t1);
    for (const u of army) {
      for (const f of u.lost) { if (f.falls > t) break; if (seen(f.end.x, f.end.y, f.end.z, 2)) fallen(u, f, f.i, t, SIZE[u.kind]); }
      const o = orders(u, t), ground = heightAt(o.pose.x, o.pose.z); if (!seen(o.pose.x, ground, o.pose.z, Math.hypot(o.pose.w, o.pose.d * o.room) / 2 + 4)) continue;
      const q = orders(u, Math.min(duration, t + 0.25)), { pose } = o, tall = SIZE[u.kind], face = (pose.a * PI) / 180, cycle = u.horse ? 2.3 : CYCLE.foot;
      const stride = (walked(u.path, t) / cycle) * PI * 2, firing = u.kind !== 'staff' && live.some((f) => Math.hypot(f.x - pose.x, f.z - pose.z) < f.r + 4 + Math.min(pose.w, 10) / 2);
      for (let i = 0; i < u.figures.length; i++) {
        const f = u.figures[i], luck = f.luck; if (f.falls <= t) continue;
        stand(o, f, i, xy); let x = xy[0], z = xy[1], y = heightAt(x, z); if (!seen(x, y, z, 3)) continue;
        stand(q, f, i, next);
        const dx = next[0] - x, dz = next[1] - z, speed = Math.hypot(dx, dz) * 4, way = heading(face, dx, dz, speed, luck) + (luck - 0.5) * (0.16 + pose.wild * 0.7);
        // Nobody stands on open water: the living keep to the edge of a hole.
        if (isWet(x, z)) for (const [hx, hz, r] of open) { const a = x - hx, b = z - hz, d = Math.hypot(a, b) || 1; if (d < r) { x = hx + (a / d) * r; z = hz + (b / d) * r; y = heightAt(x, z); } }
        const front = Math.cos(way - face), v = o.from[i * 2 + 1] + (o.to[i * 2 + 1] - o.from[i * 2 + 1]) * o.k, across = o.from[i * 2] + (o.to[i * 2] - o.from[i * 2]) * o.k;
        if (u.kind === 'gun') { battery(u, f, i, t, x, z, way, speed, firing, stride); continue; }
        if (u.horse) {
          const legs = speed < 0.06 ? 0 : Math.min(1.6, 0.42 + speed * 0.42), thrust = u.kind === 'staff' ? 0 : clamp((pose.wild - 0.25) * 2) * clamp(front * 3);
          add(u.models[i], u.distant, x, y, z, tall, way, stride + f.jx * 3, legs, 0, 0, thrust, 0, 0, luck, u.side === 'russia' && u.kind === 'horse' ? TRADE.lance : 0, 0, 0); continue;
        }
        const legs = gait(speed), role = u.roles[i], steady = clamp(1 - (speed - 0.35) * 2.5) * clamp(front * 3), hand = role === '' && luck < pose.wild * 0.75;
        let aim = 0, ram = 0, kick = 0, thrust = hand || role === 'officer' ? clamp(pose.wild * 2) * clamp(front * 3) : 0;
        // Volleys go by companies, a man here and there a little late; only the front ranks fire.
        if (firing && steady > 0 && role === '' && !hand && v < 0.62) {
          const c = (t + Math.floor(across * 3.99) * 1.35 + face + luck * 0.35 + pose.wild * f.phase * 0.5) % ROUND.long, r = volley(c < 0 ? c + ROUND.long : c);
          aim = r.up * steady; ram = r.load * steady; kick = r.kick * steady;
          if (r.since > 0 && r.since < 2.6 && steady > 0.6) { const s = Math.sin(way), co = Math.cos(way); shot(x + (s * 1.05 + co * 0.1) * tall, y + 0.86 * tall, z + (-co * 1.05 + s * 0.1) * tall, s, -co, r.since, f.phase, 1.5); }
        }
        add(u.models[i], u.distant, x, y, z, tall * (0.95 + luck * 0.1), way, stride + f.jx * 1.3, legs, 0, aim, thrust, ram, 0, luck, TRADE[role], kick, 0);
      }
    }
    for (const e of extras) { const s = e.at(t); if (s) { const y = heightAt(s[0], s[1]); if (seen(s[0], y, s[1], 3)) add(number.get(e.part), number.get(`${e.part}:far`) ?? number.get(e.part), s[0], y, s[1], e.size, s[2], s[3], s[4], 0, 0, 0, 0, 0, e.luck, e.trade ?? 1, 0, 0); } }
    pick(); send();
    shots.length = Math.max(shotCount, Math.min(shots.length, 400)); return shotCount;
  }
  // The biggest on the screen are carved, the next get the full model and the rest the far one, as many as the budgets allow. The
  // colours are always drawn in full. A part numbered past the names is the carved model of the name that far back.
  const steps = new Uint16Array(24), row = [], byHeight = (a, b) => big[b] - big[a];
  function pick() {
    steps.fill(0); for (let i = 0; i < n; i++) steps[Math.min(23, big[i] / 6 | 0)]++;
    let cut = 138, near = steps[23]; while (cut > 12 && near + steps[cut / 6 - 1] <= NEAR) near += steps[(cut -= 6) / 6];
    row.length = 0;
    for (let i = 0; i < n; i++) { if (big[i] > tallness * TALL) row.push(i); if (big[i] <= cut && !(rough[i * EACH + 13] === TRADE.flag && big[i] > 9)) part[i] = distant[i]; }
    row.sort(byHeight); let corners = 0; made = waiting = false;
    for (const i of row) { const c = carvedOf(part[i]); if (c === undefined) waiting = true; if (!c) continue; if ((corners += c.count) > CLOSE) break; part[i] += kinds; }
  }
  function send() {
    tally.fill(0); for (let i = 0; i < n; i++) tally[part[i]]++;
    for (let i = 0, k = 0; i < kinds * 2; i++) { start[i] = fill[i] = k; k += tally[i]; }
    for (let i = 0; i < n; i++) { const to = fill[part[i]]++ * EACH, from = i * EACH; for (let k = 0; k < EACH; k++) sorted[to + k] = rough[from + k]; }
    gl.bindBuffer(gl.ARRAY_BUFFER, men); gl.bufferSubData(gl.ARRAY_BUFFER, 0, sorted, 0, n * EACH);
  }
  function draw(uniforms, casts) {
    for (let i = 0; i < kinds * 2; i++) {
      if (i === 0 || i === kinds) paint.set({ ...uniforms, casts, close: i ? 1 : 0 });
      if (!tally[i]) continue;
      const model = i < kinds ? null : carved[i - kinds], [first, count] = casts ? thrown[i % kinds] : model ? [0, model.count] : parts[names[i]];
      gl.bindVertexArray(casts || !model ? vao : model.vao); gl.bindBuffer(gl.ARRAY_BUFFER, men);
      for (let k = 0; k < 4; k++) gl.vertexAttribPointer(4 + k, 4, gl.FLOAT, false, EACH * 4, start[i] * EACH * 4 + k * 16);
      gl.drawArraysInstanced(gl.TRIANGLES, first, count, tally[i]);
    }
    gl.bindVertexArray(null);
  }
  return { muster, draw, shots, get waiting() { return waiting; } };   // waiting: some of the men near by are still to be carved
}
