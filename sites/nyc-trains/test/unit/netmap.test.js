import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { project, unproject, toScreen, toWorld, boundsOf, fitView, zoomAt, panBy, hitTest, priority, minPriority, dotRadius, placeLabels, LIMITS } from '../../public/netmap.js';

const stations = JSON.parse(fs.readFileSync(new URL('../../public/data/stations.json', import.meta.url))).stations;
const W = 390, H = 500;

describe('projection', () => {
  it('puts east and north positive, in metres', () => {
    const a = project(40.73, -73.99);
    expect(a.x).toBeCloseTo(0, 6); expect(a.y).toBeCloseTo(0, 6);
    expect(project(40.74, -73.99).y).toBeGreaterThan(1000);
    expect(project(40.73, -73.98).x).toBeGreaterThan(800);
  });
  it('round-trips lat and lon', () => {
    const p = project(40.6906, -73.9818), q = unproject(p.x, p.y);
    expect(q.lat).toBeCloseTo(40.6906, 6); expect(q.lon).toBeCloseTo(-73.9818, 6);
  });
  it('keeps real distances: Times Sq to Grand Central is about 0.8 km', () => {
    const t = stations.find((s) => s.name === 'Times Sq-42 St'), g = stations.find((s) => s.name === 'Grand Central-42 St');
    const a = project(t.lat, t.lon), b = project(g.lat, g.lon);
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    expect(d).toBeGreaterThan(500); expect(d).toBeLessThan(1000);
  });
});

describe('view maths', () => {
  const v = { cx: 100, cy: -50, scale: 0.2 };
  it('screen and world are inverses; the view centre is the screen centre', () => {
    const s = toScreen(v, W, H, 100, -50);
    expect(s.sx).toBe(W / 2); expect(s.sy).toBe(H / 2);
    const p = toWorld(v, W, H, 17, 321), back = toScreen(v, W, H, p.x, p.y);
    expect(back.sx).toBeCloseTo(17, 6); expect(back.sy).toBeCloseTo(321, 6);
  });
  it('north is up on the screen', () => {
    expect(toScreen(v, W, H, 100, 1000).sy).toBeLessThan(H / 2);
  });
  it('fitView shows the whole box with its margin', () => {
    const b = boundsOf(stations.filter((s) => s.sys !== 'lirr').map((s) => project(s.lat, s.lon)));
    const f = fitView(b, W, H, 16);
    for (const [x, y] of [[b.x0, b.y0], [b.x1, b.y1]]) {
      const { sx, sy } = toScreen(f, W, H, x, y);
      expect(sx).toBeGreaterThanOrEqual(15); expect(sx).toBeLessThanOrEqual(W - 15);
      expect(sy).toBeGreaterThanOrEqual(15); expect(sy).toBeLessThanOrEqual(H - 15);
    }
  });
  it('zoomAt keeps the point under the finger where it was', () => {
    const before = toWorld(v, W, H, 300, 120);
    const z = zoomAt(v, 2, 300, 120, W, H);
    expect(z.scale).toBeCloseTo(0.4, 9);
    const after = toWorld(z, W, H, 300, 120);
    expect(after.x).toBeCloseTo(before.x, 6); expect(after.y).toBeCloseTo(before.y, 6);
  });
  it('zoom stops at both ends', () => {
    expect(zoomAt(v, 1e9, 0, 0, W, H).scale).toBe(LIMITS.max);
    expect(zoomAt(v, 1e-9, 0, 0, W, H).scale).toBe(LIMITS.min);
  });
  it('panBy moves the map with the finger and cannot lose it', () => {
    const p = panBy(v, 20, 0);
    expect(p.cx).toBeLessThan(v.cx); // dragging right shows what lies to the west
    const lost = panBy(v, -1e9, 1e9, { x0: -100, x1: 100, y0: -100, y1: 100 });
    expect(lost.cx).toBe(100); expect(lost.cy).toBe(100);
  });
});

describe('hit test', () => {
  const pts = [{ x: 0, y: 0 }, { x: 50, y: 0 }, { x: 5000, y: 0 }];
  const v = { cx: 0, cy: 0, scale: 1 };
  it('finds the nearest dot within reach', () => {
    expect(hitTest(pts, v, W, H, W / 2 + 2, H / 2, 24)).toBe(0);
    expect(hitTest(pts, v, W, H, W / 2 + 40, H / 2, 24)).toBe(1);
  });
  it('returns -1 when nothing is close', () => {
    expect(hitTest(pts, v, W, H, W / 2, H / 2 + 100, 24)).toBe(-1);
  });
  it('a closer dot wins over a farther one in reach', () => {
    expect(hitTest(pts, v, W, H, W / 2 + 30, H / 2, 24)).toBe(1);
  });
  it('works on the real stations: tapping on DeKalb Av finds it', () => {
    const real = stations.map((s) => ({ s, ...project(s.lat, s.lon) }));
    const d = real.find((p) => p.s.name === 'DeKalb Av' && p.s.routes.includes('Q'));
    const view = { cx: d.x, cy: d.y, scale: 0.3 };
    const i = hitTest(real, view, W, H, W / 2 + 3, H / 2 - 2, 24);
    expect(real[i].s.id).toBe(d.s.id);
  });
});

describe('labels', () => {
  const measure = (t) => t.length * 8;
  const box = { w: 390, h: 500 };
  const rects = (ls) => ls.map((l) => [l.x, l.y, l.w, l.h]);
  const overlap = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];

  it('never places two labels on top of each other', () => {
    const cands = Array.from({ length: 60 }, (_, i) => ({ id: `s${i}`, sx: 40 + (i % 10) * 30, sy: 40 + Math.floor(i / 10) * 25, r: 5, text: `Station ${i}`, prio: 1 + (i % 4) }));
    const out = rects(placeLabels(cands, measure, box));
    expect(out.length).toBeGreaterThan(0);
    for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) expect(overlap(out[i], out[j])).toBe(false);
  });
  it('the more important station keeps its label', () => {
    const a = { id: 'a', sx: 100, sy: 100, r: 5, text: 'Minor', prio: 1 };
    const b = { id: 'b', sx: 100, sy: 102, r: 5, text: 'Saved stop', prio: 2000 };
    const out = placeLabels([a, b], measure, box);
    expect(out[0].id).toBe('b');
    const r = rects(out);
    for (let i = 1; i < r.length; i++) expect(overlap(r[0], r[i])).toBe(false);
  });
  it('goes left of the dot when the right is off the edge, and drops it if neither fits', () => {
    const edge = placeLabels([{ id: 'e', sx: 370, sy: 100, r: 5, text: 'Far Rockaway', prio: 3 }], measure, box);
    expect(edge[0].side).toBe('left');
    expect(placeLabels([{ id: 'x', sx: 190, sy: 100, r: 5, text: 'x'.repeat(60), prio: 3 }], measure, box)).toEqual([]);
  });
  it('zoomed right out only saved and selected stops are named; zoomed in everything is', () => {
    expect(minPriority(0.005)).toBeGreaterThan(priority({ sys: 'subway', routes: ['A', 'C', 'E', 'B', 'D'] }));
    expect(priority({ sys: 'subway', routes: ['1'] }, { saved: true })).toBeGreaterThanOrEqual(minPriority(0.005));
    expect(minPriority(0.5)).toBe(0);
    expect(minPriority(0.02)).toBeGreaterThan(minPriority(0.1));
  });
  it('dots grow as you zoom in', () => {
    expect(dotRadius(0.001)).toBeLessThan(dotRadius(0.1));
    expect(dotRadius(LIMITS.max)).toBeLessThanOrEqual(8.1);
  });
});
