// How finely a picture is drawn. A device that cannot keep up gets fewer dots, and gets them back once it keeps up again:
// a stutter while the page loads, or a busy moment on the phone, must not leave the rest of the battle blurry.

const SLOW = 40, AWAY = 1500; // milliseconds between two pictures: over the first it stutters, over the second the reader was elsewhere

/**
 * finely() gives tell(gap, least): `gap` is the time in milliseconds since the screen last asked for a picture, or nothing
 * where that is not known, and the answer is the share of the dots to draw, from `least` to 1.
 */
export function finely({ step = 0.25, wait = 3000 } = {}) {
  let share = 1, slow = 0, easy = 0, since = Infinity, patience = wait;
  return (gap = 0, least = 0.5) => {
    if (gap > 0 && gap < AWAY) {
      since += gap;
      if (gap > SLOW) { slow += Math.min(gap, 200); easy = 0; }
      else { slow = Math.max(0, slow - 80); easy += gap; }
      if (slow > 1200) {
        // Where more dots were just tried and were too many, the next try waits four times as long.
        if (since < 8000) patience *= 4;
        share -= step; slow = easy = 0; since = Infinity;
      } else if (share < 1 && easy > patience) { share += step; easy = since = 0; }
    }
    return share = Math.min(1, Math.max(least, share));
  };
}
