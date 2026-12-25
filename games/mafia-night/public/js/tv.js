// The TV screen (#/tv/CODE): a read-only, day-only view of the room for everyone at the table to see.
// It draws only what viewForTv (room.js) sends: names, who is in or out, the day, what the morning announced, the
// talk timer and the winning side. It has no buttons, never sends anything but its hello, and at night shows one
// neutral screen. The secrecy lives in viewForTv; this file just draws it (test/tv-view.test.js, test/tv-layout.test.js).
import { esc } from './state.js';
import { mmss } from './day-talk.js';
import { town } from './town.js';

const CSS_HREF = '/tv.css';

// Columns for n tiles in a w x h box: the most room per tile, tiles about twice as wide as tall (a name and a label).
export function tvGrid(n, w, h) {
  const count = Math.max(1, n | 0);
  if (w < 700) return { cols: 2, rows: Math.ceil(count / 2) };
  let best = { cols: 1, rows: count, score: -1 };
  for (let c = 1; c <= count; c++) {
    const rows = Math.ceil(count / c);
    const score = Math.min(w / c / 2, h / rows);
    if (score > best.score + 0.5) best = { cols: c, rows, score };
  }
  return { cols: best.cols, rows: best.rows };
}

// "Sam", "Sam and Riley", "Sam, Riley and Jo", "Sam, Riley and 2 more". Names are escaped here, once.
export function nameList(names) {
  const n = names.map(esc);
  if (n.length <= 1) return n[0] || '';
  if (n.length === 2) return `${n[0]} and ${n[1]}`;
  if (n.length === 3) return `${n[0]}, ${n[1]} and ${n[2]}`;
  return `${n[0]}, ${n[1]} and ${n.length - 2} more`;
}

const TEAM = { town: 'Town wins', mafia: 'The Mafia wins', killer: 'The Serial Killer wins', cult: 'The Cult wins', none: 'Nobody wins', draw: 'It is a draw', other: 'A third side wins' };
const TEAM_VILLAGE = { town: 'The Village wins', mafia: 'The Werewolves win' };
export const winLine = (v) => ((v.theme === 'village' && TEAM_VILLAGE[v.winner]) || TEAM[v.winner] || TEAM.other);

const moon = '<svg class="tv-moon" viewBox="0 0 200 200" aria-hidden="true" focusable="false"><path fill="currentColor" d="M138 20a84 84 0 1 0 42 128A92 92 0 0 1 138 20z"/><g fill="currentColor"><circle cx="40" cy="40" r="4"/><circle cx="168" cy="36" r="3"/><circle cx="26" cy="124" r="3"/><circle cx="176" cy="96" r="4"/></g></svg>';

const shell = (cls, body, phase) => `<main id="main" class="tv ${cls}" data-phase="${phase}">${body}</main>`;
const centred = (cls, phase, title, line, extra = '') => shell(`tv-centre ${cls}`, `${extra}<h1 class="tv-title">${title}</h1><p class="tv-line">${line}</p>`, phase);

const tile = (p, dense) => `<li class="tv-tile ${p.alive ? 'is-in' : 'is-out'}"><span class="tv-name" data-raw>${esc(p.name)}</span>${p.alive || dense ? '' : '<span class="tv-state">Out</span>'}</li>`;
const grid = (players, g) => `<ul class="tv-grid" style="--cols:${g.cols};--rows:${g.rows}"${players.length > 20 ? ' data-dense' : ''}>${players.map((p) => tile(p, players.length > 20)).join('')}</ul>`;

// Time left on the talk step, from the room's clock (the view carries it), never below 0.
export function talkLeftMs(stage, serverNow) { return Math.max(0, stage.minutes * 60000 - Math.max(0, serverNow - stage.startedAt)); }

