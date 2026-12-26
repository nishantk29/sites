// The sites' top bar slides away while the reader moves down the page and comes back as soon as they move up
// (owner, 2026-12-26: "I expected fluidness"). Only a bar that sticks moves; under reduced motion it stays put.

// Whether the bar should be away, given the last scroll position, this one, the furthest the page scrolls and the bar's height.
// Small wobbles and the bounce past either end of the page leave it as it is.
export function away(was, last, y, max, height) {
  if (y <= height) return false;
  if (y >= max || Math.abs(y - last) < 8) return was;
  return y > last;
}

const bar = globalThis.document?.querySelector('header.nk-top');
if (bar && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  let last = scrollY;
  let gone = false;
  let sticks = false;
  addEventListener('scroll', () => {
    // asked while scrolling, not at load: on a slow line this can run before the stylesheet that makes the bar stick
    sticks ||= getComputedStyle(bar).position === 'sticky';
    if (!sticks) return;
    const y = scrollY;
    gone = away(gone, last, y, document.documentElement.scrollHeight - innerHeight, bar.offsetHeight);
    if (Math.abs(y - last) >= 8) last = y;
    // an open menu keeps the bar it hangs from
    bar.classList.toggle('nk-top--away', gone && !bar.querySelector(':popover-open'));
  }, { passive: true });
}
