// Draws the home page's world map from Natural Earth's 1:110m land outlines (public domain, naturalearthdata.com).
// Run once, or again if the framing changes:
//   curl -o land.geojson https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_land.geojson
//   node scripts/build-map.mjs land.geojson
// It writes map-data.mjs, which is committed, so building the pages needs no network.
// The map is cut in the Atlantic (30 degrees west) instead of the Pacific, so Midway does not sit on an edge.
import { readFileSync, writeFileSync } from 'node:fs';

export const CUT = -30, NORTH = 72, SOUTH = -58, WIDTH = 1000;
const K = WIDTH / 360;
export const HEIGHT = Math.round((NORTH - SOUTH) * K);
// Longitude and latitude to map units. Anything west of the cut wraps round to the right-hand side.
export const spot = (lon, lat) => [((lon < CUT ? lon + 360 : lon) - CUT) * K, (NORTH - lat) * K];

// Keep the part of a ring on one side of a line (Sutherland-Hodgman). axis 0 is longitude, 1 latitude.
function clip(ring, axis, limit, keepAbove) {
  const inside = (p) => (keepAbove ? p[axis] >= limit : p[axis] <= limit);
  const out = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    if (inside(a)) out.push(a);
    if (inside(a) !== inside(b)) {
      const u = (limit - a[axis]) / (b[axis] - a[axis]);
      out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]);
    }
  }
  return out;
}

function main(file) {
  const land = JSON.parse(readFileSync(file, 'utf8'));
  const rings = land.features.flatMap((f) => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates)).map((p) => p[0]);
  const paths = [];
  for (const ring of rings) {
    const open = ring.slice(0, -1);
    for (const [part, shift] of [[clip(open, 0, CUT, true), 0], [clip(open, 0, CUT, false), 360]]) {
      const kept = clip(clip(part, 1, NORTH, false), 1, SOUTH, true);
      if (kept.length < 3) continue;
      // Drop points too close together to show, then shapes too small to see.
      const pts = [];
      for (const [lon, lat] of kept) {
        const p = [(lon + shift - CUT) * K, (NORTH - lat) * K];
        if (!pts.length || Math.hypot(p[0] - pts.at(-1)[0], p[1] - pts.at(-1)[1]) > 1.25) pts.push(p);
      }
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
      if (pts.length < 4 || (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys)) < 6) continue;
      paths.push('M' + pts.map((p) => `${+p[0].toFixed(1)} ${+p[1].toFixed(1)}`).join('L') + 'Z');
    }
  }
  writeFileSync(new URL('../map-data.mjs', import.meta.url),
    `// Made by scripts/build-map.mjs from Natural Earth's 1:110m land (public domain). Do not edit by hand.\n`
    + `export const MAP = { width: ${WIDTH}, height: ${HEIGHT}, cut: ${CUT}, north: ${NORTH} };\n`
    + `export const LAND = '${paths.join('')}';\n`);
  console.log(`map-data.mjs: ${paths.length} shapes, ${paths.join('').length} characters`);
}
if (process.argv[2]) main(process.argv[2]);
