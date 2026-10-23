import * as E from './engine.js';
import { FAQ } from './faq.js';
import { ICONS, titleArt } from './art.js';

const KEY = 'blackaces.v1';
const $ = (id) => document.getElementById(id);
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const defaultNames = (n) => Array.from({ length: n }, (_, i) => `Seat ${i + 1}`);
const ROLE_COLOR = { wolf: '#D6283A', seer: '#2A46B0', healer: '#19A974', hunter: '#F2A93B', villager: '#13235B' };
const TILE = { wolf: '#E8ECF7', hunter: '#E8ECF7', sun: '#13235B', vote: '#13235B' };
const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const BACK = svg('<path d="M15 5l-7 7 7 7"/>'), MENU = svg('<path d="M4 7h16M4 12h16M4 17h16"/>');
const CHEV = '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2C12 2 3 9 3 14a4.5 4.5 0 0 0 8 2.5c-.2 2-.8 3.5-2 5h6c-1.2-1.5-1.8-3-2-5a4.5 4.5 0 0 0 8-2.5C21 9 12 2 12 2z"/></svg>';

// ---------- state ----------
let S = { screen: 'home', names: defaultNames(6), anim: true, timer: E.DEFAULT_TIMER, game: null };
try { const r = JSON.parse(localStorage.getItem(KEY)); if (r && r.names) S = { ...S, ...r }; } catch {}
if (S.screen === 'game' && !S.game) S.screen = 'home';
const U = { sheet: null, faq: '', t: { left: null, running: false, end: 0, key: '' } };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };

const low = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const applyFlat = () => document.documentElement.classList.toggle('flat', reduce || low || !S.anim);

function act(a) {
  const g = E.apply(S.game, a);
  if (g !== S.game) { S.game = g; save(); render(); }
}

// ---------- pieces ----------
const lineHtml = (l) => l.type === 'say' ? `<p class="line say"><span class="k">Say:</span> <b>${esc(l.text)}</b></p>`
  : l.type === 'gesture' ? `<p class="line gesture"><span class="k">Gesture:</span> <b>${esc(l.text)}</b></p>` : `<p class="line note">${esc(l.text)}</p>`;
const chip = (c, sm) => `<div class="pc ${c.red ? 'red' : ''} ${sm ? 'sm' : ''}" aria-label="${c.rank} of ${{ '♠': 'Spades', '♥': 'Hearts', '♦': 'Diamonds', '♣': 'Clubs' }[c.suit]}"><i>${c.rank}<br>${c.suit}</i>${c.suit}</div>`;
const badge = (role) => `<span class="badge" style="--b:${TILE[role] || '#07080D'}" aria-hidden="true">${ICONS[role]}</span>`;

function home() {
  const resume = S.game && S.game.step.k !== 'over';
  const span = `${E.MIN_PLAYERS}–${E.MAX_PLAYERS} players`, pitch = 'You host. Everyone else plays with real cards.';
  const lead = resume
    ? `<button class="card lead pop c-red" data-act="resume"><h2>Resume game</h2><p>Night ${S.game.night} · ${S.game.players.length} players</p></button>`
    : `<button class="card lead pop c-red" data-act="play"><h2>Play</h2><p>${pitch}</p><span class="meta">${span}</span></button>`;
  const side = (act, t, d, alt) => `<button class="side${alt ? ' alt' : ''}" data-act="${act}"><span><b>${t}</b><small>${d}</small></span>${CHEV}</button>`;
  return `<main class="wrap nobar"><header class="mast"><div><h1>Black Aces</h1><p class="tag">Werewolf, dealt from a normal deck. Black aces are the wolves.</p></div>
    <div class="hero">${titleArt}</div></header>
    <div class="stack">${lead}
    ${resume ? side('play', 'New game', `${pitch} ${span}.`) : ''}
    ${side('faq', 'Rules &amp; FAQ', 'Which card is which role, and what to do when it gets weird.', true)}
    </div>
    <h2 class="sec">How to play</h2>
    <ol class="how">
      <li><h3>Deal</h3><p>Pull the cards the app lists, shuffle, deal one face down to each player. You (the storyteller) don't play.</p></li>
      <li><h3>Night</h3><p>Everyone closes their eyes. Wolves, Healer and Seer wake in turn and point silently. You tap their choices.</p></li>
      <li><h3>Day</h3><p>Dawn reveals who died. Talk, accuse, vote. A majority eliminates one player.</p></li>
      <li><h3>Win</h3><p>Village: all wolves dead. Wolves: they equal or outnumber everyone else.</p></li>
    </ol></main>`;
}

