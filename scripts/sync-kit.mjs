// Copies the shared game kit into every game that links /family.css, and the shared rooms (packages/rooms) into
// every game that has a public/rooms/ folder (a game opts in by creating it, or with `--rooms <game folder>`; a turn-based
// game with computers uses `--seats <game folder>`, which adds the seat layer).
// `node scripts/sync-kit.mjs`          write the copies
// `node scripts/sync-kit.mjs --check`  exit 1 if any copy has drifted
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { fileURLToPath } from 'node:url';
import { fill, headerArgs, creditsPage } from '../packages/game-kit/chrome.mjs';
import { usesBuildStamp } from './stamp-assets.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const kit = join(root, 'packages/game-kit');
const rooms = join(root, 'packages/rooms');
export const ROOM_FILES = ['public/rooms/core.js', 'public/rooms/net.js', 'public/rooms/client.js', 'public/rooms/lobby.js', 'public/rooms/views.js',
  'public/rooms/device.js', 'public/rooms/qr.js', 'public/rooms/rooms.css', 'src/rooms/worker.js'];
// Turn-based games with computers in the empty seats (packages/rooms, "Seats") also get these. Opt-in per game, so the other
// room games' files and offline lists do not change: a game that has public/rooms/seats.js gets them kept in step
// (`--seats <game folder>` creates it).
export const SEAT_FILES = ['public/rooms/seats.js', 'public/rooms/seats-ui.js', 'public/rooms/seats.css', 'src/rooms/seats-worker.js'];
// Games with their own room and Durable Object (no packages/rooms core) that draw the shared host, join and lobby screens:
// they get only the views and what the views need, never core.js, worker.js or the client.
export const VIEW_FILES = ['public/rooms/views.js', 'public/rooms/qr.js', 'public/rooms/rooms.css', 'public/rooms/device.js'];
export const VIEWS_ONLY = ['mafia-night'];
// A game with its own room rules (Quest Night, The Gilded Chamber) takes only the shared screens: its package.json says
// "roomKit": "views", and it gets views.js, qr.js and rooms.css, not the room core, client or worker.
export const ROOM_VIEW_FILES = VIEW_FILES;
const roomKitOf = (game) => { try { return JSON.parse(readFileSync(join(game, 'package.json'), 'utf8')).roomKit || null; } catch { return null; } };
const check = process.argv.includes('--check');

const same = (a, b) => existsSync(b) && Buffer.compare(readFileSync(a), readFileSync(b)) === 0;

export function targets() {
  const games = join(root, 'games');
  return readdirSync(games, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(games, d.name, 'public/family.css')))
    .map((d) => join(games, d.name, 'public'));
}

