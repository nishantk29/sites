// The self-drawn map: no tiles, no third party. Pure functions (tested) plus one SVG renderer.
const FRAMED = 6;
export const W = 320, H = 280, PAD = 34;
const M_PER_DEG = 111320;
const CAPS = { subway: [5, 3000], lirr: [2, 8000], path: [2, 8000] }; // how many per system, and how far away (metres)

export function distanceM(aLat, aLon, bLat, bLon) {
  const toR = (d) => (d * Math.PI) / 180;
  const x = Math.sin(toR(bLat - aLat) / 2) ** 2 + Math.cos(toR(aLat)) * Math.cos(toR(bLat)) * Math.sin(toR(bLon - aLon) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(x));
}

/** The stations closest to a point: a few of each system, within reach, nearest first. Runs on the device only. */
export function nearbyStations(stations, lat, lon) {
  const by = { subway: [], lirr: [], path: [] };
  for (const s of stations) {
    const d = distanceM(lat, lon, s.lat, s.lon);
    if (by[s.sys] && d <= CAPS[s.sys][1]) by[s.sys].push({ s, d });
  }
  return Object.entries(by).flatMap(([sys, a]) => a.sort((x, y) => x.d - y.d).slice(0, CAPS[sys][0])).sort((x, y) => x.d - y.d);
}

export function distanceText(m) {
  const ft = m * 3.28084;
  if (ft < 1000) return `${Math.max(50, Math.round(ft / 50) * 50)} ft`;
  const mi = m / 1609.344;
  return `${mi < 10 ? mi.toFixed(1) : Math.round(mi)} mi`;
}

/** Unpack [x0, y0, dx, dy, ...] (1e-5 degrees, see scripts/shapes-lib.mjs) into [lon, lat] points. */
export function unpack(a) {
  const pts = [];
  let x = 0, y = 0;
  for (let i = 0; i < a.length; i += 2) { x = i ? x + a[i] : a[i]; y = i ? y + a[i + 1] : a[i + 1]; pts.push([x / 1e5, y / 1e5]); }
  return pts;
}

/** Map a set of [lon, lat] points onto the W x H frame, at least 600 m across, north up. */
export function makeView(points) {
  const lat0 = points.reduce((n, p) => n + p[1], 0) / points.length;
  const cos = Math.cos((lat0 * Math.PI) / 180);
  const mx = (p) => p[0] * cos * M_PER_DEG, my = (p) => p[1] * M_PER_DEG;
  const xs = points.map(mx), ys = points.map(my);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const mpp = Math.max(Math.max(x1 - x0, 600) / (W - 2 * PAD), Math.max(y1 - y0, 600) / (H - 2 * PAD));
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  return { mpp, x: (p) => W / 2 + (mx(p) - cx) / mpp, y: (p) => H / 2 - (my(p) - cy) / mpp };
}

/** Nudge markers apart when they would sit on top of each other (a station complex), so each can be tapped. */
export function spread(pos, min = 26) {
  const out = pos.map((p) => ({ ...p }));
  for (let pass = 0; pass < 6; pass++) {
    for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
      const dx = out[j].x - out[i].x, dy = out[j].y - out[i].y, d = Math.hypot(dx, dy);
      if (d >= min) continue;
      const [ux, uy] = d ? [dx / d, dy / d] : [1, 0], push = (min - d) / 2;
      out[i].x -= ux * push; out[i].y -= uy * push; out[j].x += ux * push; out[j].y += uy * push;
    }
  }
  return out;
}

const SCALES = [[500 / 3.28084, '500 ft'], [0.25 * 1609.344, '0.25 mi'], [0.5 * 1609.344, '0.5 mi'], [1609.344, '1 mi'], [2 * 1609.344, '2 mi'], [5 * 1609.344, '5 mi'], [10 * 1609.344, '10 mi']];
export function scaleBar(mpp) {
  const want = mpp * 90; // about 90 units long
  const [m, label] = SCALES.reduce((best, c) => (Math.abs(c[0] - want) < Math.abs(best[0] - want) ? c : best));
  return { len: m / mpp, label };
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function pathData(pts, v) {
  let d = '', pen = false;
  for (const p of pts) {
    const x = v.x(p), y = v.y(p);
    if (x < -60 || x > W + 60 || y < -60 || y > H + 60) { pen = false; continue; }
    d += `${pen ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    pen = true;
  }
  return d;
}

/**
 * Draw the map into an <svg>. items: [{ s, n }] (station and its number); user: { lat, lon } or null;
 * shapes: [{ c, pts }] or null. Returns the SVG markup (the caller sets innerHTML and paints [data-stroke]).
 */
export function mapSvg(items, user, shapes) {
  // Near a person, frame the closest few; a station farther out sits on the edge of the map, in the direction it lies.
  const framed = user ? items.slice(0, FRAMED) : items;
  const pts = framed.map((i) => [i.s.lon, i.s.lat]).concat(user ? [[user.lon, user.lat]] : []);
  const v = makeView(pts);
  const lines = (shapes || []).map((s) => ({ c: s.c, d: pathData(s.pts, v) })).filter((l) => l.d);
  const edge = 20;
  const pos = spread(items.map((i) => ({ x: v.x([i.s.lon, i.s.lat]), y: v.y([i.s.lon, i.s.lat]) })))
    .map((p) => ({ ...p, off: p.x < edge || p.x > W - edge || p.y < edge || p.y > H - edge, x: Math.min(W - edge, Math.max(edge, p.x)), y: Math.min(H - edge, Math.max(edge, p.y)) }));
  const bar = scaleBar(v.mpp);
  const marker = (i, p) => {
    const shape = i.s.sys === 'subway' ? '<circle r="14"/>' : i.s.sys === 'lirr' ? '<rect x="-13" y="-13" width="26" height="26" rx="4"/>' : '<rect x="-12" y="-12" width="24" height="24" rx="2" transform="rotate(45)"/>';
    return `<g class="mk${p.off ? ' off' : ''}" data-id="${esc(i.s.id)}" transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})"><circle class="hit" r="26"/>${shape}<text class="mk-n" y="1">${i.n}</text></g>`;
  };
  const you = user ? (() => { const x = v.x([user.lon, user.lat]), y = v.y([user.lon, user.lat]); return `<g class="you" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle r="21" class="you-ring"/><circle r="6" class="you-dot"/></g>`; })() : '';
  return `<g class="tracks-case">${lines.map((l) => `<path d="${l.d}"/>`).join('')}</g>
<g class="tracks">${lines.map((l) => `<path d="${l.d}" data-stroke="${esc(l.c)}"/>`).join('')}</g>
${you}${items.map((i, k) => marker(i, pos[k])).join('')}
<g class="scale" transform="translate(${PAD - 20} ${H - 14})"><path d="M0 0v-6M0 0h${bar.len.toFixed(1)}M${bar.len.toFixed(1)} 0v-6"/><text x="${(bar.len + 6).toFixed(1)}" y="5">${bar.label}</text></g>
<g class="north" transform="translate(${W - 22} 24)"><path d="M0 8V-10M-5 -4L0 -10L5 -4"/><text x="0" y="24">N</text></g>`;
}

let shapesLoad = null;
/** Line drawings, fetched once and only when a map is first shown. */
export function loadShapes(loadJson) {
  shapesLoad ??= loadJson('/data/shapes.json').then((d) => d.shapes.map((s) => ({ c: s.c, pts: unpack(s.p) }))).catch(() => { shapesLoad = null; return null; });
  return shapesLoad;
}
