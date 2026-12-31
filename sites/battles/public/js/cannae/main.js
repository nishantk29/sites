// Cannae's page: hands the shared player this battle's history, its pictures and its camera, and tells the story over them.
import { mountPlayer } from '../engine/player.js';
import { mountStory } from '../engine/story.js';
import { camOf, pathShot } from '../engine/glide.js';
import { mountMoment, drawn } from '../engine/moment.js';
import * as battle from './battle.js';
import * as mosaic from './scene.js';
import { BEATS } from './story.js';
import { floor } from './lay.js';
import { viewFor } from './pocket.js';
import { along, eyeAt, floorAt } from './stages.js';

// The day is told in several places (stages.js), each a small world of its own, so the camera is set down afresh in each.
const AHEAD = 6, whole = camOf(eyeAt(0), {}, AHEAD);
let player = null, story = null;
// A line may stand somewhere else in the same picture (`eye` in story.js).
const stand = (t, out = {}) => { const own = story && BEATS[story.at].eye; if (!own) return eyeAt(t, out); out.leg = out.stage = 1000 + story.at; return along(own, t, out); };
const shot = pathShot({ eyeAt: stand, heightAt: floorAt, whole, player: () => player, ahead: AHEAD });
player = window.battle = mountPlayer({ battle, art: mosaic, shots: battle.CHAPTERS.map(() => shot), whole, closest: 3, farthest: 9, lowest: 0.02, highest: 0.5, keen: 60 });

// The field from above, as a floor: ready all through the story, and shown for the lines that ask for it.
mountMoment({ player, from: 0, to: battle.DURATION + 1, enter: 0.9, leave: 0.4, hold: true, when: () => Boolean(story && BEATS[story.at].above),
  art: drawn(floor, viewFor), reveal: (box, k) => { box.style.clipPath = k < 1 ? `circle(${k * 88}% at 50% 50%)` : ''; } });
story = mountStory({ player, beats: BEATS });
