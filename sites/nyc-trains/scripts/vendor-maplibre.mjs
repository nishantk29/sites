// Copies the MapLibre GL JS files the map needs from node_modules into public/vendor/maplibre-gl/, so they ship from the Worker's own
// assets (no CDN, CSP stays 'self'). Run after changing the maplibre-gl version: npm run vendor. test/unit/vendor.test.js fails on drift.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

export const FILES = ['maplibre-gl.mjs', 'maplibre-gl-worker.mjs', 'maplibre-gl.css'];
const root = path.resolve(import.meta.dirname, '..');
const pkgDir = path.dirname(createRequire(import.meta.url).resolve('maplibre-gl/package.json'));
const out = path.join(root, 'public/vendor/maplibre-gl');

if (process.argv[1] === import.meta.filename) {
  fs.mkdirSync(out, { recursive: true });
  for (const f of FILES) fs.copyFileSync(path.join(pkgDir, 'dist', f), path.join(out, f));
  fs.copyFileSync(path.join(pkgDir, 'LICENSE.txt'), path.join(out, 'LICENSE.txt'));
  console.log(`vendored maplibre-gl ${JSON.parse(fs.readFileSync(path.join(pkgDir, 'package.json'), 'utf8')).version} to public/vendor/maplibre-gl/`);
}
