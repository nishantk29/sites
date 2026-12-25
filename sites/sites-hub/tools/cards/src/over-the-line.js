// Over the Line: the ball rolls in and stops over the line, short of it or on it, then goes back for another go.
import { createScene, rest } from '../../../../over-the-line/public/js/scene.js';
import { card } from './kit.js';

const STOPS = [0.72, 0.5, 0.26].map(rest), TURN = 5.4, BACK = 4.4, AWAY = -1.2;

export function mount(canvas) {
  return card((width, height) => {
    let box = { left: 0, top: 0, width, height };
    canvas.getBoundingClientRect = () => box; // the canvas is not on the page, so it has no size there
    const scene = createScene(canvas, { turf: true });
    let done = -1;
    return {
      draw(t) {
        const turn = Math.floor(t / TURN), step = turn * 2 + (t % TURN > BACK ? 1 : 0), stop = STOPS[turn % STOPS.length];
        if (step === done) return;
        done = step;
        if (step % 2) scene.roll(AWAY, { from: stop, time: 1000 }); else scene.roll(stop, { from: AWAY, time: 1900 });
      },
      destroy() { box = { left: 0, top: 0, width: 0, height: 0 }; }, // it stops redrawing when it has no size
    };
  });
}
