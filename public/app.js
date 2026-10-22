// Tap animation before navigating. Without JS the Play links are plain links and still work.
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const LEAVE_MS = 500; // the longest card animation is 500ms

for (const link of document.querySelectorAll(".play")) {
  link.addEventListener("click", (event) => {
    // Let reduced-motion users, new-tab clicks and repeat taps go straight through.
    if (reduceMotion.matches || event.metaKey || event.ctrlKey || event.shiftKey) return;
    const card = link.closest(".game");
    if (card.classList.contains("is-going")) return;

    event.preventDefault();
    card.classList.add("is-going");
    setTimeout(() => {
      window.location.href = link.href;
    }, LEAVE_MS);
  });
}

// Coming back from the back-forward cache: reset the card so it is not stuck mid-animation.
window.addEventListener("pageshow", (event) => {
  if (!event.persisted) return;
  for (const card of document.querySelectorAll(".is-going")) card.classList.remove("is-going");
});
