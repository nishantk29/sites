// Brands that go in first, in priority order. An archive item is kept only when its title names one of these, which is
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
DeWalt
Makita
Milwaukee
Ryobi
Craftsman
Husqvarna
Toro
Briggs & Stratton|Briggs and Stratton
John Deere
Stihl
Singer
Kohler
Datamax
Lenoxx|Lenoxx Electronics
Fisher-Price|Fisher Price
Graco
Casio
Seiko
Timex
Fitbit
Schwinn
Uniden
VTech
RadioShack|Radio Shack
Toyota
Honda
Ford
Chevrolet|Chevy
Nissan
BMW
`;

export const BRANDS = LIST.trim().split('\n').map((line, priority) => {
  const [name, ...also] = line.split('|');
  return { name, also, priority };
});
