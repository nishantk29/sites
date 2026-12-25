// One to three o'clock: down from the observatory, over the roofs and along the bakers' chimneys.
import { level } from '../core/track.js';

export const observatory = level({ id: 'observatory', name: 'One o’clock', place: 'The Observatory', hour: 1 }, (r) => {
  r.flat(16).sign('Tap the right side to jump', 'Space to jump', -8).flat(12).cart(-4).flat(14).ticks(-10, 4).door(0);
  r.flat(8).sign('Hold the left side downhill to tuck and go faster', 'Hold Down or Shift downhill to tuck and go faster', -4).slope(46, -15).ticks(-34, 9, 0.6).flat(10).slope(18, 4).door(-2);
  r.flat(18).slope(40, -13).ticks(-30, 8, 0.6).kick(14, 4).arc(0, 6, 18, 3, -2).gap(9, -5).flat(18).door(-4);
  r.flat(14).sign('Tuck under the beams', 'Tuck under the beams', -10).bar(-2).flat(16).bar(-3).ticks(-1, 3, 0.6).slope(26, -8).flat(12).clock(-6);
  // a rolling lane, where a tuck in each dip pays for the next climb
  for (const d of [4, 5, 6]) r.dip(34, d).ticks(-22, 3, 0.7, 0, 3);
  r.door(-2).flat(10).cart(-4).flat(10).slope(44, -16).ticks(-32, 8, 0.6);
  const hill = r.kick(16, 5.5); hill.arc(0, 7, 26, 3, 1);
  r.fork(20, 1).flat(24).door(-12).ticks(-8, 4).slope(24, -5).flat(14).door(-3);
  r.gap(9, -7).flat(40).ticks(-30, 6).cart(-14).flat(20).arch(-6).slope(30, 5).flat(14).clock(-8).door(-2);
  r.slope(50, -18).ticks(-38, 10, 0.6).flat(6).kick(14, 4).arc(0, 6, 20, 3, -3).gap(9, -4).flat(16).bar(-3).door(4).flat(16).cart(-4).dip(30, 5).flat(10).door(-2);
  r.slope(40, -12).ticks(-30, 7, 0.6).flat(24).bar(-12).flat(18).end(-8);
});

export const roofs = level({ id: 'roofs', name: 'Two o’clock', place: 'Roofs', hour: 2 }, (r) => {
  r.flat(24).door(-4).gap(4, -1).flat(20).ticks(-14, 4).gap(5, 0.5).flat(18).gap(6, -2).flat(16).door(-6);
  // ridge after ridge: up one side of a roof, down the other
  for (let i = 0; i < 3; i++) r.slope(9, 3).slope(13, -5).ticks(-9, 3, 0.6).gap(5, 0.5);
  r.flat(18).clock(-8).sign('Go fast off the slope to reach the high roofs', 'Go fast off the slope to reach the high roofs', -6).slope(40, -14).ticks(-30, 8, 0.6).kick(14, 6).arc(0, 6, 22, 4, 4);
  const high = r.fork(17, 4.5); high.flat(22).door(-14).ticks(-8, 4).gap(5, 1).flat(18).door(-8).gap(6, 0).slope(20, -3).ticks(-14, 5).gap(7, 1).flat(20).door(-5).gap(6, -5).flat(10);
  r.gap(9, -8).flat(26).ticks(-18, 5).cart(-6).gap(5, -1).flat(22).bar(-8).gap(6, 0.5).flat(24).door(-8).cart(-12).gap(5, 0).flat(26).bar(-10).slope(18, 4);
  r.flat(20).clock(-10).gap(7, -2).slope(26, -8).ticks(-20, 6, 0.6).gap(8, 1).slope(26, -8).ticks(-20, 6, 0.6).gap(9, 1).flat(16).door(-4);
  r.flat(8).hump(22, 4).hump(22, 5).ticks(-11, 1, 1.4).hump(22, 5).flat(14).arch(-6).door(2).flat(10);
  r.slope(46, -17).ticks(-36, 10, 0.6).kick(13, 5).arc(0, 7, 26, 4, 2);
  r.fork(22, 2).flat(26).door(-14).ticks(-9, 4).gap(6, 0).flat(20).cart(-8).door(-2).slope(20, -7);
  r.gap(9, -9).flat(30).ticks(-22, 6).cart(-6).gap(6, 0).flat(20).bar(-8).gap(5, 1).flat(20).slope(16, 2);
  r.flat(16).door(-6).gap(7, -2).flat(30).end(-10);
});

export const bakers = level({ id: 'bakers', name: 'Three o’clock', place: 'The Bakers', hour: 3 }, (r) => {
  r.flat(26).door(-6).slope(20, -5).flat(10).sign('Hot chimneys lift you. Tuck to drop out', 'Hot chimneys lift you. Tuck to drop out', -8).vent(1, 6, 9, 13).gap(10, 4).flat(20).ticks(-15, 4).door(-4);
  r.gap(7, -3).flat(18).cart(-6).vent(1, 5, 11, 15).arc(0, 5, 14, 3, 4).gap(12, 6).flat(16).door(-6).slope(28, -9).ticks(-20, 6, 0.6);
  r.flat(12).clock(-6);
  // chimneys in a row with nothing between them
  r.vent(2, 5, 9, 13).vent(15, 5, 10, 14).vent(28, 5, 10, 14).arc(6, 4, 12, 1, 3).arc(20, 4, 12, 1, 3); const over = r.fork(38, 7);
  over.flat(18).door(-8).ticks(-5, 3).gap(6, 1).flat(14).door(-4).slope(22, -8);
  r.gap(8, -4).flat(16).crate(-6).gap(5, 0).flat(20).door(-10).crate(-3).gap(6, 0).flat(34).bar(-20).ticks(-16, 5).slope(24, 3);
  r.flat(14).clock(-8).slope(40, -14).ticks(-30, 8, 0.6).kick(14, 5).arc(0, 6, 22, 4, 0).vent(1, 6, 13, 17).gap(10, 6).flat(20).door(-10).ticks(-6, 3);
  r.gap(7, -4).flat(16).crate(-8).crate(-6.8).flat(12).dip(26, 4).flat(10).arch(-4).door(3).flat(10);
  r.vent(2, 6, 14, 17).gap(11, 8).flat(12).ticks(-9, 4).vent(1, 5, 10, 14).gap(9, 5).flat(16).door(-6).clock(-2);
  r.slope(56, -20).ticks(-44, 12, 0.6).kick(14, 4.5).arc(0, 7, 28, 4, -1).gap(9, -3).flat(26).cart(-10).door(-2).flat(20).bar(-10).dip(30, 5).ticks(-20, 3, 0.7, 0, 3);
  r.flat(12).vent(0, 5, 9, 13).gap(9, 3).flat(24).crate(-12).door(-4).flat(16).end(-8);
});
