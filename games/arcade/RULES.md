# Arcade rules

Five original arcade games, each a canvas game in `public/js/games/<id>.js` and listed once in `public/js/registry.js`.
Scores, options and last played are saved in localStorage only. Nothing is sent anywhere.

- Breakwall: break every brick with the ball, three lives, capsules W (wide), M (multiball), S (slow) and L (life).
- Coil: grow by eating pellets, never touch your own line; Walls ends the run at the edge, Wrap joins the edges.
- Dropline: clear full rows; a level every ten rows; ghost piece, next queue and hold.
- Starfall: clear waves, a boss every fifth wave, three lives, upgrades P (shots), R (rate) and S (shield).
- Rally: first to seven against the computer; Easy, Medium or Hard, chosen on the setup step, Hard by default and remembered.
