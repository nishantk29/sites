// Seven to nine: the aqueduct, the rush and the Exchange.
import { level } from '../core/track.js';

export const aqueduct = level({ id: 'aqueduct', name: 'Seven o’clock', place: 'The Aqueduct', hour: 7 }, (r) => {
  r.flat(26).door(-5).slope(30, -7).ticks(-22, 6, 0.6).flat(12).cart(-3).flat(16).clock(-8).sign('They’ve opened the sluice. Stay ahead of the water', 'They’ve opened the sluice. Stay ahead of the water', -4);
  r.flood(2, 330, 13).on('wet').slope(60, -16).ticks(-46, 11, 0.7).flat(16).arch(-6).slope(50, -13).door(-30, 1.1).ticks(-20, 5, 0.7).kick(10, 2.5).arc(0, 5, 18, 3, -1).gap(9, -2);
  r.slope(44, -12).ticks(-30, 6, 0.7).flat(12).bar(-5).slope(50, -14).door(-20).kick(10, 3).arc(0, 5, 20, 3, 0).gap(9, -2).slope(40, -10).ticks(-28, 6, 0.7).flat(16).bar(-6).on('stone').slope(24, 5).flat(18).clock(-6).door(-1);
  r.dip(36, 6).ticks(-24, 3, 0.7, 0, 3).slope(40, -14).kick(14, 5.5).arc(0, 6, 26, 3, 3);
  r.fork(20, 3.5).flat(22).door(-12).ticks(-8, 4).gap(7, 1).flat(20).door(-6).slope(26, -10);
  r.gap(9, -7).flat(30).cart(-14).gap(6, 0).flat(26).bar(-10).ticks(-7, 3).slope(26, 3).flat(20).clock(-8);
  r.flood(2, 420, 14.5).on('wet').slope(70, -22).ticks(-56, 14, 0.7).kick(12, 4).arc(0, 6, 26, 3, 0).gap(9, -3).slope(50, -14).door(-26).bar(-4).slope(50, -14).ticks(-36, 8, 0.7).hump(26, 4).slope(40, -12).arch(-3);
  r.slope(40, -10).door(-18).kick(12, 4).arc(0, 6, 26, 3, 0).gap(9, -3).slope(60, -16).ticks(-46, 11, 0.7).on('stone').slope(30, 6).flat(20).door(-8).cart(2).flat(26).end(-9);
});

export const rush = level({ id: 'rush', name: 'Eight o’clock', place: 'The Rush', hour: 8 }, (r) => {
  r.flat(24).door(-4).sign('Land on a cart to vault off it. Hold jump to go higher', 'Land on a cart to vault off it. Hold jump to go higher', -8).flat(8).cart(-2).flat(20).cart(-8).cart(-1).arc(-8, 5, 8, 0.8).flat(16).door(-6);
  r.flat(10).crowd(-3, { go: { period: 300, far: 2.5 } }).flat(20).ticks(-12, 4).cart(-1, { go: { period: 260, far: 3 } }).flat(18).door(-5).clock(-1);
  // carts under the awnings: a held vault reaches them
  r.cart(10).fork(14, 4.5).flat(18).door(-9).ticks(-6, 3).gap(6, 0.5).flat(16).door(-6).gap(6, 0).flat(14).slope(18, -5);
  r.flat(30).crowd(-10).flat(16).cart(-4).flat(20).bar(-10).crowd(0, { go: { period: 280, far: 2 } }).flat(20).door(-4).slope(20, -5).flat(10);
  r.slope(40, -13).ticks(-30, 8, 0.6).flat(12).cart(-3, { look: 'tram', w: 7, tall: 1.5 }).flat(24).cart(-8).cart(0).cart(8).arc(-8, 7, 16, 0.7).flat(28).door(-10).clock(-4);
  r.dip(30, 5).kick(12, 4).arc(0, 6, 20, 3, 1).gap(9, 0).flat(26).crowd(-16).gap(5, 0).flat(18).cart(-8).fork(-2, 4.5).flat(18).door(-9).ticks(-6, 3).slope(20, -4.5);
  r.gap(6, 0).flat(36).arch(-20).cart(-8).crowd(2, { go: { period: 320, far: 3 } }).flat(22).ticks(-12, 4).door(-3);
  r.flat(16).clock(-10).slope(50, -17).ticks(-38, 10, 0.6).flat(10).bar(-3).flat(18).cart(-6).crowd(4).flat(22).cart(-6, { go: { period: 240, far: 3 } }).flat(20).door(-6).crate(0).crate(1.2).flat(20).cart(-6).flat(22).end(-8);
});

export const exchange = level({ id: 'exchange', name: 'Nine o’clock', place: 'The Exchange', hour: 9 }, (r) => {
  r.flat(24).door(-4).flat(12).crowd(-3).flat(18).sign('Jump as the door opens to be flung out', 'Jump as the door opens to be flung out', -14).spin(0).flat(24).ticks(-16, 5).kick(10, 3).arc(0, 5, 18, 3, 0).gap(9, -1).flat(20).door(-10);
  r.clock(-5).flat(10).sign('Jump to step out of the lift, or ride to the top', 'Jump to step out of the lift, or ride to the top', -8).lift(0, [5, 10]);
  const five = r.fork(2, 5), ten = r.fork(2, 10);
  five.flat(26).ticks(-18, 4).cart(-8).door(-3).gap(6, 0).flat(20).bar(-8).slope(24, -5); ten.flat(16).door(-6).gap(7, 0).flat(20).door(-6).ticks(-14, 3).gap(8, -1).flat(20).slope(26, -9);
  r.gap(80, 0).flat(30).crowd(-10).door(-3).flat(16).spin(0, { phase: 0.1 }).flat(30).ticks(-22, 7).slope(16, 2).kick(10, 3.5).arc(0, 5, 22, 3, 2);
  r.fork(17, 2.5).flat(18).door(-8).lift(0, [6]).fork(2, 6).flat(18).door(-8).ticks(-5, 3).slope(26, -10);
  r.gap(9, -5).flat(40).cart(-24).bar(-12).flat(20).crowd(-10).door(-2).flat(18).clock(-8);
  r.slope(40, -14).ticks(-30, 8, 0.6).flat(14).spin(0, { period: 160 }).flat(20).cart(-4).flat(16).spin(0, { period: 160, phase: 0.12 }).flat(20).kick(12, 4.5).arc(0, 6, 26, 3, 3).gap(9, 0).flat(20).door(-10).lift(0, [5, 10, 15]);
  const a = r.fork(2, 5), b = r.fork(2, 10), c = r.fork(2, 15); a.flat(24).door(-8).cart(-16).slope(26, -5); b.flat(20).door(-6).slope(30, -10); c.flat(14).door(-5).ticks(-3, 3).gap(8, -2).slope(34, -13);
  r.gap(56, 0).flat(34).bar(-14).door(-4).flat(24).end(-9);
});
