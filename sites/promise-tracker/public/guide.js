// Home page: picking a policy numbers the bodies on its route. Without JavaScript each pick is a link to its page.
(function () {
  'use strict';
  var ladder = document.querySelector('.gd-ladder');
  var picks = document.querySelectorAll('[data-route]');
  if (!ladder || !picks.length) return;
  var note = document.querySelector('[data-pick-note]');
  function show(pick) {
    var route = pick.getAttribute('data-route').split(' ');
    Array.prototype.forEach.call(picks, function (p) { p.setAttribute('aria-pressed', String(p === pick)); });
    Array.prototype.forEach.call(ladder.querySelectorAll('[data-body]'), function (el) {
      var n = route.indexOf(el.getAttribute('data-body'));
      el.classList.toggle('is-on', n >= 0);
      el.querySelector('.gd-step').textContent = n >= 0 ? n + 1 : '';
    });
    ladder.classList.add('is-lit');
    note.textContent = '';
    var link = document.createElement('a');
    link.href = pick.getAttribute('href');
    link.textContent = 'Read what it would take';
    note.appendChild(link);
  }
  Array.prototype.forEach.call(picks, function (pick) {
    pick.setAttribute('role', 'button');
    pick.addEventListener('click', function (e) { e.preventDefault(); show(pick); });
    pick.addEventListener('keydown', function (e) { if (e.key === ' ') { e.preventDefault(); show(pick); } });
  });
  show(picks[0]);
})();
