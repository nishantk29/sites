// Reelmap: a globe with a strip of film running round it. Both turn as it arrives.
import * as THREE from 'three';
import { feature } from 'topojson-client';
import world from 'world-atlas/land-110m.json';
import borders from 'world-atlas/countries-110m.json';
import { std, metal, mesh, canvasTexture, out } from './kit.js';

export function globe() {
  const g = new THREE.Group(), R = 0.98;
  const land = feature(world, world.objects.land), nations = feature(borders, borders.objects.countries);
  const trace = (c, geo, w, h) => {
    const polys = geo.type === 'Polygon' ? [geo.coordinates] : geo.type === 'MultiPolygon' ? geo.coordinates : [];
    for (const p of polys) for (const ring of p) ring.forEach(([lon, lat], i) => { const x = (lon + 180) / 360 * w, y = (90 - lat) / 180 * h; i ? c.lineTo(x, y) : c.moveTo(x, y); });
  };
  const map = canvasTexture(4096, 2048, (c, w, h) => {
    c.fillStyle = '#1f4f7a'; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(255,255,255,.13)'; c.lineWidth = 2;
    for (let i = 0; i <= 24; i++) { c.beginPath(); c.moveTo(i * w / 24, 0); c.lineTo(i * w / 24, h); c.stroke(); if (i < 12) { c.beginPath(); c.moveTo(0, i * h / 12); c.lineTo(w, i * h / 12); c.stroke(); } }
    c.fillStyle = '#8fdcc0'; c.beginPath(); for (const f of land.features ?? [land]) trace(c, f.geometry, w, h); c.fill('evenodd');
    c.strokeStyle = '#1f6f5c'; c.lineWidth = 2.4; c.lineJoin = 'round';
    for (const f of nations.features) { c.beginPath(); trace(c, f.geometry, w, h); c.stroke(); }
  });
  const relief = canvasTexture(2048, 1024, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.beginPath(); for (const f of land.features ?? [land]) trace(c, f.geometry, w, h); c.fill('evenodd'); }, { srgb: false });
  const ball = mesh(new THREE.SphereGeometry(R, 128, 96), new THREE.MeshPhysicalMaterial({ map, bumpMap: relief, bumpScale: 2.2, roughness: 0.5, clearcoat: 0.45, clearcoatRoughness: 0.25 }));
  const axis = new THREE.Group(); axis.rotation.z = -0.41; axis.add(ball);
  const pin = metal('#d8b26a', 0.25); for (const s of [-1, 1]) axis.add(mesh(new THREE.SphereGeometry(0.05, 24, 16), pin, 0, s * (R + 0.03), 0));

  // film: a flat band with real holes; pictures in the frames
  const FR = 1.36, BAND = 0.44, frames = 26;
  const cell = 160, tw = cell * frames, th = 224;
  const holes = (c, w, h, fill) => { c.fillStyle = fill; for (let i = 0; i < frames * 4; i++) for (const y of [0.035, 0.855]) { c.beginPath(); c.roundRect((i + 0.22) * cell / 4, y * h, cell / 4 * 0.52, h * 0.11, 5); c.fill(); } };
  const film = canvasTexture(tw, th, (c, w, h) => {
    c.fillStyle = '#17100d'; c.fillRect(0, 0, w, h);
    const sky = ['#e7a13b', '#c94f36', '#3f7f8c', '#e9d3a0', '#6b3f63', '#2f5a86'];
    for (let i = 0; i < frames; i++) {
      const x = i * cell + 7, y = h * 0.2, a = cell - 14, b = h * 0.6, k = i * 7 % 6;
      c.save(); c.beginPath(); c.roundRect(x, y, a, b, 8); c.clip();
      c.fillStyle = sky[k]; c.fillRect(x, y, a, b);
      c.fillStyle = 'rgba(255,244,220,.85)'; c.beginPath(); c.arc(x + a * (0.3 + (i * 0.31) % 0.5), y + b * 0.38, 17, 0, 7); c.fill();
      c.fillStyle = 'rgba(20,12,10,.8)'; c.beginPath(); c.moveTo(x, y + b); for (let q = 0; q <= 6; q++) c.lineTo(x + a * q / 6, y + b * (0.62 + 0.24 * Math.sin(q * 1.9 + i * 2.3))); c.lineTo(x + a, y + b); c.fill();
      c.restore();
    }
    holes(c, w, h, '#17100d');
  });
  const alpha = canvasTexture(tw, th, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); holes(c, w, h, '#000'); }, { srgb: false });
  film.wrapS = alpha.wrapS = THREE.RepeatWrapping;
  const fm = (side, o) => new THREE.MeshStandardMaterial({ map: film, alphaMap: alpha, alphaTest: 0.5, roughness: 0.28, metalness: 0.1, side, emissiveMap: film, emissive: '#ffffff', ...o });
  const band = new THREE.Group(), bg = new THREE.CylinderGeometry(FR, FR, BAND, 200, 1, true);
  const outer = mesh(bg, fm(THREE.FrontSide, { emissiveIntensity: 0.12 })), inner = mesh(new THREE.CylinderGeometry(FR - 0.006, FR - 0.006, BAND, 200, 1, true), fm(THREE.BackSide, { emissiveIntensity: 0.05 }));
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaMap: alpha, alphaTest: 0.5, side: THREE.DoubleSide }); outer.customDepthMaterial = depth; inner.castShadow = false;
  band.add(outer, inner);
  const tilt = new THREE.Group(); tilt.rotation.set(0.32, 0, 0.3); tilt.add(band);
  const all = new THREE.Group(); all.add(axis, tilt); all.position.y = 1.42; g.add(all);
  // a small brass stand, so it sits on the floor like the others
  g.add(mesh(new THREE.CylinderGeometry(0.4, 0.44, 0.06, 64), pin, 0, 0.03, 0), mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 24), pin, 0, 0.25, 0));
  return { group: g, height: 2.7, act: (t) => { const e = out(t); ball.rotation.y = -0.15 + (1 - e) * -2.6; band.rotation.y = 0.4 + (1 - e) * 1.9; } };
}
