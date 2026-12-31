// Two faults a phone has and a laptop hides (owner, 2026-12-31): what is under a text box sits behind the keyboard, and
// something drawn across the page takes the swipe so it cannot scroll. scripts/lines-check.mjs runs both on every page.
export const PHONE_KEYBOARD = 300;

// Drag is the main control of these, so they may hold a swipe.
export const DRAGGED = 'canvas.maplibregl-canvas';

// A stand-in for the keyboard: the page does not get smaller, only visualViewport does, as on an iPhone.
export function standInKeyboard(on) {
  const vv = new EventTarget();
  let height = null;
  Object.defineProperties(vv, { height: { get: () => height ?? innerHeight }, width: { get: () => innerWidth }, offsetTop: { get: () => 0 }, offsetLeft: { get: () => 0 }, scale: { get: () => 1 } });
  vv.keys = (px) => { height = px ? innerHeight - px : null; vv.dispatchEvent(new Event('resize')); };
  if (!on) vv.addEventListener = undefined; // to prove the check fails without the fix
  Object.defineProperty(window, 'visualViewport', { value: vv, configurable: true });
}

// Runs in the page. Elements that cover a good part of a page that scrolls, and do not let a finger scroll it.
export function swipeHeld(dragged) {
  const found = [];
  if (document.documentElement.scrollHeight <= innerHeight + 40) return found;
  for (const el of document.body.querySelectorAll('*')) {
    const r = el.getBoundingClientRect(), s = getComputedStyle(el);
    if (r.height < innerHeight * 0.25 || r.width < innerWidth * 0.7 || s.visibility === 'hidden' || s.pointerEvents === 'none' || el.matches(dragged) || el.closest('[popover]:not(:popover-open), dialog:not([open])')) continue;
    let why = /^(auto|manipulation)$|pan-y|pan-up|pan-down/.test(s.touchAction) ? '' : `touch-action ${s.touchAction}`;
    const move = new Event('touchmove', { bubbles: true, cancelable: true });
    Object.defineProperty(move, 'touches', { value: [{ clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }] });
    try { el.dispatchEvent(move); } catch { /* a handler that wants a real touch */ }
    if (move.defaultPrevented) why = 'cancels a finger moving';
    if (why) found.push(['swipe cannot scroll', `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''} (${why})`]);
  }
  return found;
}

// Every text box on the page: focus it, raise the keyboard, and it and the button that sends it must be above the keys.
// A search box must also leave room under it for what it finds.
export async function hiddenByKeyboard(page) {
  const found = [];
  const boxes = page.locator('input:visible:is(:not([type]), [type=text], [type=search], [type=email], [type=url], [type=tel], [type=number], [type=password]), textarea:visible');
  const count = Math.min(await boxes.count(), 4);
  for (let i = 0; i < count; i++) {
    const box = boxes.nth(i);
    if (!(await box.isEnabled())) continue;
    await box.evaluate((e) => { e.focus({ preventScroll: true }); e.scrollIntoView({ block: 'nearest' }); }); // as iOS does
    await page.evaluate((px) => visualViewport.keys(px), PHONE_KEYBOARD);
    await page.waitForTimeout(500);
    const why = await box.evaluate((e) => {
      const keys = visualViewport.height, r = e.getBoundingClientRect(), name = `input${e.id ? `#${e.id}` : ''}`;
      if (r.top < -2 || r.bottom > keys + 1) return `${name} is behind the keyboard or off the screen (${Math.round(r.top)}px of ${Math.round(keys)})`;
      const search = e.type === 'search' || e.closest('[role=search]');
      if (search && r.bottom > keys * 0.6) return `${name} leaves no room above the keyboard for what it finds (ends at ${Math.round(r.bottom)}px of ${Math.round(keys)})`;
      const send = e.form?.querySelector('button[type=submit], button:not([type])');
      if (send && send.getBoundingClientRect().height && send.getBoundingClientRect().bottom > keys + 1) return `${name}: its button is behind the keyboard`;
      return '';
    });
    if (why) found.push(['hidden by the keyboard', why]);
    await box.evaluate((e) => e.blur());
    await page.evaluate(() => { visualViewport.keys(0); scrollTo(0, 0); });
    await page.waitForTimeout(350);
  }
  return found;
}
