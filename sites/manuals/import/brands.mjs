// Tech brands that go in first, in priority order (the owner keeps tech and furniture on the site; furniture comes from
// makers' own pages through data/catalog, and other fields are sent elsewhere: src/lib/elsewhere.js). An archive item is kept only when its title names one of these, which is
// also what keeps scrapes and junk out. "Name|Other spelling" lists other ways titles write the brand.
const LIST = `
Samsung
LG|LG Electronics
Sony|Sony Corporation
Apple
Whirlpool
GE|General Electric|GE Appliances
Panasonic
Canon
Nikon
HP|Hewlett Packard|Hewlett-Packard
Dell
Lenovo
Acer
ASUS
Toshiba
Philips
Sharp
Vizio
TCL
Hisense
JVC
Sanyo
Pioneer DJ
Pioneer
Yamaha|Yamaha Corporation
Denon DJ
Denon
Onkyo
Marantz
Kenwood
Bose
JBL
Sennheiser
Shure
Roland
Korg
Numark
Behringer
Technics
Garmin
TomTom
Nintendo
Sega
Microsoft
Motorola
Nokia
BlackBerry
HTC
Google
Netgear
Linksys
TP-Link
D-Link
Cisco|Cisco Systems
Belkin
Epson
Brother
Lexmark
Xerox
Kodak
Olympus
Fujifilm|Fuji
Pentax
GoPro
Frigidaire
Maytag
KitchenAid
Bosch
Kenmore
Amana
Electrolux
Haier
Danby
Breville
Cuisinart
Hamilton Beach
Black & Decker|Black and Decker
Dyson
iRobot
Hoover
Bissell
Shark
Honeywell
Carrier
Lennox
Rheem
Kohler
Datamax
Lenoxx|Lenoxx Electronics
Casio
Seiko
Timex
Fitbit
Uniden
RadioShack|Radio Shack
`;

export const BRANDS = LIST.trim().split('\n').map((line, priority) => {
  const [name, ...also] = line.split('|');
  return { name, also, priority };
});
