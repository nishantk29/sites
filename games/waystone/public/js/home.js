// The Game Night home screen: one template for every game (docs/design-standard.md, "Home screen").
// Source of truth: packages/game-kit/home.js. `npm run sync-kit` copies it to each game's public/js/home.js; never edit a copy.
// The order and the places never change from game to game: a hero (mascot, title, tagline, player count) and one action
// panel (an optional short setup form, the primary action, then the other ways to play, each with an optional one-line note).
// Every value passed in is trusted HTML written by the game (fixed text, never something a player typed).

// opts: { title, tagline, players, mascot (HTML; default the game's icon), emblem (HTML: a larger original drawing of the
//   game, shown in the mascot's place), facts: ['2 to 5 players', '20 min'] (short display chips; players is used when
//   facts is not given), steps: [{ icon, text }] (three, "How a round goes"; icon is a key of STEP_ICONS), setup (HTML),
//   primary, secondary: [] }
// An action is { label, act, href, note, id, attrs }: act becomes data-act, href makes it a link. A button is
// type="button" unless attrs sets its own type (attrs: 'type="submit" form="setup"' submits a setup form).
// A primary { act: 'resume', detail } is drawn as the Continue card (a tappable card with the saved game's state on it);
// without a detail it stays a plain Resume button. A returning player skips "How a round goes": the card takes its place.
export function homeHtml({ title, tagline, players, mascot = '', emblem = '', facts = null, steps = [], setup = '', primary, secondary = [] }) {
  const art = emblem || mascot || '<picture><source media="(prefers-color-scheme: dark)" srcset="/icons/favicon-dark.svg"><img class="f-mascot__icon" src="/icons/favicon.svg" alt="" width="96" height="96"></picture>';
  const chips = facts && facts.length
    ? `<ul class="f-home__facts" aria-label="At a glance">${facts.map((f, i) => `<li class="f-home__fact${i === 0 ? ' f-home__players' : ''}">${f}</li>`).join('')}</ul>`
    : players ? `<p class="f-home__players">${players}</p>` : '';
  const back = !!(primary && primary.act === 'resume' && primary.detail);
  const go = back ? continueCard(primary) : action(primary, 'primary');
  const rest = back
    ? secondary.map((a, i) => action(a, i === 0 ? 'primary' : 'secondary')) // the card is the way back in; New game is the one button
    : secondary.map((a) => action(a, 'secondary'));
  return `<main id="main" class="f-home" tabindex="-1">
  <section class="f-home__hero${emblem ? ' f-home__hero--emblem' : ''}" aria-labelledby="f-home-title">
    <div class="f-home__mascot f-mascot${emblem ? ' f-home__emblem' : ''}" aria-hidden="true">${art}</div>
    <h1 class="f-home__title" id="f-home-title">${title}</h1>
    <p class="f-home__tagline">${tagline}</p>
    ${chips}
  </section>
  <section class="f-home__panel" aria-label="Play ${title}">
    ${steps.length && !back ? roundStrip(steps) : ''}
    ${setup ? `<div class="f-home__setup">${setup}</div>` : ''}
    <div class="f-home__actions">
      ${go}
      ${rest.join('\n      ')}
    </div>
  </section>
</main>`;
}

// "How a round goes": three small steps in one row, each an icon and a few words. A glance, not the rules (those are on /help).
function roundStrip(steps) {
  return `<section class="f-home__round" aria-label="How a round goes">
      <h2 class="f-home__round-title">How a round goes</h2>
      <ol class="f-home__steps">${steps.map((s) => `<li class="f-home__step">${STEP_ICONS[s.icon] || ''}<span>${s.text}</span></li>`).join('')}</ol>
    </section>`;
}

function continueCard(a) {
  const id = a.id ? ` id="${a.id}"` : '';
  return `<div class="f-home__action"><button type="button" class="f-home__continue f-tap" data-act="resume"${id}><span class="f-home__continue-label">${a.label}</span><span class="f-home__continue-detail">${a.detail}</span></button></div>`;
}

