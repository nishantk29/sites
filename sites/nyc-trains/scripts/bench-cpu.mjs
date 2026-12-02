// Local CPU estimate for the Worker's hot paths (Node's V8 is close to workerd's).
// Downloads each feed once, then times decode (cache miss) and board assembly (cache hit).
// Usage: node scripts/bench-cpu.mjs
import { decodeFeed } from '../src/lib/decode.js';
import { parseRidepath } from '../src/lib/path.js';
import { buildBoard } from '../src/lib/board.js';
import { FEEDS } from '../src/lib/feeds.js';
import fs from 'node:fs';

const names = JSON.parse(fs.readFileSync(new URL('../src/data/stop-names.json', import.meta.url)));
const stations = JSON.parse(fs.readFileSync(new URL('../public/data/stations.json', import.meta.url))).stations;
const byId = new Map(stations.map((s) => [s.id, s]));
const cpu = (fn) => { const a = process.cpuUsage(); const r = fn(); const b = process.cpuUsage(a); return [r, (b.user + b.system) / 1000]; };
const pct = (xs, p) => xs.slice().sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(xs.length * p))];

const raw = {};
for (const [k, url] of Object.entries(FEEDS)) {
  const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0' } });
  raw[k] = k === 'path' ? await r.json() : new Uint8Array(await r.arrayBuffer());
}

const rows = [];
const decoded = {};
for (const k of Object.keys(FEEDS).filter((k) => k !== 'path')) {
  const [first, cold] = cpu(() => decodeFeed(raw[k]));
  decoded[k] = first;
  const warm = [];
  for (let i = 0; i < 30; i++) warm.push(cpu(() => decodeFeed(raw[k]))[1]);
  const json = JSON.stringify(first);
  const parse = [];
  for (let i = 0; i < 30; i++) parse.push(cpu(() => JSON.parse(json))[1]);
  rows.push({ feed: k, kb: Math.round(raw[k].length / 1024), cold_ms: +cold.toFixed(2), warm_p50_ms: +pct(warm, 0.5).toFixed(2), warm_p90_ms: +pct(warm, 0.9).toFixed(2), cached_json_kb: Math.round(json.length / 1024), cached_parse_p50_ms: +pct(parse, 0.5).toFixed(2) });
}
console.table(rows);

const ids = ['sub:127', 'lirr:237', 'path:HOB', 'sub:631', 'sub:A28', 'sub:229', 'sub:L06', 'path:WTC'];
const sel = ids.map((i) => byId.get(i));
const now = Math.floor(Date.now() / 1000);
const t = [];
for (let i = 0; i < 50; i++) t.push(cpu(() => {
  const pathLive = { ok: true, data: parseRidepath(raw.path, now) };
  const feeds = Object.fromEntries(Object.entries(decoded).map(([k, d]) => [k, { ok: true, data: d }]));
  return JSON.stringify(buildBoard(sel, { feeds, pathLive }, now, (id) => names[id] || ''));
})[1]);
console.log(`board for ${ids.length} stations (feeds already decoded): p50 ${pct(t, 0.5).toFixed(2)} ms, p90 ${pct(t, 0.9).toFixed(2)} ms`);
