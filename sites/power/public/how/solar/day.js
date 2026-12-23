// The solar page's day curve: pick a time of day, add a passing cloud, or play the day through.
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

  /* ---------- the day curve ---------- */
  function day() {
    var fig = $('sol-day');
    if (!fig) return;
    var X0 = 70, X1 = 770, Y0 = 280, YTOP = 120; // full output reaches the upper grid line
    var range = $('sol-hour'), cloudBox = $('sol-cloud'), playBtn = $('sol-day-play'), out = $('sol-day-out');
    var area = $('sol-day-area'), curve = $('sol-day-curve'), clear = $('sol-day-clear'), dot = $('sol-day-dot');
    var sun = $('sol-day-sun'), cloud = $('sol-day-cloud');
    var CLOUD_A = 13.25, CLOUD_B = 14.75; // the cloud's window, in hours (an illustration)

    function sky(h) { return h <= 6 || h >= 18 ? 0 : Math.pow(Math.sin((h - 6) / 12 * Math.PI), 1.3); }
    function shade(h) {
      if (!cloudBox.checked) return 1;
      if (h < CLOUD_A - 0.25 || h > CLOUD_B + 0.25) return 1;
      if (h < CLOUD_A) return 1 - 0.7 * (h - (CLOUD_A - 0.25)) / 0.25;
      if (h > CLOUD_B) return 0.3 + 0.7 * (h - CLOUD_B) / 0.25;
      return 0.3;
    }
    function out_(h) { return sky(h) * shade(h); }
    function px(h) { return X0 + (X1 - X0) * h / 24; }
    function py(v) { return Y0 - (Y0 - YTOP) * v; }
    function label(h) {
      var hr = Math.floor(h), m = Math.round((h - hr) * 60);
      var ap = hr >= 12 && hr < 24 ? 'pm' : 'am';
      var h12 = hr % 12 === 0 ? 12 : hr % 12;
      if (hr === 0 || hr === 24) return m ? '12:' + (m < 10 ? '0' : '') + m + ' am' : 'Midnight';
      if (hr === 12 && !m) return 'Noon';
      return h12 + (m ? ':' + (m < 10 ? '0' : '') + m : '') + ' ' + ap;
    }
    function words(h) {
      var v = out_(h), s = sky(h);
      if (s === 0) return h < 12 ? 'dark, so no output yet.' : 'dark, so no output.';
      if (cloudBox.checked && shade(h) < 0.9) return 'a cloud covers the sun and output drops sharply, then comes back as it passes.';
      if (v > 0.85) return 'near full output.';
      if (v > 0.5) return h < 12 ? 'output climbing as the sun rises.' : 'output easing off as the sun sinks.';
      return h < 12 ? 'low sun, low output.' : 'low sun, output fading.';
    }
    function pathTo(h, closed) {
      var d = 'M ' + X0 + ' ' + Y0, x;
      for (x = 0; x <= h + 1e-9; x += 0.125) d += ' L ' + px(x).toFixed(1) + ' ' + py(out_(x)).toFixed(1);
      d += ' L ' + px(h).toFixed(1) + ' ' + py(out_(h)).toFixed(1);
      if (closed) d += ' L ' + px(h).toFixed(1) + ' ' + Y0 + ' Z';
      return d;
    }
    function drawClear() {
      var d = '', x;
      for (x = 0; x <= 24; x += 0.25) d += (x ? ' L ' : 'M ') + px(x).toFixed(1) + ' ' + py(sky(x)).toFixed(1);
      clear.setAttribute('d', cloudBox.checked ? d : '');
    }
    function render(h) {
      area.setAttribute('d', pathTo(h, true));
      curve.setAttribute('d', pathTo(h, false));
      dot.setAttribute('cx', px(h).toFixed(1));
      dot.setAttribute('cy', py(out_(h)).toFixed(1));
      // the sun follows an arc above the chart and sets below the axis at night
      var a = (h - 6) / 12;
      var up = a >= 0 && a <= 1;
      sun.setAttribute('cx', px(h).toFixed(1));
      sun.setAttribute('cy', up ? (100 - 70 * Math.sin(a * Math.PI)).toFixed(1) : '-40');
      var inWin = cloudBox.checked && h > CLOUD_A - 1.5 && h < CLOUD_B + 1.5;
      cloud.setAttribute('class', inWin ? '' : 'is-off');
      // the cloud drifts across the sun: right of it before the window, over it during, left of it after
      var mid = (CLOUD_A + CLOUD_B) / 2;
      cloud.setAttribute('transform', inWin && up
        ? 'translate(' + (px(h) + (mid - h) * 50 - 8).toFixed(1) + ' ' + (100 - 70 * Math.sin(a * Math.PI) + 8).toFixed(1) + ')'
        : 'translate(-200 -200)');
      range.value = h;
      range.setAttribute('aria-valuetext', label(h));
      out.innerHTML = '';
      var b = document.createElement('strong'); b.textContent = label(h) + ':';
      out.appendChild(b); out.appendChild(document.createTextNode(' ' + words(h)));
    }

    var playing = false, raf = 0, last = 0, hour = +range.value, played = false;
    var HOURS_PER_SEC = 2.4;
    function tick(now) {
      if (!playing) return;
      hour += Math.min(0.05, (now - last) / 1000) * HOURS_PER_SEC; last = now;
      if (hour >= 24) { hour = 24; render(hour); stop(); return; }
      render(hour);
      raf = requestAnimationFrame(tick);
    }
    function start() {
      if (reduce.matches) return;
      if (hour >= 24) hour = 0;
      playing = true; played = true; last = performance.now();
      playBtn.textContent = 'Pause'; playBtn.setAttribute('aria-label', 'Pause the day');
      raf = requestAnimationFrame(tick);
    }
    function stop() {
      playing = false; cancelAnimationFrame(raf);
      playBtn.textContent = 'Play the day'; playBtn.setAttribute('aria-label', 'Play the day');
    }
    playBtn.addEventListener('click', function () { if (playing) stop(); else start(); });
    range.addEventListener('input', function () { stop(); hour = +range.value; render(hour); });
    cloudBox.addEventListener('change', function () { drawClear(); render(hour); });
    function controls() { playBtn.hidden = reduce.matches; if (reduce.matches) stop(); }
    if (reduce.addEventListener) reduce.addEventListener('change', controls);
    controls();
    drawClear();
    render(hour);
    // play the day once, the first time the chart scrolls into view
    if (!reduce.matches && 'IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting && !played) { io.disconnect(); hour = 0; start(); }
      }, { threshold: 0.5 });
      io.observe(fig);
    }
  }

  function init() { day(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
