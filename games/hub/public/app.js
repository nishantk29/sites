(() => {
  'use strict';
  const S = window.gnShelf;
  const visible = (window.GAMES || []).filter((g) => g.visible); // hidden games never reach the DOM
  const games = S.gamesOf(visible); // the games shelf, filters and Pick
  const helpers = S.helpersOf(visible); // the helper tools shelf: always shown in full, never filtered
  const byId = Object.fromEntries(visible.map((g) => [g.id, g]));

  // ---- render both shelves from games.js (the no-JavaScript markup is the same, from scripts/prerender-games.mjs) ----
  const shelf = document.getElementById('shelf');
  shelf.innerHTML = games.map(S.box).join('');
  const helperShelf = document.getElementById('helpers');
  if (helperShelf) helperShelf.innerHTML = helpers.map(S.box).join('');

  const items = [...shelf.querySelectorAll('.item')];
  const boxes = items.map((li) => li.querySelector('.box'));
  const state = { ...S.ANY };

  // ---- controls ----
  const q = document.getElementById('q');
  const count = document.getElementById('count');
  const empty = document.getElementById('empty');
  const pickBtn = document.getElementById('pick');
  const toggle = document.getElementById('toggle');
  const panel = document.getElementById('filters');
  const search = document.getElementById('search');
  // the JavaScript-only controls appear now; without JavaScript they stay hidden and every box still shows
  for (const el of [search, pickBtn, toggle, count]) el.hidden = false;

  // Short last row: its cards are centred under the full rows (the shelf is a 12-cell grid, --per cards a row, each spanning
  // 12/--per cells). Filtered-out cards are hidden, so this runs after every filter and when the width changes.
  function fitLast() {
    for (const list of [shelf, helperShelf]) {
      if (!list) continue;
      const lis = [...list.children].filter((li) => !li.hidden);
      list.dataset.fit = '';
      lis.forEach((li) => { li.style.gridColumn = ''; });
      const per = Number(getComputedStyle(list).getPropertyValue('--per')) || 1;
      const rest = lis.length % per;
      if (per < 2 || rest === 0) continue;
      const unit = 12 / per;
      const start = 1 + (12 - rest * unit) / 2;
      lis.slice(-rest).forEach((li, k) => { li.style.gridColumn = `${start + k * unit} / span ${unit}`; });
    }
  }
  if (typeof ResizeObserver === 'function') new ResizeObserver(fitLast).observe(shelf);

  const filtering = () => (state.sit && state.sit !== 'all') || (state.style && state.style !== 'all') || state.n != null || String(state.q || '').trim() !== '';

  function apply() {
    let shown = 0;
    boxes.forEach((a, i) => {
      const ok = S.matches(byId[a.dataset.id], state);
      items[i].hidden = !ok;
      if (ok) shown++;
      else a.classList.remove('picked'); // a pick that a filter hides is no longer the pick
    });
    count.textContent = S.describe(shown, state, helpers.length);
    // one message when nothing matches: the empty box below, not the count line too
    count.hidden = shown === 0;
    // the helper tools are never filtered, so they leave the page while a search or filter is on
    if (helperShelf) helperShelf.closest('.helpers').hidden = filtering();
    fitLast();
    empty.hidden = shown > 0;
    pickBtn.disabled = shown === 0;
  }

  // every filter button says which choice is on (aria-pressed); the buttons are the only source of truth for the look
  function syncPressed() {
    document.querySelectorAll('[data-group="sit"] button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.value === state.sit)));
    document.querySelectorAll('[data-group="style"] button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.value === state.style)));
    document.querySelectorAll('[data-group="n"] button').forEach((b) => {
      const v = b.dataset.value === 'any' ? null : Number(b.dataset.value);
      b.setAttribute('aria-pressed', String(v === state.n));
    });
  }

  document.querySelectorAll('[data-group]').forEach((group) => {
    group.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const key = group.dataset.group;
      if (key === 'n') state.n = b.dataset.value === 'any' ? null : Number(b.dataset.value);
      else if (key === 'sit') state.sit = b.dataset.value;
      else state.style = b.dataset.value;
      syncPressed();
      apply();
    });
  });

  toggle.addEventListener('click', () => {
    const open = panel.hidden;
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
  });

  q.addEventListener('input', () => { state.q = q.value; apply(); });

  function clearAll() {
    Object.assign(state, S.ANY);
    q.value = '';
    syncPressed();
    apply();
  }
  document.getElementById('clear').addEventListener('click', clearAll);

  // pick one for us: a random visible box is marked, focused and brought into view (the box itself is the link)
  pickBtn.addEventListener('click', () => {
    const vis = boxes.filter((a) => !a.parentElement.hidden);
    const chosen = S.pickBox(vis, games);
    boxes.forEach((a) => a.classList.remove('picked'));
    if (!chosen) return;
    chosen.classList.add('picked');
    chosen.focus();
    chosen.scrollIntoView({ block: 'center' });
  });

  syncPressed();
  apply();
})();
