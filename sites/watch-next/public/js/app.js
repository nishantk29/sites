// Watch Next: the page. Ranking is in recommend.js; this file reads the page, keeps your likes and draws the lists.
// Every title comes from data, so text goes in with textContent, never innerHTML.
import { recommend, searchTitles, shareText, MOODS, MAX_LIKES } from './recommend.js';
import { TITLES } from './titles.js';

const $ = (id) => document.getElementById(id);
const MOOD_LABELS = [['any', 'Any'], ...MOODS.map((m) => [m, m[0].toUpperCase() + m.slice(1)])];
const TYPE_LABELS = [['both', 'Movies and shows'], ['movie', 'Movies'], ['show', 'Shows']];
const STARTERS = ['Heat', 'Paddington 2', 'Severance'];

const state = { live: false, likes: [], hidden: [], mood: 'any', type: 'both', pool: [], poolKey: '', matches: [], poolError: '' };
let memory = null;

function el(tag, text, cls) { const n = document.createElement(tag); if (text !== undefined) n.textContent = text; if (cls) n.className = cls; return n; }
function say(msg) { $('live').textContent = ''; setTimeout(() => { $('live').textContent = msg; }, 30); }

// ---- saved on this device only ----
const key = () => `watchnext:v1:${state.live ? 'live' : 'sample'}`;
function load() {
  let raw = null;
  try { raw = localStorage.getItem(key()); } catch { raw = memory; }
  let s = {};
  try { s = JSON.parse(raw || '{}'); } catch { s = {}; }
  state.likes = Array.isArray(s.likes) ? s.likes.slice(0, MAX_LIKES) : [];
  state.hidden = Array.isArray(s.hidden) ? s.hidden : [];
  state.mood = MOOD_LABELS.some(([v]) => v === s.mood) ? s.mood : 'any';
  state.type = TYPE_LABELS.some(([v]) => v === s.type) ? s.type : 'both';
}
function save() {
  const raw = JSON.stringify({ likes: state.likes, hidden: state.hidden, mood: state.mood, type: state.type });
  try { localStorage.setItem(key(), raw); } catch { memory = raw; }
}

// ---- choices (native radios, so arrow keys and screen readers work) ----
function buildChoices(rowId, name, options, current, onPick) {
  const row = $(rowId);
  row.replaceChildren();
  for (const [value, label] of options) {
    const wrap = el('label', undefined, 'choice');
    const input = el('input');
    input.type = 'radio'; input.name = name; input.value = value; input.checked = value === current;
    input.addEventListener('change', () => onPick(value));
    wrap.append(input, el('span', label));
    row.append(wrap);
  }
}

const meta = (t) => [t.year || null, t.type === 'show' ? 'Show' : 'Movie', t.genres.join(', ')].filter(Boolean).join(' · ');
const candidates = () => (state.live ? state.pool : TITLES);

// ---- search ----
let searchTimer = 0, searchSeq = 0;
async function runSearch() {
  const q = $('q').value.trim();
  const seq = ++searchSeq;
  const status = $('search-status');
  if (!q) { state.matches = []; status.textContent = ''; return drawMatches(); }
  const exclude = state.likes.map((l) => l.id);
  if (!state.live) {
    state.matches = searchTitles(TITLES, q, { exclude });
    status.textContent = state.matches.length ? `${state.matches.length} found. Tap one to add it.` : `No title called "${q}" in the sample list. Try another spelling or a shorter word.`;
    return drawMatches();
  }
  if (q.length < 2) { status.textContent = 'Keep typing.'; return; }
  status.textContent = 'Searching.';
  try {
    const res = await fetch(`/api/search?q=${encodeURIComponent(q)}&type=both`);
    if (!res.ok) throw new Error('bad');
    const data = await res.json();
    if (seq !== searchSeq) return;
    state.matches = data.results.filter((t) => !exclude.includes(t.id));
    status.textContent = state.matches.length ? `${state.matches.length} found. Tap one to add it.` : `No title called "${q}". Try another spelling.`;
  } catch {
    if (seq !== searchSeq) return;
    state.matches = [];
    status.textContent = 'Search is not available right now. Try again in a moment.';
  }
  drawMatches();
}

function drawMatches() {
  const ul = $('matches');
  ul.replaceChildren();
  const full = state.likes.length >= MAX_LIKES;
  for (const t of state.matches) {
    const li = el('li');
    const b = el('button', undefined, 'match');
    b.type = 'button';
    b.disabled = full;
    b.setAttribute('aria-label', `Add ${t.title}, ${meta(t)}`);
    b.append(el('span', t.title, 'match__title'), el('span', meta(t), 'match__meta'), el('span', 'Add', 'match__add'));
    b.addEventListener('click', () => addLike(t, true));
    li.append(b);
    ul.append(li);
  }
  if (full && state.matches.length) $('search-status').textContent = `You have ${MAX_LIKES} likes, the most you can add. Remove one to add another.`;
}