export function plan(pub) {
  // family.css's UI font is Rubik, so every copy ships the Rubik file and its licence.
  const files = [
    ['family.css', 'family.css'],
    ['fonts/rubik-var.woff2', 'fonts/rubik-var.woff2'],
    ['fonts/LICENSE-rubik.txt', 'fonts/LICENSE-rubik.txt'],
  ];
  // seating.js is opt-in under its own name: a game that has public/js/seat-order.js gets the kit's copy kept in step.
  // (Mafia Night has its own, different public/js/seating.js, so the copy never takes that name.)
  if (existsSync(join(pub, 'js/seat-order.js'))) files.push(['seating.js', 'js/seat-order.js']);
  // The table look (packages/game-kit/table.css) is opt-in: a game that has public/table.css gets the kit's copy.
  if (existsSync(join(pub, 'table.css'))) files.push(['table.css', 'table.css']);
  const out = files.map(([from, to]) => [join(kit, from), join(pub, to)]);
  // The card games' play screen (packages/card-table/felt.css) is opt-in the same way.
  if (existsSync(join(pub, 'felt.css'))) out.push([join(root, 'packages/card-table/felt.css'), join(pub, 'felt.css')]);
  const game = dirname(pub);
  if (roomKitOf(game) === 'views' || VIEWS_ONLY.includes(game.split('/').at(-1))) for (const f of ROOM_VIEW_FILES) out.push([join(rooms, f), join(game, f)]);
  else if (existsSync(join(pub, 'rooms'))) for (const f of ROOM_FILES) out.push([join(rooms, f), join(game, f)]);
  if (existsSync(join(pub, 'rooms/seats.js'))) for (const f of SEAT_FILES) out.push([join(rooms, f), join(game, f)]);
  if (usesTemplate(pub)) {
    for (const [from, to] of TEMPLATE_FILES) out.push([join(kit, from), join(pub, to)]);
    // The home emblem drawings (packages/game-kit/emblem.js) are opt-in, so no other game's offline file list changes.
    if (EMBLEM_GAMES.includes(game.split('/').at(-1))) out.push([join(kit, 'emblem.js'), join(pub, 'js/emblem.js')]);
  }
  // Card motion (packages/card-table/motion.js, DOM only, so not in the Worker-safe logic list) is opt-in per game.
  if (CARD_MOTION_GAMES.includes(dirname(pub).split('/').at(-1))) out.push([join(root, 'packages/card-table/motion.js'), join(pub, 'js/card-table/motion.js')]);
  // Drawn card faces (packages/card-table/faces.js), for the games that also have felt.css.
  if (CARD_FACE_GAMES.includes(dirname(pub).split('/').at(-1))) out.push([join(root, 'packages/card-table/faces.js'), join(pub, 'js/card-table/faces.js')]);
  // The same helper glides the pieces of the puzzle games, which have no cards: they take that one file alone.
  if (PIECE_MOTION_GAMES.includes(dirname(pub).split('/').at(-1))) out.push([join(root, 'packages/card-table/motion.js'), join(pub, 'js/motion.js')]);
  // The card-table logic (packages/card-table) is opt-in: a game with public/js/card-table/ gets its modules, under the same names.
  if (existsSync(join(pub, 'js/card-table'))) {
    for (const f of CARD_TABLE_LOGIC) out.push([join(root, 'packages/card-table', f), join(pub, 'js/card-table', f)]);
    out.push([join(root, 'packages/card-table/cards.css'), join(pub, 'card-table.css')]);
    // The search AI is opt-in per game (docs/ai-core.md): only games that ship a computer opponent get it.
    if (AI_GAMES.includes(dirname(pub).split('/').at(-1))) for (const f of CARD_TABLE_AI) out.push([join(root, 'packages/card-table', f), join(pub, 'js/card-table', f)]);
    // Drag to play (packages/card-table/drag.js) is opt-in per game, so no other game's offline file list changes.
    if (CARD_DRAG_GAMES.includes(dirname(pub).split('/').at(-1))) out.push([join(root, 'packages/card-table/drag.js'), join(pub, 'js/card-table/drag.js')]);
    // Gin Rummy and Cribbage also ship the arena helpers (docs/ai-core.md).
    if (AI_FULL_GAMES.includes(dirname(pub).split('/').at(-1))) for (const f of CARD_TABLE_AI_FULL) out.push([join(root, 'packages/card-table/ai', f), join(pub, 'js/card-table/ai', f)]);
  }
  return out;
}

// The card-table logic modules a game gets (no DOM renderer: a game draws its own cards).
export const AI_GAMES = ['hearts', 'spades', 'eights-wild', 'property-deal', 'waystone'];
export const CARD_TABLE_AI = ['ai/ismcts.js', 'ai/levels.js'];
export const CARD_TABLE_LOGIC = ['cards.js', 'piles.js', 'machine.js', 'curtain.js', 'scoring.js', 'layout.js', 'index.js'];

