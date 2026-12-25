// Watch Next: the page. Logic lives in js/recommend.js; this file only reads the page and draws results.
import { recommend } from './js/recommend.js';

const $ = (id) => document.getElementById(id);
const state = { live: false, sample: [], likes: [], pool: null };

// Every title name and genre comes from data, so it is written with textContent, never innerHTML.
function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function titleLine(item) {
  const line = el('p', '', 'title-line');
  line.append(el('strong', item.title));
  const bits = [item.year, item.genres.join(', ')].filter(Boolean).join(' · ');
  if (bits) line.append(' ', el('span', `(${bits})`, 'muted'));
  return line;
}

function poster(item) {
  if (!item.poster) return null;
  const img = el('img', undefined, 'poster');
  img.src = item.poster;
  img.width = 92;
  img.height = 138;
  img.loading = 'lazy';
  img.alt = `${item.title} poster`;
  return img;
}

function likeButton(item) {
  const liked = state.likes.some((l) => l.id === item.id);
  const btn = el('button', liked ? 'Liked' : 'Like', 'nk-btn nk-btn--secondary');
  btn.type = 'button';
  btn.disabled = liked;
  btn.setAttribute('aria-label', liked ? `${item.title} is in your likes` : `Like ${item.title}`);
  btn.addEventListener('click', () => {
    if (!state.likes.some((l) => l.id === item.id)) state.likes.push(item);
    renderLikes();
    renderResults(lastResults);
  });
  return btn;
}

let lastResults = [];

function renderResults(items) {
  lastResults = items;
  const list = $('results');
  list.replaceChildren();
  if (!items.length) {
    list.append(el('li', 'No matches. Try another spelling.', 'empty'));
    return;
  }
  for (const item of items) {
    const li = el('li', '', 'row');
    const img = poster(item);
    if (img) li.append(img);
    const text = el('div', '', 'row-text');
    text.append(titleLine(item));
    li.append(text, likeButton(item));
    list.append(li);
  }
}

function renderLikes() {
  const list = $('likes');
  list.replaceChildren();
  if (!state.likes.length) {
    list.append(el('li', 'Nothing yet. Search and tap Like.', 'empty'));
    return;
  }
  for (const item of state.likes) {
    const li = el('li', '', 'row');
    const text = el('div', '', 'row-text');
    text.append(titleLine(item));
    const remove = el('button', 'Remove', 'nk-btn nk-btn--secondary');
    remove.type = 'button';
    remove.setAttribute('aria-label', `Remove ${item.title}`);
    remove.addEventListener('click', () => {
      state.likes = state.likes.filter((l) => l.id !== item.id);
      renderLikes();
      renderResults(lastResults);
    });
    li.append(text, remove);
    list.append(li);
  }
}

function renderPicks(items, note) {
  const list = $('picks');
  list.replaceChildren();
  $('pick-status').textContent = note;
  for (const item of items) {
    const li = el('li', '', 'row pick');
    const img = poster(item);
    if (img) li.append(img);
    const text = el('div', '', 'row-text');
    text.append(titleLine(item));
    const reasons = el('ul', '', 'reasons');
    for (const reason of item.reasons) reasons.append(el('li', reason));
    if (item.reasons.length === 0) reasons.append(el('li', 'A good next pick from the catalog'));
    text.append(reasons);
    li.append(text);
    list.append(li);
  }
}

async function getJson(url) {
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`${url} ${res.status}`);
  return res.json();
}

async function startUp() {
  state.sample = await getJson('/data/sample.json');
  try {
    const { configured } = await getJson('/api/status');
    state.live = configured;
  } catch {
    state.live = false;
  }
  $('mode').textContent = state.live
    ? 'Live catalog: search and picks use TMDB title data.'
    : 'Built-in list: a short sample with approximate genres and no live search. Set the TMDB token to search every title.';
}

async function onSearch(event) {
  event.preventDefault();
  const q = $('q').value.trim();
  if (q.length < 2) return;
  if (!state.live) {
    const needle = q.toLowerCase();
    renderResults(state.sample.filter((t) => t.title.toLowerCase().includes(needle)));
    return;
  }
  try {
    const { results } = await getJson(`/api/search?q=${encodeURIComponent(q)}`);
    renderResults(results);
  } catch {
    renderResults([]);
    $('results').firstChild.textContent = 'Search is not available right now. Try again in a moment.';
  }
}

async function candidates(kind) {
  if (!state.live) return state.sample;
  if (!state.pool) {
    const [movies, shows] = await Promise.all([getJson('/api/pool?type=movie'), getJson('/api/pool?type=tv')]);
    state.pool = [...movies.results, ...shows.results];
  }
  return state.pool;
}

async function onPick() {
  const mood = document.querySelector('input[name="mood"]:checked').value;
  const type = $('kind').value;
  $('pick-status').textContent = 'Working…';
  let pool;
  try {
    pool = await candidates(type);
  } catch {
    pool = state.sample;
  }
  const picks = recommend({ likes: state.likes, candidates: pool, mood, type, limit: 8 });
  renderPicks(picks, picks.length ? `${picks.length} picks.` : 'No picks yet. Add a like or change the filters.');
}

$('search-form').addEventListener('submit', onSearch);
$('recommend').addEventListener('click', onPick);
renderLikes();
startUp().catch(() => {
  $('mode').textContent = 'The list could not load. Reload the page.';
});
