// A track, worked out from a short list of points: where the middle of the road runs, how wide and how high it is, what
// stands on it and when. Everything on the road is placed by two numbers, s (metres along) and d (metres right of the
// middle), so the rules never need to know the shape of the city. x and z lie flat, y is up, and a turn right is positive.
export const NODE = 2; // metres between the points a road is kept as
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;

// a smooth curve through the points, cut into even lengths
function curve(pts, closed, wide) {
  const n = pts.length, at = (i) => (closed ? pts[((i % n) + n) % n] : pts[clamp(i, 0, n - 1)]), fine = [], span = closed ? n : n - 1;
  for (let i = 0; i < span; i++) for (let k = 0; k < 40; k++) {
    const t = k / 40, p = [at(i - 1), at(i), at(i + 1), at(i + 2)], f = (j, or) => { const v = p.map((q) => q[j] ?? or); return 0.5 * (2 * v[1] + (v[2] - v[0]) * t + (2 * v[0] - 5 * v[1] + 4 * v[2] - v[3]) * t * t + (3 * v[1] - v[0] - 3 * v[2] + v[3]) * t * t * t); }, e = t * t * (3 - 2 * t);
    fine.push([f(0), f(1), f(2, 0), mix(p[1][3] ?? wide, p[2][3] ?? wide, e), i + t]);
  }
  fine.push(closed ? [...fine[0].slice(0, 4), n] : [at(n - 1)[0], at(n - 1)[1], at(n - 1)[2] ?? 0, at(n - 1)[3] ?? wide, n - 1]);
  const run = [0]; for (let i = 1; i < fine.length; i++) run.push(run[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  const len = run.at(-1), N = Math.round(len / NODE), step = len / N, nodes = []; let j = 0;
  for (let i = 0; i < (closed ? N : N + 1); i++) { const w = Math.min(len, i * step); while (j < run.length - 2 && run[j + 1] < w) j++; const t = (w - run[j]) / (run[j + 1] - run[j] || 1), q = fine[j], r = fine[j + 1]; nodes.push({ x: mix(q[0], r[0], t), z: mix(q[1], r[1], t), y: mix(q[2], r[2], t), w: mix(q[3], r[3], t), at: mix(q[4], r[4], t) }); }
  const M = nodes.length, nb = (i) => (closed ? nodes[(i + M) % M] : nodes[clamp(i, 0, M - 1)]);
  nodes.forEach((q, i) => { const a = nb(i - 1), b = nb(i + 1), l = Math.hypot(b.x - a.x, b.z - a.z) || 1; q.tx = (b.x - a.x) / l; q.tz = (b.z - a.z) / l; });
  nodes.forEach((q, i) => { const a = nb(i - 1), b = nb(i + 1); q.bend = (a.tx * b.tz - a.tz * b.tx) / (2 * step); });
  return { nodes, len, step, closed };
}
const wrap = (road, s) => (road.closed ? ((s % road.len) + road.len) % road.len : clamp(s, 0, road.len));
// where s metres along a road is
export function spot(road, s, d = 0) {
  s = wrap(road, s); const f = s / road.step, n = road.nodes.length, i = Math.min(Math.floor(f), road.closed ? n - 1 : n - 2), t = f - i, a = road.nodes[i], b = road.nodes[(i + 1) % n];
  let tx = mix(a.tx, b.tx, t), tz = mix(a.tz, b.tz, t); const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
  return { x: mix(a.x, b.x, t) - tz * d, z: mix(a.z, b.z, t) + tx * d, y: mix(a.y, b.y, t), w: mix(a.w, b.w, t), bend: mix(a.bend, b.bend, t), slope: (b.y - a.y) / road.step, tx, tz };
}
// the nearest place on a road to a point, looking only near s so that a road crossing over itself is not confused
export function find(road, x, z, s, reach = 9) {
  const n = road.nodes.length, c = Math.round(s / road.step), k = Math.ceil(reach / road.step); let best = null;
  for (let j = c - k; j <= c + k; j++) {
    if (!road.closed && (j < 0 || j > n - 2)) continue;
    const a = road.nodes[((j % n) + n) % n], b = road.nodes[(((j + 1) % n) + n) % n], ex = b.x - a.x, ez = b.z - a.z, l2 = ex * ex + ez * ez || 1, raw = ((x - a.x) * ex + (z - a.z) * ez) / l2, t = clamp(raw, 0, 1), px = a.x + ex * t, pz = a.z + ez * t, far = (x - px) ** 2 + (z - pz) ** 2;
    if (!best || far < best.far) { const l = Math.sqrt(l2); best = { far, s: wrap(road, (j + t) * road.step), d: ((x - a.x) * -ez + (z - a.z) * ex) / l, off: !road.closed && ((j === 0 && raw < 0) || (j === n - 2 && raw > 1)) ? Math.abs(raw - t) * l : 0 }; }
  }
  return best || { far: 1e9, s, d: 0, off: 1e9 };
}

// a track turned over left to right, so that half of them run the other way round
const turned = (q) => ({ ...q, pts: q.pts.map(([x, z, ...r]) => [x, -z, ...r]), ways: q.ways?.map((w) => ({ ...w, pts: w.pts.map(([x, z, ...r]) => [x, -z, ...r]) })), things: q.things.map((t) => ({ ...t, ...(t.side ? { side: -t.side } : {}), ...(t.d ? { d: -t.d } : {}) })) });
export function makeTrack(spec) {
  if (spec.flip) spec = turned(spec);
  const main = curve(spec.pts, true, spec.wide), roads = [main], sAt = (road, at) => { const q = road.nodes; let i = 0; while (i < q.length - 1 && q[i + 1].at <= at) i++; const a = q[i], b = q[i + 1]; return (i + (b && b.at > a.at ? (at - a.at) / (b.at - a.at) : 0)) * road.step; };
  for (const b of spec.ways || []) { // another way round: it leaves the road at one point and comes back at another
    const from = sAt(main, b.from), to = sAt(main, b.to), p = spot(main, from, 0), q = spot(main, to, 0), r = curve([[p.x, p.z, p.y, b.wide ?? spec.wide], ...b.pts, [q.x, q.z, q.y, b.wide ?? spec.wide]], false, b.wide ?? spec.wide);
    roads.push({ ...r, from, to, span: to - from, wake: b.wake || 1, name: b.name });
  }
  roads.forEach((r, n) => { r.n = n; });
  const things = (spec.things || []).map((q, n) => ({ road: 0, wake: 1, ...q, n, s: q.at == null ? q.s ?? 0 : sAt(roads[q.road || 0], q.at) }));
  const T = { id: spec.id, name: spec.name, spec, roads, main, len: main.len, laps: spec.laps ?? 3, things, of: (k) => things.filter((q) => q.k === k) };
  T.far = T.len * T.laps; T.lifts = T.of('lift'); T.ramps = T.of('ramp'); T.gaps = T.of('gap'); T.open = T.of('open'); T.ground = T.of('ground'); T.solid = things.filter((q) => ['stall', 'post', 'wagon', 'tram', 'gate'].includes(q.k)); T.tides = T.of('tide');
  for (const r of roads) line(r, T);
  return T;
}
// how far s is past a, going round the loop if it has to: from -half a lap to half a lap
export const past = (road, s, a) => { let q = s - a; if (road.closed) { if (q > road.len / 2) q -= road.len; else if (q < -road.len / 2) q += road.len; } return q; };
// the way round a driver would take: the gentlest line that stays on the road
function line(road, T) {
  const q = road.nodes, n = q.length, d = new Float64Array(n), P = (i) => { const a = q[i]; return [a.x - a.tz * d[i], a.z + a.tx * d[i]]; }, room = q.map((a, i) => { const s = i * road.step; let lo = -(a.w - 1.9), hi = a.w - 1.9; for (const t of T.things) if (t.road === road.n && t.k === 'stall' && Math.abs(past(road, s, t.s)) < t.len / 2 + 5) { if (t.side > 0) hi = Math.min(hi, a.w - t.out - 1.5); else lo = Math.max(lo, -a.w + t.out + 1.5); } return [lo, hi]; });
  for (let k = 0; k < 500; k++) for (let i = road.closed ? 0 : 1; i < (road.closed ? n : n - 1); i++) { const a = P((i - 1 + n) % n), b = P((i + 1) % n), c = q[i], mx = (a[0] + b[0]) / 2 - c.x, mz = (a[1] + b[1]) / 2 - c.z, want = mx * -c.tz + mz * c.tx; d[i] = clamp(d[i] + (want - d[i]) * 0.9, room[i][0], room[i][1]); }
  const pts = q.map((_, i) => P(i)); road.line = d; road.turn = new Float64Array(n);
  for (let i = 0; i < n; i++) { const a = pts[road.closed ? (i - 2 + n) % n : Math.max(0, i - 2)], b = pts[i], c = pts[road.closed ? (i + 2) % n : Math.min(n - 1, i + 2)], ux = b[0] - a[0], uz = b[1] - a[1], vx = c[0] - b[0], vz = c[1] - b[1], l = Math.hypot(ux, uz) + Math.hypot(vx, vz); road.turn[i] = l ? 2 * Math.atan2(ux * vz - uz * vx, ux * vx + uz * vz) / l : 0; }
}
export const lineAt = (road, s) => road.line[Math.min(road.line.length - 1, Math.floor(wrap(road, s) / road.step))];
export const turnAt = (road, s) => road.turn[Math.min(road.line.length - 1, Math.floor(wrap(road, s) / road.step))];

// ---- things that move by the clock. t is in sixtieths; phase says how awake the city is (1, 2 or 3)
const swing = (t, beat, off = 0) => (((t / 60 / beat + off) % 1) + 1) % 1;
// how far a bridge's two halves have lifted, in metres at the gap
export function lifted(q, t, phase) { if (phase < q.wake) return 0; const c = swing(t, q.beat, q.off), e = c < 0.5 ? 0 : c < 0.62 ? (c - 0.5) / 0.12 : c < 0.88 ? 1 : (1 - c) / 0.12; return q.up * e * e * (3 - 2 * e); }
export const parted = (h) => h * 1.5; // the hole between them
// the ground under a place on the road; null where there isn't any
export function ground(T, road, s, d, t, phase) {
  const p = spot(road, s); let y = p.y;
  if (road.n !== 0) return Math.abs(d) > p.w + 0.6 ? null : y;
  for (const q of T.lifts) { const u = past(road, s, q.s), half = q.len / 2; if (Math.abs(u) > half) continue; const h = lifted(q, t, phase); if (h < 0.05) continue; const hole = parted(h) / 2; if (Math.abs(u) < hole) return null; y += h * (half - Math.abs(u)) / (half - hole); }
  for (const q of T.ramps) { const u = past(road, s, q.s); if (u >= 0 && u < q.len && (q.d == null || Math.abs(d - q.d) < q.w / 2)) y += q.up * (u / q.len) ** 1.4; }
  for (const q of T.gaps) { const u = past(road, s, q.s); if (u >= 0 && u < q.len) return null; }
  if (Math.abs(d) > p.w + 0.1 && isOpen(T, road, s, d)) return null;
  return y;
}
export function isOpen(T, road, s, d) { if (road.n) return false; for (const q of T.open) { const u = past(road, s, q.s); if (u >= 0 && u < q.len && (!q.side || Math.sign(d) === q.side)) return true; } return false; }
export function groundKind(T, road, s) { if (road.n) return road.name === 'ice' ? 'ice' : null; for (const q of T.ground) { const u = past(road, s, q.s); if (u >= 0 && u < q.len) return q.made; } return T.spec.made || null; }
// where a solid thing is just now, as a block on the road: its middle, half its length, half its width. null: not there
export function block(T, q, t, phase, since = 1e9) {
  const w = T.main;
  if (q.k === 'post') return phase < q.wake ? null : { s: q.s, d: q.d, l: q.r ?? 0.5, w: q.r ?? 0.5, vs: 0, vd: 0 };
  if (q.k === 'stall') { if (phase < q.wake) return null; const e = Math.min(1, since / 70), half = spot(T.roads[q.road], q.s).w, out = q.out * e; return { s: q.s, d: q.side * (half - out / 2 + 0.3), l: q.len / 2, w: out / 2 + 0.3, vs: 0, vd: e < 1 ? -q.side * q.out * 0.85 : 0, out: e }; }
  if (q.k === 'gate') return phase >= q.wake && since > 50 ? null : { s: q.s, d: 0, l: 0.4, w: 20, vs: 0, vd: 0, out: phase >= q.wake ? Math.max(0, 1 - since / 50) : 1 };
  if (q.k === 'wagon') { if (phase < q.wake) return null; const run = q.run ?? 22, c = swing(t, q.beat, q.off); return { s: q.s, d: q.dir * (c * 2 - 1) * run, l: 1.35, w: q.long ?? 2.6, vs: 0, vd: q.dir * 2 * run / q.beat }; }
  if (q.k === 'tram') { if (phase < q.wake) return null; return { s: wrap(w, q.s + q.dir * q.v * t / 60), d: q.d, l: 6, w: 1.25, vs: q.dir * q.v, vd: 0 }; }
  return null;
}
// how deep the water is over a stretch the tide reaches: 0 when it has drawn back
export function tide(q, t, phase) { if (phase < q.wake) return 0; const c = swing(t, q.beat, q.off); return c < 0.55 ? 0 : Math.sin((c - 0.55) / 0.45 * Math.PI); }
