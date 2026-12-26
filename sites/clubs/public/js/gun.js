// Fire the cannon: the barrel kicks back, smoke puffs and the ball flies. Once per press, and not at all under
// reduced motion, where the button stays hidden.
const button = document.querySelector('[data-fire]');
const scene = document.querySelector('.scene');
if (button && scene && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  button.hidden = false;
  button.addEventListener('click', () => {
    scene.classList.remove('is-firing');
    void scene.offsetWidth; // restart the run when pressed again
    scene.classList.add('is-firing');
  });
}
