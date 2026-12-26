// The arrows drawn over a machine: one bold line for each thing worth watching in a step, with dots running along it the
// way the air, water or power goes. Colour says what it is. A step lists its own in the machine's *-arrows.js:
//   { on: 0, u: [0.1, 0.4], s: {...} }  follows part of a flow's path (flow number, from and to, which streak)
//   { pts: [[x, y, z], ...] }           goes through these points
//   { spin: [x, y, z], r, axis: 'x' }   runs round a shaft; way: -1 turns it the other way
// each with a kind (the colour) and, where it helps, say: a word or two beside it.
const NS = 'http://www.w3.org/2000/svg';

/** The arrow as a list of points on the machine, from its tail to its tip. */
export function trace(arrow, flows, count = 30) {
  const at = (f) => {
    if (arrow.on !== undefined) { const p = [0, 0, 0]; flows[arrow.on].path.place(arrow.u[0] + (arrow.u[1] - arrow.u[0]) * f, { a: 0, f: 0.5, j: 0.5, ...arrow.s }, p, 0); return p; }
    if (arrow.spin) {
      const way = arrow.way || 1, a = Math.PI / 2 + (arrow.turn || 0) + way * (f - 0.5) * (arrow.sweep || 4), [x, y, z] = arrow.spin, r = arrow.r;
      return arrow.axis === 'y' ? [x + r * Math.cos(a) * -1, y, z + r * Math.sin(a)] : [x, y + r * Math.cos(a), z + r * Math.sin(a)];
    }
    const d = f * (arrow.pts.length - 1), i = Math.min(arrow.pts.length - 2, Math.floor(d)), k = d - i;
    // a curve that eases through the points
    const g = (j) => arrow.pts[Math.min(arrow.pts.length - 1, Math.max(0, j))];
    return [0, 1, 2].map((n) => { const [p0, p1, p2, p3] = [g(i - 1)[n], g(i)[n], g(i + 1)[n], g(i + 2)[n]]; return 0.5 * (2 * p1 + (p2 - p0) * k + (2 * p0 - 5 * p1 + 4 * p2 - p3) * k * k + (3 * p1 - p0 - 3 * p2 + p3) * k * k * k); });
  };
  return Array.from({ length: count + 1 }, (_, i) => at(i / count));
}

/** Draws a step's arrows into an SVG laid just under the label lines. toScreen turns a point on the machine into [x, y] in pixels. */
export function makeArrows(lines, flows) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'gt-arrows'); svg.setAttribute('aria-hidden', 'true');
  lines.before(svg);
  let shown = [], spots = [];
  const el = (cls, tag = 'path') => { const e = document.createElementNS(NS, tag); e.setAttribute('class', cls); return e; };
  return {
    svg,
    set(list = []) {
      svg.textContent = '';
      shown = list.map((a) => {
        const g = el(`gt-arrow gt-arrow--${a.kind}`, 'g'), edge = el('gt-arrow__edge'), line = el('gt-arrow__line'), tip = el('gt-arrow__tip'), dots = el('gt-arrow__dots');
        g.append(edge, line, tip, dots); svg.appendChild(g);
        return { pts: trace(a, flows), edge, line, tip, dots };
      });
    },
    /** Where the arrows run on screen, so labels can keep off them. */
    points: () => spots,
    draw(toScreen, time, wide) {
      spots = [];
      const size = wide ? 1.25 : 1, head = 15 * size;
      for (const s of shown) {
        const p = s.pts.map(toScreen);
        spots.push(...p);
        const end = p[p.length - 1];
        // the line stops where the head begins
        let i = p.length - 2; while (i > 0 && Math.hypot(end[0] - p[i][0], end[1] - p[i][1]) < head) i--;
        const far = Math.hypot(end[0] - p[i][0], end[1] - p[i][1]) || 1, dx = (end[0] - p[i][0]) / far, dy = (end[1] - p[i][1]) / far;
        const neck = [end[0] - dx * head * 0.8, end[1] - dy * head * 0.8], half = head * 0.72, back = [end[0] - dx * head, end[1] - dy * head];
        const d = 'M' + [...p.slice(0, i + 1), neck].map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join('L');
        const tip = `M${end[0].toFixed(1)} ${end[1].toFixed(1)}L${(back[0] - dy * half).toFixed(1)} ${(back[1] + dx * half).toFixed(1)}L${(back[0] + dy * half).toFixed(1)} ${(back[1] - dx * half).toFixed(1)}Z`;
        s.edge.setAttribute('d', d + tip); s.line.setAttribute('d', d); s.dots.setAttribute('d', d); s.tip.setAttribute('d', tip);
        s.dots.setAttribute('stroke-dashoffset', (-time * 34 % 20).toFixed(1));
      }
    },
  };
}
