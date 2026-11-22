// Progressive enhancement only. Without this file every page works: filters
// submit as GET params and are applied on the server. This mirrors
// src/filters.js using the rows' data-* attributes.
(function () {
  'use strict';
  var root = document.documentElement;

  // ---- theme toggle ----
  var toggle = document.querySelector('[data-theme-toggle]');
  var media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function effectiveTheme() {
    var t = root.getAttribute('data-theme');
    if (t === 'light' || t === 'dark') return t;
    return media && media.matches ? 'dark' : 'light';
  }
  function syncToggle() {
    if (!toggle) return;
    var dark = effectiveTheme() === 'dark';
    toggle.setAttribute('aria-pressed', dark ? 'true' : 'false');
    toggle.textContent = 'Dark';
  }
  if (toggle) {
    toggle.hidden = false;
    syncToggle();
    toggle.addEventListener('click', function () {
      var next = effectiveTheme() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) { /* ignore */ }
      syncToggle();
    });
    if (media && media.addEventListener) media.addEventListener('change', syncToggle);
  }

  // ---- home: narrow the tracked-people list as you type (the form still submits) ----
  var nameForm = document.querySelector('[data-name-search]');
  if (nameForm) {
    var people = Array.prototype.slice.call(document.querySelectorAll('[data-person]'));
    var none = document.querySelector('[data-people-none]');
    var fold = function (s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); };
    nameForm.elements.q.addEventListener('input', function () {
      var terms = fold(nameForm.elements.q.value).split(/\s+/).filter(Boolean);
      var shown = 0;
      people.forEach(function (row) {
        var hay = row.getAttribute('data-name') || '';
        var ok = terms.every(function (t) { return hay.indexOf(t) >= 0; });
        row.hidden = !ok;
        if (ok) shown++;
      });
      if (none) none.hidden = shown > 0;
    });
  }

  // ---- filters ----
  var form = document.querySelector('[data-filter-form]');
  if (!form) return;
  var rows = Array.prototype.slice.call(document.querySelectorAll('[data-item]'));
  var blocks = Array.prototype.slice.call(document.querySelectorAll('[data-section-block]'));
  var counter = document.querySelector('[data-result-count]');
  var clear = form.querySelector('[data-clear]');

  function values() {
    return {
      q: form.elements.q.value.trim().slice(0, 100),
      topic: form.elements.topic.value,
      status: form.elements.status.value,
      section: form.elements.section.value
    };
  }

  function matches(row, f) {
    if (f.section && row.getAttribute('data-section') !== f.section) return false;
    if (f.status && row.getAttribute('data-status') !== f.status) return false;
    if (f.topic && (' ' + row.getAttribute('data-topics') + ' ').indexOf(' ' + f.topic + ' ') < 0) return false;
    if (f.q) {
      var hay = row.getAttribute('data-search') || '';
      var terms = f.q.toLowerCase().split(/\s+/);
      for (var i = 0; i < terms.length; i++) if (terms[i] && hay.indexOf(terms[i]) < 0) return false;
    }
    return true;
  }

  var lastText = counter ? counter.textContent : '';
  function apply() {
    var f = values();
    var shown = 0;
    rows.forEach(function (row) {
      var ok = matches(row, f);
      row.hidden = !ok;
      if (ok) shown++;
    });
    blocks.forEach(function (block) {
      var id = block.getAttribute('data-section-block');
      block.hidden = Boolean(f.section && f.section !== id);
      var items = block.querySelectorAll('[data-item]');
      var visible = block.querySelectorAll('[data-item]:not([hidden])').length;
      var empty = block.querySelector('[data-empty]');
      if (empty && items.length) empty.hidden = visible > 0;
      var sc = block.querySelector('[data-section-count]');
      if (sc) {
        var total = items.length;
        var noun = total === 1 ? 'item' : 'items';
        sc.textContent = visible === total ? total + ' ' + noun : visible + ' of ' + total + ' ' + noun;
      }
    });
    var text = shown === rows.length ? 'Showing all ' + rows.length + ' items.' : 'Showing ' + shown + ' of ' + rows.length + ' items.';
    if (counter && text !== lastText) { counter.textContent = text; lastText = text; }

    var params = new URLSearchParams();
    ['q', 'topic', 'status', 'section'].forEach(function (k) { if (f[k]) params.set(k, f[k]); });
    var qs = params.toString();
    var url = location.pathname + (qs ? '?' + qs : '') + location.hash;
    if (url !== location.pathname + location.search + location.hash) history.replaceState(null, '', url);
  }

  var timer;
  form.addEventListener('input', function (e) {
    if (e.target && e.target.name === 'q') { clearTimeout(timer); timer = setTimeout(apply, 120); }
  });
  form.addEventListener('change', apply);
  form.addEventListener('submit', function (e) { e.preventDefault(); apply(); });
  if (clear) {
    clear.addEventListener('click', function (e) {
      e.preventDefault();
      form.reset();
      ['q', 'topic', 'status', 'section'].forEach(function (k) { form.elements[k].value = ''; });
      apply();
      form.elements.q.focus();
    });
  }
})();
