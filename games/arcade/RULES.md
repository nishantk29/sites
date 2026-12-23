# Arcade rules

Nine original arcade games, each with 300 seeded levels (stars and bests saved locally), each a canvas game in `public/js/games/<id>.js` and listed once in `public/js/registry.js`.
Scores, options and last played are saved in localStorage only. Nothing is sent anywhere.

- Breakwall: break every brick with the ball, three lives, capsules W (wide), M (multiball), S (slow) and L (life).
- Coil: eat the level's pellet goal without touching your line or a block. Blocks from level 3 (dead ends and pockets behind a one-wide neck filled in, every free cell reachable), gold pellets from 5, wrapped edges on every third level from 12.
- Dropline: clear full rows; a level every ten rows; ghost piece, next queue and hold.
- Starfall: clear waves, a boss every fifth wave, three lives, upgrades P (shots), R (rate) and S (shield).
- Rally: reach the level's target (3 rising to 7) before the computer; its skill climbs to level 150. A post sits mid-court from level 15 and slides from 60. Easy, Medium or Hard on the setup step softens the computer; Medium by default and remembered. After 12 returns in one rally the computer's aim drifts more with each return, so a rally ends.
- Stackfall: Dropline's pieces with one job per level: clear rows, dig out every rock row (each has one gap), or keep going while a rock row rises every few pieces. A piece that locks above the well ends the run.
- Volley: aim (up to 65 degrees either side of straight up) and release a volley; each hit takes one off a brick. The wall comes down a row each volley and the level is lost if a brick reaches the floor row. Ring cells add a ball (from level 1), bar cells hit their whole row (from 4), arrow cells swerve the ball (from 10).
- Tilefit: place each shape of the tray on the 8x8 board, by dragging it, or by tapping the shape, tapping the board and pressing Place; full rows and columns clear. Levels ask for lines or for every gem freed. Every tray dealt can be placed in full; the level ends when no remaining shape fits. Larger shapes from 15, the 3x3 block from 30.
- Dash Hollow: reach the flag. Press to jump, hold for higher. Slopes trade speed; a loop needs speed 5.6 or Burr rolls back. Pits from 1, thorns from 8, loops from 12, springs from 20.
