// The tool every solid thing on the night river is built with: a list of corners, seven numbers each (place, facing,
// material number). Flat faces get the facing of the face; turned and drawn-out bodies get a facing that goes round
// them, so a limb or a horse's barrel shades as a round thing and not as a box.
export function shape(build) {
  const out = [];
  const raw = (pts, m, n) => { for (const p of pts) out.push(...p, ...n, m); };
  const tri = (a, b, c, m) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const l = Math.hypot(...n) || 1;
    raw([a, b, c], m, [n[0] / l, n[1] / l, n[2] / l]);
  };
  const quad = (a, b, c, d, m) => { tri(a, b, c, m); tri(a, c, d, m); };
  const box = (x, y, z, w, h, d, m, top = m) => {
    const [a, b, c, e, f, g] = [x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2];
    quad([a, c, g], [b, c, g], [b, e, g], [a, e, g], m); quad([b, c, f], [a, c, f], [a, e, f], [b, e, f], m);
    quad([b, c, g], [b, c, f], [b, e, f], [b, e, g], m); quad([a, c, f], [a, c, g], [a, e, g], [a, e, f], m);
    quad([a, e, g], [b, e, g], [b, e, f], [a, e, f], top);
  };
  // Rings of corners joined into a skin, each corner keeping the facing it was given.
  const skin = (rings, m, close = true, cap = true) => {
    const put = (...cs) => { for (const c of cs) out.push(...c.p, ...c.n, m); };
    for (let k = 0; k + 1 < rings.length; k++) {
      const p = rings[k], q = rings[k + 1], n = p.length;
      for (let i = 0; i < (close ? n : n - 1); i++) { const j = (i + 1) % n; put(p[i], p[j], q[j], p[i], q[j], q[i]); }
    }
    const top = rings.at(-1), c = top.reduce((s, v) => s.map((x, i) => x + v.p[i] / top.length), [0, 0, 0]);
    if (close && cap && Math.hypot(top[0].p[0] - c[0], top[0].p[1] - c[1], top[0].p[2] - c[2]) > 0.004) for (let i = 0; i < top.length; i++) put(top[i], top[(i + 1) % top.length], { p: c, n: top[i].n });
  };
  // A body turned about an upright line: profile is [[height, radius], ...] from the foot. wx and wz flatten it.
  const turned = (x, z, profile, sides, m, wx = 1, wz = 1, arc = [0, 6.2832], cap = true) => {
    const whole = arc[1] - arc[0] > 6.28;
    skin(profile.map(([y, r]) => Array.from({ length: whole ? sides : sides + 1 }, (_, i) => {
      const a = arc[0] + ((arc[1] - arc[0]) * i) / sides, c = Math.cos(a), s = Math.sin(a);
      return { p: [x + c * r * wx, y, z + s * r * wz], n: [c, 0.12, s] };
    })), m, whole, cap);
  };
  // A body drawn out along a bent line: path is [[x, y, z, radius], ...]. Used for beasts, necks, tails, boughs.
  const tube = (path, sides, m, flat = 1, cap = true) => {
    skin(path.map((at, k) => {
      const a = path[Math.max(0, k - 1)], b = path[Math.min(path.length - 1, k + 1)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1;
      const f = d.map((v) => v / l), up = Math.abs(f[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      let s = [f[1] * up[2] - f[2] * up[1], f[2] * up[0] - f[0] * up[2], f[0] * up[1] - f[1] * up[0]]; const sl = Math.hypot(...s); s = s.map((v) => v / sl);
      const u = [s[1] * f[2] - s[2] * f[1], s[2] * f[0] - s[0] * f[2], s[0] * f[1] - s[1] * f[0]];
      return Array.from({ length: sides }, (_, i) => {
        const t = (i / sides) * 6.2832, c = Math.cos(t), w = Math.sin(t), n = [0, 1, 2].map((j) => s[j] * c * flat + u[j] * w);
        return { p: [0, 1, 2].map((j) => at[j] + (s[j] * c * flat + u[j] * w) * at[3]), n };
      });
    }), m, true, cap);
  };
  build({ raw, tri, quad, box, turned, tube });
  return new Float32Array(out);
}