function setup() {
  const n = S.names.length, ok = n >= E.MIN_PLAYERS && n <= E.MAX_PLAYERS;
  return `<main class="wrap"><div class="top"><button class="iconbtn" data-act="home" aria-label="Back">${BACK}</button><span class="chip">${n} players · ${ok ? E.wolfCount(n) : '?'} wolf${ok && E.wolfCount(n) > 1 ? 'ves' : ''}</span></div>
  <h1 style="font-size:clamp(36px,11vw,52px)">Who's playing?</h1><p class="steps-note" style="color:var(--dim)">Names in seat order. You, the storyteller, are not on the list. ${E.MIN_PLAYERS}–${E.MAX_PLAYERS} players.</p>
  <div class="names">${S.names.map((x, i) => `<div class="nrow"><span>${i + 1}</span><input class="txt" data-name="${i}" value="${esc(x)}" maxlength="20" aria-label="Seat ${i + 1} name" placeholder="Seat ${i + 1}" autocomplete="off"><button class="rm" data-act="rm" data-i="${i}" aria-label="Remove seat ${i + 1}" ${n <= E.MIN_PLAYERS ? 'disabled style="opacity:.3"' : ''}>×</button></div>`).join('')}</div>
  <button class="pill ghost" data-act="add" ${n >= E.MAX_PLAYERS ? 'disabled' : ''}>Add player</button></main>
  <div class="bar"><div><button class="pill" data-act="deal" ${ok ? '' : 'disabled'}>Deal the cards</button></div></div>`;
}

function deal() {
  const n = S.names.length, cards = E.setupCards(n);
  const legend = [['wolf', 'Black Ace / King', `Wolf. ${E.ROLE_INFO.wolf.blurb}`], ['seer', 'Q♥', E.ROLE_INFO.seer.blurb], ['healer', 'K♥', E.ROLE_INFO.healer.blurb]];
  if (E.hasHunter(n)) legend.push(['hunter', 'J♦', E.ROLE_INFO.hunter.blurb]);
  legend.push(['villager', '2–10', E.ROLE_INFO.villager.blurb]);
  return `<main class="wrap"><div class="top"><button class="iconbtn" data-act="setup" aria-label="Back">${BACK}</button><span class="chip">${n} players</span></div>
  <h1 style="font-size:clamp(36px,11vw,52px)">Pull these ${n} cards</h1>
  <div class="cards">${cards.map((c) => chip(c)).join('')}</div>
  <p class="steps-note"><b>Shuffle these face down and deal one to each player.</b> Look at your card, keep it secret, put it face down in front of you.</p>
  <h2 class="label">What each card means</h2>
  <div class="legend">${legend.map(([r, c, t]) => `<div class="it"><span class="badge" style="--b:${TILE[r] || '#13235B'}" aria-hidden="true">${ICONS[r]}</span><div><h3>${E.ROLE_INFO[r].name} · ${c}</h3><p>${esc(t)}</p></div></div>`).join('')}</div></main>
  <div class="bar"><div><button class="pill red" data-act="start">Start night 1</button></div></div>`;
}

function picker(v, g) {
  if (!v.input) return '';
  const ch = g.step.choice || [];
  return `<h2 class="label">${esc(v.input.label)}</h2><div class="pick">${v.input.options.map((o) => `<button class="pbtn ${ch.includes(o.id) ? 'sel' : ''}" data-act="pick" data-id="${o.id}" ${o.disabled ? 'disabled' : ''} aria-pressed="${ch.includes(o.id)}">${esc(o.name)}${o.reason || o.note ? `<small>${esc(o.reason || o.note)}</small>` : ''}</button>`).join('')}</div>${v.input.mode === 'multi' ? `<p class="sel-note">${ch.length} of ${v.input.count} selected</p>` : ''}`;
}

