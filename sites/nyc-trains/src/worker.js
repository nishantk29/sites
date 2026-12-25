// nyc-trains Worker: static assets + one JSON endpoint.
// Free-plan budget (10 ms CPU/request): decode only the feeds the requested stations need,
// and cache decoded feeds (~20 s) and whole responses (~10 s) in the edge Cache API.
import { decodeFeed } from './lib/decode.js';
import { parseRidepath } from './lib/path.js';
import { buildBoard, pathRowUsable } from './lib/board.js';
import { FEEDS, SUBWAY_FEEDS } from './lib/feeds.js';
import { decodeTrips, mergeTrains } from './lib/trips.js';
import { GBFS, compactInfo, compactStatus } from './lib/bikes.js';
import stationsFile from '../public/data/stations.json';
import linesFile from '../public/data/lines.json';
import routesFile from '../public/data/routes.json';
import stopPages from './data/station-pages.json';
import { stationPage } from './lib/station-page.js';
import names from './data/stop-names.json';
import { CSP } from './lib/csp.js';
import { redirectOldHost } from '../../../packages/hosts/hosts.js';

const STATIONS = new Map(stationsFile.stations.map((s) => [s.id, s]));
const LINE_KEYS = new Set(linesFile.lines.map((l) => l.key));
const FEED_TTL_S = 20;
const BOARD_TTL_S = 10;
const TRAINS_TTL_S = 15;
const DOCKS_TTL_S = 3600; // dock names and places
const BIKES_TTL_S = 30; // bikes and free docks; the feed itself refreshes every 60 s
const MAX_IDS = 8;
const UPSTREAM_TIMEOUT_MS = 5000;
const CACHE_ORIGIN = 'https://cache.nyc-trains.internal';
const nameOf = (id, sys) => names[sys]?.[id] || '';
const LIRR_LON = new Map(stationsFile.stations.filter((s) => s.sys === 'lirr').flatMap((s) => s.stopIds.map((id) => [id, s.lon])));
const lonOf = (id) => LIRR_LON.get(id);

// Per-isolate memory cache sits in front of the Cache API to skip even the JSON parse.
const mem = new Map();

// Added to every response the Worker returns, assets included: the deploy's embedded entry
// module answers env.ASSETS.fetch itself, so this is the one place both deploy paths share.
const SECURITY_HEADERS = {
  'strict-transport-security': 'max-age=31536000',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  // geolocation stays allowed: the map's "near me" uses it
  'permissions-policy': 'camera=(), microphone=(), payment=()',
  'content-security-policy': CSP,
};

export default {
  async fetch(request, env, ctx) {
    // A page load on an old address goes to the app's new name-matching address (packages/hosts).
    const moved = redirectOldHost(request);
    if (moved) return moved;
    const res = await route(request, env, ctx);
    const out = new Response(res.body, res);
    for (const [k, v] of Object.entries(SECURITY_HEADERS)) out.headers.set(k, v);
    return out;
  },
};

function route(request, env, ctx) {
  const url = new URL(request.url);
  if (url.pathname === '/api/board') return board(request, url, env, ctx);
  if (url.pathname === '/api/trains') return trains(url, ctx);
  if (url.pathname === '/api/bikes/docks') return bikeDocks(ctx);
  if (url.pathname === '/api/bikes') return bikes(ctx);
  if (url.pathname === '/api/health') return json({ ok: true, now: Math.floor(Date.now() / 1000) }, 0);
  if (url.pathname.startsWith('/api/')) return json({ error: 'not found' }, 0, 404);
  if (url.pathname.startsWith('/line/')) return linePage(request, url, env);
  if (/^\/learn\/station(s\/.+|\/?|\.html)$/.test(url.pathname)) return stopPage(request, url, env);
  return env.ASSETS.fetch(request);
}

// /line/<key> is one page for every line (public/line.html). A key we have no line for gets the shared 404 page.
function linePage(request, url, env) {
  let key = '';
  try { key = decodeURIComponent(url.pathname.slice('/line/'.length).replace(/\/+$/, '')); } catch { /* not a line */ }
  if (!LINE_KEYS.has(key)) return env.ASSETS.fetch(new Request(new URL('/no-such-page', url), request));
  return env.ASSETS.fetch(new Request(new URL('/line', url), request));
}

