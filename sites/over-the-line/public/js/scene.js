// The goal-line camera: looking along the line from beside the near post, the pitch on the left and the goal on the right.
// The ball has to be wholly over the line, as in the laws of the game, before the answer is yes. Drawn once for each size and
// theme; after that only the ball and its shadow move.
// On the page the picture is as wide as the window, and the line comes towards us until it is exactly as wide as the strip of
// paint (`paint`) that carries on down the page, so the two read as one line.
const LINE = 0.06, R = 0.11, NEAR = 1.12, HEIGHT = 0.5; // metres: half the line's width, the ball, how far off it is, the camera
const SPREAD = (2 * LINE) / HEIGHT, REACH = 2.06; // paint width over the depth of grass shown, and focal length over the same
const PHI = (1 + Math.sqrt(5)) / 2;
const unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
const PENT = [[0, 1, PHI], [0, 1, -PHI], [0, -1, PHI], [0, -1, -PHI]].flatMap(([a, b, c]) => [[a, b, c], [b, c, a], [c, a, b]]).map(unit);
const HEX = [];
for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) {
  const [a, b, c] = [PENT[i], PENT[j], PENT[k]], d = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  if (d(a, b) > 0.4 && d(b, c) > 0.4 && d(a, c) > 0.4) HEX.push(unit([a[0] + b[0] + c[0], a[1] + b[1] + c[1], a[2] + b[2] + c[2]]));
}
// where the ball rests: 0 is well short, 0.5 is on the line, 1 is well over
export const rest = (t) => (t > 0.42 && t < 0.58 ? (t - 0.5) * 0.6 : t >= 0.58 ? LINE + R + 0.03 + ((t - 0.58) / 0.42) * 0.26 : -(LINE + R + 0.03 + ((0.42 - t) / 0.42) * 0.36));
export const call = (x) => (x > LINE + R ? 'yes' : x < -(LINE + R) ? 'no' : 'depends');

const THEMES = {
  light: { grass: [24, 106, 59], stripe: [19, 92, 50], blade: [[46, 136, 80], [16, 80, 43], [80, 164, 100]], far: '#0d4427', line: '#f6fbf7', net: 'rgba(246,251,247,.62)', post: ['#ffffff', '#c9d8ce'], light: 1, crowd: [[120, 170, 138], [198, 220, 205], [70, 128, 92]] },
  dark: { grass: [13, 63, 36], stripe: [10, 54, 31], blade: [[25, 88, 52], [8, 44, 25], [44, 112, 68]], far: '#06240f', line: '#dfeae2', net: 'rgba(223,234,226,.42)', post: ['#e8f0ea', '#8fa398'], light: 0.92, crowd: [[70, 116, 86], [150, 178, 158], [44, 90, 62]] },
};
const SKINS = { orange: [[255, 122, 26], [22, 44, 30]], red: [[214, 18, 38], [255, 255, 255]] };
const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

/** Paints a ball `px` in radius, turned by `spin`, filling its own small canvas. */
export function paintBall(ball, px, spin, { skin = 'orange', light = 1 } = {}) {
  const n = Math.max(8, Math.ceil(px * 2)), g = ball.getContext('2d'), img = g.createImageData(n, n), d = img.data, [skinA, skinB] = SKINS[skin], r = n / 2 - 1, ca = Math.cos(spin), sa = Math.sin(spin), ct = Math.cos(0.5), st = Math.sin(0.5);
  for (let j = 0, o = 0; j < n; j++) for (let i = 0; i < n; i++, o += 4) {
    const u = (i + 0.5 - n / 2) / r, v = (n / 2 - j - 0.5) / r, q = u * u + v * v;
    if (q > 1.03) continue;
    const w = Math.sqrt(Math.max(0, 1 - q));
    // turn the pattern: a fixed tilt, then the roll about the line's direction
    const a = u * ca + v * sa, b0 = -u * sa + v * ca, b = b0 * ct - w * st, e = b0 * st + w * ct;
    let one = -2, two = -2, pent = false;
    for (const p of PENT) { const k = a * p[0] + b * p[1] + e * p[2] - 0.028; if (k > one) { two = one; one = k; pent = true; } else if (k > two) two = k; }
    for (const p of HEX) { const k = a * p[0] + b * p[1] + e * p[2]; if (k > one) { two = one; one = k; pent = false; } else if (k > two) two = k; }
    const seam = Math.min(1, (one - two) / 0.022), base = pent ? skinB : skinA, lit = Math.max(0, u * -0.45 + v * 0.72 + w * 0.53), sheen = Math.max(0, u * -0.36 + v * 0.58 + w * 0.73) ** 26 * 0.5;
    const bounce = Math.max(0, -v) * 0.12, tone = (0.34 + 0.72 * lit + bounce) * (0.72 + 0.28 * seam) * light, edge = Math.min(1, Math.max(0, (1 - Math.sqrt(q)) * r + 0.5));
    d[o] = base[0] * tone + 255 * sheen; d[o + 1] = base[1] * tone + 255 * sheen; d[o + 2] = base[2] * tone + 235 * sheen; d[o + 3] = 255 * edge;
  }
  ball.width = ball.height = n; g.putImageData(img, 0, 0);
}

