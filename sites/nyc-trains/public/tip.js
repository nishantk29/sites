// One shared tooltip for icon buttons marked [data-tip]. The text is the button's aria-label
// (or a non-empty data-tip), so the tooltip never carries the only copy of a name. Shown on
// fine-pointer hover and on keyboard focus (:focus-visible); never on touch, and it never
// takes pointer events.
const HOVER_MS = 400;
const GAP = 10;      // clears the 3px focus ring at 3px offset
const EDGE = 8;

// When the text only repeats the accessible name, the tooltip stays aria-hidden and is not
// wired with aria-describedby, so screen readers don't announce the name twice.
export function tipText(el) {
  const name = el?.getAttribute('aria-label') || '';
  const text = el?.getAttribute('data-tip') || name;
  return { text, describe: text !== name };
}

export function initTips(tip) {
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const popover = typeof tip.showPopover === 'function';
  let target = null;   // button the tooltip currently describes
  let muted = '';      // label dismissed with Escape, until focus or pointer moves on
  let hoverTimer = 0;
  if (!popover) tip.hidden = true;

  const label = (el) => tipText(el).text;
  const tipFor = (node) => node instanceof Element ? node.closest('[data-tip]') : null;

  function place() {
    const r = target.getBoundingClientRect();
    const w = tip.offsetWidth, h = tip.offsetHeight;
    const vw = document.documentElement.clientWidth, vh = innerHeight;
    const x = Math.min(Math.max(EDGE, r.left + r.width / 2 - w / 2), vw - w - EDGE);
    const below = r.bottom + GAP;
    const y = below + h + EDGE > vh ? r.top - GAP - h : below;
    tip.style.setProperty('--x', Math.round(x) + 'px');
    tip.style.setProperty('--y', Math.round(y) + 'px');
  }

  function show(el) {
    clearTimeout(hoverTimer);
    const { text, describe } = tipText(el);
    if (!text || text === muted) return;
    if (target && target !== el) target.removeAttribute('aria-describedby');
    target = el;
    tip.textContent = text;
    tip.toggleAttribute('aria-hidden', !describe);
    if (describe) el.setAttribute('aria-describedby', tip.id);
    else el.removeAttribute('aria-describedby');
    // Re-show so the tooltip sits above any modal sheet opened since it was last shown.
    if (popover) { if (tip.matches(':popover-open')) tip.hidePopover(); tip.showPopover(); }
    else tip.hidden = false;
    place();
  }

  function hide() {
    clearTimeout(hoverTimer);
    target?.removeAttribute('aria-describedby');
    target = null;
    if (popover) { if (tip.matches(':popover-open')) tip.hidePopover(); }
    else tip.hidden = true;
  }

  document.addEventListener('focusin', (e) => {
    const el = tipFor(e.target);
    if (label(el) !== muted) muted = '';
    if (el && el.matches(':focus-visible')) show(el);
    else if (target && e.target !== target) hide();
  });
  document.addEventListener('focusout', (e) => {
    if (e.target === target && !target.matches(':hover')) hide();
  });
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse' || !finePointer.matches) return;
    const el = tipFor(e.target);
    if (!el || el === target) return;
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => show(el), target ? 0 : HOVER_MS);
  });
  document.addEventListener('pointerout', (e) => {
    const el = tipFor(e.target);
    if (!el || el.contains(e.relatedTarget)) return;
    clearTimeout(hoverTimer);
    if (label(el) === muted) muted = '';
    if (el === target && !el.matches(':focus-visible')) hide();
  });
  // Touch and pen taps go straight through; just make sure no tooltip is left behind.
  document.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') hide(); }, true);
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !target) return;
    // First Escape dismisses the tooltip only; a second one reaches the open sheet.
    muted = label(target);
    hide();
    e.preventDefault();
    e.stopPropagation();
  }, true);
  addEventListener('scroll', hide, { capture: true, passive: true });
  addEventListener('resize', hide);

  // Containers such as #cards are rebuilt on every poll. If the described button was replaced,
  // follow focus to its replacement (render() restores it) or hide cleanly.
  new MutationObserver(() => {
    if (!target || target.isConnected) return;
    const el = tipFor(document.activeElement);
    if (el && el.matches(':focus-visible')) show(el);
    else hide();
  }).observe(document.body, { childList: true, subtree: true });
}
