// The battery page's price curve: pick an hour and see what the battery does then. The shape is illustrative.
(function () {
  'use strict';
  var V = [0.35, 0.32, 0.3, 0.3, 0.32, 0.4, 0.55, 0.62, 0.52, 0.38, 0.25, 0.17, 0.13, 0.12, 0.15, 0.24, 0.42, 0.68, 0.92, 1, 0.86, 0.66, 0.5, 0.4, 0.35];
  var x = function (h) { return (40 + (h * 560) / 24).toFixed(1); }, y = function (v) { return (170 - v * 130).toFixed(1); };
  function $(id) { return document.getElementById(id); }
  function name(h) { return h === 0 ? 'midnight' : h === 12 ? 'noon' : (h % 12) + (h < 12 ? ' am' : ' pm'); }
  function doing(h) {
    if (h >= 10 && h < 14) return 'cheap power; the battery charges.';
    if (h >= 14 && h < 17) return 'the battery is full and holds.';
    if (h >= 17 && h < 21) return 'high prices; the battery sells.';
    return 'the battery waits.';
  }
  function init() {
    var range = $('price-hour');
    if (!range) return;
    $('price-curve').setAttribute('d', V.map(function (v, h) { return (h ? 'L' : 'M') + x(h) + ' ' + y(v); }).join(''));
    function show() {
      var h = +range.value;
      $('price-cursor').setAttribute('x1', x(h)); $('price-cursor').setAttribute('x2', x(h));
      $('price-dot').setAttribute('cx', x(h)); $('price-dot').setAttribute('cy', y(V[h]));
      range.setAttribute('aria-valuetext', name(h));
      var out = $('price-out'), b = document.createElement('strong');
      b.textContent = name(h) + ':';
      out.textContent = '';
      out.appendChild(b); out.appendChild(document.createTextNode(' ' + doing(h)));
    }
    range.addEventListener('input', show);
    show();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
