// Tap a card to pop it out into the shared modal. Without JS the Play links are plain links and still work.
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
// Low-end devices get a flat pop (scale and opacity) and no tilt, and skip the backdrop blur (see styles.css).
const lowEnd = navigator.hardwareConcurrency <= 4 || navigator.deviceMemory <= 4;
const POP_MS = lowEnd ? 320 : 500; // the longest card animation is 500ms
if (lowEnd) document.documentElement.classList.add("low-end");

const home = document.querySelector(".home");
const modal = document.getElementById("modal");
const sheet = modal.querySelector(".sheet");
const closeButton = modal.querySelector(".close");
let openCard = null;

document.querySelector(".games").addEventListener("click", (event) => {
  const card = event.target.closest(".game");
  if (!card || card.classList.contains("is-going")) return;
  // Let new-tab and new-window clicks on a Play link go straight through.
  if (event.target.closest(".play") && (event.metaKey || event.ctrlKey || event.shiftKey)) return;
  event.preventDefault();
  popOut(card);
});

function popOut(card) {
  openCard = card;
  if (reduceMotion.matches) return openModal(card);
  card.classList.add("is-going", "is-popping");
  card.addEventListener("animationend", () => card.classList.remove("is-popping"), { once: true });
  setTimeout(() => openModal(card), POP_MS);
}

function openModal(card) {
  if (!modal.hidden) return;
  const cardPlay = card.querySelector(".play");
  modal.className = "modal m-" + card.dataset.game;
  modal.querySelector(".name").textContent = card.querySelector(".name").textContent;
  modal.querySelector(".pitch").textContent = card.querySelector(".pitch").textContent;
  modal.querySelector(".players").textContent = card.dataset.players;
  modal.querySelector(".about").textContent = card.dataset.about;
  const play = modal.querySelector(".play");
  play.href = cardPlay.href;
  play.textContent = cardPlay.textContent;

  modal.hidden = false;
  home.inert = true;
  document.documentElement.classList.add("modal-open");
  if (!reduceMotion.matches) {
    sheet.classList.add("is-entering");
    sheet.addEventListener("animationend", () => sheet.classList.remove("is-entering"), { once: true });
  }
  window.addEventListener("keydown", onKey);
  closeButton.focus();
}

function closeModal() {
  if (modal.hidden) return;
  modal.hidden = true;
  home.inert = false;
  document.documentElement.classList.remove("modal-open");
  window.removeEventListener("keydown", onKey);
  sheet.style.removeProperty("--rx");
  sheet.style.removeProperty("--ry");
  sheet.style.removeProperty("--sheen-x");
  // Focus goes back to the card that was popped out.
  if (openCard) {
    openCard.classList.remove("is-going");
    openCard.querySelector(".play").focus();
  }
  openCard = null;
}

closeButton.addEventListener("click", closeModal);

// Pointer tilt for the open panel. Only pointermove starts work, and each frame is one rAF: no idle loop.
// The same frame sets the custom properties the CSS reads for the tilt and the sheen.
// Listening on the full-screen overlay, not the panel: the panel tilts away from the pointer at its edges,
// and that would fire pointerleave and flip it back in a loop.
let tiltX = 0; // -0.5 (left) to 0.5 (right) across the panel, clamped
let tiltY = 0; // -0.5 (top) to 0.5 (bottom), clamped
let tiltFrame = 0;
const clamp = (v) => Math.max(-0.5, Math.min(0.5, v));
modal.addEventListener("pointermove", (event) => {
  if (lowEnd || reduceMotion.matches) return;
  const box = sheet.getBoundingClientRect();
  tiltX = clamp((event.clientX - box.left) / box.width - 0.5);
  tiltY = clamp((event.clientY - box.top) / box.height - 0.5);
  if (!tiltFrame) tiltFrame = requestAnimationFrame(applyTilt);
});
modal.addEventListener("pointerleave", () => {
  tiltX = 0;
  tiltY = 0;
  if (!tiltFrame) tiltFrame = requestAnimationFrame(applyTilt);
});
function applyTilt() {
  tiltFrame = 0;
  sheet.style.setProperty("--rx", (-tiltY * 8).toFixed(2) + "deg");
  sheet.style.setProperty("--ry", (tiltX * 10).toFixed(2) + "deg");
  sheet.style.setProperty("--sheen-x", (tiltX * 100).toFixed(1) + "%");
}
modal.addEventListener("click", (event) => {
  if (event.target === modal) closeModal(); // tap outside the panel
});

function onKey(event) {
  if (event.key === "Escape") return closeModal();
  if (event.key !== "Tab") return;
  // Keep Tab inside the dialog: Close and Play are the only things in it.
  const first = closeButton;
  const last = modal.querySelector(".play");
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

// Coming back from the back-forward cache: close any open modal and reset the card so it is not stuck mid-animation.
window.addEventListener("pageshow", (event) => {
  if (!event.persisted) return;
  closeModal();
  for (const card of document.querySelectorAll(".is-going")) card.classList.remove("is-going");
});
