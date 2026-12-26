// Keeps the page you are on in view in the row of learn pages, measured again once the site's letters have arrived.
const here = document.querySelector('.learn-nav [aria-current]');
if (here) {
  const strip = here.parentElement, centre = () => { strip.scrollLeft = here.offsetLeft - strip.offsetLeft - (strip.clientWidth - here.offsetWidth) / 2; };
  centre();
  document.fonts?.ready.then(centre);
}
