// Watch Next: the page. The ranking is Trakt's; picks.js merges and filters what Trakt returns; this file reads the page, keeps your likes and draws the lists.
// Every title comes from data, so text goes in with textContent, never innerHTML.
import { buildPicks, shareText, MOODS, MAX_LIKES } from './picks.js';
import { DEMO, demoRelated, searchDemo } from './demo.js';

const $ = (id) => document.getElementById(id);
const MOOD_LABELS = [['any', 'Any'], ...MOODS.map((m) => [m, m[0].toUpperCase() + m.slice(1)])];
const TYPE_LABELS = [['both', 'Movies and shows'], ['movie', 'Movies'], ['show', 'Shows']];
const STARTERS = ['Heat', 'Paddington 2', 'Severance'];
// mode: 'demo' (no Trakt keys), 'public' (Trakt on, not signed in), 'user' (signed in)

const state = { mode: 'demo', user: '', likes: [], hidden: [], mood: 'any', type: 'both', sources: [], sourceKey: '', me: null, trending: [], matches: [], poolError: '' };
const live = () => state.mode !== 'demo';
let memory = null;

function el(tag, text, cls) { const n = document.createElement(tag); if (text !== undefined) n.textContent = text; if (cls) n.className = cls; return n; }
function say(msg) { $('live').textContent = ''; setTimeout(() => { $('live').textContent = msg; }, 30); }

// ---- saved on this device only ----
const key = () => `watchnext:v2:${live() ? 'trakt' : 'demo'}`;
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

// ---- search ----
let searchTimer = 0, searchSeq = 0;
async function runSearch() {
  const q = $('q').value.trim();
  const seq = ++searchSeq;
  const status = $('search-status');
  if (!q) { state.matches = []; status.textContent = ''; return drawMatches(); }
  const exclude = state.likes.map((l) => l.id);
  if (!live()) {
    state.matches = searchDemo(q, { exclude });
    status.textContent = state.matches.length ? `${state.matches.length} found. Tap one to add it.` : `No title called "${q}" in the demo list. Try another spelling or a shorter word.`;
    return drawMatches();
  }
  if (q.length < 2) { status.textContent = 'Keep typing.'; return; }
  status.textContent = 'Searching.';
  try {
    const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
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
  $('likes-empty').hidden = state.likes.length > 0 || !!state.me?.likes.length;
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
  $('starters').hidden = live() || state.likes.length > 0;
  $('trakt-likes-box').hidden = !(state.me && state.me.likes.length);
  const tl = $('trakt-likes'); tl.replaceChildren();
  for (const t of state.me?.likes || []) { const li = el('li', undefined, 'like'); const text = el('span', undefined, 'like__text'); text.append(el('span', t.title, 'like__title'), el('span', meta(t), 'like__meta')); li.append(text); tl.append(li); }
}
function drawStarters() {
  const ul = $('starters-list');
  ul.replaceChildren();
  for (const name of STARTERS) {
    const t = DEMO.find((x) => x.title === name);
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
  const sources = state.sources.length ? state.sources : (state.mode === 'public' && !state.likes.length ? [{ kind: 'trending', items: state.trending }] : []);
  return buildPicks({ sources, likes: state.likes, watched: state.me?.watched || [], hidden: state.hidden, mood: state.mood, type: state.type, limit: 12 });
}
let lastPicks = [];
function drawPicks(focusIndex) {
  const ol = $('picks');
  ol.replaceChildren();
  const hasLikes = state.likes.length > 0 || state.mode === 'user' || (state.mode === 'public' && state.trending.length > 0);
  const picks = hasLikes ? picksNow() : [];
  const intro = $('picks-intro');
  intro.hidden = !(state.mode === 'public' && !state.likes.length && picks.length);
  intro.textContent = 'Trending on Trakt right now. Add a title you like, or sign in, to get picks for you.';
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
  if (state.mode === 'user') fetch('/api/hide', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: t.id }) }).catch(() => {});
  say(`Hid ${t.title}. Your picks are updated.`);
  drawPicks(index);
}

