// A brush pen. A drawing is a short list of strokes on a field 100 by 100, given as points the pen passes through; this file
// turns each into the shape of the ink: wider on the way down than across, thinner where the pen lands and lifts.
//   'l 10,20 30,40! 50,20'   a line; ! marks a sharp corner
//   'o 10,10! 90,10! …'      a closed outline, filled with the paper colour
//   'f …'                    a fill with no line
//   '. 50,50'                a dot
// After the letter: a width (o6), and a colour (o6#e3342f). Without them, 5 and the paper.
const num = (v) => Math.round(v * 10) / 10;
function points(src, closed) {
  const p = src.trim().split(/\s+/).map((s) => { const [x, y] = s.replace('!', '').split(',').map(Number); return { x, y, c: s.endsWith('!') }; });
  const n = p.length, at = (i) => (closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]), out = [];
  for (let i = 0; i < (closed ? n : n - 1); i += 1) {
    const a = at(i), b = at(i + 1), z = at(i - 1), d = at(i + 2), len = Math.hypot(b.x - a.x, b.y - a.y), m = Math.max(2, Math.ceil(len / 4));
    const t1 = a.c ? [(b.x - a.x) * 0.6, (b.y - a.y) * 0.6] : [(b.x - z.x) / 2, (b.y - z.y) / 2], t2 = b.c ? [(b.x - a.x) * 0.6, (b.y - a.y) * 0.6] : [(d.x - a.x) / 2, (d.y - a.y) / 2];
    for (let k = 0; k < m; k += 1) { const t = k / m, t3 = t ** 3, q = t * t, h = [2 * t3 - 3 * q + 1, t3 - 2 * q + t, -2 * t3 + 3 * q, t3 - q]; out.push({ x: h[0] * a.x + h[1] * t1[0] + h[2] * b.x + h[3] * t2[0], y: h[0] * a.y + h[1] * t1[1] + h[2] * b.y + h[3] * t2[1], c: k === 0 && a.c }); }
  }
  if (!closed) out.push({ ...p[n - 1] });
  return out;
}
// The hand is never quite steady: a slow drift, the same every time for the same stroke.
const drift = (pts) => { const s = pts[0].x * 7.3 + pts[0].y * 3.1 + pts.length; let l = 0; return pts.map((p, i) => { if (i) l += Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y); return { ...p, x: p.x + 0.55 * Math.sin(l / 13 + s), y: p.y + 0.55 * Math.sin(l / 17 + s * 1.7) }; }); };
const smooth = (r) => r.map((p, i) => (i ? `L${num(p[0])} ${num(p[1])}` : `M${num(p[0])} ${num(p[1])}`)).join('');
function ink(pts, w, closed) {
  const q = closed ? [...pts, pts[0], pts[1], pts[2]] : pts, n = q.length, L = [], R = [];
  for (let i = 0; i < n; i += 1) {
    const a = q[Math.max(0, i - 1)], b = q[Math.min(n - 1, i + 1)], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
    const lean = Math.abs(dy * 0.86 + dx * 0.5) / d, ends = Math.min(1, 0.42 + Math.min(i, n - 1 - i) * 0.2), h = (w / 2) * (0.72 + 0.42 * lean) * ends;
    L.push([q[i].x + nx * h, q[i].y + ny * h]); R.push([q[i].x - nx * h, q[i].y - ny * h]);
  }
  return `${smooth([...L, ...R.reverse()])}Z`;
}
const made = new Map();
export function brush(list, { pen = 'var(--pen)', paper = 'var(--paper)' } = {}) {
  const key = `${pen}|${paper}|${list.join('|')}`;
  if (!made.has(key)) made.set(key, strokes(list, pen, paper));
  return made.get(key);
}
function strokes(list, pen, paper) {
  return list.map((s) => {
    const [, op, w, c, body] = s.match(/^([lof.])([\d.]*)(#\w+|--[\w-]+)?\s+(.*)$/), width = +w || 5, col = c?.startsWith('--') ? `var(${c})` : c;
    if (op === '.') { const [x, y] = body.split(',').map(Number); return `<circle cx="${x}" cy="${y}" r="${width / 1.6}" fill="${col || pen}"/>`; }
    const pts = drift(points(body, op !== 'l'));
    if (op === 'f') return `<path d="${smooth(pts.map((p) => [p.x, p.y]))}Z" fill="${col || paper}"/>`;
    return `${op === 'o' ? `<path d="${smooth(pts.map((p) => [p.x, p.y]))}Z" fill="${col || paper}"/>` : ''}<path d="${ink(pts, width, op === 'o')}" fill="${op === 'l' && col ? col : pen}" stroke="${op === 'l' && col ? col : pen}" stroke-width=".8" stroke-linejoin="round"/>`;
  }).join('');
}
