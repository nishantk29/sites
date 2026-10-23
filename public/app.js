(() => {
  'use strict';
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const low = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
  // flat = reduced motion only. (Low-core/low-memory used to switch every effect off, and iOS Safari reports few
  // cores, which is why iPhones saw no motion at all. Low-end now only drops the backdrop blur.)
  const flat = reduce;
  root.classList.toggle('flat', flat);
  root.classList.toggle('lite', low);

  const home = document.getElementById('home');
  const scrim = document.getElementById('scrim');
  const sheet = document.getElementById('sheet');
  const grab = document.getElementById('grab');
  const go = document.getElementById('go');
  const games = document.getElementById('games');

  // ---- render the game list from games.js (visible flag decides what shows) ----
  const list = (window.GAMES || []).filter((g) => g.visible);
  const hasHidden = (window.GAMES || []).some((g) => !g.visible);
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const layerCls = ['layer art l1', 'layer art l2', 'layer art l3'];
  const cardHtml = (g) => `<li class="game g-${esc(g.cls)}">
      <a class="card" href="${esc(g.href)}" data-name="${esc(g.name)}" data-players="${esc(g.players)}" data-tag="${esc(g.tag)}" data-about="${esc(g.about)}">
        <span class="layer base"></span>
        ${layerCls.map((c, i) => `<span class="${c}" aria-hidden="true">${g.art[i]}</span>`).join('')}
        <span class="badge" aria-hidden="true">${g.art[3]}</span>
        <span class="name">${esc(g.name)}</span>
        <span class="tag">${esc(g.tag)}</span>
        <span class="num"><b>${esc(g.count)}</b><i>players</i></span>
        <span class="cta" aria-hidden="true">Tap to play</span>
      </a>
    </li>`;
  const soonHtml = `<li class="game g-soon">
      <div class="card soon" aria-disabled="true">
        <span class="layer base"></span>
        <span class="badge" aria-hidden="true"><svg viewBox="0 0 64 64"><rect x="14" y="28" width="36" height="26" rx="6" fill="currentColor"/><path d="M22 28v-8a10 10 0 0120 0v8" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/><circle cx="32" cy="39" r="4" fill="#1A1A20"/><rect x="30" y="41" width="4" height="8" rx="2" fill="#1A1A20"/></svg></span>
        <span class="name">New Games Coming Soon</span>
        <span class="tag">A new game unlocks every day.</span>
      </div>
    </li>`;
  games.innerHTML = list.map(cardHtml).join('') + (hasHidden ? soonHtml : '');
  const cards = [...games.querySelectorAll('a.card')];
  const items = [...games.children];

  // ---- vertical feed: progress dots + IntersectionObserver fallback for the scroll effect ----
  const rail = document.getElementById('rail');
  const label = (li) => (li.querySelector('.name') || {}).textContent || 'Game';
  rail.innerHTML = items.map((li, i) => `<button type="button" aria-label="${esc(label(li))}"${i ? '' : ' aria-current="true"'}><span></span></button>`).join('');
  const dots = [...rail.children];
  const goTo = (i) => games.scrollTo({ top: items[i].offsetTop, behavior: flat ? 'auto' : 'smooth' });
  dots.forEach((d, i) => d.addEventListener('click', () => goTo(i)));
  if ('IntersectionObserver' in window) {
    const dotIO = new IntersectionObserver((es) => {
      for (const e of es) if (e.isIntersecting) {
        const i = items.indexOf(e.target);
        dots.forEach((d, j) => d.setAttribute('aria-current', String(i === j)));
      }
    }, { root: games, threshold: 0.6 });
    items.forEach((li) => dotIO.observe(li));
    const sda = window.CSS && CSS.supports && CSS.supports('animation-timeline: view()');
    if (!flat && !sda) {
      root.classList.add('io');
      const th = Array.from({ length: 41 }, (_, i) => i / 40);
      const io = new IntersectionObserver((es) => {
        for (const e of es) {
          const li = e.target, rb = e.rootBounds;
          li.style.setProperty('--v', e.intersectionRatio.toFixed(3));
          li.style.setProperty('--dir', rb && e.boundingClientRect.top < rb.top ? '-1' : '1');
        }
      }, { root: games, threshold: th });
      items.forEach((li) => io.observe(li));
    }
  }

  const vtOK = !flat && typeof document.startViewTransition === 'function';

  // ---- spring engine: one rAF loop, runs only while something is moving ----
  const springs = new Set();
  let last = 0, raf = 0;
  function spring(v, k, c) { return { x: v, v: 0, t: v, k, c }; }
  function tick(now) {
    raf = 0;
    const dt = Math.min((now - last) / 1000, 1 / 30);
    last = now;
    let busy = false;
    for (const s of springs) {
      const n = s.k > 0 ? Math.ceil(dt / 0.008) || 1 : 1;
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
  const frames = new Set();
  function wake() {
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }

  // ---- cards ----
  const dev = { x: 0, y: 0, on: false };
  cards.forEach((el, i) => {
    const s = {
      el, rx: spring(0, 220, 14), ry: spring(0, 220, 14), sc: spring(0.92, 260, 11),
      z: spring(0, 260, 13), y: spring(70, 150, 13), hover: false, press: false, pop: false,
      px: 0, py: 0, aim: false, born: false
    };
    el._s = s;
    if (flat) return;
    el.style.opacity = '0';
    s.sc.x = 0.92; s.sc.t = 0.92;
    springs.add(s.rx); springs.add(s.ry); springs.add(s.sc); springs.add(s.z); springs.add(s.y);
    setTimeout(() => { s.born = true; s.y.t = 0; s.sc.t = 1; wake(); }, 90 + i * 110);
  });

  function aim(s) {
    if (s.pop) { s.rx.t = 0; s.ry.t = 0; s.z.t = 90; s.sc.t = 1.07; return; }
    if (s.aim) { s.rx.t = (0.5 - s.py) * 24; s.ry.t = (s.px - 0.5) * 24; }
    else if (dev.on) { s.rx.t = dev.y; s.ry.t = dev.x; }
    else { s.rx.t = 0; s.ry.t = 0; }
    s.z.t = s.press ? -14 : (s.hover || s.aim ? 24 : 0);
    s.sc.t = s.press ? 0.955 : (s.hover || s.aim ? 1.025 : 1);
    wake();
  }
  function paint() {
    for (const el of cards) {
      const s = el._s;
      if (!s.born && !s.pop) continue;
      const o = Math.min(1, Math.max(0, 1 - s.y.x / 50));
      el.style.opacity = o;
      el.style.transform = `perspective(900px) translate3d(0,${s.y.x.toFixed(2)}px,${s.z.x.toFixed(2)}px) rotateX(${s.rx.x.toFixed(2)}deg) rotateY(${s.ry.x.toFixed(2)}deg) scale(${s.sc.x.toFixed(4)})`;
    }
  }
  if (!flat) {
    frames.add(paint);
    // pointer tilt, rAF-throttled: events only store coordinates
    let queued = false;
    const pending = new Set();
    const flush = () => { queued = false; pending.forEach(aim); pending.clear(); };
    const sched = (s) => { pending.add(s); if (!queued) { queued = true; requestAnimationFrame(flush); } };
    cards.forEach((el) => {
      const s = el._s;
      const set = (e) => {
        const r = el.getBoundingClientRect();
        s.px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
        s.py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
      };
      el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { s.hover = true; s.aim = true; set(e); sched(s); } });
      el.addEventListener('pointermove', (e) => { s.aim = true; set(e); sched(s); });
      el.addEventListener('pointerdown', (e) => { s.press = true; s.aim = true; set(e); sched(s); requestOrientation(); });
      const up = () => { s.press = false; sched(s); };
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', () => { s.press = false; s.aim = false; sched(s); });
      el.addEventListener('pointerleave', (e) => { s.hover = false; s.aim = false; s.press = false; sched(s); });
    });

    // device tilt where allowed (iOS needs a gesture-time permission request)
    let asked = false, base = null;
    function onOri(e) {
      if (e.gamma == null) return;
      if (!base) base = { b: e.beta, g: e.gamma };
      dev.on = true;
      dev.x = Math.max(-10, Math.min(10, (e.gamma - base.g) * 0.5));
      dev.y = Math.max(-10, Math.min(10, -(e.beta - base.b) * 0.5));
      for (const el of cards) if (!el._s.aim && !el._s.pop) sched(el._s);
    }
    function requestOrientation() {
      if (asked || !('DeviceOrientationEvent' in window)) return;
      asked = true;
      const D = window.DeviceOrientationEvent;
      if (typeof D.requestPermission === 'function') {
        D.requestPermission().then((r) => { if (r === 'granted') addEventListener('deviceorientation', onOri); }).catch(() => {});
      } else addEventListener('deviceorientation', onOri);
    }
    if (!(window.DeviceOrientationEvent && typeof window.DeviceOrientationEvent.requestPermission === 'function')) {
      requestOrientation();
    } else asked = false;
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
  const swapBadge = (from, to) => { from.style.viewTransitionName = ''; to.style.viewTransitionName = 'gbadge'; };
  function openSheet(card, viaVT) {
    if (isOpen) return;
    isOpen = true; closing = false; opener = card; current = card;
    const g = card.closest('.game').className.match(/g-(\w+)/)[1];
    sheet.dataset.game = g;
    document.getElementById('sheet-name').textContent = card.dataset.name;
    document.getElementById('sheet-players').textContent = card.dataset.players;
    document.getElementById('sheet-about').textContent = card.dataset.about;
    document.getElementById('sheet-badge').innerHTML = card.querySelector('.badge').innerHTML;
    go.href = card.getAttribute('href');
    go.setAttribute('aria-label', 'Play ' + card.dataset.name);
    sheet.hidden = false; scrim.hidden = false;
    home.inert = true; document.body.classList.add('open');
    H = sheet.offsetHeight + 40;
    if (viaVT) {
      sy.x = 0; sheetFrame();
    } else if (flat) {
      sy.x = 0; sheetFrame();
    } else {
      sy.x = H; sy.v = 0; sy.t = 0; sy.k = 280; sy.c = 20;
      springs.add(sy); frames.add(sheetFrame); sheetFrame(); wake();
    }
    sheet.focus({ preventScroll: true });
  }
  function closeSheet(fromDrag) {
    if (!isOpen || closing) return;
    closing = true;
    if (vtOK && fromDrag !== true) {
      const cb = current.querySelector('.badge'), sb = document.getElementById('sheet-badge');
      sb.style.viewTransitionName = 'gbadge';
      document.startViewTransition(() => { swapBadge(sb, cb); finishClose(); })
        .finished.finally(() => { cb.style.viewTransitionName = ''; });
      return;
    }
    popCard(current, false);
    if (flat) { finishClose(); return; }
    sy.t = H + 20; sy.k = 220; sy.c = 30;
    springs.add(sy); wake();
  }
  function finishClose() {
    springs.delete(sy); frames.delete(sheetFrame);
    sheet.hidden = true; scrim.hidden = true;
    home.inert = false; document.body.classList.remove('open');
    isOpen = false; closing = false;
    popCard(current, false);
    if (opener) opener.focus({ preventScroll: true });
  }
  function popCard(card, on) {
    if (flat || !card) return;
    const s = card._s; s.pop = on; s.press = false; s.aim = false; s.hover = false;
    if (on) { s.rx.t = 0; s.ry.t = 0; s.z.t = 90; s.sc.t = 1.07; wake(); } else aim(s);
  }

  function activate(card) {
    if (vtOK && !isOpen) {
      const cb = card.querySelector('.badge'), sb = document.getElementById('sheet-badge');
      cb.style.viewTransitionName = 'gbadge';
      document.startViewTransition(() => { openSheet(card, true); swapBadge(cb, sb); })
        .finished.finally(() => { sb.style.viewTransitionName = ''; });
      return;
    }
    if (flat) { openSheet(card); return; }
    popCard(card, true);
    setTimeout(() => openSheet(card), 200);
  }
  cards.forEach((el) => {
    el.setAttribute('role', 'button');
    el.addEventListener('click', (e) => { e.preventDefault(); activate(el); });
    el.addEventListener('keydown', (e) => { if (e.key === ' ') { e.preventDefault(); activate(el); } });
  });
  grab.addEventListener('click', closeSheet);
  scrim.addEventListener('click', closeSheet);
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeSheet();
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

  // restore a popped card when the page returns from a game (bfcache)
  addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    if (isOpen) finishClose();
    popCard(current, false);
  });
})();
