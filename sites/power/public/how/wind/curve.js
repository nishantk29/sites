// The wind page's power curve: drag the wind speed, or sweep it once, and watch the output.
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  function $(id) { return document.getElementById(id); }
  function el(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  /* ---------- the power curve ---------- */
  function curve() {
    var fig = $('wnd-curve');
    if (!fig) return;
    var X0 = 70, X1 = 770, Y0 = 280, YT = 100;
    var CUTIN = 0.14, RATED = 0.5, CUTOUT = 0.86; // positions on the chart's wind axis (a shape, not one turbine's speeds)
    var range = $('wnd-speed'), playBtn = $('wnd-curve-play'), out = $('wnd-curve-out');
    var path = $('wnd-curve-path'), doneP = $('wnd-curve-done'), dot = $('wnd-curve-dot');

    function power(v) {
      if (v < CUTIN || v >= CUTOUT) return 0;
      if (v >= RATED) return 1;
      // the cube law, scaled to meet full output at rated speed
      var a = Math.pow(v, 3), lo = Math.pow(CUTIN, 3), hi = Math.pow(RATED, 3);
      return (a - lo) / (hi - lo);
    }
    var px = function (v) { return X0 + (X1 - X0) * v; };
    var py = function (p) { return Y0 - (Y0 - YT) * p; };
    function pathTo(v) {
      var d = '', x, prev = null;
      for (x = 0; x <= v + 1e-9; x += 0.005) {
        var p = power(x);
        // draw the drop at cut-out as a vertical line, not a slope
        if (prev !== null && prev > 0.5 && p === 0) d += ' L ' + px(x).toFixed(1) + ' ' + py(prev).toFixed(1);
        d += (d ? ' L ' : 'M ') + px(x).toFixed(1) + ' ' + py(p).toFixed(1);
        prev = p;
      }
      return d;
    }
    path.setAttribute('d', pathTo(1));
    // named points on the curve
    var pts = $('wnd-curve-pts');
    [[CUTIN, 0, 'Cut-in', 'start', 14, -18], [RATED, 1, 'Rated', 'middle', 0, -22], [CUTOUT, 1, 'Cut-out', 'middle', 0, -22]].forEach(function (c) {
      var g = el('g', { class: 'pt' }, pts);
      el('circle', { cx: px(c[0]), cy: py(c[1]), r: 7 }, g);
      var t = el('text', { x: px(c[0]) + c[4], y: py(c[1]) + c[5], 'text-anchor': c[3] }, g);
      t.textContent = c[2];
    });

    function zone(v) {
      if (v < CUTIN) return ['Below cut-in', 'too little wind; the rotor idles and makes no power.'];
      if (v < RATED) return ['Between cut-in and rated', 'output climbs fast as the wind picks up.'];
      if (v < CUTOUT) return ['Above rated', 'full output; the blades turn to spill the extra wind.'];
      return ['Past cut-out', 'storm wind; the turbine stops and locks its rotor for safety.'];
    }
    function render(v) {
      doneP.setAttribute('d', pathTo(v));
      dot.setAttribute('cx', px(v).toFixed(1));
      dot.setAttribute('cy', py(power(v)).toFixed(1));
      var z = zone(v);
      range.value = Math.round(v * 100);
      range.setAttribute('aria-valuetext', z[0]);
      out.textContent = '';
      var b = document.createElement('strong'); b.textContent = z[0] + ':';
      out.appendChild(b); out.appendChild(document.createTextNode(' ' + z[1]));
    }
    var v = +range.value / 100, playing = false, raf = 0, last = 0, played = false;
    function tick(now) {
      if (!playing) return;
      v += Math.min(0.05, (now - last) / 1000) * 0.12; last = now;
      if (v >= 1) { v = 1; render(v); stop(); return; }
      render(v);
      raf = requestAnimationFrame(tick);
    }
    function start() {
      if (reduce.matches) return;
      if (v >= 1) v = 0;
      playing = true; played = true; last = performance.now();
      playBtn.textContent = 'Pause'; playBtn.setAttribute('aria-label', 'Pause the sweep');
      raf = requestAnimationFrame(tick);
    }
    function stop() {
      playing = false; cancelAnimationFrame(raf);
      playBtn.textContent = 'Sweep the wind'; playBtn.setAttribute('aria-label', 'Sweep the wind speed');
    }
    playBtn.addEventListener('click', function () { if (playing) stop(); else start(); });
    range.addEventListener('input', function () { stop(); v = +range.value / 100; render(v); });
    function controls() { playBtn.hidden = reduce.matches; if (reduce.matches) stop(); }
    if (reduce.addEventListener) reduce.addEventListener('change', controls);
    controls();
    render(v);
    if (!reduce.matches && 'IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting && !played) { io.disconnect(); v = 0; start(); }
      }, { threshold: 0.5 });
      io.observe(fig);
    }
  }

  function init() { curve(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