// mown stripes: which way the grass at this depth was rolled
export const mown = (z) => Math.floor(Math.log(Math.max(0.01, z)) / Math.log(1.55)) & 1;

/** `turf` draws a patch of pitch and goal that ends softly all round, for a page that is not the pitch. */
export function createScene(canvas, { turf = false, paint = null, say = null } = {}) {
  const g = canvas.getContext('2d'), back = document.createElement('canvas'), ball = document.createElement('canvas');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let W = 0, H = 0, dpr = 1, F = 0, hx = 0, hy = 0, x = 0, spin = 0, frame = 0, skin = 'orange', theme = 'light', grab = null;
  const at = (px, py, pz) => [hx + (px * F) / pz, hy + ((HEIGHT - py) * F) / pz];
  const dark = () => { const t = document.documentElement.getAttribute('data-theme'); return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; };

  function size() {
    const b = canvas.getBoundingClientRect();
    if (!b.width || !b.height) return;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = Math.round(b.width * dpr); H = Math.round(b.height * dpr); theme = dark() ? 'dark' : 'light';
    canvas.width = back.width = W; canvas.height = back.height = H;
    if (turf) { F = Math.min(H * 1.36, W * 1.12); hx = W * 0.53; hy = H * 0.27; } else {
      const s = paint.getBoundingClientRect(), deep = (s.width * dpr) / SPREAD;
      F = deep * REACH; hx = (s.left + s.width / 2 - b.left) * dpr; hy = H - deep;
    }
    if (turf) ground(); else pitch();
    draw();
  }
  function ground() {
    const c = back.getContext('2d'), T = THEMES[theme];
    let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    c.clearRect(0, 0, W, H);
    c.fillStyle = rgb(T.grass); c.fillRect(0, 0, W, H);
    c.clearRect(0, 0, W, hy + F * HEIGHT / 34);
    const quad = (pts, fill) => { c.beginPath(); pts.forEach((p, i) => { const [a, b] = at(...p); if (i) c.lineTo(a, b); else c.moveTo(a, b); }); c.closePath(); c.fillStyle = fill; c.fill(); };
    for (let i = 0; i < 14; i++) quad([[-0.95 - i * 2.2, 0, 0.4], [-0.95 - i * 2.2, 0, 34], [-2.05 - i * 2.2, 0, 34], [-2.05 - i * 2.2, 0, 0.4]], rgb(T.stripe));
    // the grass, blade by blade, small in the distance and larger at our feet
    const near = (HEIGHT * F) / (H - hy), blades = Math.round((W * H) / (dpr * dpr) / 26);
    for (let i = 0; i < blades; i++) {
      const sy = hy + F * HEIGHT / 34 + rnd() ** 0.8 * (H - hy), z = (HEIGHT * F) / Math.max(1, sy - hy), sx = rnd() * W, tall = ((0.012 + rnd() * 0.022) * F) / z;
      c.strokeStyle = rgb(T.blade[Math.floor(rnd() * 3)], 0.16 + rnd() * 0.3); c.lineWidth = Math.max(0.6, tall * 0.13);
      c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(sx + (rnd() - 0.5) * tall * 0.5, sy - tall * 0.6, sx + (rnd() - 0.5) * tall, sy - tall); c.stroke();
    }
    quad([[-LINE, 0, near * 0.7], [-LINE, 0, 30], [LINE, 0, 30], [LINE, 0, near * 0.7]], T.line);
    for (let i = 0; i < 900; i++) { // blades through the paint
      const z = near + rnd() ** 2 * 5, edge = rnd() < 0.6 ? (rnd() < 0.5 ? -1 : 1) * LINE : (rnd() - 0.5) * 2 * LINE, [a, b] = at(edge + (rnd() - 0.5) * 0.014, 0, z), tall = ((0.012 + rnd() * 0.02) * F) / z;
      c.strokeStyle = rgb(T.blade[Math.floor(rnd() * 3)], 0.5); c.lineWidth = Math.max(0.6, tall * 0.13); c.beginPath(); c.moveTo(a, b); c.lineTo(a + (rnd() - 0.5) * tall, b - tall); c.stroke();
    }
    goal(c, T);
    soften(c);
  }
  // the goal behind the words of a narrow page: further off, and gone before it reaches them
  function stand(c, T) {
    const b = canvas.getBoundingClientRect(), clear = Math.max(0, ...[...(say?.children ?? [])].map((e) => e.getBoundingClientRect()).filter((e) => (e.right - b.left) * dpr > hx).map((e) => (e.bottom - b.top) * dpr));
    if (!clear) { goal(c, T); return; }
    const layer = Object.assign(document.createElement('canvas'), { width: W, height: H }), l = layer.getContext('2d'), fade = l.createLinearGradient(0, clear, 0, clear + 26 * dpr);
    goal(l, T, 8.2); fade.addColorStop(0, '#000'); fade.addColorStop(1, 'rgba(0,0,0,0)');
    l.globalCompositeOperation = 'destination-out'; l.fillStyle = fade; l.fillRect(0, 0, W, clear + 26 * dpr); c.drawImage(layer, 0, 0);
  }
  // far side net, back net, far post and the bar coming towards us
  function goal(c, T, far = 6.2) {
    const deep = 1.7, top = 2.44, seg = (p, q, w, col) => { const [a, b] = at(...p), [d, e] = at(...q); c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); };
    const thin = Math.max(1, dpr * 0.8), slope = (y) => LINE + deep * (1 - (y / top) * 0.35);
    for (let i = 1; i <= 14; i++) { const k = i / 14; seg([LINE + deep * k, 0, far], [LINE + deep * k * 0.65, top, far], thin, T.net); }
    for (let i = 0; i <= 18; i++) { const y = (top * i) / 18; seg([LINE, y, far], [slope(y), y, far], thin, T.net); seg([slope(y), y, far], [slope(y), y, 1.3], thin, T.net); }
    for (let z = 1.5; z < far; z += 0.17 * Math.max(1, z / 2.4)) seg([slope(0), 0, z], [slope(top), top, z], thin, T.net);
    const post = (F * 0.12) / far, [px, py] = at(0, 0, far), [, pt] = at(0, top, far);
    c.fillStyle = T.post[1]; c.fillRect(px - post / 2, pt, post, py - pt); c.fillStyle = T.post[0]; c.fillRect(px - post / 2, pt, post * 0.62, py - pt);
  }
  // the whole picture for the page: the stand in shade, the goal, and grass that ends as the page's own grass
  function pitch() {
    const c = back.getContext('2d'), T = THEMES[theme], deep = H - hy, edge = hy + (F * HEIGHT) / 34, u = dpr;
    let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    c.clearRect(0, 0, W, H);
    c.fillStyle = T.far; c.fillRect(0, 0, W, edge);
    for (let i = 0; i < W / u / 5; i++) { // the crowd, far out of focus, only near the pitch so the words above stay clear
      const up = rnd() ** 1.7, x0 = rnd() * W, y0 = edge - (6 + up * 62) * u, r = (2.4 + rnd() * 3.4) * u;
      c.fillStyle = rgb(T.crowd[Math.floor(rnd() * T.crowd.length)], (0.1 + rnd() * 0.24) * (1 - up)); c.beginPath(); c.arc(x0, y0, r, 0, 7); c.fill();
    }
    let from = edge;
    for (let y = Math.floor(edge); y <= H; y++) { // stripes, one colour each, between the depths where the mower turned
      const m = mown((HEIGHT * F) / (y - hy)), n = y < H ? mown((HEIGHT * F) / (y + 1 - hy)) : -1;
      if (m !== n) { c.fillStyle = rgb(m ? T.stripe : T.grass); c.fillRect(0, from, W, y + 1 - from); from = y + 1; }
    }
    const blades = Math.round((W * deep) / (u * u) / 9), rows = [];
    for (let i = 0; i < blades; i++) rows.push(edge + 1 + rnd() ** 0.85 * (H + 6 * u - edge));
    rows.sort((a, b) => a - b);
    const line = () => { const n = (HEIGHT * F) / deep, quad = [[-LINE, n * 0.9], [-LINE, 34], [LINE, 34], [LINE, n * 0.9]].map(([a, z]) => at(a, 0, z)); c.beginPath(); quad.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b))); c.closePath(); c.fillStyle = T.line; c.fill(); };
    line();
    // blades that show through the paint: short, thin and dark, as they are on the line down the page
    const nick = (px, py, tall) => { const h = Math.min(tall * 0.5, 9 * u), lean = (rnd() - 0.5) * h * 1.4; c.strokeStyle = rgb(T.blade[1], 0.75); c.lineWidth = Math.max(0.5, Math.min(1.1 * u, tall * 0.07)); c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(px + lean * 0.2, py - h * 0.6, px + lean, py - h); c.stroke(); };
    for (const sy of rows) {
      const z = (HEIGHT * F) / (sy - hy), sx = rnd() * W, off = Math.abs(sx - hx) / ((LINE * F) / z), tall = ((0.014 + rnd() * 0.026) * F) / z, m = mown(z), k = Math.floor(rnd() * 3), lean = (rnd() - 0.5) * tall * 1.1;
      if (off < 0.94 && rnd() < 0.86) continue; // paint covers most of the blades it lands on
      if (off < 0.94) { nick(sx, sy, tall); continue; }
      c.strokeStyle = rgb(T.blade[k], (0.2 + rnd() * 0.34) * (m && k === 2 ? 0.55 : 1)); c.lineWidth = Math.max(0.6, tall * 0.12);
      c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(sx + lean * 0.3, sy - tall * 0.6, sx + lean, sy - tall); c.stroke();
    }
    stand(c, T);
    // near the bottom the picture gives way to the page's own grass and paint, seen from above
    c.save(); c.globalCompositeOperation = 'destination-out'; const l = c.createLinearGradient(0, H - deep * 0.2, 0, H); l.addColorStop(0, 'rgba(0,0,0,0)'); l.addColorStop(1, '#000'); c.fillStyle = l; c.fillRect(0, H - deep * 0.2, W, deep * 0.2 + 1); c.restore();
  }
  // keeps what is near the middle and lets the rest go, a little at a time
  function soften(c) {
    c.save(); c.globalCompositeOperation = 'destination-in'; c.translate(W * 0.5, H * 0.5); c.scale(W * 0.5, H * 0.5);
    const m = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    for (const [k, a] of [[0, 1], [0.6, 1], [0.72, 0.82], [0.84, 0.42], [0.94, 0.1], [1, 0]]) m.addColorStop(k, `rgba(0,0,0,${a})`);
    c.fillStyle = m; c.fillRect(-1, -1, 2, 2); c.restore();
  }
  function draw() {
    if (!W) return;
    const [cx, cy] = at(x, R, NEAR), r = (R * F) / NEAR, [sx, sy] = at(x + 0.035, 0, NEAR - 0.01);
    g.clearRect(0, 0, W, H);
    g.drawImage(back, 0, 0);
    if (turf) g.globalAlpha = Math.max(0, Math.min(1, (cx - r) / (W * 0.16))); // it comes out of nothing, as the grass does
    for (const [k, a] of [[1.5, 0.22], [1.05, 0.42]]) { // soft shadow, then the darker touch under the ball
      g.save(); g.translate(sx, sy); g.scale(1, 0.34); const s = g.createRadialGradient(0, 0, 0, 0, 0, r * k); s.addColorStop(0, `rgba(3,20,10,${a * 1.7})`); s.addColorStop(0.55, `rgba(3,20,10,${a})`); s.addColorStop(1, 'rgba(3,20,10,0)'); g.fillStyle = s; g.fillRect(-r * 2, -r * 2, r * 4, r * 4); g.restore();
    }
    if (!turf) { const d = (H - hy) * 0.12, l = g.createLinearGradient(0, H - d, 0, H); l.addColorStop(0, 'rgba(0,0,0,0)'); l.addColorStop(1, '#000'); g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = l; g.fillRect(0, H - d, W, d + 1); g.restore(); } // the shadow fades out with the grass
    paintBall(ball, r, spin, { skin, light: THEMES[theme].light }); g.drawImage(ball, cx - ball.width / 2, cy - ball.height / 2); g.globalAlpha = 1;
  }
  // a narrow screen shows less of the pitch, so a ball at rest stays inside the picture
  const inside = (v) => { const r = (R * F) / NEAR; return v < -1 ? v : Math.max(((r + 10 * dpr - hx) * NEAR) / F, Math.min(((W - r - 10 * dpr - hx) * NEAR) / F, v)); };
  const put = (to) => { spin += (x - to) / R; x = to; draw(); };
  function roll(to, { from = -1.15, time = 1500 } = {}) {
    cancelAnimationFrame(frame); to = inside(to);
    if (calm.matches || document.hidden) { put(to); return Promise.resolve(); }
    put(from);
    return new Promise((done) => {
      const t0 = performance.now(), step = (now) => { const k = Math.min(1, (now - t0) / time), e = 1 - (1 - k) ** 3; put(from + (to - from) * e); if (k < 1) frame = requestAnimationFrame(step); else done(); };
      frame = requestAnimationFrame(step);
    });
  }
  // dragging the ball, or the arrow keys, moves it across the line
  function hold(onMove) {
    const say = () => { const v = call(x); canvas.setAttribute('aria-valuenow', Math.round(x * 100)); canvas.setAttribute('aria-valuetext', { yes: 'Over the line: yes', no: 'Short of the line: no', depends: 'On the line: it depends' }[v]); onMove(v); };
    const to = (v) => { cancelAnimationFrame(frame); put(inside(Math.max(-0.75, Math.min(0.62, v)))); say(); };
    canvas.addEventListener('pointerdown', (e) => { const b = canvas.getBoundingClientRect(), [cx, cy] = at(x, R, NEAR), dx = (e.clientX - b.left) * dpr - cx, dy = (e.clientY - b.top) * dpr - cy; if (Math.hypot(dx, dy) > Math.max(((R * F) / NEAR) * 1.5, 30 * dpr)) return; grab = dx; canvas.setPointerCapture(e.pointerId); e.preventDefault(); });
    canvas.addEventListener('pointermove', (e) => { if (grab === null) return; const b = canvas.getBoundingClientRect(); to((((e.clientX - b.left) * dpr - grab - hx) * NEAR) / F); });
    for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { grab = null; });
    canvas.addEventListener('keydown', (e) => { const s = { ArrowRight: 0.05, ArrowUp: 0.05, ArrowLeft: -0.05, ArrowDown: -0.05 }[e.key]; if (s) { e.preventDefault(); to(x + s); } });
    say();
  }
  new ResizeObserver(() => requestAnimationFrame(size)).observe(canvas);
  new MutationObserver(size).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', size);
  size();
  return { roll, put: (v) => put(inside(v)), hold, skin(s) { skin = s; draw(); } };
}