// ---- share ----
function fillShare() {
  $('share-text').value = shareText({ likes: state.likes.length ? state.likes : (state.me?.likes || []), picks: lastPicks, mood: state.mood, type: state.type, url: location.origin + '/' });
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

// ---- the lists Trakt returned ----
async function api(path) {
  const res = await fetch(path);
  if (!res.ok) { const e = new Error('bad'); e.status = res.status; throw e; }
  return res.json();
}
async function refreshSources() {
  state.poolError = '';
  if (state.mode === 'demo') { state.sources = state.likes.map((l) => ({ kind: 'demo', like: l, items: demoRelated(l) })); return; }
  try {
    const sources = [];
    if (state.mode === 'user') {
      if (!state.me) state.me = await api('/api/me');
      sources.push({ kind: 'rec', items: state.me.recommended });
      for (const r of state.me.related) sources.push({ kind: 'related', like: r.like, items: r.items });
    } else if (!state.trending.length) state.trending = (await api('/api/trending')).results;
    const ids = state.likes.slice(0, 5).map((l) => l.id).join(',');
    if (ids) {
      const lists = (await api(`/api/related?ids=${ids}`)).lists;
      for (const l of lists) sources.push({ kind: 'related', like: state.likes.find((x) => x.id === l.from), items: l.items });
    }
    state.sources = sources;
  } catch (e) {
    state.sources = [];
    state.poolError = e.status === 401 ? 'Your Trakt sign-in ended. Sign in again.' : e.status === 429 ? 'Trakt asked us to slow down. Try again in a minute.' : 'Trakt did not answer. Try again in a moment.';
  }
}

let renderSeq = 0;
async function render() {
  const seq = ++renderSeq;
  drawLikes(); drawMatches();
  await refreshSources();
  if (seq !== renderSeq) return;
  drawLikes();
  drawPicks();
}

function drawAccount() {
  const note = $('mode-note'), box = $('account-actions');
  box.replaceChildren();
  const button = (label, onClick, href) => {
    const b = href ? el('a', label, 'nk-btn nk-btn--secondary') : el('button', label, 'nk-btn nk-btn--secondary');
    if (href) b.href = href; else { b.type = 'button'; b.addEventListener('click', onClick); }
    box.append(b);
  };
  if (state.mode === 'demo') {
    note.textContent = 'Demo mode: a list of 30 titles written by hand. Search, picks and Trakt sign-in turn on when the site has its Trakt keys.';
  } else if (state.mode === 'public') {
    note.textContent = 'Not signed in. Sign in with Trakt for picks made from your own history, or just add titles you like.';
    button('Sign in with Trakt', null, '/auth/login');
  } else {
    note.textContent = `Signed in to Trakt${state.user ? ` as ${state.user}` : ''}.`;
    button('Sign out', async () => { await fetch('/auth/logout', { method: 'POST' }).catch(() => {}); state.me = null; setMode('public'); start(); });
  }
  note.dataset.mode = state.mode;
  $('trakt-note').hidden = !live();
  document.documentElement.dataset.mode = state.mode;
}
function setMode(mode, user = '') {
  state.mode = mode; state.user = user; state.sources = []; state.me = null;
  drawAccount();
}
function start() {
  load();
  buildChoices('mood-row', 'mood', MOOD_LABELS, state.mood, (v) => { state.mood = v; save(); drawPicks(); });
  buildChoices('type-row', 'type', TYPE_LABELS, state.type, (v) => { state.type = v; save(); drawPicks(); });
  drawStarters();
  render();
}

$('q').addEventListener('input', () => { clearTimeout(searchTimer); searchTimer = setTimeout(runSearch, live() ? 250 : 60); });
$('q').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(searchTimer); runSearch().then(() => { if (state.matches[0]) addLike(state.matches[0], true); }); } });
$('share-btn').addEventListener('click', toggleShare);
$('copy-btn').addEventListener('click', copyShare);
$('unhide-btn').addEventListener('click', () => { state.hidden = []; save(); say('Hidden picks are back.'); drawPicks(); });
if (navigator.share) {
  $('send-btn').hidden = false;
  $('send-btn').addEventListener('click', () => { fillShare(); navigator.share({ text: $('share-text').value }).catch(() => {}); });
}

setMode('demo');
start();
const flag = new URLSearchParams(location.search).get('signin');
if (flag) { $('live').textContent = flag === 'failed' ? 'Trakt sign-in did not finish. Try again.' : ''; history.replaceState(null, '', '/'); }
fetch('/api/status').then((r) => (r.ok ? r.json() : { configured: false })).then((s) => {
  if (s.configured) { setMode(s.signedIn ? 'user' : 'public', s.user || ''); start(); }
}).catch(() => {});
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('/sw.js').catch(() => {});