// ---- likes ----
function addLike(t, fromSearch) {
  if (state.likes.length >= MAX_LIKES || state.likes.some((l) => l.id === t.id)) return;
  state.likes.push(t);
  state.hidden = state.hidden.filter((h) => h.id !== t.id);
  save();
  if (fromSearch) { $('q').value = ''; state.matches = []; $('search-status').textContent = ''; }
  say(`Added ${t.title} to your likes.`);
  render();
  if (fromSearch) $('q').focus();
}
function removeLike(t) {
  const i = state.likes.findIndex((l) => l.id === t.id);
  state.likes.splice(i, 1);
  save();
  say(`Removed ${t.title} from your likes.`);
  render();
  const next = $('likes').querySelectorAll('button')[Math.min(i, state.likes.length - 1)];
  (next || $('q')).focus();
}
function drawLikes() {
  const ul = $('likes');
  ul.replaceChildren();
  $('likes-empty').hidden = state.likes.length > 0;
  for (const t of state.likes) {
    const li = el('li', undefined, 'like');
    const text = el('span', undefined, 'like__text');
    text.append(el('span', t.title, 'like__title'), el('span', meta(t), 'like__meta'));
    const b = el('button', 'Remove', 'nk-btn nk-btn--secondary like__remove');
    b.type = 'button';
    b.setAttribute('aria-label', `Remove ${t.title} from your likes`);
    b.addEventListener('click', () => removeLike(t));
    li.append(text, b);
    ul.append(li);
  }
  $('starters').hidden = state.live || state.likes.length > 0;
}
function drawStarters() {
  const ul = $('starters-list');
  ul.replaceChildren();
  for (const name of STARTERS) {
    const t = TITLES.find((x) => x.title === name);
    if (!t) continue;
    const li = el('li');
    const b = el('button', name, 'nk-btn nk-btn--secondary');
    b.type = 'button';
    b.addEventListener('click', () => addLike(t, false));
    li.append(b);
    ul.append(li);
  }
}

// ---- picks ----
function icon(kind) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('width', '20'); svg.setAttribute('height', '20');
  svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
  svg.setAttribute('fill', 'none'); svg.setAttribute('stroke', 'currentColor'); svg.setAttribute('stroke-width', '2.5');
  svg.setAttribute('stroke-linecap', 'round'); svg.setAttribute('stroke-linejoin', 'round');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  // a thumb and a hand; the down version is the same shape turned over
  path.setAttribute('d', 'M7 11v9H4v-9zM7 11l4-7c1.7 0 2.5 1.2 2.2 2.6L12.7 9H19a2 2 0 0 1 2 2.3l-1.2 7A2 2 0 0 1 17.8 20H7');
  if (kind === 'down') svg.setAttribute('transform', 'scale(1,-1)');
  svg.append(path);
  return svg;
}
function picksNow() {
  return recommend({ likes: state.likes, candidates: candidates(), hidden: state.hidden, mood: state.mood, type: state.type, limit: 12 });
}
let lastPicks = [];
function drawPicks(focusIndex) {
  const ol = $('picks');
  ol.replaceChildren();
  const hasLikes = state.likes.length > 0;
  const picks = hasLikes ? picksNow() : [];
  lastPicks = picks;
  $('picks-empty').hidden = hasLikes && !state.poolError;
  $('picks-empty').textContent = hasLikes ? 'No picks match yet. Try the mood "Any" or add another title you like.' : 'Add at least one title you like and your picks show up here.';
  $('picks-empty').hidden = !(!hasLikes || (!picks.length && !state.poolError));
  $('picks-error').hidden = !state.poolError;
  $('picks-error').textContent = state.poolError;
  picks.forEach((p, i) => {
    const t = p.item;
    const li = el('li', undefined, 'pick');
    const head = el('div', undefined, 'pick__head');
    head.append(el('h3', t.title, 'pick__title'), el('p', meta(t), 'pick__meta'));
    li.append(head);
    if (t.blurb) li.append(el('p', t.blurb, 'pick__blurb'));
    const why = el('ul', undefined, 'pick__why');
    for (const r of p.reasons) why.append(el('li', r));
    li.append(why);
    const actions = el('div', undefined, 'pick__actions');
    const like = el('button', undefined, 'nk-btn nk-btn--secondary pick__like');
    like.type = 'button';
    like.append(icon('up'), el('span', 'Like'));
    like.setAttribute('aria-label', `Like ${t.title}`);
    like.disabled = state.likes.length >= MAX_LIKES;
    like.addEventListener('click', () => { addLike(t, false); });
    const hide = el('button', undefined, 'nk-btn nk-btn--secondary pick__hide');
    hide.type = 'button';
    hide.append(icon('down'), el('span', 'Hide'));
    hide.setAttribute('aria-label', `Hide ${t.title}`);
    hide.addEventListener('click', () => hidePick(t, i));
    actions.append(like, hide);
    li.append(actions);
    ol.append(li);
  });
  $('pick-actions').hidden = !picks.length && !state.hidden.length;
  $('share-btn').hidden = !picks.length;
  $('unhide-btn').hidden = !state.hidden.length;
  $('unhide-btn').textContent = `Show hidden picks (${state.hidden.length})`;
  if (focusIndex !== undefined) {
    const btns = ol.querySelectorAll('.pick__hide');
    (btns[Math.min(focusIndex, btns.length - 1)] || $('picks-title')).focus();
  }
  if (!$('share-box').hidden) fillShare();
}
function hidePick(t, index) {
  state.hidden.push(t);
  save();
  say(`Hid ${t.title}. Your picks are updated.`);
  drawPicks(index);
}

