// The camera for a battle seen from among the men. A path (the battle's views.js) says where the eye stands at every
// moment. While the path runs on smoothly the picture keeps to it exactly. When it breaks off (a cut to another part of the
// field, a step chosen by the reader, Follow pressed again) the eye goes up and over the heads to its new place, because a
// straight line at eye level would run through everyone in between.
const smooth = (u) => u * u * (3 - 2 * u), { sin, cos, hypot, max, min, PI } = Math;

/** Where the eye is for a camera given as a point on the ground, a distance and two angles. */
export function eyeOf(cam) {
  return { x: cam.x + sin(cam.yaw) * cos(cam.pitch) * cam.dist, y: sin(cam.pitch) * cam.dist, z: cam.z + cos(cam.yaw) * cos(cam.pitch) * cam.dist, look: cam.yaw - PI, tilt: cam.pitch };
}
/** The same view as the player wants it. */
export function camOf(eye, out = {}) {
  const back = eye.y / Math.tan(eye.tilt);
  out.x = eye.x + sin(eye.look) * back; out.z = eye.z + cos(eye.look) * back;
  out.dist = eye.y / sin(eye.tilt); out.yaw = eye.look + PI; out.pitch = eye.tilt;
  return out;
}

const FAR = 5;                                                 // a step this long between two frames is a break in the path
/**
 * eyeAt(t, out) is the battle's path and heightAt(x, z) its ground. Returns glide(t, cam, now, out): the camera for this
 * frame, given the one on the screen. `now` is in milliseconds; `still` skips every flight.
 */
export function glider(eyeAt, heightAt) {
  const goal = {}, last = {}, eye = {};
  let from = null, began = 0, secs = 0, rise = 0, seen = -Infinity;
  return function glide(t, cam, now, still = false, out = {}) {
    eyeAt(t, goal);
    const broken = now - seen > 500 || hypot(goal.x - last.x, goal.z - last.z) > FAR;
    seen = now; Object.assign(last, goal);
    if (broken && !still) {
      const start = eyeOf(cam), far = hypot(goal.x - start.x, goal.y - start.y, goal.z - start.z);
      if (far > FAR / 2) { from = start; began = now; secs = min(3, 0.7 + far / 45); rise = min(14, far * 0.4); }
    }
    const u = from && !still ? min(1, (now - began) / 1000 / secs) : 1;
    if (u >= 1) { from = null; return camOf(goal, out); }
    const k = smooth(u), arc = sin(PI * k), turn = goal.look - from.look, mix = (key) => from[key] + (goal[key] - from[key]) * k;
    eye.x = mix('x'); eye.z = mix('z');
    eye.y = max(mix('y'), heightAt(eye.x, eye.z) + 3) + rise * arc;
    eye.look = from.look + Math.atan2(sin(turn), cos(turn)) * k;
    eye.tilt = mix('tilt') + rise * 0.016 * arc;
    return camOf(eye, out);
  };
}
