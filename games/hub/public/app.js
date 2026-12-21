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
  $('helpers').innerHTML = helpers.length ? S.shelf({ id: 'helpers', title: 'Helpers', blurb: 'For board games on your own table.', games: helpers }) : '';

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

  // ---- the details sheet: a native modal <dialog> (it traps focus, closes on Escape and makes the page inert). The phone's
  // Back button closes it too: opening pushes one history entry, closing pops it. ----
  const sheet = $('sheet'), body = $('sheet-body');
  let opener = null, pushed = false;
  function openSheet(g, from) {
    body.innerHTML = S.details(g);
    opener = from;
    if (!sheet.open) sheet.showModal();
    if (!pushed) { history.pushState({ gnDetails: g.id }, ''); pushed = true; }
  }
  sheet.addEventListener('close', () => {
    if (pushed) { pushed = false; history.back(); }
    if (opener && opener.isConnected) opener.focus();
  });
  addEventListener('popstate', () => {
    if (!pushed) return;
    pushed = false;
    if (sheet.open) sheet.close();
  });
  $('sheet-close').addEventListener('click', () => sheet.close());
  // a tap on the dimmed page around the sheet closes it
  sheet.addEventListener('click', (e) => {
    if (e.target !== sheet) return;
    const r = sheet.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) sheet.close();
  });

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

  renderRecent();
  apply();
})();
