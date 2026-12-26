// Small, optional script. Every page works without it.
(function () {
  'use strict';

  // A page opened on an address the site had before goes on to the new one (packages/hosts). The review page stays.
  if (/^(receipts|promises)\.hatethespurs\.com$/.test(location.hostname) && !/^\/review($|[./])/.test(location.pathname)) {
    location.replace('https://cityhall.hatethespurs.com' + location.pathname + location.search + location.hash);
  }

  // A portrait that fails to load is hidden; the name beside it is enough.
  Array.prototype.forEach.call(document.querySelectorAll('.rc-who__photo img'), function (img) {
    function gone() { img.parentNode.hidden = true; }
    if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) gone();
    else img.addEventListener('error', gone);
  });

  // Find a promise: by words in its title and text, and by topic. Groups with nothing left are hidden.
  var find = document.querySelector('[data-find]');
  if (find) {
    var q = find.querySelector('input');
    var topic = find.querySelector('select');
    var count = find.querySelector('[data-find-count]');
    var groups = document.querySelectorAll('.rc-group');
    var apply = function () {
      var words = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      var shown = 0;
      Array.prototype.forEach.call(groups, function (group) {
        var left = 0;
        Array.prototype.forEach.call(group.querySelectorAll('.rc-entry'), function (entry) {
          var text = entry.textContent.toLowerCase();
          var hit = words.every(function (w) { return text.indexOf(w) >= 0; })
            && (!topic.value || (' ' + entry.getAttribute('data-topics') + ' ').indexOf(' ' + topic.value + ' ') >= 0);
          entry.hidden = !hit;
          if (hit) left += 1;
        });
        group.hidden = !left;
        // The number beside the heading follows the filter, so it matches the list under it.
        var num = group.querySelector('.rc-count');
        if (num) num.textContent = left;
        shown += left;
      });
      count.textContent = words.length || topic.value ? (shown ? shown + ' found' : 'Nothing matches. Try another word or topic.') : '';
    };
    find.hidden = false;
    find.addEventListener('submit', function (e) { e.preventDefault(); });
    q.addEventListener('input', apply);
    topic.addEventListener('change', apply);
    apply();
  }

  // Settings: Automatic, Light or Dark. The saved choice is the family's (a cookie on the family domain, with
  // localStorage as the fallback), read before first paint by the shared head script. Automatic clears it.
  var form = document.querySelector('[data-appearance-form]');
  if (!form) return;
  var root = document.documentElement;
  var KEY = 'theme';
  var host = location.hostname;
  var domain = /(^|\.)hatethespurs\.com$/.test(host) ? '; Domain=.hatethespurs.com' : '';
  var secure = location.protocol === 'https:' ? '; Secure' : '';
  function cookie(value, age) { document.cookie = KEY + '=' + value + domain + '; Path=/; Max-Age=' + age + '; SameSite=Lax' + secure; }
  function choose(value) {
    if (value === 'light' || value === 'dark') {
      root.setAttribute('data-theme', value);
      cookie(value, 31536000);
      try { localStorage.setItem(KEY, value); } catch (e) { /* private mode */ }
      // The shared head script repaints the logo and browser colour on pageshow.
      try { window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); } catch (e) { location.reload(); }
    } else {
      cookie('', 0);
      try { localStorage.removeItem(KEY); } catch (e) { /* private mode */ }
      // Back to the device setting: a fresh load is the simplest way to undo every forced colour.
      location.reload();
    }
  }
  var saved = root.getAttribute('data-theme');
  var current = saved === 'light' || saved === 'dark' ? saved : 'auto';
  Array.prototype.forEach.call(form.querySelectorAll('[data-appearance]'), function (input) {
    input.checked = input.value === current;
    input.addEventListener('change', function () { if (input.checked) choose(input.value); });
  });
  var note = document.querySelector('[data-appearance-note]');
  if (note) note.hidden = true;
})();