export const CARD_DRAG_GAMES = ['hearts'];
export const AI_FULL_GAMES = ['gin-rummy', 'cribbage'];
// Games that animate their cards with packages/card-table/motion.js (deal, draw, play, trick sweep, score tally).
export const CARD_MOTION_GAMES = ['gin-rummy', 'hearts', 'spades', 'eights-wild', 'cribbage'];
// Games that draw their cards with packages/card-table/faces.js.
export const CARD_FACE_GAMES = CARD_MOTION_GAMES;
// Puzzle games that glide their own pieces ([data-id]) with it, without the rest of the card kit (public/js/motion.js).
export const PIECE_MOTION_GAMES = ['code-breaker', 'word-ladder', 'whodunit-grid', 'clue-board', 'four-groups', 'number-path'];
// Games whose home hero shows a drawn emblem (packages/game-kit/emblem.js).
export const EMBLEM_GAMES = ['property-deal', 'gin-rummy', 'hearts', 'spades', 'eights-wild', 'cribbage'];
export const CARD_TABLE_AI_FULL = ['ismcts.js', 'levels.js', 'arena.js', 'index.js'];

// A game uses the template (packages/game-kit/chrome.mjs and home.js) once its index.html holds the top-bar marker.
// Those games also get the home-screen module and the footer's serif, and their marker blocks and /credits page are
// written from the kit.
export const TEMPLATE_FILES = [
  ['home.js', 'js/home.js'],
  ['play.js', 'js/play.js'],
  ['prefetch.js', 'js/prefetch.js'],
  ['egg.js', 'js/egg.js'],
  ['trace.js', 'js/trace.js'],
  ['signature.css', 'signature.css'],
  ['fonts/instrument-serif-400.woff2', 'fonts/instrument-serif-400.woff2'],
  ['fonts/LICENSE-instrument-serif.txt', 'fonts/LICENSE-instrument-serif.txt'],
];
export function usesTemplate(pub) {
  const index = join(pub, 'index.html');
  return existsSync(index) && headerArgs(readFileSync(index, 'utf8')) !== null;
}

// Generated files: [contents, destination]. The marker blocks of every top-level page, and credits.html.
export function generated(pub) {
  if (!usesTemplate(pub)) return [];
  const out = [];
  for (const name of readdirSync(pub).filter((n) => n.endsWith('.html') && n !== 'credits.html')) {
    const html = readFileSync(join(pub, name), 'utf8');
    if (html.includes('<!-- gk-')) out.push([fill(html), join(pub, name)]);
  }
  const args = headerArgs(readFileSync(join(pub, 'index.html'), 'utf8'));
  const folder = `games/${dirname(pub).split('/').at(-1)}`;
  const credits = JSON.parse(readFileSync(join(root, 'docs/credits.json'), 'utf8'));
  const entry = credits.apps.find((a) => a.app === folder);
  const themeAuto = /<html[^>]*data-theme-auto="(\w+)"/.exec(readFileSync(join(pub, 'index.html'), 'utf8'))?.[1] || '';
  out.push([creditsPage({ name: args.name, logo: args.logo, entry, themeAuto, table: existsSync(join(pub, 'table.css')) }), join(pub, 'credits.html')]);
  return out;
}

// A changed public/ makes each game's service-worker stamp stale. Restamp it the way that game does.
// Games on build-time stamps (sw.js holds const VERSION = 'dev') have nothing to restamp: the deploy build stamps them.
export async function restamp(pub, makePwaFresh) {
  const game = dirname(pub);
  if (usesBuildStamp(game)) return;
  if (existsSync(join(game, 'scripts/stamp-sw.mjs'))) {
    const r = spawnSync(process.execPath, ['scripts/stamp-sw.mjs'], { cwd: game, stdio: 'inherit' });
    if (r.status !== 0) throw new Error(`stamp-sw failed in ${game}`);
  } else if (existsSync(join(game, 'scripts/sw-version.mjs'))) {
    const { computeVersion, swVersion } = await import(pathToFileURL(join(game, 'scripts/sw-version.mjs')).href);
    const cwd = process.cwd();
    process.chdir(game);
    try {
      const sw = join(game, 'public/sw.js');
      const old = swVersion(), next = computeVersion();
      if (old && old !== next) writeFileSync(sw, readFileSync(sw, 'utf8').replace(`const VERSION = '${old}'`, `const VERSION = '${next}'`));
    } finally { process.chdir(cwd); }
  } else if (makePwaFresh) restampMakePwa(pub);
}

