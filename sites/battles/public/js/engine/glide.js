// The camera for a battle seen from among the men. A path (the battle's views.js) says where the eye stands at every
// moment. While the path runs on smoothly the picture keeps to it exactly. When it breaks off (a cut to another part of the
// field, a step chosen by the reader, Follow pressed again) the eye goes up and over the heads to its new place, because a
// straight line at eye level would run through everyone in between.
const smooth = (u) => u * u * (3 - 2 * u), { sin, cos, hypot, max, min, abs, PI } = Math;

/** Where the eye is for a camera given as a point on the ground, a distance and two angles. */
export function eyeOf(cam) {
  return { x: cam.x + sin(cam.yaw) * cos(cam.pitch) * cam.dist, y: (cam.y ?? 0) + sin(cam.pitch) * cam.dist, z: cam.z + cos(cam.yaw) * cos(cam.pitch) * cam.dist, look: cam.yaw - PI, tilt: cam.pitch };
}
/**
 * The same view as the player wants it: by the spot on the level ground plane the eye looks at, or, given `ahead`, by the
 * point that far in front of the eye. That suits a battle whose ground runs up and down past the plane, and on a narrow
 * screen, where the player steps back from the point looked at, it keeps the step short.
 */
export function camOf(eye, out = {}, ahead = 0) {
  if (ahead) {
    out.x = eye.x + sin(eye.look) * cos(eye.tilt) * ahead; out.z = eye.z + cos(eye.look) * cos(eye.tilt) * ahead; out.y = eye.y - sin(eye.tilt) * ahead;
    out.dist = ahead; out.yaw = eye.look + PI; out.pitch = eye.tilt;
    return out;
  }
  const back = eye.y / Math.tan(eye.tilt);
  out.x = eye.x + sin(eye.look) * back; out.z = eye.z + cos(eye.look) * back;
  out.dist = eye.y / sin(eye.tilt); out.yaw = eye.look + PI; out.pitch = eye.tilt;
  return out;
}

/** Which unbroken stretch of the path a moment is on, given the path's times in order: a time written twice is a break. */
export function legs(times) {
  const breaks = times.filter((t, i) => i > 0 && t === times[i - 1]);
  return (t) => { let n = 0; while (n < breaks.length && breaks[n] <= t) n++; return n; };
}

const FAR = 5;                                                 // a step this long between two frames is a break in the path too
/**
 * eyeAt(t, out) is the battle's path (x, y, z, look, tilt, and `leg` if it has short breaks) and heightAt(x, z) its ground.
 * Returns glide(t, cam, now, still, out): the camera for this frame, given the one on the screen. `now` is in milliseconds;
 * `still` skips every flight. A battle told in separate places (Midway) also gives a `stage`: the picture changes there by
 * itself, so the camera is set down in the new place at once, and `glide.set` says so.
 */
export function glider(eyeAt, heightAt, ahead = 0) {
  const goal = {}, last = {}, eye = {}, given = { x: 0, y: 0, z: 0 };
  const away = (a, b) => hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  let from = null, began = 0, secs = 0, rise = 0, low = 0, seen = -Infinity;
  return function glide(t, cam, now, still = false, out = {}) {
    eyeAt(t, goal); glide.set = goal.stage !== undefined && goal.stage !== last.stage;
    if (glide.set) { from = null; seen = now; Object.assign(last, goal); Object.assign(given, goal); return camOf(goal, out, ahead); }
    // Not asked for a while: the reader had the camera. A slow device is slow to ask too, so look where the camera is.
    const idle = now - seen > 500 && (away(eyeOf(cam), from ? given : goal) > FAR || (!from && abs(Math.sin((cam.yaw - PI - goal.look) / 2)) > 0.1));
    const broken = idle || goal.leg !== last.leg || hypot(goal.x - last.x, goal.z - last.z) > FAR;
    seen = now; Object.assign(last, goal);
    if (broken && !still) {
      const start = eyeOf(cam), far = hypot(goal.x - start.x, goal.y - start.y, goal.z - start.z), round = abs(Math.atan2(sin(goal.look - start.look), cos(goal.look - start.look)));
      from = start; began = now; secs = min(3, 0.7 + far / 45 + round / 4); rise = min(14, far * 0.4); low = start.y - heightAt(start.x, start.z);
    }
    const u = from && !still ? min(1, (now - began) / 1000 / secs) : 1;
    if (u >= 1) { from = null; Object.assign(given, goal); return camOf(goal, out, ahead); }
    const k = smooth(u), arc = sin(PI * k), turn = goal.look - from.look, mix = (key) => from[key] + (goal[key] - from[key]) * k;
    eye.x = mix('x'); eye.z = mix('z');
    eye.y = max(mix('y'), heightAt(eye.x, eye.z) + low + (goal.y - heightAt(goal.x, goal.z) - low) * k) + rise * arc;   // as far off the ground as at either end
    eye.look = from.look + Math.atan2(sin(turn), cos(turn)) * k;
    eye.tilt = mix('tilt') + rise * 0.016 * arc;
    given.x = eye.x; given.y = eye.y; given.z = eye.z;
    return camOf(eye, out, ahead);
  };
}

/**
 * The one camera shot of such a battle, the same for every chapter. The player asks a shot for its numbers one by one, once
 * a frame; `now` comes first and only marks the start of a frame, which is when the camera is worked out. `player()` gives
 * the mounted player, or null before there is one, and `whole` is the view the page opens on. Pass `keen: 60` to mountPlayer
 * so that it keeps to what it is given. With `ahead` (see camOf) `whole` needs a `y` too.
 */
export function pathShot({ eyeAt, heightAt, player, whole, ahead = 0 }) {
  const seen = {}, shot = {}, glide = glider(eyeAt, heightAt, ahead), still = matchMedia('(prefers-reduced-motion: reduce)');
  const work = () => { const p = player(); glide(p ? p.t : 0, p ? p.cam : whole, performance.now(), still.matches, seen); if (p && glide.set) Object.assign(p.cam, seen); return 0; };
  for (const name of ['now', 'x', ...(ahead ? ['y'] : []), 'z', 'dist', 'yaw', 'pitch']) Object.defineProperty(shot, name, { enumerable: true, get: () => (name === 'now' ? work() : seen[name]) });
  return shot;
}
