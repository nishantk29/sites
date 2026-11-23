// iOS official/promise page behaviour: hero↔grid, popovers, pull-up, reduced motion.
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var shell = document.querySelector('.ios-shell');
  var main = shell && shell.hasAttribute('data-view') ? shell : document.querySelector('[data-view]');

  function transition(fn) {
    if (reduce || !document.startViewTransition) { fn(); return; }
    document.startViewTransition(fn);
  }

  // Hero ↔ grid. The grid gets its own history entry so browser back and the
  // iOS edge swipe reverse the transition instead of leaving the page.
  function show(name) {
    if (!main || main.getAttribute('data-view') === name) return;
    transition(function () {
      main.setAttribute('data-view', name);
      window.scrollTo(0, 0);
    });
  }

  document.querySelectorAll('[data-go-grid]').forEach(function (el) {
    el.addEventListener('click', function (e) {
      e.preventDefault();
      try { history.pushState({ view: 'grid' }, '', '#promises'); } catch (err) { /* ignore */ }
      show('grid');
    });
  });
  document.querySelectorAll('[data-go-hero]').forEach(function (el) {
    el.addEventListener('click', function (e) {
      e.preventDefault();
      if (history.state && history.state.view === 'grid') { history.back(); return; }
      try { history.replaceState({ view: 'hero' }, '', location.pathname + location.search); } catch (err) { /* ignore */ }
      show('hero');
    });
  });
  window.addEventListener('popstate', function () {
    show(location.hash === '#promises' ? 'grid' : 'hero');
  });
  if (main && location.hash === '#promises') main.setAttribute('data-view', 'grid');

  // Stage groups are collapsed <details> (390). At desktop widths they start open
  // so the page stays filled; a summary tap still toggles each one.
  if (window.matchMedia && window.matchMedia('(min-width: 1024px)').matches) {
    document.querySelectorAll('details.ios-group').forEach(function (d) { d.open = true; });
  }

  // Popover: anchored above its single trigger (the pill), scale .9→1 from the
  // caret, 200ms ease-out. Closed state is `hidden`, so its links leave the tab order.
  var openPop = null, openBtn = null;
  function closePop(focusBack) {
    if (!openPop) return;
    var pop = openPop, btn = openBtn;
    pop.classList.remove('is-on');
    if (btn) btn.setAttribute('aria-expanded', 'false');
    openPop = null; openBtn = null;
    setTimeout(function () { if (!pop.classList.contains('is-on')) pop.hidden = true; }, reduce ? 0 : 200);
    if (focusBack && btn) btn.focus();
  }
  function openPopFor(btn, pop) {
    closePop(false);
    pop.hidden = false;
    // Force a style flush so the scale/opacity transition runs from the closed state.
    void pop.offsetWidth;
    pop.classList.add('is-on');
    btn.setAttribute('aria-expanded', 'true');
    openPop = pop; openBtn = btn;
    var first = pop.querySelector('a');
    if (first) first.focus({ preventScroll: true });
  }
  document.querySelectorAll('[data-pop]').forEach(function (btn) {
    var pop = document.getElementById(btn.getAttribute('data-pop'));
    if (!pop) return;
    pop.hidden = true;
    pop.classList.add('ios-pop--float');
    btn.setAttribute('role', 'button');
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (openPop === pop) closePop(false); else openPopFor(btn, pop);
    });
    pop.addEventListener('click', function (e) { e.stopPropagation(); });
  });
  document.addEventListener('click', function () { closePop(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closePop(true);
  });

  // Item page: the header title fades in once the h1 has scrolled under the header.
  var watched = document.querySelector('[data-title-watch]');
  var header = document.querySelector('.ios-header');
  if (watched && header && 'IntersectionObserver' in window) {
    header.classList.add('ios-header--watch');
    new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        header.classList.toggle('ios-header--titled', !en.isIntersecting && en.boundingClientRect.top < 120);
      });
    }, { rootMargin: '-100px 0px 0px 0px', threshold: 0 }).observe(watched);
  }

  // Pull up for the next official. The peek is a real link (desktop, keyboard,
  // reduced motion). On touch, at the end of the page, the block follows the
  // finger with rubber-band resistance and springs back; far enough, it navigates.
  var wrap = document.querySelector('.ios-peek-wrap[data-next]');
  if (wrap && !reduce) {
    var startY = 0, pulling = false, dy = 0;
    var THRESHOLD = 140;
    function atEnd() {
      var doc = document.documentElement;
      return window.scrollY + window.innerHeight >= doc.scrollHeight - 4;
    }
    function release() {
      wrap.classList.remove('is-pulling', 'is-armed');
      wrap.style.transform = '';
    }
    window.addEventListener('touchstart', function (e) {
      if (!atEnd() || e.touches.length !== 1) return;
      startY = e.touches[0].clientY;
      dy = 0;
      pulling = true;
    }, { passive: true });
    window.addEventListener('touchmove', function (e) {
      if (!pulling) return;
      dy = Math.max(0, startY - e.touches[0].clientY);
      if (dy > 0) wrap.classList.add('is-pulling');
      // Resistance grows with distance, like UIScrollView's rubber band.
      var t = dy * 0.4 / (1 + dy / 600);
      wrap.style.transform = 'translateY(' + (-t).toFixed(1) + 'px)';
      wrap.classList.toggle('is-armed', dy > THRESHOLD);
    }, { passive: true });
    function end() {
      if (!pulling) return;
      pulling = false;
      var go = dy > THRESHOLD;
      release();
      if (go) location.href = wrap.getAttribute('href');
    }
    window.addEventListener('touchend', end);
    window.addEventListener('touchcancel', function () { pulling = false; release(); });
  }
})();
