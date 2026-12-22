// Midway's page. Run `node pages.mjs` from sites/battles to write it.
import { page } from '../build.mjs';

page({
  file: 'midway/index.html',
  title: 'Midway, 1942 - Battles',
  description: 'Watch the carrier battle of 4 June 1942 hour by hour, as a Japanese woodblock print you can play, pause and turn.',
  script: '/js/midway/main.js',
  css: '/css/midway.css',
  preload: '/fonts/zen-antique-subset-400-normal.woff2',
  main: `<main id="main" class="battle">
<div class="title"><h1>Midway</h1><p>4 June 1942, Pacific Ocean. The carriers of the Japanese navy against those of the United States.</p></div>
<div class="stage" id="stage">
  <canvas id="field" tabindex="0" role="img" aria-label="A woodblock print of the open sea, with two fleets and their aircraft moving across it from before sunrise to night. The same events are told in words under the picture. Drag or use the arrow keys to turn the view."></canvas>
  <div id="labels" aria-hidden="true"></div>
  <p class="hour" id="hour" aria-hidden="true">4:30 am</p>
  <p class="flat-note">This browser cannot draw the moving print. The battle is still told below, step by step.</p>
</div>
<div class="controls">
  <div class="controls__row">
    <button type="button" class="nk-btn" id="prev">Back</button>
    <button type="button" class="nk-btn nk-btn--primary" id="play">Play the battle</button>
    <button type="button" class="nk-btn" id="next">Next</button>
  </div>
  <label class="scrub"><span class="vh">Moment in the battle</span><input type="range" id="scrub" min="0" max="100" step="0.1" value="0"></label>
  <div class="controls__row controls__row--small">
    <label class="pick">Speed <select id="speed"><option value="0.5">Half</option><option value="1" selected>Normal</option><option value="2">Twice</option></select></label>
    <label class="pick"><input type="checkbox" id="names" checked> Names</label>
    <button type="button" class="nk-btn" id="follow" aria-pressed="true">Follow the action</button>
    <button type="button" class="nk-btn" id="closer">Closer</button>
    <button type="button" class="nk-btn" id="farther">Farther</button>
  </div>
</div>
<section class="chapter" aria-live="polite">
  <p class="chapter__count" id="phase">1 of 10</p>
  <h2 id="title">Launch before sunrise</h2>
  <p id="text">Nagumo’s four carriers launch 108 aircraft to bomb the American base on Midway.</p>
</section>
<div class="prose"><span id="scale">1</span></div>
</main>`,
});
