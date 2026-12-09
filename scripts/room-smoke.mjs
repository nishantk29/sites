// Room smoke test: makes a room on a running game and joins it from two phones, the way a real table does.
// Every Game Night game with rooms speaks the same small protocol (packages/rooms): POST /api/create gives
// { code, hostKey }, GET /api/room/CODE says whether it exists, and each phone opens /ws/CODE and says hello.
// Used by the deploy workflows after every deploy, so a broken room turns the deploy red.
// Usage: node scripts/room-smoke.mjs https://bluffdice.hatethespurs.com [more bases...]
//        node scripts/room-smoke.mjs --all --wait 300          (every address of every game with rooms)
//        node scripts/room-smoke.mjs --game bluff-dice --wait 120   (one game's addresses)
import { readFileSync, readdirSync, existsSync } from 'node:fs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function phone(base, code, hello) {
  const ws = new WebSocket(`${base.replace(/^http/, 'ws')}/ws/${code}`);
  const p = { msgs: [], closed: false };
  ws.onmessage = (e) => { try { p.msgs.push(JSON.parse(e.data)); } catch { p.msgs.push({ type: 'unreadable' }); } };
  ws.onclose = () => { p.closed = true; };
  ws.onerror = () => { p.closed = true; };
  ws.onopen = () => ws.send(JSON.stringify({ type: 'hello', ...hello }));
  p.close = () => { try { ws.close(); } catch { /* already closed */ } };
  return p;
}

async function until(fn, what, ms = 8000) {
  const t = Date.now();
  while (Date.now() - t < ms) { const v = fn(); if (v) return v; await sleep(50); }
  throw new Error(`timed out waiting for ${what}`);
}

const bad = (p) => p.msgs.find((m) => m.type === 'error' || m.type === 'fatal');

export async function checkRooms(base) {
  const res = await fetch(`${base}/api/create`, { method: 'POST' });
  const text = await res.text();
  let made;
  try { made = JSON.parse(text); } catch { throw new Error(`POST /api/create answered ${res.status} with no room (${text.slice(0, 60) || 'empty body'})`); }
  if (!res.ok || !made.code || !made.hostKey) throw new Error(`POST /api/create answered ${res.status}: ${text.slice(0, 120)}`);
  const { code, hostKey } = made;

  const look = await fetch(`${base}/api/room/${code}`);
  const seen = await look.json().catch(() => ({}));
  if (!seen.exists) throw new Error(`GET /api/room/${code} did not find the room it just made`);

  // Some games seat the host by name, others keep the host apart: both answer the host link without an error.
  const host = phone(base, code, { join: 'Smoke host', hostKey });
  const guest = phone(base, code, { join: 'Smoke guest' });
  try {
    await until(() => host.msgs.length || host.closed, 'the host phone to connect');
    if (bad(host) || host.closed) throw new Error(`host phone was refused: ${JSON.stringify(bad(host) || 'socket closed')}`);
    await until(() => guest.msgs.find((m) => m.type === 'joined') || bad(guest) || guest.closed, 'the guest phone to join');
    if (!guest.msgs.find((m) => m.type === 'joined')) throw new Error(`guest phone could not join: ${JSON.stringify(bad(guest) || 'socket closed')}`);
  } finally { host.close(); guest.close(); }
  return code;
}

// Every address of every game with rooms: the games whose wrangler.jsonc binds a Durable Object, each on all its
// custom domains, so a room works on the old address as well as the new one.
// secrethitler is sent on to gilded by a zone redirect rule before the Worker runs (council-night/wrangler.jsonc),
// so no room call can be made there; a saved link opens the game on its new address and makes rooms there.
const REDIRECTED_BEFORE_WORKER = new Set(['secrethitler.hatethespurs.com']);

export function roomAddresses(root = new URL('../', import.meta.url)) {
  const out = [];
  for (const dir of readdirSync(new URL('games/', root)).sort()) {
    const file = new URL(`games/${dir}/wrangler.jsonc`, root);
    if (!existsSync(file)) continue;
    const text = readFileSync(file, 'utf8');
    if (!/"durable_objects"/.test(text)) continue;
    for (const [, host] of text.matchAll(/"pattern":\s*"([^"]+)"/g)) if (!REDIRECTED_BEFORE_WORKER.has(host)) out.push({ game: dir, base: `https://${host}` });
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const wait = Number(args.includes('--wait') ? args.splice(args.indexOf('--wait'), 2)[1] : 0); // seconds to keep retrying a failure
  const game = args.includes('--game') ? args.splice(args.indexOf('--game'), 2)[1] : null; // one game's addresses
  const all = args.includes('--all') ? args.splice(args.indexOf('--all'), 1) && roomAddresses() : game ? roomAddresses().filter((a) => a.game === game) : [];
  if (game && !all.length) { console.log(`${game} has no rooms on a custom domain; nothing to check.`); process.exit(0); }
  const targets = [...all, ...args.map((b) => ({ game: '', base: b.replace(/\/$/, '') }))];
  if (!targets.length) { console.error('Usage: node scripts/room-smoke.mjs [--wait seconds] (--all | --game <folder> | <base url> ...)'); process.exit(2); }
  const failed = [];
  const end = Date.now() + wait * 1000; // one shared deadline, so a run with many failures still ends in time
  for (const { game, base } of targets) {
    for (;;) {
      try { const code = await checkRooms(base); console.log(`ok   ${base}: made room ${code}, host and a guest joined`); break; }
      catch (e) {
        if (Date.now() < end) { await sleep(15000); continue; } // a deploy that just finished can take a moment to answer
        failed.push(game || base); console.log(`FAIL ${base}: ${e.message}`); break;
      }
    }
  }
  if (failed.length) console.log(`Rooms failing: ${[...new Set(failed)].join(', ')}`);
  process.exit(failed.length ? 1 : 0);
}
