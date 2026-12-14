// E2E (browser): the TV screen fits 1920x1080 and 1280x720 with no scrolling, nothing clipped, and no text under 28px;
// at 390px it falls back to a smaller, scrolling layout. It paints views built by viewForTv straight into the page (no
// server), so it also writes screenshots when SHOTS=<dir> is set.
// Run: PW_PKG=playwright PW_FROM=/path/with/node_modules/ [BROWSER=webkit] [SHOTS=/tmp/tv] node test/e2e/tv-layout.e2e.mjs
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { readFileSync, mkdirSync, existsSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { newRoom, viewForTv } from '../../public/js/room.js';
import { ledger } from './phones.mjs';

const PUB = fileURLToPath(new URL('../../public/', import.meta.url));
const L = ledger('mafia tv layout e2e');
const pw = createRequire(process.env.PW_FROM || `${process.cwd()}/`)(process.env.PW_PKG || 'playwright');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json' };
const srv = createServer((q, r) => {
  let f = join(PUB, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (f.endsWith('/')) f += 'index.html';
  if (!f.startsWith(PUB) || !existsSync(f)) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f));
}).listen(0, '127.0.0.1');
await new Promise((ok) => srv.once('listening', ok));
const base = `http://127.0.0.1:${srv.address().port}`;

const FIRST = ['Zed', 'Ona', 'Tam', 'Ivo', 'Lux', 'Pia', 'Kit', 'Ari', 'Bo', 'Cy', 'Dee', 'Eli', 'Fay', 'Gus', 'Hal', 'Ida', 'Jo', 'Kai', 'Lee', 'Max'];
const LONG = (i) => `${FIRST[i % 20]}${'abcdefghijklmnopqrstuvwxyz'.slice(0, 17)}`.slice(0, 20); // 20 characters, no spaces: the worst case
function room(n, { long = false, phase = 'day', dead = [], deaths = null, condemned = null, stage = null, winner = null, theme = 'city' } = {}) {
  const r = newRoom('TVTEST', 'k'); r.config.theme = theme; r.phase = phase; r.day = 2; r.night = 2;
  r.players = Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: long ? LONG(i) : FIRST[i % 20], alive: !dead.includes(i), roleId: 'villager', deathCause: condemned?.includes(i) ? 'condemned' : 'x', deathDay: 2 }));
  if (deaths) r.lastReport = { deaths: deaths.map((i) => ({ id: `p${i}` })) };
  if (stage) r.dayStage = { day: 2, ...stage };
  if (winner) r.winner = { side: winner, reason: 'x' };
  return JSON.parse(JSON.stringify(viewForTv(r)));
}
const talk = { stage: 'talk', minutes: 5, startedAt: Date.now() - 30000 };
const SCENES = [
  ['day-8', room(8, { dead: [2], deaths: [2], stage: talk })],
  ['day-20-long', room(20, { long: true, dead: [1, 4, 9], deaths: [1, 4], condemned: [9], stage: talk })],
  ['day-4', room(4, { dead: [0], deaths: [0], stage: { stage: 'vote' } })],
  ['day-12-nobody', room(12, { deaths: [], stage: { stage: 'morning' } })],
  ['lobby-14', { ...room(14), phase: 'lobby', names: Array.from({ length: 14 }, (_, i) => FIRST[i]) }],
  ['night', room(8, { phase: 'night' })],
  ['dealt', room(8, { phase: 'dealt' })],
  ['over-20', room(20, { long: true, phase: 'over', dead: [0, 1, 2, 3, 4, 5, 6, 7], winner: 'town' })],
  ['over-wolves', room(6, { phase: 'over', dead: [0, 1], winner: 'mafia', theme: 'village' })],
];
const SIZES = [['1920x1080', 1920, 1080], ['1280x720', 1280, 720], ['390', 390, 844]];
const browser = await pw[process.env.BROWSER || 'webkit'].launch();
if (process.env.SHOTS) mkdirSync(process.env.SHOTS, { recursive: true });
try {
  for (const [sz, width, height] of SIZES) {
    const page = await browser.newPage({ viewport: { width, height } });
    await page.goto(`${base}/`); await page.waitForTimeout(300);
    for (const [name, view] of SCENES) {
      const res = await page.evaluate(async ([v]) => {
        const { paintTv } = await import('/js/tv.js'); paintTv(document.getElementById('app'), v);
        await new Promise((ok) => { const l = document.querySelector('link[href="/tv.css"]'); if (l.sheet) ok(); else l.addEventListener('load', ok); }); await document.fonts.ready;
        const out = { over: [], small: [], mins: 99 };
        const de = document.documentElement;
        out.page = [de.scrollWidth - de.clientWidth, de.scrollHeight - de.clientHeight];
        for (const el of document.querySelectorAll('.tv, .tv *')) {
          if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) if (getComputedStyle(el).display !== 'inline' && el.clientHeight) out.over.push(`${el.className || el.tagName}:${el.scrollWidth}x${el.scrollHeight}>${el.clientWidth}x${el.clientHeight}`);
          const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
          if (own) { const fs = parseFloat(getComputedStyle(el).fontSize); out.mins = Math.min(out.mins, fs); if (fs < 28) out.small.push(`${el.className}:${fs}`); }
        }
        out.tiles = document.querySelectorAll('.tv-tile').length; out.text = document.body.innerText;
        return out;
      }, [view]);
      const tv = width >= 700;
      if (tv) {
        L.check(`${sz} ${name}: no page scroll`, res.page[0] <= 0 && res.page[1] <= 0, res.page);
        L.check(`${sz} ${name}: nothing clipped or overflowing`, res.over.length === 0, res.over.slice(0, 4));
        L.check(`${sz} ${name}: no text under 28px`, res.small.length === 0, res.small.slice(0, 4));
      } else {
        L.check(`${sz} ${name}: no sideways scroll`, res.page[0] <= 0, res.page);
        L.check(`${sz} ${name}: text 20px or more`, res.mins >= 20, res.mins);
      }
      if (name === 'night') L.check(`${sz} night: neutral text only`, /Night\./.test(res.text) && !/alive|Day|Out/.test(res.text), res.text);
      if (process.env.SHOTS) await page.screenshot({ path: join(process.env.SHOTS, `${name}-${sz}.png`), fullPage: !tv });
    }
    await page.close();
  }
} finally { await browser.close(); srv.close(); }
L.done();
