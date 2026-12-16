// How it works: a card's miniature plays (about ten seconds, set in site.css) each time it scrolls into view.
// Under reduced motion the CSS never animates, so this only toggles a class.
const io = new IntersectionObserver((entries) => {
  for (const e of entries) e.target.classList.toggle('is-on', e.isIntersecting);
}, { threshold: 0.5 });
for (const svg of document.querySelectorAll('.how-th')) io.observe(svg);