// `serverNow` is the room's clock now (Date.now() plus the offset learned from the view), only used for the talk timer.
export function tvScreen(v, w = 1920, h = 1080, serverNow = Date.now()) {
  if (!v) return centred('tv-wait', 'wait', 'Connecting', 'Looking for the room.');
  if (v.phase === 'night') return centred('tv-night', 'night', 'Night.', 'Everyone, close your eyes.', town() + moon);
  if (v.phase === 'dealt') return centred('tv-wait', 'dealt', 'Roles are dealt.', 'Look at your own phone and keep it secret.');
  if (v.phase === 'lobby') {
    const names = (v.names || []).map((name) => ({ name, alive: true }));
    const g = tvGrid(Math.max(names.length, 1), w, h - 360);
    return shell('tv-lobby', `<div class="tv-head"><div class="tv-key"><span class="tv-label">Join with code</span><b class="tv-num tv-code">${esc(v.code)}</b></div><p class="tv-msg">Waiting for the Host to start. ${names.length} ${names.length === 1 ? 'player is' : 'players are'} in.</p></div>${names.length ? grid(names, g) : ''}`, 'lobby');
  }
  const players = v.players || [];
  const g = tvGrid(players.length, w, h - 190);
  const over = v.phase === 'over';
  const main = [];
  if (over) main.push(winLine(v));
  else {
    if (v.condemned?.length) main.push(`${nameList(v.condemned)} ${v.condemned.length === 1 ? 'was' : 'were'} voted out.`);
    if (v.nightDeaths?.length) main.push(`${nameList(v.nightDeaths)} died in the night.`);
    else if (v.dawn) main.push('Nobody died last night.');
  }
  const step = v.stage?.step;
  const hint = over ? 'Game over. Thanks for playing.' : step === 'vote' ? 'Time to vote.' : step === 'talk' ? 'Talk it out.' : 'Talk it over and decide who to vote out.';
  const timer = !over && step === 'talk' && v.stage.minutes
    ? `<div class="tv-key tv-key--timer"><b class="tv-num" data-tv-timer>${mmss(talkLeftMs(v.stage, serverNow))}</b><span class="tv-label" data-tv-timer-label>${talkLeftMs(v.stage, serverNow) ? 'left to talk' : 'time is up'}</span></div>` : '';
  const head = `<div class="tv-head">
    <div class="tv-key"><span class="tv-label">${over ? 'Day' : 'Day'}</span><b class="tv-num">${Number(v.day) || 0}</b></div>
    <div class="tv-msg" role="status">${main.length ? `<p class="tv-big">${main[0]}</p>${main.slice(1).map((m) => `<p class="tv-big tv-big--more">${m}</p>`).join('')}` : ''}<p class="tv-hint">${hint}</p></div>
    ${timer}<div class="tv-key"><b class="tv-num">${v.alive}</b><span class="tv-label">alive</span></div></div>`;
  return shell(over ? 'tv-over' : 'tv-day', `${head}${grid(players, g)}`, over ? 'over' : 'day');
}

function ensureCss() {
  if (document.querySelector(`link[href="${CSS_HREF}"]`)) return;
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = CSS_HREF; document.head.appendChild(l);
}

// Draw a view into `root`. Used by the live screen and by the layout test, which feeds it views directly.
export function paintTv(root, view, serverNow = Date.now()) {
  ensureCss();
  document.documentElement.dataset.tv = '1';
  root.innerHTML = tvScreen(view, innerWidth, innerHeight, serverNow);
}

export function leaveTv() { delete document.documentElement.dataset.tv; }

// The live screen: its own socket, hello { tv: true }, no host key, nothing sent after that.
export function startTv(code, root) {
  let ws, timer, tick, closed = false, tries = 0, view = null, skew = 0, last = '', note = null;
  const now = () => Date.now() + skew;
  const draw = (force) => {
    const key = JSON.stringify([view, note, innerWidth, innerHeight]); // a repaint only when something on screen changed
    if (!force && key === last) return; last = key;
    if (note) { ensureCss(); document.documentElement.dataset.tv = '1'; root.innerHTML = centred('tv-wait', 'wait', note.title, note.line); return; }
    paintTv(root, view, now());
  };
  const open = () => {
    const s = ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/${code}`);
    s.onopen = () => { if (s !== ws) return s.close(); tries = 0; s.send(JSON.stringify({ type: 'hello', tv: true })); };
    s.onmessage = (ev) => {
      let m; try { m = JSON.parse(ev.data); } catch { return; }
      if (m.type === 'view' && m.view?.kind === 'tv') { view = m.view; note = null; skew = m.view.now ? m.view.now - Date.now() : skew; draw(); }
      else if (m.type === 'closed') { closed = true; note = { title: 'The game has ended.', line: 'Thanks for playing.' }; draw(); }
      else if (m.type === 'fatal') { closed = true; note = { title: 'This screen cannot open.', line: String(m.error || '') }; draw(); }
    };
    s.onclose = () => { if (closed || s !== ws) return; timer = setTimeout(open, Math.min(8000, 400 * 2 ** tries++)); };
  };
  const onResize = () => draw();
  addEventListener('resize', onResize);
  tick = setInterval(() => {
    const t = root.querySelector('[data-tv-timer]'); if (!t || !view?.stage?.minutes) return;
    const left = talkLeftMs(view.stage, now());
    t.textContent = mmss(left); const lab = root.querySelector('[data-tv-timer-label]'); if (lab) lab.textContent = left ? 'left to talk' : 'time is up';
  }, 500);
  draw(true);
  fetch(`/api/room/${code}`).then((r) => (r.ok ? r.json() : null)).then((j) => {
    if (closed) return;
    if (j?.exists !== true) { closed = true; note = { title: 'No room with that code.', line: `Check ${code} with the Host.` }; draw(); } else open();
  }).catch(() => { if (!closed) open(); });
  return { send() {}, close() { closed = true; clearTimeout(timer); clearInterval(tick); removeEventListener('resize', onResize); ws?.close(); leaveTv(); } };
}
