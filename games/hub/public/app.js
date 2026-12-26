(() => {
  'use strict';
  const S = window.gnShelf;
  const visible = (window.GAMES || []).filter((g) => g.visible); // hidden games never reach the DOM
  const byId = Object.fromEntries(visible.map((g) => [g.id, g]));
  const $ = (id) => document.getElementById(id);
  let store = null;
  try { store = window.localStorage; } catch { /* private mode: no memory, everything else works */ }
  const read = (k, d) => { try { return JSON.parse(store.getItem(k)) ?? d; } catch { return d; } };
  const write = (k, v) => { try { store.setItem(k, JSON.stringify(v)); } catch { /* full or refused: fine */ } };

  // The shelves are pre-rendered (scripts/prerender-games.mjs); re-render them from games.js so a stale cache never disagrees.
  $('shelves').innerHTML = S.shelves(visible).map(S.shelf).join('');
  const helpers = S.helpersOf(visible);
  $('helpers').innerHTML = helpers.length ? S.shelf({ id: 'helpers', title: 'Helpers', blurb: '', games: helpers }) : '';

  // ---- players: one row of chips filters every shelf and the pick; remembered on this device ----
  const state = { players: read('gn-players', 'any'), turn: 0 };
  if (!S.PLAYERS.some((p) => p.id === state.players)) state.players = 'any';
  const chips = [...document.querySelectorAll('[data-players]')];
  $('players').hidden = false;

  // ---- recently played: the games opened from this page, newest first (games live on their own sites, so this page cannot
  // see their saved rounds; it remembers what was opened here) ----
  function remember(id) {
    if (!byId[id]) return;
    write('gn-recent', [id, ...read('gn-recent', []).filter((x) => x !== id)].slice(0, 6));
  }
  function renderRecent() {
    const ids = read('gn-recent', []).filter((id) => byId[id]);
    $('recent-list').innerHTML = ids.map((id) => S.tile(byId[id])).join('');
    $('recent').hidden = !ids.length;
  }

  // ---- tonight's pick: the same pick for everyone on a given day; "Another pick" steps through the rest ----
  const now = new Date();
  const day = Math.floor((now.getTime() - now.getTimezoneOffset() * 60000) / 86400000);
  const title = now.getHours() < 17 ? "Today's pick" : "Tonight's pick";
  function renderPick() {
    const g = S.tonight(visible, state.players, day, state.turn);
    const host = document.querySelector('.tonight');
    host.hidden = !g;
    if (!g) return;
    host.innerHTML = S.hero(g, title);
    $('pick-info').hidden = false;
    $('pick-next').hidden = false;
  }

  function apply() {
    chips.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.players === state.players)));
    let games = 0;
    const seen = new Set();
    for (const sec of document.querySelectorAll('.shelf-sec')) {
      let shown = 0;
      for (const li of sec.querySelectorAll('.item')) {
        const g = byId[li.firstElementChild.dataset.id];
        const ok = !!g && S.fits(g, state.players);
        li.hidden = !ok;
        if (ok) { shown++; if (S.isGame(g) && sec.dataset.shelf !== 'recent') seen.add(g.id); }
      }
      sec.hidden = shown === 0;
      const n = sec.querySelector('.shelf-count');
      if (n) n.textContent = S.count(sec.dataset.shelf, shown);
    }
    games = seen.size;
    const who = state.players === 'any' ? '' : ` for ${state.players} ${state.players === '1' ? 'player' : 'players'}`;
    $('count').textContent = `${games} ${games === 1 ? 'game' : 'games'}${who}`;
    $('empty').hidden = games > 0;
    renderPick();
  }

  document.getElementById('players').addEventListener('click', (e) => {
    const b = e.target.closest('[data-players]');
    if (!b) return;
    state.players = b.dataset.players;
    state.turn = 0;
    write('gn-players', state.players);
    apply();
  });

  // ---- sheets: the details sheet and Settings are native modal <dialog>s (the browser traps focus, closes them on Escape and
  // makes the page inert). The phone's Back button closes them too: opening pushes one history entry, closing pops it. ----
  const sheet = $('sheet'), body = $('sheet-body'), settings = $('settings');
  let opener = null, pushed = false, current = null;
  function show(dlg, from, state) {
    opener = from;
    current = dlg;
    if (!dlg.open) dlg.showModal();
    if (!pushed) { history.pushState(state, ''); pushed = true; }
  }
  const openSheet = (g, from) => { body.innerHTML = S.details(g); show(sheet, from, { gnDetails: g.id }); };
  for (const dlg of [sheet, settings]) {
    dlg.addEventListener('close', () => {
      if (pushed) { pushed = false; history.back(); }
      if (opener && opener.isConnected) opener.focus();
    });
    // a tap on the dimmed page around the sheet closes it
    dlg.addEventListener('click', (e) => {
      if (e.target !== dlg) return;
      const r = dlg.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dlg.close();
    });
  }
  addEventListener('popstate', () => {
    if (!pushed) return;
    pushed = false;
    if (current && current.open) current.close();
  });
  $('sheet-close').addEventListener('click', () => sheet.close());
  settings.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => settings.close()));

  // ---- Settings: Theme (Automatic, Light, Dark) on the family's shared theme cookie and localStorage key, the ones the
  // theme script in <head> reads on every Game Night page; Motion (Automatic follows the device, Reduce turns it off here);
  // and clearing Recently played. ----
  const root = document.documentElement;
  const cookieTail = () => (/(^|\.)hatethespurs\.com$/.test(location.hostname) ? '; Domain=.hatethespurs.com' : '') + '; Path=/; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : '');
  function themeNow() {
    const m = /(?:^|; )theme=(light|dark)(?:;|$)/.exec(document.cookie);
    if (m) return m[1];
    try { const t = store && store.getItem('theme'); if (t === 'light' || t === 'dark') return t; } catch { /* refused */ }
    return 'auto';
  }
  function setTheme(v) {
    if (v === 'auto') {
      document.cookie = 'theme=; Max-Age=0' + cookieTail();
      try { store.removeItem('theme'); } catch { /* refused */ }
      root.removeAttribute('data-theme');
    } else {
      document.cookie = `theme=${v}; Max-Age=31536000` + cookieTail();
      try { store.setItem('theme', v); } catch { /* refused */ }
      root.setAttribute('data-theme', v);
    }
  }
  const setMotion = (v) => { if (v === 'reduce') root.dataset.motion = 'reduce'; else delete root.dataset.motion; };
  setMotion(read('gn-motion', 'auto'));
  function syncSettings() {
    const now = { theme: themeNow(), motion: read('gn-motion', 'auto') };
    settings.querySelectorAll('[data-setting]').forEach((g) => g.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.value === now[g.dataset.setting]))));
    $('recent-clear').disabled = !read('gn-recent', []).length;
  }
  settings.addEventListener('click', (e) => {
    const b = e.target.closest('[data-setting] button');
    if (b) {
      const key = b.closest('[data-setting]').dataset.setting;
      if (key === 'theme') setTheme(b.dataset.value);
      else { write('gn-motion', b.dataset.value); setMotion(b.dataset.value); }
      syncSettings();
    }
    if (e.target.closest('#recent-clear')) { write('gn-recent', []); renderRecent(); apply(); syncSettings(); }
  });
  $('settings-open').hidden = false;
  $('settings-open').addEventListener('click', (e) => { syncSettings(); show(settings, e.currentTarget, { gnSettings: 1 }); });

  document.addEventListener('click', (e) => {
    const play = e.target.closest('[data-play], #pick-play');
    if (play) { remember(play.dataset.play || play.closest('.pick').dataset.id); return; }
    if (e.target.closest('#pick-info')) { openSheet(byId[document.querySelector('.pick').dataset.id], e.target.closest('button')); return; }
    if (e.target.closest('#pick-next')) { state.turn++; renderPick(); $('pick-next').focus(); return; }
    const box = e.target.closest('a.box');
    if (!box || !byId[box.dataset.id]) return;
    // a new-tab or download click keeps its normal meaning; a plain tap shows the details first
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) { remember(box.dataset.id); return; }
    e.preventDefault();
    openSheet(byId[box.dataset.id], box);
  });

  // The pieces at the top can be pushed. The still stays for reduced motion, a data saver, a very short phone, and where 3D is drawn in software.
  const stage = $('stage'), still = stage.querySelector('img');
  const quick = () => {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return false;
    const info = gl.getExtension('WEBGL_debug_renderer_info'), name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return !/swiftshader|llvmpipe|software|basic render/i.test(name);
  };
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === 'reduce' || navigator.connection?.saveData;
  const lively = () => { if (!calm() && still.clientHeight > 90 && quick()) import('/js/night.js').then((m) => m.play(stage, still)).catch(() => {}); };
  addEventListener('load', () => (window.requestIdleCallback || setTimeout)(lively));

  // Back from a game: a page restored from the back-forward cache re-reads what was opened; a reloaded page whose history
  // entry is the sheet's reopens the sheet, so the next Back closes it instead of doing nothing.
  addEventListener('pageshow', (e) => { if (e.persisted) { renderRecent(); apply(); } });
  renderRecent();
  apply();
  const open = history.state && history.state.gnDetails;
  if (open && byId[open]) { pushed = true; current = sheet; body.innerHTML = S.details(byId[open]); sheet.showModal(); }
})();
