// The drawing kit behind every Game Night and site logo (docs/logo-family.md).
// A symbol is a short list of strokes and dots on the 64 grid. Nothing here draws a tile or picks a colour; render.mjs does.
// No DOM and no browser: shapes are flattened to points so a unit test can measure the bounds and compare two symbols.

export const GRID = {
  tile: 64,       // the tile's viewBox, square
  radius: 14,     // tile corners: 14 of 64, which is the header's 7px at 32px
  stroke: 6,      // the one line weight, round caps and round joins
  dot: 3.5,       // radius of a solid dot (a little over half the stroke, so a dot reads as a full stop to a line)
  margin: 10,     // empty space between the tile edge and the outside of any stroke
};
// Path coordinates live in [LO, HI]: the stroke's outer edge then lands on the margin.
export const LO = GRID.margin + GRID.stroke / 2;
export const HI = GRID.tile - GRID.margin - GRID.stroke / 2;

const f = (n) => +n.toFixed(2);

// ---- path flattening (absolute and relative M L H V C S Q T A Z) -------------------------------------------------------
function arcPoints(x1, y1, rx, ry, phiDeg, fa, fs, x2, y2) {
  if (rx === 0 || ry === 0) return [[x2, y2]];
  const phi = (phiDeg * Math.PI) / 180, cp = Math.cos(phi), sp = Math.sin(phi);
  const dx = (x1 - x2) / 2, dy = (y1 - y2) / 2;
  const x1p = cp * dx + sp * dy, y1p = -sp * dx + cp * dy;
  rx = Math.abs(rx); ry = Math.abs(ry);
  const lam = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry);
  if (lam > 1) { const s = Math.sqrt(lam); rx *= s; ry *= s; }
  const num = rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p;
  const den = rx * rx * y1p * y1p + ry * ry * x1p * x1p;
  const co = (fa === fs ? -1 : 1) * Math.sqrt(Math.max(0, num / den));
  const cxp = (co * rx * y1p) / ry, cyp = (-co * ry * x1p) / rx;
  const cx = cp * cxp - sp * cyp + (x1 + x2) / 2, cy = sp * cxp + cp * cyp + (y1 + y2) / 2;
  const ang = (ux, uy, vx, vy) => { const a = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy); return a; };
  const th1 = ang(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
  let dth = ang((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry);
  if (!fs && dth > 0) dth -= 2 * Math.PI;
  if (fs && dth < 0) dth += 2 * Math.PI;
  const n = Math.max(8, Math.ceil(Math.abs(dth) / (Math.PI / 24)));
  const out = [];
  for (let i = 1; i <= n; i++) {
    const t = th1 + (dth * i) / n;
    out.push([cx + rx * Math.cos(t) * cp - ry * Math.sin(t) * sp, cy + rx * Math.cos(t) * sp + ry * Math.sin(t) * cp]);
  }
  return out;
}

const cubic = (p0, p1, p2, p3, n = 16) => Array.from({ length: n }, (_, i) => {
  const t = (i + 1) / n, u = 1 - t;
  return [0, 1].map((k) => u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k]);
});