// Games whose sw.js came from the old shared make-pwa script (odd-card, brass-wallet) have no stamp script in the repo.
// Their VERSION is the first 10 hex characters of a SHA-256 over each precached path and its bytes, in PRECACHE order
// (odd-card's test checks exactly this). Only a stamp that matched this method before the copy is rewritten, so a
// game whose stamp was made some other way is left alone.
export function makePwaVersion(pub, src) {
  const list = [...src.matchAll(/^\s+'(\/[^']*)',?$/gm)].map((m) => m[1]);
  const h = createHash('sha256');
  for (const p of list) {
    h.update(p + '\n');
    h.update(readFileSync(join(pub, p === '/' ? 'index.html' : p.slice(1))));
  }
  return h.digest('hex').slice(0, 10);
}

function makePwaStamp(pub) {
  const sw = join(pub, 'sw.js');
  if (!existsSync(sw)) return null;
  const src = readFileSync(sw, 'utf8');
  const old = /generated by shared\/pwa\/make-pwa\.mjs/.test(src) && src.match(/const VERSION = '([0-9a-f]{10})'/)?.[1];
  return old ? { sw, src, old } : null;
}

export function makePwaFresh(pub) {
  const s = makePwaStamp(pub);
  try { return Boolean(s && makePwaVersion(pub, s.src) === s.old); } catch { return false; } // a missing file: not ours to fix
}

function restampMakePwa(pub) {
  const s = makePwaStamp(pub);
  if (!s) return;
  const { sw, src, old } = s;
  const next = makePwaVersion(pub, src);
  if (next !== old) writeFileSync(sw, src.replace(`const VERSION = '${old}'`, `const VERSION = '${next}'`));
}

export async function run({ write }) {
  const drift = [];
  for (const pub of targets()) {
    const before = drift.length;
    const fresh = write && makePwaFresh(pub);
    for (const [from, to] of plan(pub)) {
      if (same(from, to)) continue;
      drift.push(to.replace(root + '/', ''));
      if (write) {
        mkdirSync(dirname(to), { recursive: true });
        writeFileSync(to, readFileSync(from));
      }
    }
    for (const [text, to] of generated(pub)) {
      if (existsSync(to) && readFileSync(to, 'utf8') === text) continue;
      drift.push(to.replace(root + '/', ''));
      if (write) writeFileSync(to, text);
    }
    if (write && drift.length > before) await restamp(pub, fresh);
  }
  // the gallery (packages/game-kit/standard-gallery.html) shows the same top bar and footer
  const gallery = join(kit, 'standard-gallery.html');
  const g = readFileSync(gallery, 'utf8'), filled = fill(g);
  if (filled !== g) { drift.push('packages/game-kit/standard-gallery.html'); if (write) writeFileSync(gallery, filled); }
  return drift;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const opt = process.argv.indexOf('--rooms');
  if (opt > 0 && process.argv[opt + 1]) mkdirSync(join(root, process.argv[opt + 1], 'public/rooms'), { recursive: true });
  const seats = process.argv.indexOf('--seats');
  if (seats > 0 && process.argv[seats + 1]) {
    const dir = join(root, process.argv[seats + 1], 'public/rooms');
    mkdirSync(dir, { recursive: true });
    if (!existsSync(join(dir, 'seats.js'))) writeFileSync(join(dir, 'seats.js'), '');
  }
  const drift = await run({ write: !check });
  if (check && drift.length) {
    console.error('Game kit copies are out of date. Run `npm run sync-kit`:\n' + drift.map((f) => '  ' + f).join('\n'));
    process.exit(1);
  }
  console.log(check ? 'Game kit copies match.' : `Synced game kit (${drift.length} file(s) updated).`);
}
