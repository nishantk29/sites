// The road every in-game screen is drawn on: hills behind, a road sign with the letter, and a car that drives the length
// of the road while the turn's time runs out. Original art. The words a screen reader needs are plain text beside it.

const HILLS = '<svg viewBox="0 0 1200 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false"><path class="ll-hill" d="M0 170c120-90 230-90 360 0 90-60 170-60 260 10 130-120 270-120 390 10 60-40 130-50 190-20v130H0z"/><path class="ll-hill ll-hill--near" d="M0 230c160-60 300-50 470 10 180-50 330-40 480 10 90-30 170-35 250-20v70H0z"/></svg>';

// The sign takes any height it is given. Its letter is part of the picture, so it scales with the sign.
const signSvg = (letter, changed) => `<svg viewBox="0 0 240 200" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false"><path class="ll-post" d="M58 150h12v50H58zM170 150h12v50h-12z"/><rect class="ll-panel" width="240" height="164" rx="16"/><rect class="ll-line" x="8" y="8" width="224" height="148" rx="10"/><g class="${changed ? 'letter-in' : ''}"><text class="ll-glyph" x="120" y="131" font-size="136" text-anchor="middle">${letter}</text></g></svg>`;

const CAR = '<svg viewBox="0 0 72 32" aria-hidden="true" focusable="false"><path class="ll-car" d="M3 24v-7c0-3 2-4 5-5l10-2 9-7c2-1 4-2 6-2h14c3 0 5 1 7 3l6 7 7 2c3 1 4 3 4 5v6z"/><path class="ll-glass" d="m24 11 7-6c1-1 2-1 3-1h5v7zm19-7h4c2 0 3 0 4 2l5 5H43z"/><circle class="ll-tyre" cx="18" cy="24" r="7"/><circle class="ll-tyre" cx="55" cy="24" r="7"/><circle class="ll-hub" cx="18" cy="24" r="3"/><circle class="ll-hub" cx="55" cy="24" r="3"/></svg>';

const html = (h, cls, svg) => { const d = h('div', { class: cls, 'aria-hidden': 'true' }); d.innerHTML = svg; return d; };

export const hills = (h) => html(h, 'll-hills', HILLS);

export function sign(h, letter, changed) {
  return h('div', { class: 'll-sign' },
    h('p', { class: 'big-letter' }, h('span', { class: 'sr-only' }, `Letter ${letter}`)),
    html(h, 'll-board', signSvg(letter, changed)));
}

// The road, with the car parked where `gone` (0 to 1) of it is behind.
export function road(h, gone = 0) {
  const car = html(h, 'll-drive', CAR);
  drive(car, gone);
  return h('div', { class: 'll-lane' }, car);
}
export function drive(car, gone) { car.style.transform = `translateX(${(100 * Math.min(1, Math.max(0, gone))).toFixed(2)}%)`; }

// The road as the turn's clock. Returns the nodes to paint: { block, bar, car, num }.
export function clockRoad(h, { seconds, leftMs }) {
  const lane = road(h, 1 - leftMs / (seconds * 1000));
  const secs = String(Math.ceil(leftMs / 1000));
  const bar = h('div', {
    class: 'timer', role: 'progressbar', 'aria-label': 'Time left in this turn',
    'aria-valuemin': '0', 'aria-valuemax': String(seconds), 'aria-valuenow': secs,
  }, lane);
  const num = h('p', { class: 'timer-num', 'aria-hidden': 'true' }, secs);
  return { block: h('div', { class: 'timer-wrap' }, bar, num), bar, num, car: lane.firstElementChild };
}
export function paintRoad(view, leftMs, seconds) {
  if (!view.car) return;
  drive(view.car, 1 - leftMs / (seconds * 1000));
  const secs = String(Math.ceil(leftMs / 1000));
  if (view.num.textContent === secs) return;
  view.num.textContent = secs;
  view.bar.setAttribute('aria-valuenow', secs);
}