// Step icons: 28px line drawings in the ink colour, drawn for the kit (original, no icon font).
const icon = (body) => `<svg class="f-home__step-icon" viewBox="0 0 28 28" width="28" height="28" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;
export const STEP_ICONS = {
  deal: icon('<rect x="3" y="9" width="10" height="14" rx="1.5" transform="rotate(-14 8 16)"/><rect x="9" y="6" width="10" height="14" rx="1.5"/><rect x="15" y="9" width="10" height="14" rx="1.5" transform="rotate(14 20 16)"/>'),
  draw: icon('<rect x="4" y="12" width="10" height="13" rx="1.5"/><rect x="14" y="3" width="10" height="13" rx="1.5"/><path d="M9 9V5h3M9 5l-2 2"/>'),
  play: icon('<rect x="9" y="12" width="10" height="13" rx="1.5"/><path d="M14 9V3M11 6l3-3 3 3"/>'),
  meld: icon('<rect x="2" y="7" width="8" height="12" rx="1.5"/><rect x="10" y="7" width="8" height="12" rx="1.5"/><rect x="18" y="7" width="8" height="12" rx="1.5"/><path d="M4 23h20"/>'),
  knock: icon('<path d="M6 22h16"/><path d="M11 22v-6a3 3 0 0 1 6 0v6"/><path d="M14 4v6M9 7l2 2M19 7l-2 2"/>'),
  trick: icon('<rect x="9" y="2" width="10" height="12" rx="1.5"/><rect x="2" y="9" width="10" height="12" rx="1.5"/><rect x="16" y="9" width="10" height="12" rx="1.5"/><rect x="9" y="14" width="10" height="12" rx="1.5"/>'),
  avoid: icon('<path d="M14 23s-8-5-8-11a4 4 0 0 1 8-2 4 4 0 0 1 8 2c0 6-8 11-8 11z"/><path d="M5 5l18 18"/>'),
  score: icon('<path d="M5 5v18M10 5v18M15 5v18M20 5v18M3 19l20-10"/>'),
  peg: icon('<rect x="3" y="9" width="22" height="10" rx="3"/><circle cx="8" cy="14" r="1"/><circle cx="14" cy="14" r="1"/><path d="M20 14V4"/><circle cx="20" cy="4" r="1.5"/>'),
  crown: icon('<path d="M4 21h20M5 18l-1-10 6 5 4-8 4 8 6-5-1 10z"/>'),
  match: icon('<rect x="3" y="6" width="10" height="14" rx="1.5"/><rect x="15" y="6" width="10" height="14" rx="1.5"/><path d="M6 13h4M18 13h4M20 11v4"/>'),
  house: icon('<path d="M4 13l10-8 10 8"/><path d="M7 11v12h14V11"/><path d="M12 23v-6h4v6"/>'),
  cash: icon('<rect x="3" y="8" width="22" height="12" rx="1.5"/><circle cx="14" cy="14" r="3"/><path d="M7 11v6M21 11v6"/>'),
  steal: icon('<path d="M4 10h16l-4-4M24 18H8l4 4"/>'),
};

function action(a, look) {
  if (!a) return '';
  const id = a.id ? ` id="${a.id}"` : '';
  const act = a.act ? ` data-act="${a.act}"` : '';
  const more = a.attrs ? ` ${a.attrs}` : '';
  const cls = `f-btn f-btn--${look}`;
  const ctl = a.href
    ? `<a class="${cls}" href="${a.href}"${id}${act}${more}>${a.label}</a>`
    : `<button${/\btype=/.test(more) ? '' : ' type="button"'} class="${cls}"${id}${act}${more}>${a.label}</button>`; // attrs may make it a submit
  return `<div class="f-home__action">${ctl}${a.note ? `<p class="f-home__note">${a.note}</p>` : ''}</div>`;
}

// The mascot moves like Odd Card's: a blink every few seconds and a wiggle when tapped. Both are one-shot classes,
// never a loop, and neither runs under reduced motion or when the page sets data-fx="off".
let timer = 0;
export function startMascot(root = document) {
  const calm = () => (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)
    || document.documentElement.dataset.fx === 'off';
  const pulse = (el, cls) => {
    if (calm()) return;
    el.classList.remove(cls); void el.getBoundingClientRect(); el.classList.add(cls);
    el.addEventListener('animationend', () => el.classList.remove(cls), { once: true });
  };
  if (!timer) {
    timer = setInterval(() => document.querySelectorAll('.f-mascot:not(.is-blink)').forEach((m) => pulse(m, 'is-blink')), 4200);
    document.addEventListener('click', (e) => {
      const m = e.target.closest && e.target.closest('.f-mascot');
      if (m) pulse(m, 'is-poke');
    });
  }
  return root;
}