// /learn/stations/<slug> is one shell (public/learn/station.html) filled in for each stop. The live card links by stop id
// (/learn/stations/127), which goes on to the slug. The bare shell and unknown stops get the shared 404 page.
const STOPS = new Map(stopPages.stations.map((s) => [s.slug, s]));
const STOP_IDS = new Map(stopPages.stations.map((s) => [s.id.replace('sub:', ''), s]));
const ROUTES = Object.fromEntries(routesFile.routes.filter((r) => r.sys === 'subway').map((r) => [r.id, r]));
async function stopPage(request, url, env) {
  const key = url.pathname.replace(/^\/learn\/stations?\/?/, '').replace(/(\.html|\/+)$/, '');
  if (!key && url.pathname.startsWith('/learn/stations')) return env.ASSETS.fetch(request);
  if (key === 'index') return env.ASSETS.fetch(request);
  if (STOP_IDS.has(key)) return Response.redirect(new URL(`/learn/stations/${STOP_IDS.get(key).slug}`, url), 302);
  const stop = STOPS.get(key);
  if (!stop) return env.ASSETS.fetch(new Request(new URL('/no-such-page', url), request));
  // No request headers: a conditional request would be answered 304 for the shell, which is the same for every stop.
  const shell = await env.ASSETS.fetch(new Request(new URL('/learn/station', url)));
  if (!shell.ok) return shell;
  return new Response(stationPage(await shell.text(), stop, { routes: ROUTES, checked: stopPages.checked }), {
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=0, must-revalidate' },
  });
}

async function board(request, url, env, ctx) {
  const ids = [...new Set((url.searchParams.get('ids') || '').split(',').filter(Boolean))].sort();
  if (!ids.length) return json({ error: 'ids required' }, 0, 400);
  if (ids.length > MAX_IDS) return json({ error: `at most ${MAX_IDS} stations` }, 0, 400);
  // An id that is no longer in stations.json gets its own 'unknown' card; the rest still load.
  const all = ids.map((id) => STATIONS.get(id));
  const stations = all.filter(Boolean);

  const cache = caches.default;
  const key = new Request(`${CACHE_ORIGIN}/board?ids=${encodeURIComponent(ids.join(','))}`);
  const hit = await cache.match(key);
  if (hit) return withHeader(hit, 'x-board-cache', 'hit');

  const now = Math.floor(Date.now() / 1000);
  const feedKeys = [...new Set(stations.filter((s) => s.sys !== 'path').flatMap((s) => s.feeds))];
  const pathCodes = stations.filter((s) => s.sys === 'path').map((s) => s.code);

  const [feedResults, pathLive] = await Promise.all([
    Promise.all(feedKeys.map((k) => settle(getFeed(k, cache, ctx)))),
    pathCodes.length ? settle(getPathLive(cache, ctx, now)) : undefined,
  ]);
  const feeds = Object.fromEntries(feedKeys.map((k, i) => [k, feedResults[i]]));

  // Scheduled PATH times are only loaded for stations live data can't cover.
  const pathSchedule = {};
  const needSched = pathCodes.filter((c) => !(pathLive?.ok && pathRowUsable(pathLive.data[c], now)));
  await Promise.all(needSched.map(async (code) => {
    const r = await settle(loadSchedule(env, url, code));
    if (r.ok) pathSchedule[code] = r.data;
  }));

  const body = { now, stations: buildBoard(all, { feeds, pathLive, pathSchedule }, now, nameOf, lonOf, ids) };
  const res = json(body, BOARD_TTL_S);
  ctx.waitUntil(cache.put(key, res.clone()));
  return withHeader(res, 'x-board-cache', 'miss');
}

// Every subway train for the live map. ?feeds=ace,l picks feeds (default all), so a line filter decodes less.
// Each feed's train list is cached on its own (decoded once per TRAINS_TTL_S per data centre), then the whole answer.
async function trains(url, ctx) {
  const asked = (url.searchParams.get('feeds') || '').split(',').filter(Boolean);
  const keys = asked.length ? [...new Set(asked)].sort() : SUBWAY_FEEDS;
  if (keys.some((k) => !SUBWAY_FEEDS.includes(k))) return json({ error: `feeds: ${SUBWAY_FEEDS.join(', ')}` }, 0, 400);
  const cache = caches.default;
  const key = new Request(`${CACHE_ORIGIN}/trains?feeds=${keys.join(',')}`);
  const hit = await cache.match(key);
  if (hit) return withHeader(hit, 'x-trains-cache', 'hit');
  const results = await Promise.all(keys.map((k) => settle(getFeed(k, cache, ctx, 'trips'))));
  const now = Math.floor(Date.now() / 1000);
  const ok = results.filter((r) => r.ok).map((r) => r.data);
  const feeds = Object.fromEntries(keys.map((k, i) => [k, results[i].ok ? results[i].data.ts : 0]));
  const res = json({ now, feeds, trains: mergeTrains(ok, now) }, ok.length ? TRAINS_TTL_S : 0, ok.length ? 200 : 502);
  if (ok.length) ctx.waitUntil(cache.put(key, res.clone()));
  return withHeader(res, 'x-trains-cache', 'miss');
}

// Bike share: the dock list (an hour) and the counts (30 s) are separate answers, so a phone re-downloads only numbers.
async function bikeDocks(ctx) {
  const r = await settle(getBikeInfo(caches.default, ctx));
  if (!r.ok) return json({ error: 'bike share docks could not load' }, 0, 502);
  return json({ v: r.data.v, docks: r.data.docks }, DOCKS_TTL_S);
}

