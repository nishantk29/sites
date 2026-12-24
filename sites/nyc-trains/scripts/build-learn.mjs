// Writes public/learn/ from content/. Run `npm run learn` after editing content; test/unit/learn.test.js fails on drift.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { fill, header, footer } from '../../../packages/nk-design-system/chrome/chrome.mjs';
import { CHECKED, SOURCES, GROUPS } from '../content/trains.mjs';
import { CHAPTERS, SOURCES as CHAPTER_SOURCES } from '../content/chapters.mjs';
import { car, glaze } from './learn/tiles.mjs';
import { lirrModel } from '../public/learn/which-train.js';
import timesSq from '../content/stations/times-sq.mjs';
import grandCentral from '../content/stations/grand-central.mjs';
import unionSq from '../content/stations/union-sq.mjs';

export const STATIONS = [timesSq, grandCentral, unionSq];
const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const link = ([label, url]) => `<a href="${esc(url)}" rel="noopener">${esc(label)}</a>`;

// The theme script block is copied from the help page so every page reads the same choice.
const themeHead = () => fs.readFileSync(path.join(APP, 'public/help.html'), 'utf8').match(/<!-- nk-theme \{\} -->.*?<!-- \/nk-theme -->/s)[0];

function page({ title, description, body, current }) {
  const nav = [['/learn/', 'Learn'], ['/learn/trains', 'The trains'], ...CHAPTERS.map((c) => [`/learn/${c.slug}`, c.nav]), ['/learn/stations/', 'Stations'], ['/', 'Live times']]
    .map(([href, label]) => `<a href="${href}"${href === current ? ' aria-current="page"' : ''}>${label}</a>`).join('');
  const bar = { name: 'NYC Trains', help: { href: '/help' } }, foot = { credits: 'nyc-trains' };
  return fill(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
${themeHead()}
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)} - NYC Trains</title>
<meta name="description" content="${esc(description)}">
<meta name="color-scheme" content="light dark">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-dark.svg" type="image/svg+xml" media="(prefers-color-scheme: dark)">
<link rel="stylesheet" href="/ds/css/tokens.css">
<link rel="stylesheet" href="/ds/css/components.css">
<link rel="stylesheet" href="/ds/css/chrome.css">
<link rel="stylesheet" href="/styles.css">
<link rel="stylesheet" href="/learn/learn.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<!-- nk-header ${JSON.stringify(bar)} -->${header({ ...bar })}<!-- /nk-header -->
${glaze()}
<main id="main" class="learn">
<nav class="learn-nav" aria-label="Learn">${nav}</nav>
${body}
</main>
<!-- nk-footer ${JSON.stringify(foot)} -->${footer({ ...foot })}<!-- /nk-footer -->
</body>
</html>
`);
}

const sourceList = (keys, all) => `<section class="sources"><h2>Sources</h2><p>Checked ${CHECKED}.</p><ul>${keys.map((k) => `<li>${link(all[k])}</li>`).join('')}</ul></section>`;

function trainsPage() {
  const one = (t) => `<article class="train" id="${t.id}">${car(t.art)}
<div class="train__words"><h3>${t.name}</h3><p class="train__facts">${t.years}. Built by ${t.builder}. ${t.art.ft} feet a car.</p><p>${t.text}</p><p class="train__lines">${t.lines}</p></div></article>`;
  const groups = GROUPS.map((g) => `<section class="group" id="${g.id}"><h2>${g.title}</h2><p class="group__lede">${g.lede}</p>${g.trains.map(one).join('\n')}</section>`).join('\n');
  // A real reading from the LIRR feed on the morning these pages were written.
  const seen = lirrModel('7031');
  const keys = [...new Set(GROUPS.flatMap((g) => g.trains.flatMap((t) => t.src)))];
  const body = `<div class="lead"><div class="learn-hero"><h1>The trains</h1><p>Every kind of car you can board on the subway, the Long Island Rail Road, Metro-North and PATH, and some you can't any more. All are drawn to the same scale.</p></div>
