// Small pure helpers for the featured strip (also loaded by node --test).
(function (root) {
  'use strict';
  // Which snap item is in front: nearest item to scrollLeft; the last one once scrolled to the end.
  function activeIndex(scrollLeft, itemStep, count, maxScroll) {
    if (!(count > 0)) return 0;
    if (maxScroll > 0 && scrollLeft >= maxScroll - 2) return count - 1;
    if (!(itemStep > 0)) return 0;
    return Math.min(count - 1, Math.max(0, Math.round(scrollLeft / itemStep)));
  }
  const api = { activeIndex };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ScrollFx = api;
})(typeof window !== 'undefined' ? window : globalThis);
