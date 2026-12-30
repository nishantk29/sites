# Be Right Back

A time capsule you can use, at berightback.hatethespurs.com: one family computer in 2004, 2009, 2014 and 2019, on Windows or Mac.

Plain HTML, CSS and JavaScript in `public/`, with no build step and no Worker. A visitor’s answers are kept in their own browser, so they go straight back to their computer. `public/index.html#2009-mac` opens straight on one computer.

| File | What is in it |
| --- | --- |
| `opening.js` | The four questions that choose a year and a system, and the jump back |
| `era.js` | The years, the log-on screen, switching between computers |
| `desk.js` | Windows, sounds (each computer has its own log-on tune), 2004 programs |
| `apps.js` | More of 2004 |
| `y2009.js`, `y2014.js`, `y2019.js` | The later years |
| `real.js`, `real.css` | The 2004 Mac and 2009 Windows frames |
| `facts.js` | The facts each year's help window shows, with sources |

Every drawing and sound is made for this site. Names of programs, songs and companies are plain text; no logos are copied.

Test: `npm test`.

## Hidden stickers

`public/finds.js` holds 13 stickers (8 hidden in 2004, 5 in 2009). Each is earned by doing something people did then, and `My stickers` on either computer lists what was found, with a dated, sourced line, and a hint for the rest. One of them is for Arsenal's unbeaten season. Found stickers are kept in `localStorage` (`brb-finds`) and nowhere else. 2004 lines come from `facts.js`.

## The 2009 Mac

`public/mac09.js`: graphite windows, a glass dock with a dot under what is open, a Finder with Cover Flow (album covers are painted here, not copied), drives on the desktop and a Spotlight search.

## 2014 and 2019

`public/modern.js`: the Windows 8.1 Start screen with tiles that turn over, Launchpad and the Today panel on the 2014 Mac, Windows 10 Start, search and Action Center, and the Music app and Screen Time on the 2019 Mac.

## Browsers

`public/web.js`: every computer has a browser whose tabs are pages drawn the way sites looked that year, with our own words and no logos. Each links to the real archived page on the Wayback Machine, which opens outside, so a tab is never blank.