// Returns an array of subpaths: { pts: [[x,y]...], closed }.
export function flatten(d) {
  const tokens = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e-?\d+)?/g) || [];
  const subs = []; let cur = null; let x = 0, y = 0, sx = 0, sy = 0, cmd = '', last = null;
  let i = 0; const num = () => parseFloat(tokens[i++]);
  const start = (px, py) => { cur = { pts: [[px, py]], closed: false }; subs.push(cur); sx = px; sy = py; };
  while (i < tokens.length) {
    if (/[a-zA-Z]/.test(tokens[i])) cmd = tokens[i++];
    else if (cmd === 'M') cmd = 'L'; else if (cmd === 'm') cmd = 'l';
    const rel = cmd === cmd.toLowerCase(); const C = cmd.toUpperCase();
    const ox = rel ? x : 0, oy = rel ? y : 0;
    if (C === 'Z') { if (cur) { cur.closed = true; x = sx; y = sy; } last = null; continue; }
    if (C === 'M') { x = ox + num(); y = oy + num(); start(x, y); last = null; }
    else if (C === 'L') { x = ox + num(); y = oy + num(); cur.pts.push([x, y]); last = null; }
    else if (C === 'H') { x = ox + num(); cur.pts.push([x, y]); last = null; }
    else if (C === 'V') { y = oy + num(); cur.pts.push([x, y]); last = null; }
    else if (C === 'C') { const a = [ox + num(), oy + num()], b = [ox + num(), oy + num()], e = [ox + num(), oy + num()]; cur.pts.push(...cubic([x, y], a, b, e)); last = { c: 'C', p: b }; [x, y] = e; }
    else if (C === 'S') { const a = last?.c === 'C' ? [2 * x - last.p[0], 2 * y - last.p[1]] : [x, y]; const b = [ox + num(), oy + num()], e = [ox + num(), oy + num()]; cur.pts.push(...cubic([x, y], a, b, e)); last = { c: 'C', p: b }; [x, y] = e; }
    else if (C === 'Q') { const q = [ox + num(), oy + num()], e = [ox + num(), oy + num()]; const a = [x + (2 / 3) * (q[0] - x), y + (2 / 3) * (q[1] - y)], b = [e[0] + (2 / 3) * (q[0] - e[0]), e[1] + (2 / 3) * (q[1] - e[1])]; cur.pts.push(...cubic([x, y], a, b, e)); last = { c: 'Q', p: q }; [x, y] = e; }
    else if (C === 'T') { const q = last?.c === 'Q' ? [2 * x - last.p[0], 2 * y - last.p[1]] : [x, y]; const e = [ox + num(), oy + num()]; const a = [x + (2 / 3) * (q[0] - x), y + (2 / 3) * (q[1] - y)], b = [e[0] + (2 / 3) * (q[0] - e[0]), e[1] + (2 / 3) * (q[1] - e[1])]; cur.pts.push(...cubic([x, y], a, b, e)); last = { c: 'Q', p: q }; [x, y] = e; }
    else if (C === 'A') { const rx = num(), ry = num(), rot = num(), fa = num(), fs = num(); const ex = ox + num(), ey = oy + num(); cur.pts.push(...arcPoints(x, y, rx, ry, rot, fa, fs, ex, ey)); x = ex; y = ey; last = null; }
    else throw new Error(`path command ${cmd} is not supported`);
  }
  return subs;
}

