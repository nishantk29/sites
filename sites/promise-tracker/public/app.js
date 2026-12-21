// Small, optional script. Every page works without it.
(function () {
  'use strict';

  // A portrait that fails to load is hidden; the name beside it is enough.
  Array.prototype.forEach.call(document.querySelectorAll('.rc-who__photo img'), function (img) {
    function gone() { img.parentNode.hidden = true; }
    if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) gone();
    else img.addEventListener('error', gone);
  });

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
