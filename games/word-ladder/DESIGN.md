# Word ladder design

- Kit home template (`public/js/home.js`), one action panel, Today's ladder first, practice second.
- Phone first, scales up at 60rem. Controls are 52px tall with a 3px border and 4px radius; tap targets 44px or more.
- Type scale 15 / 17 / 20 / 22 / 28 / 40 / 64. No resting shadows. Light and dark follow the system colour scheme.
- Accent `#53A8DA` (from the hub tile). The changed letter in each rung is picked out in the accent colour.
- Offline: `public/sw.js` caches the app shell and the engine and word list.
