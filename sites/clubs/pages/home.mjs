// The front: the clubs told so far. A new club adds its own pages beside arsenal.mjs and a button here.
import { facade, cannon } from './art.mjs';

export default {
  file: 'index.html',
  path: '/',
  title: 'The Big Six: English club histories',
  description: 'The histories of England\'s biggest football clubs, told from their own ground and their own times. Arsenal first.',
  main: `<div class="hero">
<div class="hero__say"><h1>England’s big six</h1><p class="lead">Each club’s history, told from its own ground. Arsenal comes first, and the other five will follow.</p></div>
<div class="scene">${facade('An Art Deco stadium front lettered Arsenal Stadium, with floodlights behind it')}<div class="scene__gun">${cannon}</div></div>
<div class="hero__do"><a class="nk-btn nk-btn--primary" href="/arsenal/">The Arsenal story</a><a class="nk-btn nk-btn--secondary" href="/arsenal/spurs/">Why hate the Spurs?</a></div>
</div>`,
};
