(() => {
  'use strict';
  const root = document.documentElement;
  const dur = (ms) => ms; // JS waits tied to CSS motion; the gate checks each stays within 400ms
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const low = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
  // flat = reduced motion only; low-end only drops the sheet's backdrop blur
  const flat = reduce;
  root.classList.toggle('flat', flat);
  root.classList.toggle('lite', low);

  const home = document.getElementById('home');
  const scrim = document.getElementById('scrim');
  const sheet = document.getElementById('sheet');
  const grab = document.getElementById('grab');
  const go = document.getElementById('go');
  const tip = document.getElementById('tip');
  const games = document.getElementById('games');

  // ---- render the game list from games.js (visible flag decides what shows; hidden games never reach the DOM) ----
  const list = (window.GAMES || []).filter((g) => g.visible);
  const hasHidden = (window.GAMES || []).some((g) => !g.visible);
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const layerCls = ['layer art l1', 'layer art l2', 'layer art l3'];
  const cardHtml = (g) => `<li class="game g-${esc(g.cls)}">
      <a class="card" href="${esc(g.href)}" data-name="${esc(g.name)}" data-players="${esc(g.players)}" data-tag="${esc(g.tag)}" data-about="${esc(g.about)}">
        <span class="layer base"></span>
        ${layerCls.map((c, i) => `<span class="${c}" aria-hidden="true">${g.art[i]}</span>`).join('')}
        ${g.fx ? `<span class="layer fx" aria-hidden="true">${g.fx}</span>` : ''}
        <span class="badge" aria-hidden="true">${g.art[3]}</span>
        <span class="name">${esc(g.name)}</span>
        <span class="tag">${esc(g.tag)}</span>
        <span class="num"><b>${esc(g.count)}</b><i>players</i></span>
        <span class="cta" aria-hidden="true">Tap to play</span>
      </a>
    </li>`;
  // coming-soon: the same card frame and text block as a game, in its own art (a closed box with a question mark); not a link
  const soonArt = [
    '<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice"><circle cx="300" cy="70" r="160" fill="#8C8C9A" opacity=".1"/><path d="M-20 60L120-20H170L-20 150Z M-20 190L230-20H280L-20 240Z" fill="#000" opacity=".25"/></svg>',
    '<svg viewBox="0 0 400 240" preserveAspectRatio="xMaxYMax meet"><g transform="translate(-30 -20)"><rect x="240" y="96" width="150" height="128" rx="14" fill="#000" opacity=".32"/><rect x="228" y="80" width="174" height="34" rx="12" fill="#000" opacity=".4"/><path d="M296 150c0-14 10-22 22-22s22 8 22 20c0 18-22 18-22 34" fill="none" stroke="#8C8C9A" stroke-width="8" stroke-linecap="round" opacity=".7"/><circle cx="318" cy="196" r="5" fill="#8C8C9A" opacity=".7"/></g></svg>',
    '<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice"><g fill="#8C8C9A" opacity=".7" transform="translate(0 -4)"><path d="M338 26l12 16-12 16-12-16z"/><path d="M372 62l8 11-8 11-8-11z" opacity=".8"/><path d="M296 18l6 8-6 8-6-8z" opacity=".7"/></g></svg>',
  ];
  const soonHtml = `<li class="game g-soon">
      <div class="card soon" aria-disabled="true">
        <span class="layer base"></span>
        ${layerCls.map((c, i) => `<span class="${c}" aria-hidden="true">${soonArt[i]}</span>`).join('')}
        <span class="badge" aria-hidden="true"><svg viewBox="0 0 64 64"><rect x="14" y="28" width="36" height="26" rx="6" fill="currentColor"/><path d="M22 28v-8a10 10 0 0120 0v8" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/><circle cx="32" cy="39" r="4" fill="#1A1A20"/><rect x="30" y="41" width="4" height="8" rx="2" fill="#1A1A20"/></svg></span>
        <span class="name">New games coming soon</span>
        <span class="tag">A new game unlocks every month.</span>
        <span class="num" aria-hidden="true"><b>?</b><i>players</i></span>
        <span class="cta" aria-hidden="true">Coming soon</span>
      </div>
    </li>`;
  // the footer is the last snap stop below the shelf; it is not a game, so it stays out of the rail and the search
  const footHtml = `<li class="foot" role="none">${window.gnFooter ? window.gnFooter(list) : ''}</li>`;
  games.innerHTML = list.map(cardHtml).join('') + (hasHidden ? soonHtml : '') + footHtml;
  const cards = [...games.querySelectorAll('a.card')];
  const items = [...games.querySelectorAll(':scope > .game')];
  const label = (li) => (li.querySelector('.name') || {}).textContent || 'Game';

  // ---- progress rail: active index comes from the scroller itself (scroll event + rAF), never from IO ----
  const rail = document.getElementById('rail');
  rail.innerHTML = items.map((li, i) => `<button type="button" aria-label="Go to ${esc(label(li))}"${i ? '' : ' aria-current="true"'}><span></span></button>`).join('');
  const dots = [...rail.children];
  let cur = 0, pending = -1, pendingTimer = 0, ticking = false;
  const setCur = (i) => {
    if (i === cur && dots[i].getAttribute('aria-current') === 'true') return;
    cur = i;
    dots.forEach((d, j) => { if (j === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
  };
  const readIndex = () => {
    const h = games.clientHeight || 1; // the footer below the last card is shorter than a card, so it rounds to the last game
    return Math.max(0, Math.min(items.length - 1, Math.round(games.scrollTop / h)));
  };
  const sync = () => {
    ticking = false;
    const i = readIndex();
    if (pending >= 0) { if (i !== pending) return; pending = -1; clearTimeout(pendingTimer); }
    setCur(i);
  };
  // Mafia knife: strikes once per session (final pose afterwards, and always under reduced motion)
  const knife = (li) => {
    let done = false;
    try { done = !!sessionStorage.getItem('gn-knife'); } catch (e) {}
    if (flat || done) { li.classList.add('struck'); return; }
    try { sessionStorage.setItem('gn-knife', '1'); } catch (e) {}
    li.classList.add('strike');
    li.querySelector('.knife').addEventListener('animationend', () => li.classList.add('struck'), { once: true });
  };
  // active card: .on moves once per settle (scrollend, or a short quiet period); content eases in via a CSS transition on .on (games.ready gates the dimmed resting state)
  let onIdx = -1, settleTimer = 0;
  const settle = () => {
    clearTimeout(settleTimer);
    const i = readIndex();
    if (i === onIdx || (pending >= 0 && i !== pending)) return;
    if (onIdx >= 0) items[onIdx].classList.remove('on');
    onIdx = i;
    items[i].classList.add('on', 'seen');
    if (items[i].classList.contains('g-mafia')) knife(items[i]);
  };
  const hasScrollEnd = 'onscrollend' in window;
  const queueSync = () => { if (!ticking) { ticking = true; requestAnimationFrame(sync); } };
  games.addEventListener('scroll', () => {
    queueSync();
    if (!hasScrollEnd) { clearTimeout(settleTimer); settleTimer = setTimeout(settle, 140); }
  }, { passive: true });
  if (hasScrollEnd) games.addEventListener('scrollend', settle);
  games.classList.add('ready');
  void games.offsetHeight; // commit the resting state first, so the first card's reveal animates too
  settle();
  const goTo = (i, smooth) => {
    pending = i; clearTimeout(pendingTimer);
    pendingTimer = setTimeout(() => { pending = -1; queueSync(); settle(); }, 1200);
    setCur(i);
    games.scrollTo({ top: items[i].offsetTop, behavior: smooth && !flat ? 'smooth' : 'auto' });
    if (!smooth || flat) setTimeout(settle, 60);
  };
  dots.forEach((d, i) => d.addEventListener('click', () => goTo(i, true)));
  // keep the snap aligned if the viewport changes (rotation); no dvh, so the address bar never gets here
  let rz = 0;
  addEventListener('resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { games.scrollTop = cur * games.clientHeight; queueSync(); }); });

  // ---- search ----
  const ALT = {
    mafia: ['Mafia', 'Werewolf', 'Black Aces', 'Simple', 'Black Aces simple mode'],
    quest: ['Avalon', 'The Resistance'],
    gilded: ['Secret Hitler', 'Gilded']
  };
  const entries = items.map((li, i) => {
    const soon = li.classList.contains('g-soon');
    const g = soon ? null : list[i];
    const terms = soon ? ['Coming Soon', 'New', 'Soon'] : [g.name, ...(g.alt || []), ...(ALT[g.id] || [])];
    return { i, name: label(li), sub: soon ? '' : li.querySelector('.num b').textContent + ' players', terms: terms.concat(label(li)).map((t) => t.toLowerCase()) };
  });
  const head = document.querySelector('.head');
  const sbtn = document.getElementById('sbtn');
  const q = document.getElementById('q');
  const results = document.getElementById('results');
  const sscrim = document.getElementById('sscrim');
  let shown = [], act = -1, searching = false;
  const matches = (s) => {
    const k = s.trim().toLowerCase();
    return k ? entries.filter((e) => e.terms.some((t) => t.includes(k))) : entries;
  };
  const markActive = () => {
    [...results.children].forEach((li, j) => li.setAttribute('aria-selected', String(j === act)));
    if (act >= 0) q.setAttribute('aria-activedescendant', 'res-' + act); else q.removeAttribute('aria-activedescendant');
  };
  function render() {
    shown = matches(q.value);
    act = shown.length ? 0 : -1;
    results.innerHTML = shown.length
      ? shown.map((e, j) => `<li role="option" id="res-${j}" aria-selected="${j === act}" aria-label="${esc(e.name)}" data-i="${e.i}">${esc(e.name)}${e.sub ? `<small>${esc(e.sub)}</small>` : ''}</li>`).join('')
      : '<li class="none" role="presentation">No games found</li>';
    markActive();
  }
  function openSearch() {
    if (searching) return;
    searching = true;
    head.classList.add('searching');
    sbtn.setAttribute('aria-label', 'Close search'); sbtn.setAttribute('aria-expanded', 'true'); q.setAttribute('aria-expanded', 'true');
    results.hidden = false; sscrim.hidden = false;
    q.value = ''; render();
    q.focus();
  }
  function closeSearch(refocus) {
    if (!searching) return;
    searching = false;
    head.classList.remove('searching');
    sbtn.setAttribute('aria-label', 'Search games'); sbtn.setAttribute('aria-expanded', 'false'); q.setAttribute('aria-expanded', 'false');
    results.hidden = true; sscrim.hidden = true;
    q.value = ''; q.blur(); q.removeAttribute('aria-activedescendant');
    if (refocus) sbtn.focus({ preventScroll: true });
  }
  const choose = (i) => { closeSearch(false); goTo(i, false); };
  sbtn.addEventListener('click', () => (searching ? closeSearch(true) : openSearch()));
  sscrim.addEventListener('click', () => closeSearch(false));
  q.addEventListener('input', render);
  results.addEventListener('click', (e) => { const li = e.target.closest('li[data-i]'); if (li) choose(+li.dataset.i); });
  q.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); if (shown.length) choose(shown[Math.max(act, 0)].i); }
    else if (e.key === 'ArrowDown' && shown.length) { e.preventDefault(); act = (act + 1) % shown.length; markActive(); }
    else if (e.key === 'ArrowUp' && shown.length) { e.preventDefault(); act = (act - 1 + shown.length) % shown.length; markActive(); }
  });

  const vtOK = !flat && typeof document.startViewTransition === 'function';

  // ---- spring engine, used by the sheet only: one rAF loop, runs only while the sheet moves ----
  const springs = new Set();
  const frames = new Set();
  let last = 0, raf = 0;
  function tick(now) {
    raf = 0;
    const dt = Math.min((now - last) / 1000, 1 / 30);
    last = now;
    let busy = false;
    for (const s of springs) {
      const n = Math.ceil(dt / 0.008) || 1;
      const h = dt / n;
      for (let i = 0; i < n; i++) {
        s.v += (s.k * (s.t - s.x) - s.c * s.v) * h;
        s.x += s.v * h;
      }
      if (Math.abs(s.t - s.x) < 0.01 && Math.abs(s.v) < 0.05) { s.x = s.t; s.v = 0; } else busy = true;
    }
    for (const f of frames) f();
    if (busy) raf = requestAnimationFrame(tick);
    else last = 0;
  }
  function wake() {
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }

  // ---- sheet ----
  const sy = { x: 0, v: 0, t: 0, k: 280, c: 20 };
  let H = 0, current = null, opener = null, isOpen = false, closing = false;
  const sheetFrame = () => {
    const y = sy.x;
    sheet.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`;
    scrim.style.opacity = Math.max(0, Math.min(1, 1 - y / H)).toFixed(3);
    if (closing && y >= H - 1) finishClose();
  };
  // Back closes the open sheet first, then leaves (back-sheet.js); the scrim, handle and Escape paths are unchanged.
  const backNav = typeof backClosesSheets === 'function'
    ? backClosesSheets(() => (isOpen && !closing ? { key: sheet.dataset.game || '', close: () => closeSheet() } : null))
    : { sync() {} };
  function openSheet(card, viaVT) {
    if (isOpen) return;
    closeSearch(false);
    isOpen = true; closing = false; opener = card; current = card;
    const g = card.closest('.game').className.match(/g-(\w+)/)[1];
    sheet.dataset.game = g;
    document.getElementById('sheet-name').textContent = card.dataset.name;
    document.getElementById('sheet-players').textContent = card.dataset.players;
    document.getElementById('sheet-about').textContent = card.dataset.about;
    document.getElementById('sheet-badge').innerHTML = card.querySelector('.badge').innerHTML;
    go.href = card.getAttribute('href');
    go.setAttribute('aria-label', 'Play ' + card.dataset.name);
    tip.textContent = go.getAttribute('aria-label');
    sheet.hidden = false; scrim.hidden = false;
    root.dataset.pwaQuiet = '1'; // the install banner waits: Play is the one gold button
    home.inert = true; document.body.classList.add('open');
    H = sheet.offsetHeight + 40;
    frames.add(sheetFrame);
    if (viaVT) {
      sy.x = 0; sheetFrame();
    } else if (flat) {
      sy.x = 0; sheetFrame();
    } else {
      sy.x = H; sy.v = 0; sy.t = 0; sy.k = 280; sy.c = 20;
      springs.add(sy); sheetFrame(); wake();
    }
    sheet.focus({ preventScroll: true });
    backNav.sync();
  }
  function closeSheet(fromDrag) {
    if (!isOpen || closing) return;
    closing = true;
    backNav.sync();
    // The logo stays put: it rides with the sheet (no badge morph; it used to fly under the sheet, vanish and pop in).
    if (vtOK && fromDrag !== true) { document.startViewTransition(() => { finishClose(); }); return; }
    if (flat) { finishClose(); return; }
    sy.t = H + 20; sy.k = 220; sy.c = 30;
    springs.add(sy); wake();
  }
  function finishClose() {
    springs.delete(sy); frames.delete(sheetFrame);
    sheet.hidden = true; scrim.hidden = true;
    home.inert = false; document.body.classList.remove('open');
    delete root.dataset.pwaQuiet;
    isOpen = false; closing = false;
    if (opener) opener.focus({ preventScroll: true });
    backNav.sync();
  }

  function activate(card) {
    if (vtOK && !isOpen) { document.startViewTransition(() => { openSheet(card, true); }); return; }
    openSheet(card);
  }
  cards.forEach((el) => {
    el.setAttribute('role', 'button');
    el.addEventListener('click', (e) => { e.preventDefault(); activate(el); });
    el.addEventListener('keydown', (e) => { if (e.key === ' ') { e.preventDefault(); activate(el); } });
  });
  grab.addEventListener('click', closeSheet);
  scrim.addEventListener('click', closeSheet);
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeSearch(true); closeSheet(); }
    if (e.key !== 'Tab' || !isOpen) return;
    const f = [...sheet.querySelectorAll('a[href], button:not([disabled])')].filter((n) => !n.hidden && n.offsetParent !== null);
    if (!f.length) { e.preventDefault(); return; }
    const first = f[0], lastEl = f[f.length - 1], a = document.activeElement;
    if (e.shiftKey && (a === first || a === sheet || !sheet.contains(a))) { e.preventDefault(); lastEl.focus(); }
    else if (!e.shiftKey && (a === lastEl || !sheet.contains(a))) { e.preventDefault(); first.focus(); }
  });

  // drag the sheet down to close
  let drag = null;
  sheet.addEventListener('pointerdown', (e) => {
    if (!isOpen || closing || flat) return;
    drag = { id: e.pointerId, y0: e.clientY, moved: false, t: performance.now(), lastY: e.clientY, lastT: performance.now(), vel: 0 };
  });
  sheet.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dy = e.clientY - drag.y0;
    if (!drag.moved && Math.abs(dy) > 6) { drag.moved = true; sheet.setPointerCapture(e.pointerId); springs.delete(sy); }
    if (!drag.moved) return;
    const now = performance.now();
    drag.vel = (e.clientY - drag.lastY) / Math.max(1, now - drag.lastT);
    drag.lastY = e.clientY; drag.lastT = now;
    sy.x = dy < 0 ? dy * 0.18 : dy; sy.v = 0;
    sheetFrame();
  });
  // a drag ends in a click on whatever is under the finger; swallow it, but never past this tick or the next press
  const swallow = (ev) => { ev.preventDefault(); ev.stopPropagation(); };
  const disarm = () => sheet.removeEventListener('click', swallow, true);
  sheet.addEventListener('pointerdown', disarm, true);
  const endDrag = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null;
    if (!d.moved) return;
    sheet.addEventListener('click', swallow, true);
    setTimeout(disarm, 0);
    if (sy.x > H * 0.3 || d.vel > 0.7) { sy.v = d.vel * 1000; closeSheet(true); }
    else { sy.t = 0; sy.k = 280; sy.c = 20; sy.v = d.vel * 1000; springs.add(sy); wake(); }
  };
  sheet.addEventListener('pointerup', endDrag);
  sheet.addEventListener('pointercancel', endDrag);

  // ---- tilt: cards lean toward the pointer (mouse), or give a gentle ~3deg press tilt on touch; art layers drift a little deeper ----
  if (!flat) {
    const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
    const MAX = fine ? 5 : 3;
    cards.forEach((el) => {
      let raf = 0, nx = 0, ny = 0;
      const apply = () => { raf = 0; el.style.setProperty('--rx', (-ny * MAX).toFixed(2) + 'deg'); el.style.setProperty('--ry', (nx * MAX).toFixed(2) + 'deg'); el.style.setProperty('--px', (nx * 10).toFixed(1) + 'px'); el.style.setProperty('--py', (ny * 6).toFixed(1) + 'px'); };
      const aim = (e) => {
        const r = el.getBoundingClientRect();
        nx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - .5) * 2));
        ny = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - .5) * 2));
        if (!raf) raf = requestAnimationFrame(apply);
      };
      let settleT = 0;
      const rest = () => { nx = ny = 0; el.classList.remove('tilting'); el.classList.add('settling'); clearTimeout(settleT); settleT = setTimeout(() => el.classList.remove('settling'), dur(400)); if (!raf) raf = requestAnimationFrame(apply); };
      el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { clearTimeout(settleT); el.classList.remove('settling'); el.classList.add('tilting'); } });
      el.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') aim(e); });
      el.addEventListener('pointerleave', rest);
      el.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { clearTimeout(settleT); el.classList.remove('settling'); el.classList.add('tilting', 'press'); aim(e); } });
      ['pointerup', 'pointercancel'].forEach((t) => el.addEventListener(t, (e) => { if (e.pointerType === 'mouse') return; el.classList.remove('press'); rest(); }));
    });
  }

  // ---- Play handoff (hub end of HANDOFF-SPEC.md): a game-coloured overlay fades in while the sheet badge FLIPs to the handoff pose, then we navigate ----
  const EASE = 'cubic-bezier(.2,.8,.2,1)';
  const bgOf = {};
  (window.GAMES || []).forEach((g) => { bgOf[g.id] = g.bg; });
  const prefetched = new Set();
  const prefetch = (href) => {
    if (!href || prefetched.has(href)) return;
    prefetched.add(href);
    const l = document.createElement('link'); l.rel = 'prefetch'; l.href = href; l.as = 'document'; document.head.appendChild(l);
    if (window.HTMLScriptElement && HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules')) {
      const sr = document.createElement('script'); sr.type = 'speculationrules';
      sr.textContent = JSON.stringify({ prefetch: [{ source: 'list', urls: [href] }] });
      document.head.appendChild(sr);
    }
  };
  cards.forEach((c) => ['pointerenter', 'touchstart', 'focus'].forEach((t) => c.addEventListener(t, () => prefetch(c.href), { passive: true })));
  ['pointerenter', 'touchstart', 'focus'].forEach((t) => go.addEventListener(t, () => prefetch(go.href), { passive: true }));
  let leaving = false, hand = null;
  const clearHand = () => { leaving = false; document.body.classList.remove('leaving'); if (hand) { hand.remove(); hand = null; } };
  go.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    if (flat) return;
    e.preventDefault();
    if (leaving) return;
    leaving = true;
    const href = go.href;
    prefetch(href);
    const sheet = document.getElementById('sheet');
    const bg = bgOf[sheet.dataset.game] || '#0b0a0c';
    const src = document.getElementById('sheet-badge');
    const r = src.getBoundingClientRect();
    hand = document.createElement('div');
    hand.setAttribute('aria-hidden', 'true');
    hand.style.cssText = 'position:fixed;inset:0;z-index:30;pointer-events:all;opacity:0;will-change:opacity;background:' + bg;
    const logo = src.cloneNode(true);
    logo.removeAttribute('id');
    // HANDOFF POSE, drawn at its real size (no scaled-up bitmap): 112px tall, centred, centre at 45% of the height.
    const k = 112 / r.height, w = r.width * k;
    const cs = getComputedStyle(src), sv = src.querySelector('svg').getBoundingClientRect();
    logo.style.cssText = 'position:absolute;left:' + (innerWidth / 2 - w / 2) + 'px;top:' + (innerHeight * 0.45 - 56) + 'px;width:' + w + 'px;height:112px;margin:0;display:grid;place-items:center';
    logo.style.background = cs.backgroundColor; logo.style.borderRadius = (parseFloat(cs.borderRadius) * k) + 'px';
    const lsv = logo.querySelector('svg'); lsv.style.width = sv.width * k + 'px'; lsv.style.height = sv.height * k + 'px';
    hand.appendChild(logo);
    document.body.appendChild(hand);
    document.body.classList.add('leaving');
    // One short fade, opacity only: the logo does not move (it used to fly 2.8x scaled for 860 ms and then sit).
    const T = dur(300);
    hand.animate([{ opacity: 0 }, { opacity: 1 }], { duration: T, easing: EASE, fill: 'forwards' });
    setTimeout(() => { location.href = href; }, T + 10);
  });
  addEventListener('pageshow', clearHand);

  // ---- Play tooltip: the shared #tip says what aria-label says, on mouse hover (fine pointers) and keyboard focus ----
  // Touch never shows it, a press hides it at once (nothing waits on it), Escape hides it before it closes the sheet.
  // The tip repeats Play's aria-label, so it stays aria-hidden (no aria-describedby): screen readers hear the name once.
  // Mouse hover waits 400ms (fine pointers only); keyboard focus shows it at once. It is kept inside the window and
  // flips below Play when there is no room above.
  const hoverOK = matchMedia('(hover:hover) and (pointer:fine)');
  const HOVER_DELAY = 400, EDGE = 8, GAP = 12;
  let tipTimer = 0;
  const showTip = () => {
    clearTimeout(tipTimer);
    if (!isOpen || closing || leaving) return;
    const r = go.getBoundingClientRect();
    const w = tip.offsetWidth, h = tip.offsetHeight, vw = innerWidth, vh = innerHeight;
    const x = Math.min(Math.max(r.left + r.width / 2, EDGE + w / 2), vw - EDGE - w / 2);
    const below = r.top - GAP - h < EDGE && r.bottom + GAP + h <= vh - EDGE;
    tip.classList.toggle('below', below);
    tip.style.setProperty('--x', x.toFixed(1) + 'px');
    tip.style.setProperty('--y', (below ? r.bottom : r.top).toFixed(1) + 'px');
    tip.classList.add('on');
  };
  const hideTip = () => { clearTimeout(tipTimer); tip.classList.remove('on'); };
  go.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'mouse' && hoverOK.matches) { clearTimeout(tipTimer); tipTimer = setTimeout(showTip, HOVER_DELAY); }
  });
  go.addEventListener('pointerleave', () => { if (!go.matches(':focus-visible')) hideTip(); });
  go.addEventListener('focus', () => { if (go.matches(':focus-visible')) showTip(); });
  ['blur', 'pointerdown', 'click'].forEach((t) => go.addEventListener(t, hideTip));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && tip.classList.contains('on')) { e.stopPropagation(); hideTip(); }
  }, true);

  // restore a popped card when the page returns from a game (bfcache)
  addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    if (isOpen) finishClose();
    closeSearch(false);
    queueSync();
  });
})();
