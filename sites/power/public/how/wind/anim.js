// Wind explainer animation. The HTML is the full static drawing; this script adds the motion and the step controls.
// The rotor, gears and generator turn by rewriting one rotate() each, inside groups that map the rotor's plane onto the
// isometric drawing. Motion plays the six steps once and stops on the last (nothing loops forever). Under
// prefers-reduced-motion it draws one still frame per step and hides Play and Replay. Only SVG attributes and class
// names change, never inline style attributes, so the page works under the site's content security policy.
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var STEP_MS = 4200;
  var STEPS = 6;
  var GEAR = 28 / 11; // the big gear has 28 teeth and the small one 11 in this drawing, so the small one turns 28/11 times as fast

  function $(id) { return document.getElementById(id); }
  function el(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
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

  /* ---------- the flow drawing ---------- */
  function flow() {
    var root = document.querySelector('.wnd');
    var fig = $('wnd-flow');
    if (!root || !fig) return;
    var svg = fig.querySelector('svg');
    var geo = JSON.parse(svg.getAttribute('data-geo'));
    var parts = fig.querySelectorAll('.part');
    var marks = fig.querySelectorAll('.mk');
    var stepBtns = document.querySelectorAll('#wnd-steps [data-go]');
    var playBtn = $('wnd-play'), replayBtn = $('wnd-replay'), prevBtn = $('wnd-prev'), nextBtn = $('wnd-next');
    var capN = $('wnd-cap-n'), capT = $('wnd-cap-t'), capD = $('wnd-cap-d');
    var rotor = $('wnd-rotor'), big = $('wnd-gear-big'), small = $('wnd-gear-small'), gen = $('wnd-gen');

    // the isometric camera, the same one the drawing was built with
    var P = geo.P, A = P.azimuth * Math.PI / 180, E = P.elevation * Math.PI / 180;
    function iso(q) {
      return [P.origin[0] + (q[0] * Math.sin(A) - q[1] * Math.cos(A)) * P.scale,
        P.origin[1] + ((q[0] * Math.cos(A) + q[1] * Math.sin(A)) * Math.sin(E) - q[2] * Math.cos(E)) * P.scale];
    }

    // streaks of air blowing toward the rotor, charge on the cable and pulses on the overhead lines
    var air = [], elec = [], pulses = [], i;
    for (i = 0; i < 9; i++) {
      air.push({ n: el('path', { class: 'air' }, $('wnd-air')), off: i / 9, y: -geo.rr * 0.8 + (i * 37 % 9) / 8 * geo.rr * 1.6, z: geo.hub[2] - geo.rr * 0.7 + (i * 53 % 9) / 8 * geo.rr * 1.4 });
    }
    for (i = 0; i < 6; i++) elec.push({ n: el('circle', { r: 3.5, class: 'acdot' }, $('wnd-elec')), off: (i + 0.5) / 6 });
    for (i = 0; i < 9; i++) pulses.push({ n: el('circle', { r: 3.5, class: 'pulse' }, $('wnd-pulses')), off: (i % 3) / 3 + i * 0.05, line: geo.grid[i % 3] });

    var step = 1, playing = false, t0 = 0, clock = 0, last = 0, raf = 0, done = false, angle = 0;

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
      capT.textContent = b.querySelector('.wnd-steps__t').textContent;
      capD.textContent = b.querySelector('.wnd-steps__d').textContent;
      prevBtn.disabled = step === 1;
      nextBtn.disabled = step === STEPS;
      draw(clock);
    }

    function draw(t) {
      var j, p, f, q;
      rotor.setAttribute('transform', 'rotate(' + (angle % 360).toFixed(2) + ')');
      big.setAttribute('transform', 'rotate(' + (angle % 360).toFixed(2) + ')');
      // meshed gears turn in opposite directions
      small.setAttribute('transform', 'rotate(' + (-angle * GEAR % 360 + 8).toFixed(2) + ')');
      gen.setAttribute('transform', 'rotate(' + (-angle * GEAR % 360).toFixed(2) + ')');
      for (j = 0; j < air.length; j++) {
        p = air[j]; f = (t * 0.45 + p.off) % 1;
        var x0 = geo.hub[0] + 150 - 140 * f;
        var a0 = iso([x0, p.y, p.z]), a1 = iso([x0 + 22, p.y, p.z]);
        p.n.setAttribute('d', 'M' + a0[0].toFixed(1) + ' ' + a0[1].toFixed(1) + 'L' + a1[0].toFixed(1) + ' ' + a1[1].toFixed(1));
        p.n.setAttribute('opacity', (Math.sin(f * Math.PI)).toFixed(2));
      }
      for (j = 0; j < elec.length; j++) {
        p = elec[j]; q = along(geo.cable, Math.min(1, Math.max(0, p.off + 0.06 * Math.sin(t * 7))));
        p.n.setAttribute('cx', q[0].toFixed(1)); p.n.setAttribute('cy', q[1].toFixed(1));
        p.n.setAttribute('opacity', step >= 4 ? 1 : 0);
      }
      for (j = 0; j < pulses.length; j++) {
        p = pulses[j]; q = along(p.line, (t * 0.3 + p.off) % 1);
        p.n.setAttribute('cx', q[0].toFixed(1)); p.n.setAttribute('cy', q[1].toFixed(1));
        p.n.setAttribute('opacity', step >= 5 ? 1 : 0);
      }
    }

    function tick(now) {
      if (!playing) return;
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now; clock += dt;
      // the rotor spins up gently from rest: an exponential follow toward its working speed
      angle += dt * 70 * (1 - Math.exp(-clock / 1.2));
      var s = 1 + Math.floor((now - t0) / STEP_MS);
      if (s > STEPS + 1) { stop(true); return; }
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
    playBtn.addEventListener('click', function () { if (playing) stop(false); else play(done ? 1 : 0); });
    replayBtn.addEventListener('click', function () { stop(false); clock = 0; play(1); });
    prevBtn.addEventListener('click', function () { stop(false); show(step - 1); });
    nextBtn.addEventListener('click', function () { stop(false); show(step + 1); });
    for (i = 0; i < stepBtns.length; i++) stepBtns[i].addEventListener('click', function () { stop(false); show(+this.dataset.go); });
    if (reduce.addEventListener) reduce.addEventListener('change', controls);
    controls();
    clock = 1.2; angle = 20; // a still frame with the streaks and charges spread along their paths
    show(1);
    if (!reduce.matches) { clock = 0; play(1); }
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

  function init() { flow(); curve(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
