// Plays a "how it works" drawing: once when it is wholly on screen, and again on the button. The page arrives with the
// drawing finished and still, so nothing is missing without this or under reduced motion.
const FPS = 12;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

for (const svg of document.querySelectorAll('svg[data-how]')) {
  const { draw, SECONDS: seconds, APART: apart = false } = await import(`./how-${svg.dataset.how}.js`), still = svg.querySelector(':scope > use');
  const button = svg.parentElement.querySelector('.how__replay');
  let timer = 0, path = null;
  const stop = () => { clearTimeout(timer); timer = 0; if (path) path.replaceWith(still); path = null; svg.classList.remove('is-apart'); };
  const play = () => {
    if (calm.matches || timer) return;
    const start = performance.now();
    let take = 0;
    const frame = () => {
      const now = performance.now(), t = (now - start) / 1000 / seconds;
      if (t >= 1) return stop();
      if (!path) { path = document.createElementNS('http://www.w3.org/2000/svg', 'path'); still.replaceWith(path); svg.classList.toggle('is-apart', apart); }
      path.setAttribute('d', draw(t, ++take).path);
      // A slow phone gets fewer pictures rather than a stuck page.
      const cost = performance.now() - now;
      timer = setTimeout(frame, Math.max(1000 / FPS - cost, cost));
    };
    timer = setTimeout(frame, 0);
  };
  button.hidden = false;
  button.addEventListener('click', play);
  const watch = new IntersectionObserver(([e]) => { if (e.isIntersecting) { watch.disconnect(); setTimeout(play, 500); } }, { threshold: 0.9 });
  watch.observe(svg);
  calm.addEventListener('change', () => { if (calm.matches) stop(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
}
