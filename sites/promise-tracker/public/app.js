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

  // ---- photos: a portrait that fails to load becomes initials (cards) or is hidden (page hero) ----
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
      var fig = img.closest('figure');
      if (fig) fig.hidden = true;
    }
  }
  Array.prototype.forEach.call(document.querySelectorAll('img[data-initials], .hero__photo img'), function (img) {
    if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) photoFailed(img);
    else img.addEventListener('error', function () { photoFailed(img); });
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
      var items = block.querySelectorAll('[data-item]');
      var visible = block.querySelectorAll('[data-item]:not([hidden])').length;
      block.hidden = Boolean(f.section && f.section !== id) || visible === 0;
      var sc = block.querySelector('[data-section-count]');
      if (sc) sc.textContent = visible === items.length ? String(items.length) : visible + ' of ' + items.length;
    });
    if (empty) empty.hidden = shown > 0;
    if (clear) clear.hidden = !(f.q || f.topic || f.status || f.section);
    var word = rows.length === 1 ? noun.replace(/s$/, '') : noun;
    var text = shown === rows.length
      ? (rows.length === 1 ? 'Showing the 1 ' + word + '.' : 'Showing all ' + rows.length + ' ' + word + '.')
      : 'Showing ' + shown + ' of ' + rows.length + ' ' + word + '.';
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
  function reset(e) {
    e.preventDefault();
    form.reset();
    ['q', 'topic', 'status', 'section'].forEach(function (k) { if (form.elements[k]) form.elements[k].value = ''; });
    apply();
    form.elements.q.focus();
  }
  if (clear) clear.addEventListener('click', reset);
  var clearEmpty = document.querySelector('[data-clear-empty]');
  if (clearEmpty) clearEmpty.addEventListener('click', reset);
})();