// ---- the shapes a symbol is built from --------------------------------------------------------------------------------
// stroke: a line of the one weight. dot: a solid dot. solid: a closed shape filled in the symbol colour (its outline is the
// same weight, so it only grows a little). Every shape keeps the pieces it was built from in `subs` for measuring.
const stroke = (d) => ({ kind: 'stroke', d, subs: flatten(d) });
export const path = (d) => stroke(d);
export const line = (x1, y1, x2, y2) => stroke(`M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`);
export const poly = (pts, closed = false) => stroke(`M${pts.map(([a, b]) => `${f(a)} ${f(b)}`).join('L')}${closed ? 'Z' : ''}`);
export const circle = (cx, cy, r) => stroke(`M${f(cx - r)} ${f(cy)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`);
export const rrect = (x, y, w, h, r = 0) => {
  r = Math.min(r, w / 2, h / 2);
  return stroke(`M${f(x + r)} ${f(y)}H${f(x + w - r)}${r ? `a${f(r)} ${f(r)} 0 0 1 ${f(r)} ${f(r)}` : ''}V${f(y + h - r)}${r ? `a${f(r)} ${f(r)} 0 0 1 ${f(-r)} ${f(r)}` : ''}H${f(x + r)}${r ? `a${f(r)} ${f(r)} 0 0 1 ${f(-r)} ${f(-r)}` : ''}V${f(y + r)}${r ? `a${f(r)} ${f(r)} 0 0 1 ${f(r)} ${f(-r)}` : ''}Z`);
};
export const dot = (cx, cy, r = GRID.dot) => ({ kind: 'dot', cx, cy, r, d: circle(cx, cy, r).d, subs: [{ pts: flatten(circle(cx, cy, r).d)[0].pts, closed: true }] });
export const solid = (d) => ({ kind: 'solid', d, subs: flatten(d) });
// Turn a whole group around a point (degrees), for a tilted card or a leaning pole. Works on the flattened points and the path text.
export function turn(shapes, deg, cx = 32, cy = 32) {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  const rot = ([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c];
  return shapes.map((sh) => {
    const subs = sh.subs.map((sp) => ({ ...sp, pts: sp.pts.map(rot) }));
    const d = subs.map((sp) => `M${sp.pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}${sp.closed ? 'Z' : ''}`).join('');
    // a rotated polyline is drawn as a polyline: curves become many short lines, so round joins hide the seams
    return sh.kind === 'dot' ? { ...sh, cx: rot([sh.cx, sh.cy])[0], cy: rot([sh.cx, sh.cy])[1], subs, d } : { ...sh, subs, d };
  });
}

// The same shapes moved by (dx, dy), for measuring only: the SVG keeps its curves and gets a transform instead.
export function shift(shapes, dx, dy) {
  return shapes.map((sh) => ({ ...sh, cx: sh.cx + dx, cy: sh.cy + dy, subs: sh.subs.map((sp) => ({ ...sp, pts: sp.pts.map(([x, y]) => [x + dx, y + dy]) })) }));
}
// Moved so the measured middle sits on the tile's middle (the tile is 64, so 32).
export function centred(shapes) { const b = bounds(shapes); return { shapes: shift(shapes, 32 - b.cx, 32 - b.cy), dx: 32 - b.cx, dy: 32 - b.cy }; }

// ---- measuring ---------------------------------------------------------------------------------------------------------
export function bounds(shapes) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const sh of shapes) {
    const pad = sh.kind === 'dot' ? 0 : GRID.stroke / 2; // a dot's own circle already includes its radius
    for (const sp of sh.subs) for (const [x, y] of sp.pts) { x0 = Math.min(x0, x - pad); y0 = Math.min(y0, y - pad); x1 = Math.max(x1, x + pad); y1 = Math.max(y1, y + pad); }
  }
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
}

const segDist2 = (px, py, ax, ay, bx, by) => {
  const dx = bx - ax, dy = by - ay; const l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0;
  const qx = ax + t * dx - px, qy = ay + t * dy - py; return qx * qx + qy * qy;
};
const inside = (px, py, pts) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) c = !c; } return c; };

// A n x n picture of the symbol (1 = ink) at pixel centres on the 64 grid: what a tab would show, give or take antialiasing.
export function mask(shapes, n = 32) {
  const out = new Uint8Array(n * n); const h2 = (GRID.stroke / 2) ** 2; const k = GRID.tile / n;
  const hit = (x, y) => shapes.some((sh) => {
    if (sh.kind === 'dot') return (x - sh.cx) ** 2 + (y - sh.cy) ** 2 <= sh.r * sh.r;
    return sh.subs.some((sp) => {
      if (sh.kind === 'solid' && inside(x, y, sp.pts)) return true;
      const p = sp.pts, m = sp.closed ? p.length : p.length - 1;
      for (let i = 0; i < m; i++) { const [ax, ay] = p[i], [bx, by] = p[(i + 1) % p.length]; if (segDist2(x, y, ax, ay, bx, by) <= h2) return true; }
      return false;
    });
  });
  for (let py = 0; py < n; py++) for (let px = 0; px < n; px++) out[py * n + px] = hit((px + 0.5) * k, (py + 0.5) * k) ? 1 : 0;
  return out;
}

// Overlap of two pictures: ink in both over ink in either. 1 is identical, 0 shares nothing.
export function overlap(a, b) { let i = 0, u = 0; for (let k = 0; k < a.length; k++) { if (a[k] && b[k]) i++; if (a[k] || b[k]) u++; } return u ? i / u : 0; }
