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
})();
