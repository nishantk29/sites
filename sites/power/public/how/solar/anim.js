// Solar explainer animation. The HTML is the full static diagram; this script adds the motion and the step controls.
// Motion plays the five steps once and stops on the last (nothing loops forever). Under prefers-reduced-motion it
// draws one still frame per step and hides Play and Replay. Only SVG attributes and class names change, never inline
// style attributes, so the page keeps working under the site's content security policy.
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var STEP_MS = 4200;
  var STEPS = 5;

  function $(id) { return document.getElementById(id); }
  function el(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  /* ---------- the flow diagram ---------- */
  function flow() {
    var root = document.querySelector('.sol');
    var fig = $('sol-flow');
    if (!root || !fig) return;
    var parts = fig.querySelectorAll('.part');
    var marks = fig.querySelectorAll('.mk');
    var stepBtns = document.querySelectorAll('#sol-steps [data-go]');
    var playBtn = $('sol-play'), replayBtn = $('sol-replay'), prevBtn = $('sol-prev'), nextBtn = $('sol-next');
    var capN = $('sol-cap-n'), capT = $('sol-cap-t'), capD = $('sol-cap-d');
    var geo = JSON.parse(fig.querySelector('svg').getAttribute('data-geo'));
    var sunG = $('sol-sun');

    // a point at share f (0..1) along a screen polyline
    function along(pts, f) {
      var len = 0, j, segs = [];
      for (j = 1; j < pts.length; j++) { var d = Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]); segs.push(d); len += d; }
      var want = f * len;
      for (j = 0; j < segs.length; j++) {
        if (want <= segs[j] || j === segs.length - 1) { var s = segs[j] ? Math.min(1, want / segs[j]) : 0; return [pts[j][0] + (pts[j + 1][0] - pts[j][0]) * s, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * s]; }
        want -= segs[j];
      }
      return pts[pts.length - 1];
    }

    // particles: photons from the sun to the modules, electrons down the DC run, charge that swings back and forth on
    // the AC run, and pulses of energy along the overhead conductors
    var photons = [], electrons = [], acs = [], pulses = [], i;
    for (i = 0; i < geo.panels.length; i++) photons.push({ n: el('circle', { r: 4, class: 'photon' }, $('sol-photons')), off: (i * 0.37) % 1, to: geo.panels[i] });
    for (i = 0; i < 7; i++) electrons.push({ n: el('circle', { r: 4, class: 'electron' }, $('sol-electrons')), off: i / 7 });
    for (i = 0; i < 6; i++) acs.push({ n: el('circle', { r: 4, class: 'acdot' }, $('sol-ac')), off: (i + 0.5) / 6 });
    for (i = 0; i < 9; i++) pulses.push({ n: el('circle', { r: 3.5, class: 'pulse' }, $('sol-pulses')), off: (i % 3) / 3 + i * 0.05, line: geo.hv[i % 3] });

    var step = 1, playing = false, t0 = 0, clock = 0, last = 0, raf = 0, done = false;

    function show(s) {
      step = Math.max(1, Math.min(STEPS, s));
      root.classList.add('is-live');
      for (var j = 0; j < parts.length; j++) parts[j].classList.toggle('is-later', +parts[j].dataset.step > step);
      for (j = 0; j < marks.length; j++) marks[j].classList.toggle('is-on', +marks[j].dataset.mk === step);
      for (j = 0; j < stepBtns.length; j++) {
        if (+stepBtns[j].dataset.go === step) stepBtns[j].setAttribute('aria-current', 'step');
        else stepBtns[j].removeAttribute('aria-current');
      }
      var b = stepBtns[step - 1];
      capN.textContent = 'Step ' + step + ' of ' + STEPS;
      capT.textContent = b.querySelector('.sol-steps__t').textContent;
      capD.textContent = b.querySelector('.sol-steps__d').textContent;
      prevBtn.disabled = step === 1;
      nextBtn.disabled = step === STEPS;
      draw(clock);
    }

    // one frame of every moving part at time t (seconds); particles of later steps stay hidden
    function draw(t) {
      var j, p, f, q;
      sunG.setAttribute('transform', 'rotate(' + (t * 8 % 360).toFixed(2) + ' ' + geo.sun[0] + ' ' + geo.sun[1] + ')');
      for (j = 0; j < photons.length; j++) {
        p = photons[j]; f = (t * 0.5 + p.off) % 1;
        p.n.setAttribute('cx', (geo.sun[0] + (p.to[0] - geo.sun[0]) * f).toFixed(1));
        p.n.setAttribute('cy', (geo.sun[1] + (p.to[1] - geo.sun[1]) * f).toFixed(1));
      }
      for (j = 0; j < electrons.length; j++) {
        p = electrons[j]; q = along(geo.dc, (t * 0.22 + p.off) % 1);
        p.n.setAttribute('cx', q[0].toFixed(1)); p.n.setAttribute('cy', q[1].toFixed(1));
        p.n.setAttribute('opacity', step >= 2 ? 1 : 0);
      }
      for (j = 0; j < acs.length; j++) {
        p = acs[j]; q = along(geo.ac, Math.min(1, Math.max(0, p.off + 0.06 * Math.sin(t * 7))));
        p.n.setAttribute('cx', q[0].toFixed(1)); p.n.setAttribute('cy', q[1].toFixed(1));
        p.n.setAttribute('opacity', step >= 3 ? 1 : 0);
      }
      for (j = 0; j < pulses.length; j++) {
        p = pulses[j]; q = along(p.line, (t * 0.3 + p.off) % 1);
        p.n.setAttribute('cx', q[0].toFixed(1)); p.n.setAttribute('cy', q[1].toFixed(1));
        p.n.setAttribute('opacity', step >= 4 ? 1 : 0);
      }
    }

    function tick(now) {
      if (!playing) return;
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now; clock += dt;
      var s = 1 + Math.floor((now - t0) / STEP_MS);
      if (s > STEPS + 1) { stop(true); return; } // the last step gets one extra beat, then everything comes to rest
      if (Math.min(s, STEPS) !== step) show(Math.min(s, STEPS));
      draw(clock);
      raf = requestAnimationFrame(tick);
    }
    function play(from) {
      if (reduce.matches) return;
      if (from) show(from);
      playing = true; done = false;
      t0 = performance.now() - (step - 1) * STEP_MS; last = performance.now();
      setBtn();
      raf = requestAnimationFrame(tick);
    }
    function stop(finished) {
      playing = false; done = !!finished;
      cancelAnimationFrame(raf);
      setBtn();
    }
    function setBtn() {
      playBtn.textContent = playing ? 'Pause' : 'Play';
      playBtn.setAttribute('aria-label', playing ? 'Pause the animation' : 'Play the animation');
    }
    function controls() {
      var still = reduce.matches;
      playBtn.hidden = still; replayBtn.hidden = still;
      if (still && playing) stop(false);
    }

    playBtn.addEventListener('click', function () {
      if (playing) stop(false);
      else play(done ? 1 : 0);
    });
    replayBtn.addEventListener('click', function () { stop(false); clock = 0; play(1); });
    prevBtn.addEventListener('click', function () { stop(false); show(step - 1); });
    nextBtn.addEventListener('click', function () { stop(false); show(step + 1); });
    for (i = 0; i < stepBtns.length; i++) stepBtns[i].addEventListener('click', function () { stop(false); show(+this.dataset.go); });
    if (reduce.addEventListener) reduce.addEventListener('change', controls);

    controls();
    clock = 1.2; // a still frame with the particles spread along their paths
    show(1);
    if (!reduce.matches) play(1);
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

  function init() { flow(); day(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
