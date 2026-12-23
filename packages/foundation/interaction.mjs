// Interaction states: the one hover / press / focus / disabled spec for every game and site
// (docs/design-standard.md, "Interaction states"). Rendered with the games' f- names and the sites' nk- names, and written by
// `npm run sync-foundation` into the generated components block of family.css and chrome.css.
//
// Three tiers, so an element never has to guess:
//   raised  stands alone: buttons, chips, tappable cards and tiles, option pickers, switches, icon buttons.
//           rest: NO shadow, ever (boxes and cards are flat; the 3px ink border is the box). The offset shadow is the hover/press state only.
//           hover (hover:hover only): lift 2px straight up on one soft shadow in the element's own ink (40%). Nothing slides sideways.
//           press: sink and scale .97; a tappable card/tile shows a small soft shadow, a control (button, chip, icon) shows none. Focus: one 3px ring.
//   display-only boxes (cards, heroes, sheets, modals, code/score/result/QR boxes) have no shadow and no animation in any state.
//   quiet   sits inside a shared outline or on the bar, so it cannot lift: list rows, menu items, tabs, segmented options,
//           stepper halves, icon links. hover: an 8% ink wash; press: 14%. Never moves.
//   field   inputs, selects, search fields. No hover. Focus: the one ring. The border never changes colour.
// Colours and shadows change at once; only transform animates (160ms hover, 120ms press, var(--ease)).
// Reduced motion: nothing moves or animates; the shadow and wash still show the state.
// Only resting shadows allowed anywhere: focus rings and the nav-current inset underline (scripts/no-resting-shadow.e2e.mjs).
// Each rule composes its shadow from the element's own ink, so a page that recolours ink inside <main> keeps one hue.

const LISTS = {
  'f-': {
    raised: ['.f-btn', '.f-tap', '.f-sheet__close', '.f-toggle input'],
    quiet: ['a.f-row', 'button.f-row', '.f-stepper__btn', '.f-seg__opt', '.f-header-help', '.f-header-theme', '.f-family-link', '.f-help > summary'],
    field: ['.f-input', '.f-select', '.f-textarea', '.f-search__input'],
    rest: ['.f-tap'], flat: ['.f-box--flat'],
    ink: 'var(--f-ink)',
    pressScale: 'scale(var(--f-press-scale))', pressMs: 'var(--f-press)',
  },
  'nk-': {
    raised: ['.nk-btn', '.nk-tap', '.nk-sheet__close', '.nk-toggle input', '.nk-filters a', '.nk-filters button', '.nk-pager a', '.nk-pager button', '.nk-cz-arrow'],
    quiet: ['.nk-stepper__btn', '.nk-seg__opt', '.nk-top__icon-link', '.nk-family-link', '.nk-help > summary'],
    field: ['.nk-input', '.nk-select', '.nk-textarea', '.nk-search__input', '.nk-search input', '.nk-field input', '.nk-field select'],
    rest: ['.nk-tap'], flat: ['.nk-card--flat'],
    ink: 'var(--ink)',
    pressScale: 'scale(var(--nk-ix-press-scale))', pressMs: 'var(--nk-ix-press-ms)',
  },
};

export function interactionCss(p) {
  const L = LISTS[p];
  if (!L) throw new Error(`unknown prefix ${p}`);
  const t = (n) => `var(--${p}ix-${n})`;
  const is = (list) => `:is(${list.join(',')})`;
  const live = ':not(:disabled):not([aria-disabled="true"])';
  const dead = ':is(:disabled,[aria-disabled="true"])';
  const raised = is(L.raised), quiet = is(L.quiet), field = is(L.field);
  return `/* interaction states (docs/design-standard.md): raised = lift and soft shadow, quiet = ink wash, field = ring only */
${is(L.rest)}{--${p}ix-rest:0 2px 6px -2px}
${is(L.flat)}{--${p}ix-rest:0 0 0}
/* a control inside a card must not inherit the card's rest shadow */
${is(L.raised.filter((x) => !L.rest.includes(x)))}{--${p}ix-rest:0 0 0}
/* tap on press: no ~300ms tap delay and no double-tap zoom on anything tappable (the page can still pinch-zoom) */
:is(a[href],button,summary,label,select,input,[role=button],[role=tab],[role=switch],[role=checkbox],[role=radio],[role=menuitem]){touch-action:manipulation}
${raised}{cursor:pointer;transition:transform ${t('hover-ms')} ${t('ease')}}
.${p}tap{text-decoration:none;color:inherit}
@media (hover:hover){${raised}${live}:hover{transform:${t('hover-move')};box-shadow:${t('hover-offset')} rgb(0 0 0 / .36)}}
${raised}${live}:active{transform:${L.pressScale};box-shadow:var(--${p}ix-rest,0 0 0) rgb(0 0 0 / .36);transition-duration:${L.pressMs}}
${quiet}{cursor:pointer}
@media (hover:hover){${quiet}${live}:not(:has(input:checked)):hover{background-color:color-mix(in srgb,${L.ink} ${t('wash-hover')},transparent)}}
${quiet}${live}:not(:has(input:checked)):active{background-color:color-mix(in srgb,${L.ink} ${t('wash-press')},transparent)}
${is([...L.raised, ...L.quiet, ...L.field])}:focus-visible{outline:${t('ring')} ${L.ink};outline-offset:${t('ring-offset')}}
${is([...L.raised, ...L.quiet, ...L.field])}${dead}{opacity:${t('disabled')};cursor:not-allowed;transform:none;box-shadow:none}
/* loading: aria-busy on a button keeps its label, ignores taps and adds a small ring after it. The ring turns a finite 75 times at 400ms (30 s), never forever (AGENTS.md: no endless motion). */
.${p}btn[aria-busy="true"]{pointer-events:none;cursor:progress}
.${p}btn[aria-busy="true"]::after{content:"";flex:none;width:18px;height:18px;margin-left:var(--${p}space-s2);border:2px solid currentColor;border-right-color:transparent;border-radius:${p === 'f-' ? 'var(--f-r-round)' : '50%'};animation:${p}btn-spin .4s linear 75}
@keyframes ${p}btn-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){${raised}{transition:none}${raised}${live}:active{transform:none}}
@media (prefers-reduced-motion:reduce){.${p}btn[aria-busy="true"]::after{animation:none}}
/* Cross-document view transitions: a short cross-fade between pages, one ease, off under reduced motion (AGENTS.md, Motion). */
@media (prefers-reduced-motion:no-preference){@view-transition{navigation:auto}}
::view-transition-old(root),::view-transition-new(root){animation-duration:${t('hover-ms')};animation-timing-function:${t('ease')}}`;
}