async function bikes(ctx) {
  const cache = caches.default;
  const key = new Request(`${CACHE_ORIGIN}/bikes`);
  const hit = await cache.match(key);
  if (hit) return withHeader(hit, 'x-bikes-cache', 'hit');
  const info = await settle(getBikeInfo(cache, ctx));
  if (!info.ok) return json({ error: 'bike share could not load' }, 0, 502);
  const r = await settle(fetchJson(GBFS.status));
  if (!r.ok) return json({ error: 'bike share could not load' }, 0, 502);
  const res = json({ now: Math.floor(Date.now() / 1000), ...compactStatus(r.data, info.data) }, BIKES_TTL_S);
  ctx.waitUntil(cache.put(key, res.clone()));
  return withHeader(res, 'x-bikes-cache', 'miss');
}

async function getBikeInfo(cache, ctx) {
  const m = mem.get('bike-info');
  if (m && Date.now() - m.at < DOCKS_TTL_S * 1000) return m.data;
  const key = new Request(`${CACHE_ORIGIN}/feed/bike-info`);
  const hit = await cache.match(key);
  const data = hit ? await hit.json() : compactInfo(await fetchJson(GBFS.info));
  if (!hit) ctx.waitUntil(cache.put(key, new Response(JSON.stringify(data), { headers: { 'content-type': 'application/json', 'cache-control': `s-maxage=${DOCKS_TTL_S}` } })));
  mem.set('bike-info', { at: Date.now(), data });
  return data;
}

async function fetchJson(u) {
  const r = await fetch(u, { signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS), headers: { accept: 'application/json' } });
  if (!r.ok) throw new Error(`${u}: HTTP ${r.status}`);
  return r.json();
}

async function getFeed(feedKey, cache, ctx, kind = 'arrivals') {
  const name = kind === 'trips' ? `trips/${feedKey}` : feedKey;
  const ttl = kind === 'trips' ? TRAINS_TTL_S : FEED_TTL_S;
  const m = mem.get(name);
  const nowMs = Date.now();
  if (m && nowMs - m.at < ttl * 1000) return m.data;
  const key = new Request(`${CACHE_ORIGIN}/feed/${name}`);
  const hit = await cache.match(key);
  if (hit) {
    const at = Number(hit.headers.get('x-fetched-at')) || nowMs;
    const data = await hit.json();
    mem.set(name, { at, data });
    return data;
  }
  const r = await fetch(FEEDS[feedKey], { signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS) });
  if (!r.ok) throw new Error(`${feedKey}: HTTP ${r.status}`);
  const bytes = new Uint8Array(await r.arrayBuffer());
  const data = kind === 'trips' ? decodeTrips(bytes) : decodeFeed(bytes);
  mem.set(name, { at: nowMs, data });
  ctx.waitUntil(cache.put(key, new Response(JSON.stringify(data), {
    headers: { 'content-type': 'application/json', 'cache-control': `s-maxage=${ttl}`, 'x-fetched-at': String(nowMs) },
  })));
  return data;
}

async function getPathLive(cache, ctx, now) {
  // The raw feed is kept, not the parsed result: arrival seconds are relative to the parse time,
  // so a reused parse would show trains up to FEED_TTL_S late.
  const m = mem.get('path');
  if (m && Date.now() - m.at < FEED_TTL_S * 1000) return parseRidepath(m.raw, now);
  const key = new Request(`${CACHE_ORIGIN}/feed/path`);
  const hit = await cache.match(key);
  const raw = hit ? await hit.json() : await fetchRidepath();
  if (!hit) {
    ctx.waitUntil(cache.put(key, new Response(JSON.stringify(raw), {
      headers: { 'content-type': 'application/json', 'cache-control': `s-maxage=${FEED_TTL_S}` },
    })));
  }
  mem.set('path', { at: Date.now(), raw });
  return parseRidepath(raw, now);
}

async function fetchRidepath() {
  const r = await fetch(FEEDS.path, { signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS), headers: { accept: 'application/json' } });
  if (!r.ok) throw new Error(`path: HTTP ${r.status}`);
  return r.json();
}

async function loadSchedule(env, url, code) {
  const r = await env.ASSETS.fetch(new URL(`/data/path-schedule/${code}.json`, url));
  if (!r.ok) throw new Error(`schedule ${code}: HTTP ${r.status}`);
  return r.json();
}

async function settle(p) {
  try { return { ok: true, data: await p }; } catch (e) { return { ok: false, error: String(e && e.message || e) }; }
}

function json(body, maxAge, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': maxAge ? `public, max-age=${maxAge}` : 'no-store',
    },
  });
}

function withHeader(res, k, v) {
  const r = new Response(res.body, res);
  r.headers.set(k, v);
  return r;
}
