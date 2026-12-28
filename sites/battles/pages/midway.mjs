// Midway's page. Run `node pages.mjs` from sites/battles to write it.
import { page } from '../build.mjs';

page({
  file: 'midway/index.html',
  title: 'Midway, 1942 - Battles',
  description: 'Stand on the flight decks and fly beside the squadrons in the carrier battle of 4 June 1942, hour by hour, in a Japanese woodblock print you can play, pause and turn.',
  script: '/js/midway/main.js',
  css: ['/css/theatre.css', '/css/midway.css'],
  preload: '/fonts/zen-antique-subset-400-normal.woff2',
  main: `<main id="main" class="battle">
<div class="theatre">
<div class="title"><h1>Midway</h1><p>4 June 1942, off Midway Atoll in the Pacific Ocean. The strategy: set a trap.</p><div class="watch">
  <svg id="chart" viewBox="-87 -84 180 164" role="img" aria-label="A small chart of the sea around Midway, north at the top. Red marks are Japanese, blue marks American, and a ring shows where you are.">
    <rect class="sea" x="-87" y="-84" width="180" height="164"/>
    <g transform="scale(1.2)"><circle class="land" cx="36" cy="58" r="2.6"/><circle id="here" r="6.5"/></g><text x="36" y="75" text-anchor="end">Midway</text>
  </svg>
  <p class="hour" id="hour" aria-hidden="true">4:30 am</p>
  <p id="where">On Akagi’s flight deck</p>
</div></div>
<div class="stage" id="stage">
  <picture><source media="(max-width: 599px)" srcset="/openings/midway-small.webp"><img class="stage__still" src="/openings/midway.webp" alt="" fetchpriority="high"></picture>
  <canvas id="field" tabindex="0" role="img" aria-label="A woodblock print that moves. It follows the battle from the decks of the carriers, a gun pit on Midway and the air beside the planes, from before sunrise to night. The same events are told in words beside the picture. Drag or use the arrow keys to turn the view."></canvas>
  <div id="labels" aria-hidden="true"></div>
  <p class="flat-note">This browser cannot draw the moving print. The battle is still told here, step by step.</p>
</div>
<section class="chapter" aria-live="polite">
  <p class="chapter__count" id="phase">1 of 10</p>
  <h2 id="title">Launch before sunrise</h2>
  <div class="opening" data-opening>
    <p class="opening__when"><strong>4 June 1942.</strong> The open Pacific, near the tiny island of Midway.</p>
    <ul class="opening__sides">
      <li><i class="k k--red"></i><span><strong>Red:</strong> Japan’s fleet, with four carriers and 264 aircraft.</span></li>
      <li><i class="k k--blue"></i><span><strong>Blue:</strong> America’s fleet, with three carriers, and the island’s airfield. 306 aircraft in all.</span></li>
    </ul>
    <p class="opening__why">Japan loses four of its big carriers, and the war in the Pacific turns.</p>
  </div>
  <dl class="lesson">
    <div><dt>America wants</dt><dd id="america">Wait east of Midway, out of sight.</dd></div><div><dt>Japan wants</dt><dd id="japan">Bomb the island, then meet whatever fleet comes.</dd></div>
  </dl>
  <p class="opening__watch" data-opening><strong>Watch for</strong> the Japanese carriers while their planes are being rearmed. That is when the American dive bombers arrive.</p>
  <p class="lesson__why" id="why">American codebreakers had read much of the Japanese plan. Three carriers were already waiting.</p>
  <div class="lesson__end" id="end" hidden>
    <p class="lesson__idea">Learn the enemy’s plan, and wait for him where he will not look.</p>
    <p class="lesson__where">The same idea as <a href="/austerlitz/">Austerlitz</a>, 1805: Napoleon looked weak, and the Allies walked into it.</p>
    <button type="button" class="nk-btn nk-btn--secondary" id="again">Watch the trap close again</button>
  </div>
  <details class="lesson__more"><summary>More about this step</summary><p id="text">Nagumo’s four carriers launch 108 aircraft to bomb the American base on Midway.</p></details>
</section>
<div class="controls">
  <div class="controls__row">
    <button type="button" class="nk-btn nk-btn--secondary" id="prev">Back</button>
    <button type="button" class="nk-btn nk-btn--primary" id="play">Play the battle</button>
    <button type="button" class="nk-btn nk-btn--secondary" id="next">Next</button>
  </div>
  <label class="scrub"><span class="vh">Moment in the battle</span><input type="range" id="scrub" min="0" max="100" step="0.1" value="0"></label>
  <div class="controls__row controls__row--small">
    <label class="pick"><span class="pick__word">Speed</span> <select id="speed"><option value="read" selected>Read along</option><option value="0.5">Half</option><option value="1">Normal</option><option value="2">Twice</option></select></label>
    <label class="pick"><input type="checkbox" id="names" checked> Names</label>
    <button type="button" class="nk-btn nk-btn--secondary" id="follow" aria-pressed="true">Follow the action</button>
    <button type="button" class="nk-btn nk-btn--secondary" id="closer">Closer</button>
    <button type="button" class="nk-btn nk-btn--secondary" id="farther">Farther</button>
  </div>
</div>
</div>
<div class="prose">
<aside class="prose__side">
<h2>Reading the picture</h2>
<p>Each aircraft in the picture stands for <span id="scale">1</span> aircraft that flew. When one falls into the sea, one was lost, shot down or out of fuel.</p>
<p>The clock shows the time at Midway, and the light follows it. The minutes around 10:20 are slowed down and the long flights are sped up.</p>
<p>You see the day from the ships, from the island and from the air beside the planes. The line by the clock says where you are standing. Ships, aircraft and people are at their true size next to each other.</p>
<p>On a large screen a small chart by the title shows the whole sea, about 250 nautical miles across. The ring marks where you are. The ships of each fleet are spread apart on it so that you can tell them apart.</p>
<ul class="key">
  <li><i class="k k--red"></i><span>Red discs: Japanese aircraft and the wooden decks of the Japanese carriers</span></li>
  <li><i class="k k--blue"></i><span>Blue discs with a white star: American aircraft</span></li>
  <li><i class="k k--foam"></i><span>Thin white lines running at a ship: torpedoes</span></li>
</ul>
<h2>The numbers</h2>
<div class="table-wrap"><table class="compare compare--panel" role="table">
  <caption class="vh">What was counted on each side</caption>
  <thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader"><span class="vh">What is counted</span></th><th scope="col" role="columnheader">Japan</th><th scope="col" role="columnheader">United States</th></tr></thead>
  <tbody role="rowgroup">
    <tr role="row"><th scope="row" role="rowheader">Carriers</th><td data-label="Japan">4</td><td data-label="United States">3</td></tr>
    <tr role="row"><th scope="row" role="rowheader">Warships</th><td data-label="Japan">20</td><td data-label="United States">25</td></tr>
    <tr role="row"><th scope="row" role="rowheader">Aircraft</th><td data-label="Japan">264</td><td data-label="United States">306</td></tr>
    <tr role="row"><th scope="row" role="rowheader">Ships sunk</th><td data-label="Japan">4 carriers, 1 cruiser</td><td data-label="United States">1 carrier, 1 destroyer</td></tr>
    <tr role="row"><th scope="row" role="rowheader">Aircraft lost</th><td data-label="Japan">248</td><td data-label="United States">About 150</td></tr>
    <tr role="row"><th scope="row" role="rowheader">Dead</th><td data-label="Japan">3,057</td><td data-label="United States">307</td></tr>
  </tbody>
</table></div>
<p>Ships and aircraft are those that met on 4 June, and the American aircraft include Midway’s own. Losses run to 7 June. Of Japan’s 264 aircraft, 248 were on the four carriers and all of those were lost. The other 16 were small floatplanes from its battleships and cruisers, and several of them were lost too.</p>
<p>The dead aboard the Japanese carriers were 811 in Kaga, 711 in Sōryū, 392 in Hiryū and 267 in Akagi. Another 700 or so died when the cruiser Mikuma was sunk on 6 June.</p>
<p>Three American airmen were pulled from the sea by Japanese destroyers, questioned and then killed: Wesley Osmus, Frank O’Flaherty and Bruno Gaido.</p>
</aside>
<div class="prose__main">
<h2>The strategy: set a trap</h2>
<ul class="points">
  <li><strong>The codebreakers.</strong> American codebreakers had read much of the Japanese plan.</li>
  <li><strong>The blind spot.</strong> Nagumo believed no American carrier was near, so he sent his planes to bomb Midway. Three American carriers were waiting to the east, out of his sight.</li>
  <li><strong>The trap closes.</strong> The trap closed while Nagumo’s planes were being rearmed in the hangars, fuelled and partly armed.</li>
</ul>
<p class="takeaway">When the dive bombers came out of the sky, there was nothing on the decks to launch and a great deal below to burn.</p>
<h2>After the battle</h2>
<p>Early on 5 June Admiral Yamamoto called off the landing on Midway and his fleet turned for home.</p>
<p>American crews went back aboard Yorktown to save her. On 6 June a Japanese submarine, I-168, torpedoed her and sank the destroyer Hammann alongside. Yorktown went down at dawn on 7 June.</p>
<p>Two months later the United States began its own advance, with a landing on Guadalcanal. The airfield there was named after Major Lofton Henderson, who died leading Midway’s Marine dive bombers against Hiryū.</p>
<h2>What older accounts got wrong</h2>
<ul class="points">
  <li><strong>The decks.</strong> For decades most books said the Japanese carriers were caught with their decks full of planes, five minutes from launching. That came from a memoir by Fuchida Mitsuo, who was aboard Akagi.</li>
  <li><strong>The records.</strong> Japanese air records and the official Japanese history show something else. Akagi was landing patrol fighters at 10:10, which needs an empty deck, and the attack planes were still below. So in the picture that strike is down in the hangar, being rearmed, and not up on the deck.</li>
  <li><strong>The odds.</strong> The battle is also often told as a few Americans beating a far larger fleet. Japan’s whole fleet was larger, but most of it was hundreds of miles away. The forces that met on 4 June were close to even.</li>
</ul>
<h2>What historians disagree about</h2>
<ul class="points">
  <li><strong>Where the ships were.</strong> The early positions come from a US Naval War College study made in 1948 with Japanese records. After about 9:17 the tracks here are estimates between a few reported fixes, and the places of ships within a fleet are arranged for clarity.</li>
  <li><strong>How close Nagumo was to launching.</strong> Historians now agree the strike was not on deck. They still differ on how far the rearming had got, and on whether he should have sent a smaller strike at once.</li>
  <li><strong>What the torpedo squadrons achieved.</strong> <p>They were long said to have drawn the Japanese fighters down to sea level and so cleared the way for the dive bombers. Jonathan Parshall argues that this holds poorly for the first two attacks, which ended well before 10:20.</p><p>All three did help to keep the decks busy. Of their 41 planes the usual count is 35 lost and six back. Some lists add two of Yorktown’s that came through the attack but never landed on a carrier, and this page counts those as lost.</p></li>
  <li><strong>Where Hornet’s bombers went.</strong> They never found the enemy. Their report says they flew south-west, but many historians think they flew nearly due west. The small chart shows the western course.</li>
  <li><strong>Who hit Akagi.</strong> The bomb is usually credited to Lieutenant Richard Best, though some accounts give it to one of his two wingmen.</li>
  <li><strong>Midway’s fighters.</strong> Sources give between 24 and 28 in the air and 14 to 16 lost. This page uses 25, with 15 lost.</li>
</ul>
<p>The picture leaves out Enterprise’s fighters, which followed the wrong squadron, Hornet’s afternoon strike, the later raids by B-17s and most scouting flights. It ends on the night of 4 June.</p>
<h2>About the art</h2>
<ul class="points">
  <li><strong>The manner.</strong> The scene is our own design in the manner of <em>shin-hanga</em>, the Japanese colour woodblock landscapes of the 1910s to 1950s.</li>
  <li><strong>How the prints were made.</strong> Printers such as those who worked for the artist Kawase Hasui built a picture from flat inks, one carved block for each, with a dark key line. They wiped the ink by hand so that sky and water faded from deep to pale, a method called <em>bokashi</em>.</li>
  <li><strong>One day, one sheet.</strong> Many of these prints are studies of one hour: dawn, noon, dusk or night. This battle lasted one long day, so the sheet changes colour with it.</li>
  <li><strong>An older habit.</strong> The style belongs to the time, and there was an older habit of printing sea battles this way: Kobayashi Kiyochika made prints of the war with China in 1894.</li>
  <li><strong>Not a picture from 1942.</strong> But this is <em>not</em> a picture from 1942. In Japan the navy announced a victory at Midway and hid the loss of its carriers. It is an American victory shown in a Japanese art, and it follows both sides through the day.</li>
  <li><strong>What is arranged.</strong> Nobody wrote down where each person stood, so the crews are arranged, and so is the spacing of ships and planes. Two sights that look invented are on record. A Marauder flown by Lieutenant James Muri really did fly the length of Akagi’s flight deck, level with her bridge. And a bomb really did throw Hiryū’s forward lift up against her bridge, where a photograph shows it standing.</li>
  <li><strong>The glass chart.</strong> When the dive bombers arrive, the picture changes to a printed glass chart lit from below. That is our own design too. The ships and planes on it are drawn far too big for the sea. How many planes stood in each hangar, and where, is not known exactly, so those are arranged.</li>
  <li><strong>The lettering and the names.</strong> The headings are set in Zen Antique, a modern typeface based on old Japanese printing types. The carriers’ names mean Red Castle (Akagi), Blue Dragon (Sōryū) and Flying Dragon (Hiryū). Kaga is an old province.</li>
</ul>
<h2>Sources</h2>
<h3>Accounts of the battle</h3>
<ul class="sources">
  <li><a href="https://www.usni.org/magazines/naval-history/2024/june/marine-airs-dark-day-midway">Marine Air’s Dark Day at Midway</a><span class="note">Naval History, 2024, on the island’s fighters and dive bombers.</span></li>
  <li><a href="https://digital-commons.usnwc.edu/cgi/viewcontent.cgi?article=2464&amp;context=nwc-review">Parshall, Dickson and Tully, Doctrine Matters: Why the Japanese Lost at Midway</a><span class="note">Naval War College Review, 2001, on what was on the Japanese decks.</span></li>
  <li><a href="https://www.usni.org/magazines/naval-history/2022/june/timeless-battle-evolving-interpretations">Jonathan Parshall, Timeless Battle, Evolving Interpretations</a><span class="note">Naval History, 2022, on how the story has changed, with the totals used above.</span></li>
  <li><a href="https://digital-commons.usnwc.edu/cgi/viewcontent.cgi?article=1601&amp;context=nwc-review">Jonathan Parshall, Reflecting on Fuchida</a><span class="note">Naval War College Review, on the memoir’s errors.</span></li>
  <li><a href="https://digital-commons.usnwc.edu/cgi/viewcontent.cgi?article=2466&amp;context=nwc-review">Dallas Isom, In My View</a><span class="note">A different reading of the rearming.</span></li>
  <li><a href="https://www.usni.org/magazines/naval-history-magazine/2017/june/sinking-carriers">Jonathan Parshall, Sinking the Carriers</a><span class="note">The size, losses and hits of the dive bomber attacks.</span></li>
</ul>
<h3>Records and later events</h3>
<ul class="sources">
  <li><a href="https://www.history.navy.mil/content/dam/nhhc/about-us/leadership/hgram_pdfs/H-Gram_006.pdf">Samuel Cox, H-Gram 006</a><span class="note">US Naval History and Heritage Command, for the order of events and squadron losses.</span></li>
  <li><a href="http://midway1942.ru/docs/usn_doc_25.shtml">Richard Bates, The Battle of Midway: Strategical and Tactical Analysis</a><span class="note">US Naval War College, 1948, for positions and courses.</span></li>
  <li><a href="https://www.history.navy.mil/about-us/leadership/director/directors-corner/h-grams/h-gram-068/h-068-2.html">Naval History and Heritage Command, Bruno Gaido</a><span class="note">On the captured airmen.</span></li>
  <li><a href="https://www.history.navy.mil/browse-by-topic/wars-conflicts-and-operations/world-war-ii/1942/midway.html">Battle of Midway</a><span class="note">Naval History and Heritage Command, on the days after 4 June, with the photograph of Hiryū’s lift.</span></li>
  <li><a href="https://www.history.navy.mil/about-us/leadership/director/directors-corner/h-grams/h-gram-006/h-006-3.html">Samuel Cox, The Sacrifice</a><span class="note">US Naval History and Heritage Command, on the torpedo planes and Muri’s flight along Akagi’s deck.</span></li>
  <li><a href="https://www.nationalww2museum.org/war/articles/solomon-islands-campaign-guadalcanal">The Solomon Islands Campaign: Guadalcanal</a><span class="note">National WWII Museum.</span></li>
</ul>
<h3>The art</h3>
<ul class="sources">
  <li><a href="http://mercury.lcs.mit.edu/~jnc/prints/process.html">Production of Japanese Woodblock Prints</a><span class="note">On blocks, key lines and bokashi.</span></li>
  <li><a href="https://www.history.navy.mil/browse-by-topic/exploration-and-innovation/steam-navy/sino-japanese-war/sino-japanese-prints.html">Sino-Japanese War Woodblock Prints</a><span class="note">US Navy Art Collection, for Kiyochika’s naval prints.</span></li>
</ul>
</div>
</div>
</main>`,
});
