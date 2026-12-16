// The Game Night home screen: one template for every game (docs/design-standard.md, "Home screen").
// Source of truth: packages/game-kit/home.js. `npm run sync-kit` copies it to each game's public/js/home.js; never edit a copy.
// The order and the places never change from game to game: a hero (mascot, title, tagline, player count) and one action
// panel (an optional short setup form, the primary action, then the other ways to play, each with an optional one-line note).
// Every value passed in is trusted HTML written by the game (fixed text, never something a player typed).

// opts: { title, tagline, players, mascot (HTML; default the game's icon), setup (HTML), primary, secondary: [] }
// An action is { label, act, href, note, id, attrs }: act becomes data-act, href makes it a link. A button is
// type="button" unless attrs sets its own type (attrs: 'type="submit" form="setup"' submits a setup form).
export function homeHtml({ title, tagline, players, mascot = '', setup = '', primary, secondary = [] }) {
  const art = mascot || '<picture><source media="(prefers-color-scheme: dark)" srcset="/icons/favicon-dark.svg"><img class="f-mascot__icon" src="/icons/favicon.svg" alt="" width="96" height="96"></picture>';
  return `<main id="main" class="f-home" tabindex="-1">
  <section class="f-home__hero" aria-labelledby="f-home-title">
    <div class="f-home__mascot f-mascot" aria-hidden="true">${art}</div>
    <h1 class="f-home__title" id="f-home-title">${title}</h1>
    <p class="f-home__tagline">${tagline}</p>
    ${players ? `<p class="f-home__players">${players}</p>` : ''}
  </section>
  <section class="f-home__panel" aria-label="Play ${title}">
    ${setup ? `<div class="f-home__setup">${setup}</div>` : ''}
    <div class="f-home__actions">
      ${action(primary, 'primary')}
      ${secondary.map((a) => action(a, 'secondary')).join('\n      ')}
    </div>
  </section>
</main>`;
}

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
