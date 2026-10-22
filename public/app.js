// Tap a card to pop it out into the shared modal. Without JS the Play links are plain links and still work.
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const POP_MS = 500; // the longest card animation is 500ms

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
  card.classList.add("is-going");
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
  // Focus goes back to the card that was popped out.
  if (openCard) {
    openCard.classList.remove("is-going");
    openCard.querySelector(".play").focus();
  }
  openCard = null;
}

closeButton.addEventListener("click", closeModal);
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