// ---- share ----
function fillShare() {
  $('share-text').value = shareText({ likes: state.likes, picks: lastPicks, mood: state.mood, type: state.type, url: location.origin + '/' });
}
function toggleShare() {
  const box = $('share-box');
  const open = box.hidden;
  box.hidden = !open;
  $('share-btn').setAttribute('aria-expanded', String(open));
  if (open) { fillShare(); $('share-text').focus(); $('share-text').select(); }
}
async function copyShare() {
  fillShare();
  try { await navigator.clipboard.writeText($('share-text').value); say('Copied your list.'); $('copy-btn').textContent = 'Copied'; setTimeout(() => { $('copy-btn').textContent = 'Copy text'; }, 1800); }
  catch { $('share-text').focus(); $('share-text').select(); say('Could not copy for you. The text is selected, so copy it from your keyboard.'); }
}

// ---- pool for live mode ----
async function refreshPool() {
  if (!state.live) return;
  const ids = state.likes.slice(0, 5).map((l) => l.id);
  const k = ids.join(',');
  if (!ids.length) { state.pool = []; state.poolKey = ''; return; }
  if (k === state.poolKey) return;
  try {
    const res = await fetch(`/api/pool?likes=${encodeURIComponent(k)}`);
    if (!res.ok) throw new Error('bad');
    state.pool = (await res.json()).results;
    state.poolKey = k;
    state.poolError = '';
  } catch { state.poolError = 'Live picks are not available right now. Try again in a moment.'; }
}

let renderSeq = 0;
async function render() {
  const seq = ++renderSeq;
  drawLikes(); drawMatches();
  await refreshPool();
  if (seq !== renderSeq) return;
  drawPicks();
}

function setMode(live) {
  state.live = live;
  $('mode-note').textContent = live ? 'Live data from TMDB.' : 'Sample data: a list of about 400 titles written by hand. Live search turns on when the site has a TMDB key.';
  $('mode-note').dataset.mode = live ? 'live' : 'sample';
  $('tmdb-note').hidden = !live;
  document.documentElement.dataset.mode = live ? 'live' : 'sample';
}
function start() {
  load();
  buildChoices('mood-row', 'mood', MOOD_LABELS, state.mood, (v) => { state.mood = v; save(); drawPicks(); });
  buildChoices('type-row', 'type', TYPE_LABELS, state.type, (v) => { state.type = v; save(); drawPicks(); });
  drawStarters();
  render();
}

$('q').addEventListener('input', () => { clearTimeout(searchTimer); searchTimer = setTimeout(runSearch, state.live ? 250 : 60); });
$('q').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(searchTimer); runSearch().then(() => { if (state.matches[0]) addLike(state.matches[0], true); }); } });
$('share-btn').addEventListener('click', toggleShare);
$('copy-btn').addEventListener('click', copyShare);
$('unhide-btn').addEventListener('click', () => { state.hidden = []; save(); say('Hidden picks are back.'); drawPicks(); });
if (navigator.share) {
  $('send-btn').hidden = false;
  $('send-btn').addEventListener('click', () => { fillShare(); navigator.share({ text: $('share-text').value }).catch(() => {}); });
}

setMode(false);
start();
fetch('/api/status').then((r) => (r.ok ? r.json() : { live: false })).then((s) => {
  if (s.live) { setMode(true); state.pool = []; state.poolKey = ''; start(); }
}).catch(() => {});
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('/sw.js').catch(() => {});