<div class="hero__wall">${car(GROUPS[0].trains.at(-1).art, { hero: true })}</div></div>
<nav class="jump" aria-label="On this page">${GROUPS.map((g) => `<a href="#${g.id}">${g.title}</a>`).join('')}</nav>
<section class="which"><h2>Which one is coming for you?</h2>
<p>Only the Long Island Rail Road says. Its live feed gives a car number for many trains. At 9:53 am on December 24, 2026, train 809 reported car ${seen.number}, which makes it an ${seen.model}.</p>
<p>The subway, Metro-North and PATH feeds give no car number. For those, the best anyone can do is name the model that usually runs on the line.</p></section>
${groups}
<p class="note">The drawings are simplified. Colors on the older cars are approximate.</p>
${sourceList(keys, SOURCES)}`;
  return page({ title: 'The trains', description: 'Every train car on the New York subway, LIRR, Metro-North and PATH, old and new, drawn to scale.', body, current: '/learn/trains' });
}

const artOf = (id) => GROUPS.flatMap((g) => g.trains).find((t) => t.id === id).art;

function chapterPage(c) {
  const body = `<div class="lead"><div class="learn-hero"><h1>${c.title}</h1><p>${c.lede}</p></div>
<div class="hero__wall">${car(artOf(c.art), { hero: true })}</div></div>
<div class="story">${c.sections.map(([h, p]) => `<section><h2>${h}</h2><p>${p}</p></section>`).join('\n')}</div>
${sourceList([...new Set(c.sections.flatMap((x) => x[2]))], CHAPTER_SOURCES)}`;
  return page({ title: c.title, description: c.description, body, current: `/learn/${c.slug}` });
}

// keep "42 St" on one line
const whole = (name) => name.replace(/ (St|Sq)$/, '&nbsp;$1');
const sign = (s) => `<div class="sign" style="--tile:${s.tile}"><h1>${whole(s.name)}</h1></div>`;

function stationPage(s) {
  const body = `${sign(s)}
<p class="station__facts">Trains: ${s.lines}. Opened ${s.opened}.</p>
<p><a class="nk-btn nk-btn--primary" href="/#map">See live trains</a></p>
<div class="story">${s.story.map(([h, p]) => `<section><h2>${h}</h2><p>${p}</p></section>`).join('\n')}</div>
${sourceList([...new Set(s.story.flatMap((x) => x[2]))], s.sources)}`;
  return page({ title: s.name, description: `How ${s.name} got its name, when it opened and what is on its walls.`, body, current: '' });
}

function stationsPage() {
  const body = `<div class="learn-hero"><h1>Station stories</h1><p>Three stations so far. A station gets a story here once there is a real one, with sources.</p></div>
<ul class="signs">${STATIONS.map((s) => `<li><a class="sign" style="--tile:${s.tile}" href="/learn/stations/${s.slug}"><span>${whole(s.name)}</span></a></li>`).join('')}</ul>`;
  return page({ title: 'Station stories', description: 'The history behind New York stations.', body, current: '/learn/stations/' });
}

function indexPage() {
  const door = (href, label, art) => `<a class="door" href="${href}">${car(artOf(art), { hero: true })}<span>${label}</span></a>`;
  const body = `<div class="learn-hero"><h1>How New York gets around</h1><p>The trains, the railways that run them, how they were built and the stories of the stations you pass through.</p></div>
<div class="doors">${door('/learn/trains', 'The trains', 'r211')}
${CHAPTERS.map((c) => door(`/learn/${c.slug}`, c.title, c.door || c.art)).join('\n')}
${door('/learn/stations/', 'Station stories', 'redbird')}
${door('/', 'Live times', 'r188')}</div>`;
  return page({ title: 'Learn', description: 'The trains and stations of New York, explained.', body, current: '/learn/' });
}

export function pages() {
  return {
    'public/learn/index.html': indexPage(),
    'public/learn/trains.html': trainsPage(),
    ...Object.fromEntries(CHAPTERS.map((c) => [`public/learn/${c.slug}.html`, chapterPage(c)])),
    'public/learn/stations/index.html': stationsPage(),
    ...Object.fromEntries(STATIONS.map((s) => [`public/learn/stations/${s.slug}.html`, stationPage(s)])),
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  for (const [file, html] of Object.entries(pages())) fs.writeFileSync(path.join(APP, file), html);
  console.log('wrote public/learn');
}