function fmt(t) { t = Math.max(0, Math.ceil(t)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; }

function game() {
  const g = S.game, v = E.describeStep(g);
  if (g.step.k === 'over') return `<main class="wrap nobar"><div class="top"><span class="chip">Game over</span></div></main>`;
  const tone = v.tone, icon = v.role || (tone === 'day' ? (v.id === 'day-vote' ? 'vote' : 'sun') : tone === 'dawn' ? 'dawn' : 'moon');
  const key = `${g.night}:${v.id}`;
  const fresh = U.card !== key; U.card = key;
  const afterKey = `${key}:${(g.step.choice || []).join()}`, freshAfter = U.afterKey !== afterKey; U.afterKey = afterKey;
  let body = `<div class="lines">${v.lines.map(lineHtml).join('')}</div>`;
  let bar = '';
  if (v.id === 'day-discuss') {
    if (U.t.key !== key) U.t = { left: g.settings.timer, running: false, end: 0, key };
    body += `<div class="timer" id="tleft" aria-live="off">${fmt(U.t.left)}</div><div class="trow"><button class="pill ghost" data-act="tt">${U.t.running ? 'Pause' : 'Start timer'}</button><button class="pill ghost" data-act="tm">−30s</button><button class="pill ghost" data-act="tp">+30s</button></div>`;
  }
  if (v.id === 'day-vote') {
    const vt = U.votes || 0;
    body = `<div class="lines">${v.lines.map(lineHtml).join('')}</div><div class="row" style="margin-top:24px"><div><div class="num">${v.majority}</div><b>of ${v.living} living needed (majority)</b></div></div>
    <div class="stepper"><button data-act="vm" aria-label="One fewer vote">−</button><div><b style="font-size:40px;font-weight:900">${vt || '–'}</b><br><span style="font-size:14px;font-weight:700">votes to eliminate (optional)</span></div><button data-act="vp" aria-label="One more vote">+</button></div>
    <p class="hint">${vt && vt < v.majority ? (vt * 2 === v.living ? 'Tie: not a majority. Spare them.' : `Short of a majority. Spare them.`) : 'Simple majority of living players eliminates.'}</p>`;
    const short = vt > 0 && vt < v.majority;
    bar = `<div class="two"><button class="pill red" data-act="elim" ${short ? 'disabled' : ''}>Eliminate</button><button class="pill ghost" data-act="spare">Spare</button></div><button class="link" data-act="endday">End day, no elimination</button>`;
  } else {
    body += picker(v, g);
    if (v.after.length && v.ready) body += `<div class="lines after${freshAfter ? '' : ' still'}" style="margin-top:14px">${v.after.map(lineHtml).join('')}</div>`;
    bar = `<button class="pill" data-act="next" ${v.ready ? '' : 'disabled'}>${esc(v.nextLabel)}</button>`;
    if (g.step.k === 'day' && g.step.sub === 'nominate') bar += `<button class="link" data-act="endday">End day, no elimination</button>`;
  }
  const alive = g.players.filter((p) => p.alive).length;
  return `<main class="wrap"><div class="top"><button class="iconbtn" data-act="menu" aria-label="Menu">${MENU}</button><span class="chip grow">${esc(v.kicker)}</span><span class="chip" style="margin:0">${alive} alive</span></div>
  <div class="stack"><section class="card${fresh ? ' pop' : ''} c-${tone}" key="${key}">
    <div class="row">${badge(icon)}<h2>${esc(v.title)}</h2></div>${body}</section></div></main>
  <div class="bar"><div>${bar}</div></div>`;
}

function render() {
  applyFlat();
  const open = U.sheet || (S.game?.step.k === 'over' && S.screen === 'game');
  document.body.classList.toggle('lock', !!open);
  $('app').innerHTML = S.screen === 'home' ? home() : S.screen === 'setup' ? setup() : S.screen === 'deal' ? deal() : game();
  renderSheet();
  renderWin();
}

// ---------- sheets ----------
function highlight(text, q) {
  if (!q) return esc(text);
  const lo = text.toLowerCase(), ql = q.toLowerCase();
  let out = '', i = 0, j;
  while ((j = lo.indexOf(ql, i)) >= 0) { out += esc(text.slice(i, j)) + '<mark>' + esc(text.slice(j, j + q.length)) + '</mark>'; i = j + q.length; }
  return out + esc(text.slice(i));
}
function faqList() {
  const q = U.faq.trim();
  const hits = FAQ.filter((f) => !q || (f.q + ' ' + f.a).toLowerCase().includes(q.toLowerCase()));
  return hits.length ? hits.map((f) => `<article class="faq"><h3>${highlight(f.q, q)}</h3><p>${highlight(f.a, q)}</p></article>`).join('') : '<p class="empty">No matches</p>';
}
function sheetHtml() {
  const g = S.game;
  const head = (t) => `<button class="grab" data-act="close" aria-label="Close"><span></span></button><h2>${t}</h2>`;
  switch (U.sheet) {
    case 'menu': return head('Menu') + `<div class="body">
      <button class="mi" data-act="log">Timeline${CHEV}</button>
      <button class="mi" data-act="faq">Rules &amp; FAQ${CHEV}</button>
      <button class="mi" data-act="anim">Animations<span class="tog">${S.anim ? 'On' : 'Off'}</span></button>
      <button class="mi" data-act="undo" ${g?.prev ? '' : 'disabled style="opacity:.4"'}>Undo last step</button>
      <button class="mi" data-act="home">Home</button>
      <button class="mi danger" data-act="newask">New game</button></div>`;
    case 'faq': return head('Rules &amp; FAQ') + `<div class="search"><input id="faqq" type="search" placeholder="Search the rules" value="${esc(U.faq)}" aria-label="Search FAQ" autocomplete="off"><button data-act="faqclear" aria-label="Clear search" ${U.faq ? '' : 'hidden'}>×</button></div><div class="body" id="faqlist">${faqList()}</div>`;
    case 'log': return head('Timeline') + `<div class="body tl">${g.log.map((l) => `<div class="${l.t}">${esc(l.text)}</div>`).join('')}</div>`;
    case 'new': return head('New game?') + `<div class="body confirm"><p>This ends the current game. The player list is kept.</p><button class="pill red" data-act="newgo">New game</button><button class="pill ghost" data-act="close">Cancel</button></div>`;
    default: return '';
  }
}
function renderSheet() {
  const el = $('overlay');
  if (!U.sheet) { el.innerHTML = ''; return; }
  el.innerHTML = `<div class="scrim" data-act="close"></div><div class="sheet" role="dialog" aria-modal="true">${sheetHtml()}</div>`;
  if (U.sheet === 'faq' && U.focusFaq) { $('faqq')?.focus(); U.focusFaq = false; }
}

function renderWin() {
  const el = $('win'), g = S.game;
  if (!(g && g.step.k === 'over' && S.screen === 'game')) { el.innerHTML = ''; return; }
  const v = g.winner === 'village';
  const last = g.dawn?.died != null && g.log[g.log.length - 2]?.t === 'death' ? '' : '';
  const rows = E.reveal(g).map((r) => `<div class="rv ${r.alive ? '' : 'dead'}"><div><b>${esc(r.name)}</b><small>${r.roleName} · ${esc(r.card)}${r.alive ? '' : ' · ' + esc(r.cause)}</small></div><span class="ri" style="--rc:${ROLE_COLOR[r.role]};${r.role === 'villager' ? 'outline:2px solid #E8ECF7' : ''}">${ICONS[r.role]}</span></div>`).join('');
  const conf = S.anim && !document.documentElement.classList.contains('flat')
    ? `<div class="confetti" aria-hidden="true">${Array.from({ length: 36 }, (_, i) => `<i style="left:${(i * 29) % 100}%;background:${v ? ['#13235B', '#D6283A', '#0C0C10', '#2A46B0'][i % 4] : ['#0C0C10', '#E8ECF7', '#F2A93B', '#7A0A14'][i % 4]};--dx:${(i % 7 - 3) * 22}px;animation-duration:${2.4 + (i % 5) * .5}s;animation-delay:${(i % 9) * .25}s"></i>`).join('')}</div>` : '';
  el.innerHTML = `<div class="winpop ${v ? 'village' : 'wolves'}" role="dialog" aria-modal="true" aria-labelledby="wh">${conf}<div class="in">
    <h2 id="wh">${v ? 'The village wins' : 'The wolves win'}</h2><p class="why">${esc(g.winReason)}${last}</p>
    <div class="rev">${rows}</div>
    <div class="winbtns"><button class="pill" data-act="again">Play again (same players)</button><button class="pill ghost" data-act="undo">Undo last step</button><button class="pill ghost" data-act="home">Home</button></div></div></div>`;
}

// ---------- events ----------
function startTimerLoop() {
  setInterval(() => {
    if (!U.t.running) return;
    if (!(S.screen === 'game' && S.game && E.describeStep(S.game).id === 'day-discuss')) { U.t.running = false; return; }
    U.t.left = Math.max(0, (U.t.end - Date.now()) / 1000);
    const el = $('tleft'); if (el) el.textContent = U.t.left > 0 ? fmt(U.t.left) : "Time's up";
    if (U.t.left <= 0) { U.t.running = false; try { navigator.vibrate?.([300, 120, 300]); } catch {} if (!U.sheet) render(); }
  }, 250);
}
const close = () => { U.sheet = null; render(); };
const handlers = {
  play() { S.names = S.names.length >= 5 ? S.names : defaultNames(6); S.screen = 'setup'; save(); render(); },
  resume() { S.screen = 'game'; save(); render(); },
  home() { U.sheet = null; S.screen = 'home'; save(); render(); },
  setup() { S.screen = 'setup'; save(); render(); },
  add() { if (S.names.length < E.MAX_PLAYERS) { S.names.push(E.nextSeatName(S.names)); save(); render(); } },
  rm(el) { if (S.names.length > E.MIN_PLAYERS) { S.names.splice(+el.dataset.i, 1); save(); render(); } },
  deal() { if (S.names.length >= E.MIN_PLAYERS) { S.screen = 'deal'; save(); render(); } },
  start() { S.game = E.createGame({ names: S.names, timer: S.timer }); S.screen = 'game'; U.t.key = ''; U.votes = 0; save(); render(); },
  again() { S.game = null; U.sheet = null; S.screen = 'deal'; save(); render(); },
  menu() { U.sheet = 'menu'; render(); },
  close,
  faq() { U.sheet = 'faq'; U.faq = ''; U.focusFaq = false; render(); },
  faqclear() { U.faq = ''; U.focusFaq = true; renderSheet(); },
  log() { U.sheet = 'log'; render(); },
  anim() { S.anim = !S.anim; save(); render(); },
  undo() { U.sheet = null; U.votes = 0; act({ type: 'undo' }); render(); },
  newask() { U.sheet = 'new'; render(); },
  newgo() { S.game = null; U.sheet = null; S.screen = 'deal'; save(); render(); },
  pick(el) {
    const g = S.game, v = E.describeStep(g), id = +el.dataset.id;
    const cur = g.step.choice || [];
    const ids = v.input.mode === 'multi' ? (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id].slice(-v.input.count)) : [id];
    act({ type: 'choose', ids });
  },
  next() { U.votes = 0; act({ type: 'next' }); },
  endday() { U.votes = 0; act({ type: 'endDay' }); },
  elim() { const v = U.votes || 0; U.votes = 0; act({ type: 'vote', result: 'eliminate', votes: v }); },
  spare() { const v = U.votes || 0; U.votes = 0; act({ type: 'vote', result: 'spare', votes: v }); },
  vp() { const max = E.describeStep(S.game).living; U.votes = Math.min(max, (U.votes || 0) + 1); render(); },
  vm() { U.votes = Math.max(0, (U.votes || 0) - 1); render(); },
  tt() { const t = U.t; if (t.running) { t.left = Math.max(0, (t.end - Date.now()) / 1000); t.running = false; } else { if (t.left <= 0) t.left = S.game.settings.timer; t.end = Date.now() + t.left * 1000; t.running = true; } render(); },
  tm() { adj(-30); }, tp() { adj(30); },
};
function adj(d) {
  const t = U.t, secs = Math.max(0, Math.min(3600, Math.round((t.running ? (t.end - Date.now()) / 1000 : t.left) + d)));
  t.left = secs; if (t.running) t.end = Date.now() + secs * 1000;
  S.timer = secs; act({ type: 'setTimer', secs }); render();
}
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  if (el.classList.contains('scrim') && e.target !== el) return;
  handlers[el.dataset.act]?.(el);
});
document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.dataset?.name != null) { S.names[+t.dataset.name] = t.value; save(); }
  else if (t.id === 'faqq') { U.faq = t.value; $('faqlist').innerHTML = faqList(); t.parentNode.querySelector('button').hidden = !t.value; }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && U.sheet) close(); });

render();
startTimerLoop();
