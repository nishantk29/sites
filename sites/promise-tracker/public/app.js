// Progressive enhancement only. Without this file every page works: filters
// submit as GET params and are applied on the server. This mirrors
// src/filters.js using the rows' data-* attributes.
(function () {
  'use strict';

  // ---- home: "Scored only" applies at once (without JS, the Filter button submits it) ----
  var peopleForm = document.querySelector('[data-people-form]');
  if (peopleForm) {
    var auto = peopleForm.querySelector('[data-autosubmit]');
    if (auto) auto.addEventListener('change', function () { peopleForm.submit(); });
  }

  // ---- photos: a portrait that fails to load becomes initials (cards) or is hidden (page header) ----
  function photoFailed(img) {
    var initials = img.getAttribute('data-initials');
    var box = img.parentNode;
    if (initials && box) {
      var span = document.createElement('span');
      span.className = 'nk-official__initials';
      span.setAttribute('aria-hidden', 'true');
      span.textContent = initials;
      box.parentNode.replaceChild(span, box);
    } else {
      var frame = img.closest('.hero__portrait');
      if (frame) frame.hidden = true;
    }
  }
  Array.prototype.forEach.call(document.querySelectorAll('img[data-initials], .hero__portrait img'), function (img) {
    if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) photoFailed(img);
    else img.addEventListener('error', function () { photoFailed(img); });
  });

  // ---- a link to anything inside a closed disclosure row opens the row (and any row around it) ----
  function openAround(el) {
    for (var d = el && el.closest && el.closest('details'); d; d = d.parentElement && d.parentElement.closest('details')) d.open = true;
  }
  function openHash() {
    if (!location.hash || location.hash.length < 2) return;
    var el;
    try { el = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (e) { return; }
    if (!el) return;
    openAround(el);
    if (el.tagName === 'DETAILS') el.open = true;
  }
  window.addEventListener('hashchange', function () { openHash(); var el = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (el && el.scrollIntoView) el.scrollIntoView(); });
  openHash();
  if (location.hash.length > 1) { var hashEl = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (hashEl && hashEl.scrollIntoView) hashEl.scrollIntoView(); }
  // In-page links (such as a promise linking to another one) open what they point into.
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || a.getAttribute('href').length < 2) return;
    var el = document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1)));
    if (el) openAround(el);
  });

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
      section: form.elements.section ? form.elements.section.value : ''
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

  var empty = document.querySelector('[data-empty]');
  var noun = (counter && counter.getAttribute('data-noun')) || 'promises';
  var apply_btn = form.querySelector('[data-apply]');
  // Filters apply as you type, so the Apply button is only needed without this script.
  if (apply_btn) apply_btn.hidden = true;
  var lastText = counter ? counter.textContent : '';
  // Each section shows its first STEP matching rows; Show more adds STEP at a time. 0 means show everything.
  var STEP = Number(counter && counter.getAttribute('data-step')) || 0;
  var limits = {};
  function limitOf(id) { return STEP ? (limits[id] || STEP) : Infinity; }
  var nsShown = {};
  function apply(keepLimits) {
    if (keepLimits !== true) { limits = {}; nsShown = {}; }
    var f = values();
    var shown = 0;
    var collapse = !f.status && !f.q && STEP > 0;
    blocks.forEach(function (block) {
      var id = block.getAttribute('data-section-block');
      var items = block.querySelectorAll('[data-item]');
      var limit = limitOf(id);
      var okc = 0, nsn = 0;
      Array.prototype.forEach.call(items, function (row) {
        if (!matches(row, f)) { row.hidden = true; return; }
        if (collapse && row.getAttribute('data-status') === 'not_started') { nsn++; row.hidden = !nsShown[id]; return; }
        row.hidden = okc >= limit;
        okc++;
      });
      var visible = okc + nsn;
      shown += visible;
      block.hidden = Boolean(f.section && f.section !== id) || visible === 0;
      var sc = block.querySelector('[data-section-count]');
      if (sc) sc.textContent = visible === items.length ? String(items.length) : visible + ' of ' + items.length;
      var more = block.querySelector('[data-more]');
      if (more) {
        var left = okc - Math.min(okc, limit);
        more.hidden = left <= 0;
        more.textContent = 'Show ' + Math.min(STEP, left) + ' more';
      }
      var ns = block.querySelector('[data-ns]');
      if (ns) { ns.hidden = nsn === 0 || Boolean(nsShown[id]); ns.textContent = 'Show ' + nsn + ' not started'; }
    });
    if (empty) empty.hidden = shown > 0;
    if (clear) clear.hidden = !(f.q || f.topic || f.status || f.section);
    // Rows on screen against the whole list; when more rows pass the filters than the screen shows, say how many.
    var onScreen = rows.filter(function (r) { return !r.hidden; }).length;
    var word = rows.length === 1 ? noun.replace(/s$/, '') : noun;
    var text = onScreen === rows.length
      ? (rows.length === 1 ? 'Showing the 1 ' + word + '.' : 'Showing all ' + rows.length + ' ' + word + '.')
      : 'Showing ' + onScreen + ' of ' + rows.length + ' ' + word + '.' + (shown > onScreen && shown < rows.length ? ' ' + shown + ' match.' : '');
    if (counter && text !== lastText) { counter.textContent = text; lastText = text; }

    var params = new URLSearchParams();
    ['q', 'topic', 'status', 'section'].forEach(function (k) { if (f[k]) params.set(k, f[k]); });
    if (!STEP) params.set('show', 'all');
    var qs = params.toString();
    var url = location.pathname + (qs ? '?' + qs : '') + location.hash;
    if (url !== location.pathname + location.search + location.hash) history.replaceState(null, '', url);
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-more]'), function (more) {
    more.addEventListener('click', function (e) {
      e.preventDefault();
      var block = more.closest('[data-section-block]');
      var id = block.getAttribute('data-section-block');
      var first = block.querySelectorAll('[data-item]:not([hidden])').length;
      limits[id] = limitOf(id) + STEP;
      apply(true);
      // Focus the first newly shown row, so keyboard and screen reader users carry on from there.
      var next = block.querySelectorAll('[data-item]:not([hidden])')[first];
      var link = next && next.querySelector('summary');
      if (link) link.focus();
    });
  });

  Array.prototype.forEach.call(document.querySelectorAll('[data-ns]'), function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      var block = btn.closest('[data-section-block]');
      var id = block.getAttribute('data-section-block');
      var first = block.querySelectorAll('[data-item]:not([hidden])').length;
      nsShown[id] = true;
      apply(true);
      var next = block.querySelectorAll('[data-item]:not([hidden])')[first];
      var sum = next && next.querySelector('summary');
      if (sum) sum.focus();
    });
  });

  // Status chips set the status filter (without this script they are plain links).
  var statusInput = form.elements.status;
  Array.prototype.forEach.call(form.querySelectorAll('[data-chip]'), function (chip) {
    chip.addEventListener('click', function (e) {
      e.preventDefault();
      statusInput.value = chip.getAttribute('data-chip');
      Array.prototype.forEach.call(form.querySelectorAll('[data-chip]'), function (c) {
        if (c === chip) c.setAttribute('aria-current', 'true'); else c.removeAttribute('aria-current');
      });
      apply();
    });
  });

  // A link to a row that is past the Show more point (from another row's details, or a shared URL) shows it.
  function revealHash() {
    var id = decodeURIComponent(location.hash.slice(1));
    var row = id && document.getElementById(id);
    if (row && row.hasAttribute('data-item')) { var d = row.querySelector('details'); if (d) d.open = true; }
    if (!row || !row.hasAttribute('data-item') || !row.hidden || !matches(row, values())) return;
    var block = row.closest('[data-section-block]');
    var bid = block.getAttribute('data-section-block');
    var f = values();
    if (!f.status && !f.q && row.getAttribute('data-status') === 'not_started') nsShown[bid] = true;
    else {
      var list = Array.prototype.filter.call(block.querySelectorAll('[data-item]'), function (r) { return matches(r, f) && !(!f.status && !f.q && r.getAttribute('data-status') === 'not_started'); });
      limits[bid] = Math.max(limitOf(bid), Math.ceil((list.indexOf(row) + 1) / STEP) * STEP);
    }
    apply(true);
    row.scrollIntoView();
  }
  window.addEventListener('hashchange', revealHash);
  apply(true);
  revealHash();

  var timer;
  form.addEventListener('input', function (e) {
    if (e.target && e.target.name === 'q') { clearTimeout(timer); timer = setTimeout(apply, 120); }
  });
  form.addEventListener('change', apply);
  form.addEventListener('submit', function (e) { e.preventDefault(); apply(); });
  function reset(e) {
    e.preventDefault();
    form.reset();
    Array.prototype.forEach.call(form.querySelectorAll('[data-chip]'), function (c) { if (c.getAttribute('data-chip') === '') c.setAttribute('aria-current', 'true'); else c.removeAttribute('aria-current'); });
    ['q', 'topic', 'status', 'section'].forEach(function (k) { if (form.elements[k]) form.elements[k].value = ''; });
    apply();
    var fd = form.querySelector('details');
    if (fd) fd.open = true;
    form.elements.q.focus();
  }
  if (clear) clear.addEventListener('click', reset);
  var clearEmpty = document.querySelector('[data-clear-empty]');
  if (clearEmpty) clearEmpty.addEventListener('click', reset);
})();
