// The front. Clubs are one section; another kind of football history gets a section of its own when there is something in it.
import { facade, cannon } from './art.mjs';

export default {
  file: 'index.html',
  path: '/',
  title: 'Football History: stories from the grounds',
  description: 'Football history told from the grounds where it happened, with sources. It starts with Arsenal and the rivalry with Tottenham.',
  main: `<div class="hero">
<div class="hero__say"><h1>Football history</h1><p class="lead">How six of England’s biggest clubs began, where they have played and what they have won.</p></div>
<h2 class="section-name" id="clubs">Clubs: Arsenal</h2>
<div class="scene">${facade('An Art Deco stadium front lettered Arsenal Stadium, with floodlights behind it')}<div class="scene__gun">${cannon}</div></div>
<div class="hero__do"><a class="nk-btn nk-btn--primary" href="/arsenal/">The Arsenal story</a><a class="nk-btn nk-btn--secondary" href="/arsenal/spurs/">Why hate the Spurs?</a></div>
</div>
<section class="band band--clubs"><div class="wrap-in"><h2>More clubs</h2><div class="club"><h3>Chelsea</h3><p>Founded in 1905 to fill a football ground that Fulham had turned down.</p><a class="nk-btn nk-btn--secondary" href="/chelsea/">The Chelsea story</a></div><div class="club"><h3>Liverpool</h3><p>Started in 1892, after Everton moved out of Anfield.</p><a class="nk-btn nk-btn--secondary" href="/liverpool/">The Liverpool story</a></div><div class="club"><h3>Manchester City</h3><p>A church team that took the city's name.</p><a class="nk-btn nk-btn--secondary" href="/manchester-city/">The City story</a></div><div class="club"><h3>Manchester United</h3><p>Started by railway workers in 1878, it almost folded in 1902.</p><a class="nk-btn nk-btn--secondary" href="/manchester-united/">The United story</a></div><div class="club"><h3>Tottenham Hotspur</h3><p>Arsenal’s north London neighbours and oldest rivals.</p><a class="nk-btn nk-btn--secondary" href="/tottenham/">The Tottenham story</a></div></div></section>`,
};
