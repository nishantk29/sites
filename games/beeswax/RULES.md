# Beeswax rules

One to four cleaners polish a museum floor between midnight and six. Every tile shining is a win. `public/js/core/step.js` is these rules, 60 steps to a second.

## Cleaners
- A cleaner keeps going in one direction until turned or stopped by a wall. A turn asked for early happens at the next opening. Turning straight back works anywhere.
- Crossing a tile polishes it. Dull floor is crossed at 5.2 tiles a second and shining floor at 6.1, rising to 7.9 on a long straight.
- With three or four cleaners every tile needs two coats.
- An exhibit's touch shuts a cleaner in a display case. Another cleaner frees them by touching the case. With every cleaner shut in, a spare key frees them all at the start and the exhibits go back to their places. There are three keys. When none are left, the night is over.
- Someone just freed can't be caught for about two seconds.
- A dust sheet is carried until it touches an exhibit, and covers it for 7 seconds. Sheets come back when a key is used.

## Exhibits
Each steps down a few seconds after the start, one after another. They are quicker on shining floor.
- Armour goes straight on, and turns towards a cleaner it sees down an aisle.
- A bust takes the shortest way to a cleaner, but stands still while any cleaner is facing it from less than 11 tiles away.
- Moths take the shortest way to a cleaner, or to a lit lamp. A lamp burns for 8 seconds.
- The skeleton makes for a point three tiles ahead of a cleaner. It gains a bone every 9 seconds, up to six, and every bone counts as a touch. Now and then it loses the scent.
- The cat waits at home and runs along any line where it sees a cleaner, until it meets a wall.
- The wax pot dulls the tiles it crosses. Touching it puts its lid on for 7 seconds. It can't hurt anyone.
- Visitors arrive late on the last floor and scuff about a third of the tiles they cross. They can't hurt anyone.

## The building
- Two kinds of door take turns to open, 7 seconds each.
- Lifts come in pairs and carry anyone who steps on one to the other.
- A vase on its stand blocks the way. Reaching it faster than 5.6 tiles a second breaks it, dulls the floor within three tiles, and makes the exhibits a quarter quicker for 4 seconds.
- Mirrors stop cleaners. Exhibits walk through them.
- The ships' floor tilts. Going downhill is up to 30 in 100 quicker, uphill slower.
- The whale swings its tail over one part of the floor every 6 seconds, after a warning. Anyone under it is knocked still for just over a second.
- The stores are dark apart from each cleaner's torch.

## Lost property
When half the shine is done, something turns up and stays for 16 seconds.

## Marks
Each finished floor can earn three: under its time to beat, no spare keys used, lost property found. They are kept once earned.

## Playing together
- Around one screen, or in a room of up to five where one device may only show the museum.
- The Host's device runs the night and sends it to the others about ten times a second. The others play it on between messages. If the Host's device goes quiet, the floor waits, and someone may take over after 15 seconds.
- A cleaner whose player leaves is taken off the floor.

## Saving
Marks, best times, the switches, and one floor in progress are saved on the device. Rooms are kept for 12 hours.
