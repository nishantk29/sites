// The shelf of boxed games: one card frame for every game (and the coming-soon card), Gilded's own look untouched.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';
import { rd, ROOT, stripCss, rulesFor, loadGames, visibleGames } from './lib.mjs';

const app = rd('public/app.js'), css = stripCss(rd('public/styles.css'));
const sheetPlay = (c) => rulesFor(stripCss(c), /^\.sheet\[data-game=gilded\] \.go$/).map((r) => r.body);
const FRAME = /(^|;)\s*(padding[\w-]*|border[\w-]*|width|height|min-height|max-height|flex[\w-]*|gap|justify-content|align-items|align-self|text-align|display|margin[\w-]*|--r)\s*:/;

test('every game card comes from one template: same frame class, layers and text block', () => {
  const tpl = app.match(/const cardHtml = [\s\S]*?<\/li>`;/)[0];
  assert.match(tpl, /<li class="game g-\$\{esc\(g\.cls\)\}">/);
  assert.match(tpl, /<a class="card"/);
  for (const part of ['layer base', 'layerCls.map', 'class="badge"', 'class="name"', 'class="tag"', 'class="num"', '<i>players</i>', 'class="cta" aria-hidden="true">Tap to play']) assert.ok(tpl.includes(part), part);
  assert.ok(visibleGames().length >= 3 && visibleGames().every((g) => g.cls && g.art.length === 4));
});
test('the coming-soon card uses the same frame and the same text block order (name, tag, players, chip) with its own art', () => {
  const soon = app.match(/const soonHtml = [\s\S]*?<\/li>`;/)[0];
  assert.match(soon, /<li class="game g-soon">/);
  assert.match(soon, /<div class="card soon" aria-disabled="true">/);
  assert.match(soon, /layerCls\.map\(\(c, i\) => `<span class="\$\{c\}" aria-hidden="true">\$\{soonArt\[i\]\}/);
  const order = ['class="layer base"', 'layerCls', 'class="badge"', 'class="name"', 'class="tag"', 'class="num"', 'class="cta"'].map((s) => soon.indexOf(s));
  assert.ok(order.every((n, i) => n >= 0 && (i === 0 || n > order[i - 1])), 'order ' + order);
  assert.doesNotMatch(soon, /<a /);
  assert.match(soon, /New games coming soon/);
});
test('the soon card overrides colours only: no frame/size/radius/padding/layout property in any .g-soon rule', () => {
  const rs = rulesFor(css, /g-soon/);
  assert.ok(rs.length >= 3);
  for (const r of rs) assert.doesNotMatch(r.body, FRAME, `${r.sel}{${r.body}}`);
  assert.doesNotMatch(css, /dashed/);
});
test('no per-game rule changes the card frame (only colour variables per game)', () => {
  for (const r of rulesFor(css, /^\.g-(mafia|quest|gilded|aces|odd) \.card$/)) assert.match(r.body.replace(/--(c|ink|b|bedge|num):[^;]+;?/g, ''), /^\s*$/, r.sel);
});
test('one .card rule owns the frame; its size/padding/gap/radius did not change from main', () => {
  const card = rulesFor(css, /^\.card$/)[0].body;
  assert.match(card, /--r:30px/);
  assert.match(card, /gap:10px/);
  assert.match(card, /padding:26px 40px 28px 24px/);
  assert.match(css, /\.game\{display:flex;height:100%/);
});
test('rail keeps one dot per shelf item (games + coming soon) and the snap scroller is unchanged', () => {
  assert.match(css, /scroll-snap-type:y mandatory/);
  assert.match(css, /\.game\{display:flex;height:100%;min-width:0;scroll-snap-align:start;scroll-snap-stop:always/);
  assert.match(app, /rail\.innerHTML = items\.map/);
});
test('Gilded: the games.js entry (art layers, colours, badge, text) is unchanged from origin/main', () => {
  // The look is locked; only the link moved (secrethitler -> gilded.hatethespurs.com, Nov 2026), so href is checked on its own.
  const hash = (g) => crypto.createHash('sha256').update(JSON.stringify({ ...g, href: undefined })).digest('hex');
  const gilded = loadGames().find((g) => g.id === 'gilded');
  assert.equal(gilded.href, 'https://gilded.hatethespurs.com');
  assert.equal(hash(gilded), '85b9612fb4438a1172c6947a05830cb45836e49eda5e614378ca28cd2c5c10ec');
  let main;
  try { main = execFileSync('git', ['show', 'origin/main:public/games.js'], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return; }
  const win = {}; vm.runInNewContext(main, { window: win });
  const was = JSON.parse(JSON.stringify(win.GAMES)).find((g) => g.id === 'gilded');
  for (const k of ['art', 'fx', 'bg', 'name', 'tag', 'players', 'about', 'count', 'cls', 'visible']) assert.deepEqual(gilded[k], was[k], k);
});
test('Gilded: every .g-gilded CSS rule is unchanged from origin/main', (t) => {
  let main;
  // pinned to the last commit before the family pass (#16): once #16 merged, origin/main itself carries the new rule, so comparing
  // against it would fail forever; the Gilded look is locked to what it was before the family pass
  try { main = execFileSync('git', ['show', '67e6115:public/styles.css'], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return t.skip('origin/main not available'); }
  // timing may change (Nishant's 400ms motion budget, 2026-10-29); nothing else may
  const untimed = (l) => l.replace(/calc\(\s*[\d.]+m?s\s*\*\s*var\(--dur-scale\)\s*\)|(?<![\w.#-])[\d.]+m?s\b/g, '<t>');
  const pick = (c) => stripCss(c).split('\n').filter((l) => /g-gilded|spiral/.test(l)).map((l) => untimed(l.trim())).sort();
  assert.deepEqual(pick(rd('public/styles.css')), pick(main));
});
test('Gilded card colours stay: orange base, dark red ink, dark red badge', () => {
  assert.match(css, /\.g-gilded \.card\{--c:#F07A22;--ink:#2A0606;--b:#7A1410;--bedge:#4A0A08;--num:#2A0606\}/);
});
test('Gilded: the sheet is part of the Gilded look, so its Play button keeps main\'s cream colours (#FFE9C7 on #3A0A0A)', (t) => {
  const now = sheetPlay(rd('public/styles.css'));
  assert.equal(now.length, 1);
  assert.match(now[0], /background:#FFE9C7/);
  assert.match(now[0], /color:#3A0A0A/);
  let main;
  // pinned to the last commit before the family pass (#16): once #16 merged, origin/main itself carries the new rule, so comparing
  // against it would fail forever; the Gilded look is locked to what it was before the family pass
  try { main = execFileSync('git', ['show', '67e6115:public/styles.css'], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return t.skip('origin/main not available'); }
  const was = rulesFor(stripCss(main), /^\.sheet\[data-game=gilded\]$/)[0].body;
  assert.equal(now[0].match(/background:([^;]+)/)[1], was.match(/--goBg:([^;]+)/)[1]);
  assert.equal(now[0].match(/(?:^|;)color:([^;]+)/)[1], was.match(/--goInk:([^;]+)/)[1]);
  // and Gilded's sheet colours themselves are unchanged
  const vars = (b) => b.split(';').map((d) => d.trim()).filter((d) => d && !/^--go(Bg|Ink):/.test(d));
  assert.deepEqual(vars(rulesFor(css, /^\.sheet\[data-game=gilded\]$/)[0].body), vars(was));
  assert.equal(rulesFor(css, /^\.sheet\[data-game=gilded\] \.badge$/)[0].body, rulesFor(stripCss(main), /^\.sheet\[data-game=gilded\] \.badge$/)[0].body);
});
test('the coming-soon card hides its "? players" line (kept in place, invisible and silent, so the text block still lines up)', () => {
  const soon = app.match(/const soonHtml = [\s\S]*?<\/li>`;/)[0];
  assert.match(soon, /<span class="num" aria-hidden="true">/);
  assert.match(css, /\.g-soon \.num\{visibility:hidden\}/);
});
