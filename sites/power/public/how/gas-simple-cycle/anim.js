// How a gas peaker works: plays the film of the machine, six steps in one shot.
// The film is rendered offline (sites/power/tools/film). This script picks the wide or the phone cut, keeps the caption,
// the step buttons and the part names in time with it, and stops at the end. Someone who asked for less motion or less
// data gets one still per step from the same buttons, and nothing plays or downloads until they press Play.
(function () {
  'use strict';
  var DIR = '/how/gas-simple-cycle/film/';
  var video = document.getElementById('sc-video'), still = document.getElementById('sc-still'), layer = document.getElementById('sc-labels');
  if (!video || !still || !layer) return;
  var steps = [].slice.call(document.querySelectorAll('#sc-steps > li')), N = steps.length;
  var buttons = steps.map(function (li) { return li.querySelector('button'); });
  var nowN = document.getElementById('sc-now-n'), nowT = document.getElementById('sc-now-t'), nowC = document.getElementById('sc-now-c'), live = document.getElementById('sc-now');
  var playBtn = document.getElementById('sc-play');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var saver = !!(navigator.connection && navigator.connection.saveData) || window.matchMedia('(prefers-reduced-data: reduce)').matches;
  var phone = window.matchMedia('(max-width: 700px)');
  var quiet = reduced || saver;

  var step = 1, playing = false, stopAt = 0, raf = 0, showing = 'still', track = null, labels = [];
  var LEN = 4, STOP = [2.6, 7.4, 11.2, 14.6, 19.4, 23.9]; // seconds a step lasts, and the moment in each that shows it best
  function cut() { return phone.matches ? 'tall' : 'wide'; }
  function load() { // the video's own controls and sources are for people without script
    if (video.dataset.cut === cut()) return;
    var t = video.currentTime || 0;
    video.dataset.cut = cut(); video.src = DIR + cut() + '.mp4'; video.poster = DIR + cut() + '-1.jpg';
    if (t) video.currentTime = t;
  }
  function show(what) { showing = what; still.hidden = what !== 'still'; video.hidden = what === 'still'; }

  function caption(k, announce) {
    step = k;
    var li = steps[k - 1];
    buttons.forEach(function (b, i) { if (i === k - 1) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    live.setAttribute('aria-live', announce ? 'polite' : 'off');
    nowN.textContent = 'Step ' + k + ' of ' + N;
    nowT.textContent = li.querySelector('.sc-step__t').textContent;
    nowC.textContent = li.querySelector('.sc-step__c').textContent;
  }
  function progress(t) { buttons.forEach(function (b, i) { b.style.setProperty('--p', Math.max(0, Math.min(1, t / LEN - i)).toFixed(3)); }); }

  // part names: each has a list of positions, ten a second, in thousandths of the frame
  function build() {
    layer.textContent = ''; labels = [];
    if (!track) return;
    track[cut()].forEach(function (l) {
      var el = document.createElement('div'), s = document.createElement('span');
      el.className = 'sc-label'; s.textContent = l.name; el.appendChild(s); layer.appendChild(el); labels.push({ el: el, l: l });
    });
  }
  function place(t) {
    var w = layer.clientWidth, h = layer.clientHeight;
    labels.forEach(function (o) {
      var l = o.l, f = (t - l.t0) * 10, i = Math.floor(f), n = l.at.length / 2, on = f >= 0 && f <= n - 1 + 0.5;
      if (on) {
        i = Math.max(0, Math.min(n - 2, i)); f = Math.max(0, Math.min(1, f - i));
        var x = l.at[i * 2] + (l.at[i * 2 + 2] - l.at[i * 2]) * f, y = l.at[i * 2 + 1] + (l.at[i * 2 + 3] - l.at[i * 2 + 1]) * f;
        on = x > 25 && x < 975 && y > 90 && y < 985;
        o.el.classList.toggle('is-left', x > 720);
        o.el.style.transform = 'translate(' + (x * w / 1000).toFixed(1) + 'px,' + (y * h / 1000).toFixed(1) + 'px)';
      }
      o.el.classList.toggle('is-on', on);
    });
  }

  function setPlaying(on) {
    playing = on;
    playBtn.textContent = on ? 'Pause' : 'Play';
    playBtn.setAttribute('aria-label', on ? 'Pause the film' : 'Play the film');
    if (!on) { video.pause(); return; }
    load(); show('video');
    var p = video.play(); if (p) p.catch(function () { if (playing) setPlaying(false); });
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function tick() {
    raf = 0;
    var t = video.currentTime;
    if (showing === 'video') {
      var k = Math.min(N, Math.floor(t / LEN + 0.001) + 1);
      if (k !== step && !video.seeking) caption(k, false);
      progress(t); place(t);
    }
    if (!playing) return;
    if (video.ended || (stopAt && t >= stopAt && !video.seeking)) { stopAt = 0; setPlaying(false); return; } // it stops by itself
    raf = requestAnimationFrame(tick);
  }
  function go(k) { // jump to a step: play its part of the film and stop on it, or show its still
    k = Math.max(1, Math.min(N, k));
    caption(k, true);
    if (quiet) { setPlaying(false); show('still'); still.src = DIR + cut() + '-' + k + '.jpg'; progress(k * LEN); place(STOP[k - 1]); return; }
    load(); show('video'); stopAt = STOP[k - 1]; video.currentTime = (k - 1) * LEN + 0.02; setPlaying(true);
  }
  function fromStart() { stopAt = 0; caption(1, false); load(); show('video'); video.currentTime = 0; setPlaying(true); }

  video.controls = false; video.removeAttribute('controls');
  while (video.firstChild) video.removeChild(video.firstChild);
  document.getElementById('sc-ctrl').hidden = false;
  buttons.forEach(function (b, i) { b.disabled = false; b.addEventListener('click', function () { go(i + 1); }); });
  document.getElementById('sc-prev').addEventListener('click', function () { go(step - 1); });
  document.getElementById('sc-next').addEventListener('click', function () { go(step + 1); });
  document.getElementById('sc-replay').addEventListener('click', fromStart);
  function toggle() {
    if (playing) { setPlaying(false); return; }
    stopAt = 0;
    if (showing === 'still') { load(); video.currentTime = step === N ? 0 : (step - 1) * LEN; }
    else if (video.ended || video.currentTime > LEN * N - 0.2) { fromStart(); return; }
    setPlaying(true);
  }
  playBtn.addEventListener('click', toggle);
  video.addEventListener('click', toggle);
  video.addEventListener('seeked', function () { if (!raf) raf = requestAnimationFrame(tick); });
  document.querySelector('.sc-stage').addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') go(step + 1); else if (e.key === 'ArrowLeft') go(step - 1);
  });
  phone.addEventListener('change', function () { build(); if (showing === 'still') { still.src = DIR + cut() + '-' + step + '.jpg'; place(STOP[step - 1]); } else { var was = playing; load(); if (was) setPlaying(true); } });
  addEventListener('resize', function () { place(showing === 'still' ? STOP[step - 1] : video.currentTime); });

  fetch(DIR + 'labels.json').then(function (r) { return r.json(); }).then(function (d) { track = d; build(); place(showing === 'still' ? STOP[step - 1] : video.currentTime); }).catch(function () {});

  caption(1, false); show('still'); still.src = DIR + cut() + '-1.jpg'; setPlaying(false);
  if (quiet) { progress(LEN); return; }
  // play once when the film is on screen, and pause when it is scrolled away
  var started = false;
  if (!('IntersectionObserver' in window)) { fromStart(); return; }
  new IntersectionObserver(function (es) {
    if (es[0].isIntersecting) { if (!started) { started = true; fromStart(); } }
    else if (playing) setPlaying(false);
  }, { threshold: 0.35 }).observe(document.getElementById('sc-film'));
})();
