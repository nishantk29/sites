// How a combined cycle plant works: steps the isometric figure through the gas turbine, the heat recovery boiler,
// the steam turbine and the condenser.
// The static art was drawn with the anatomy kit; this script only moves things: blade rows, the generator's field,
// the flame and the particles, all projected with the figure's own camera (the JSON beside the SVG).
// Self-contained on purpose (each technology page owns its own script). Plays through once on load, then stops;
// under prefers-reduced-motion nothing moves and the step buttons change the figure instead.
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var STEP_MS = 4500, HOLD_MS = 5000, SPIN = 5;

  var svg = document.getElementById('cc-svg');
  var geomEl = document.getElementById('cc-geom');
  if (!svg || !geomEl || !window.JSON) return;
  var G = JSON.parse(geomEl.textContent);
  var steps = [].slice.call(document.querySelectorAll('#cc-steps > li'));
  var buttons = steps.map(function (li) { return li.querySelector('button'); });
  var nowN = document.getElementById('cc-now-n'), nowT = document.getElementById('cc-now-t'), nowC = document.getElementById('cc-now-c');
  var live = document.getElementById('cc-now');
  var playBtn = document.getElementById('cc-play');
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var N = steps.length;

  // the camera: the projection is affine, so a world point is o + x*ex + y*ey + z*ez on screen
  var B = G.basis, o = B.o;
  var ex = [B.ex[0] - o[0], B.ex[1] - o[1]], ey = [B.ey[0] - o[0], B.ey[1] - o[1]], ez = [B.ez[0] - o[0], B.ez[1] - o[1]];
  function at(x, y, z) { return [o[0] + x * ex[0] + y * ey[0] + z * ez[0], o[1] + x * ex[1] + y * ey[1] + z * ez[1]]; }
  function el(tag, cls, parent) { var e = document.createElementNS(NS, tag); if (cls) e.setAttribute('class', cls); parent.appendChild(e); return e; }
  function f1(v) { return Math.round(v * 10) / 10; }
  var AX = G.AX;

  // Flows: world polylines resampled every 3 units. reach[k] is the knot the particles get to by step k.
  function resample(knots) {
    var pts = [];
    for (var i = 0; i < knots.length - 1; i++) {
      var a = knots[i].p, b = knots[i + 1].p;
      var len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.round(len / 3));
      for (var j = 0; j < n; j++) {
        var t = j / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t;
        pts.push({ x: x, s: at(x, y, z), knot: i, hide: knots[i].h });
      }
    }
    var e = knots[knots.length - 1].p;
    pts.push({ x: e[0], s: at(e[0], e[1], e[2]), knot: knots.length - 1, hide: knots[knots.length - 1].h });
    return pts;
  }
  var flows = [
    { knots: G.flows.air, count: 36, from: 1, reach: { 1: 4, 2: 5, 3: 99 }, speed: 60,
      pace: function (p) { return p.x < -150 ? 1 : p.x < -40 ? 0.55 : p.x < 20 ? 0.6 : 1.5; },
      cls: function (p) { return p.knot >= 9 ? 'warm' : step >= 2 && p.x > -24 ? 'hot' : 'air'; } },
    { knots: G.flows.fuel, count: 8, from: 2, reach: { 2: 99 }, speed: 40, pace: function () { return 1; }, cls: function () { return 'fuel'; } },
    { knots: G.flows.steam, count: 12, from: 4, reach: { 4: 2, 5: 99 }, speed: 70, pace: function () { return 1; }, cls: function () { return 'steam'; } },
    { knots: G.flows.water, count: 8, from: 6, reach: { 6: 99 }, speed: 30, pace: function () { return 1; }, cls: function () { return 'water'; } }
  ];
  G.flows.power.forEach(function (w, i) { flows.push({ knots: w, count: 5, from: i < 3 ? 3 : 5, reach: { 3: 99 }, speed: 70, pace: function () { return 1; }, cls: function () { return 'power'; } }); });
  var dotsLayer = document.getElementById('cc-dots');
  flows.forEach(function (f) {
    f.pts = resample(f.knots);
    f.dots = [];
    for (var i = 0; i < f.count; i++) f.dots.push({ el: el('circle', 'cc-dot', dotsLayer), d: 0, cls: '' });
    f.dots.forEach(function (d) { d.el.setAttribute('r', '4.5'); });
  });
  function reachIndex(f) {
    var r = 0;
    for (var k = step; k >= 1; k--) if (f.reach[k]) { r = f.reach[k]; break; }
    if (r >= 99) return f.pts.length - 1;
    for (var i = 0; i < f.pts.length; i++) if (f.pts[i].knot >= r) return i;
    return f.pts.length - 1;
  }

  // Blade rows, seen through the open top: each blade is a radial line in the plane x = row.x.
  var BLADES = 10;
  var bladeLayer = document.getElementById('cc-blades'), bladeLayer2 = document.getElementById('cc-blades2');
  var rows = G.rows.map(function (row) {
    var lines = [];
    for (var i = 0; i < BLADES; i++) lines.push(el('line', 'gx-blade', row.ax ? bladeLayer2 : bladeLayer));
    return { row: row, lines: lines, phase: row.x * 0.07 };
  });
  // the generator's field: two poles turning in the end window
  var field = document.getElementById('cc-field');
  var poleN = el('path', 'gx-pole gx-pole--n', field), poleS = el('path', 'gx-pole gx-pole--s', field);
  // the flame: tongues in the open combustor
  var flameLayer = document.getElementById('cc-flames');
  var flames = G.flames.map(function (fl, i) { return { fl: fl, outer: el('path', 'gx-flame', flameLayer), core: el('path', 'gx-flame gx-flame--core', flameLayer), seed: i * 1.7 }; });
  var parts = [].slice.call(svg.querySelectorAll('[data-part]'));

  var step = N, angle = 0.3, omega = 0, angle2 = 0.1, omega2 = 0, playing = false, last = 0, stepAt = 0, raf = 0, clock = 0;

  function ringPoint(x, r, a, ax) { return at(x, r * Math.cos(a), (ax || AX) + r * Math.sin(a)); }
  function drawRotors() {
    rows.forEach(function (R) {
      var on = R.row.part && onParts.indexOf(R.row.part) >= 0;
      R.lines.forEach(function (l, i) {
        var a = (R.row.ax ? angle2 : angle) + R.phase + i * 2 * Math.PI / BLADES;
        var s = Math.sin(a);
        if (s < -0.15) { l.style.display = 'none'; return; }
        l.style.display = '';
        var p = ringPoint(R.row.x, R.row.hub, a, R.row.ax), q = ringPoint(R.row.x, R.row.tip, a, R.row.ax);
        l.setAttribute('x1', f1(p[0])); l.setAttribute('y1', f1(p[1])); l.setAttribute('x2', f1(q[0])); l.setAttribute('y2', f1(q[1]));
        l.setAttribute('class', 'gx-blade' + (Math.cos(a) < 0 ? ' cc-back' : '') + (on ? ' cc-on' : ''));
      });
    });
    var g = G.gen, r = g.r;
    function lobe(a0) {
      var pts = [];
      for (var i = 0; i <= 8; i++) { var a = a0 - 0.55 + 1.1 * i / 8; pts.push(ringPoint(g.x, r * 0.92, a)); }
      pts.push(ringPoint(g.x, 3, a0 + 0.9)); pts.push(ringPoint(g.x, 3, a0 - 0.9));
      return 'M' + pts.map(function (p) { return f1(p[0]) + ' ' + f1(p[1]); }).join('L') + 'Z';
    }
    poleN.setAttribute('d', lobe(angle));
    poleS.setAttribute('d', lobe(angle + Math.PI));
  }

  function drawFlames(burning) {
    flames.forEach(function (F) {
      // the flame grows from nothing when the burners light and breathes slowly while they burn
      F.lit = F.lit || 0;
      F.lit = reduced || !playing ? (burning ? 1 : 0) : F.lit + ((burning ? 1 : 0) - F.lit) * 0.06;
      if (F.lit < 0.03) { F.outer.style.display = F.core.style.display = 'none'; return; }
      F.outer.style.display = F.core.style.display = '';
      var flick = F.lit * (reduced ? 1 : 0.92 + 0.08 * Math.sin(clock * 5.3 + F.seed) * Math.sin(clock * 2.1 + F.seed));
      function tongue(scale) {
        var x = F.fl.x, base = AX + F.fl.r - 6, h = 26 * scale * flick, w = 7 * scale;
        var p = [at(x - w, 0, base), at(x - w * 0.8, 0, base + h * 0.55), at(x + w * 0.2, 0, base + h), at(x + w * 0.6, 0, base + h * 0.4), at(x + w, 0, base)];
        return 'M' + f1(p[0][0]) + ' ' + f1(p[0][1]) + 'Q' + f1(p[1][0]) + ' ' + f1(p[1][1]) + ' ' + f1(p[2][0]) + ' ' + f1(p[2][1]) +
          'Q' + f1(p[3][0]) + ' ' + f1(p[3][1]) + ' ' + f1(p[4][0]) + ' ' + f1(p[4][1]) + 'Z';
      }
      F.outer.setAttribute('d', tongue(1));
      F.core.setAttribute('d', tongue(0.5));
    });
  }

  function placeDot(f, dot, idx) {
    var p = f.pts[Math.max(0, Math.min(f.pts.length - 1, idx))];
    if (p.hide) { dot.el.style.display = 'none'; return; }
    dot.el.style.display = '';
    dot.el.setAttribute('cx', f1(p.s[0])); dot.el.setAttribute('cy', f1(p.s[1]));
    var c = f.cls(p);
    if (c !== dot.cls) { dot.cls = c; dot.el.setAttribute('class', 'cc-dot cc-dot--' + c); }
  }
  function spreadDots() {
    flows.forEach(function (f) {
      var on = step >= f.from, end = reachIndex(f);
      f.dots.forEach(function (dot, i) {
        dot.d = end * (i + 0.5) / f.count;
        if (!on) { dot.el.style.display = 'none'; return; }
        placeDot(f, dot, Math.round(dot.d));
      });
    });
  }
  function moveDots(dt) {
    flows.forEach(function (f) {
      if (step < f.from) return;
      var end = reachIndex(f);
      f.dots.forEach(function (dot) {
        var p = f.pts[Math.min(f.pts.length - 1, Math.round(dot.d))];
        dot.d += f.speed * f.pace(p) * dt / 3 * 3;
        if (dot.d > end) dot.d -= end;
        placeDot(f, dot, Math.round(dot.d));
      });
    });
  }

  var onParts = [];
  function show(k, announce) {
    step = Math.max(1, Math.min(N, k));
    var li = steps[step - 1];
    onParts = (li.getAttribute('data-parts') || '').split(' ');
    parts.forEach(function (e) { e.classList.toggle('cc-on', onParts.indexOf(e.getAttribute('data-part')) >= 0); });
    buttons.forEach(function (b, i) { if (i === step - 1) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    live.setAttribute('aria-live', announce ? 'polite' : 'off');
    nowN.textContent = 'Step ' + step + ' of ' + N;
    nowT.textContent = li.querySelector('.cc-step__t').textContent;
    nowC.textContent = li.querySelector('.cc-step__c').textContent;
    spreadDots();
    drawRotors();
    drawFlames(step >= 2);
  }

  function setPlaying(on) {
    playing = on;
    playBtn.textContent = on ? 'Pause' : 'Play';
    playBtn.setAttribute('aria-label', on ? 'Pause animation' : 'Play animation');
    if (on) { last = 0; stepAt = 0; if (!raf) raf = requestAnimationFrame(frame); }
  }

  function frame(t) {
    raf = 0;
    if (!playing) return;
    var dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
    last = t; clock += dt; stepAt += dt * 1000;
    if (stepAt >= (step === N ? HOLD_MS : STEP_MS)) {
      stepAt = 0;
      if (step === N) { setPlaying(false); return; }
      show(step + 1, false);
    }
    omega += (SPIN - omega) * Math.min(1, dt * 1.5);
    omega2 += ((step >= 5 ? SPIN * 0.8 : 0) - omega2) * Math.min(1, dt * 1.2); // the steam turbine starts once there is steam
    angle += omega * dt; angle2 += omega2 * dt;
    drawRotors();
    drawFlames(step >= 2);
    moveDots(dt);
    raf = requestAnimationFrame(frame);
  }

  document.getElementById('cc-ctrl').hidden = false;
  buttons.forEach(function (b, i) {
    b.disabled = false;
    b.addEventListener('click', function () { setPlaying(false); show(i + 1, true); });
  });
  document.getElementById('cc-prev').addEventListener('click', function () { setPlaying(false); show(step - 1, true); });
  document.getElementById('cc-next').addEventListener('click', function () { setPlaying(false); show(step + 1, true); });
  document.getElementById('cc-replay').addEventListener('click', function () { show(1, reduced); if (!reduced) setPlaying(true); });
  playBtn.addEventListener('click', function () {
    if (playing) { setPlaying(false); return; }
    if (step === N) show(1, false);
    setPlaying(true);
  });
  svg.closest('.cc-stage').addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { setPlaying(false); show(step + 1, true); }
    else if (e.key === 'ArrowLeft') { setPlaying(false); show(step - 1, true); }
  });
  // stop when the figure scrolls out of view, so a long page does not keep a loop running
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { if (!es[0].isIntersecting && playing) setPlaying(false); }).observe(svg);

  if (reduced) { document.querySelector('.cc').classList.add('cc-reduced'); show(N, false); }
  else { show(1, false); setPlaying(true); }
})();
