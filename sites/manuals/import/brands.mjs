// Tech brands that go in first, in priority order (the owner keeps tech and furniture on the site; furniture brands are at the end of the list (the Internet Archive's manuals only; makers' own sites stay front-page links), and other fields are sent elsewhere: src/lib/elsewhere.js). An archive item is kept only when its title names one of these, which is
// also what keeps scrapes and junk out. "Name|Other spelling" lists other ways titles write the brand.
const LIST = `
Toyota
Honda
Ford
Chevrolet|Chevy
Nissan
BMW
Mercedes-Benz|Mercedes
Volkswagen|VW
Hyundai
Kia
Mazda
Subaru
Jeep
Dodge
Chrysler
Volvo
Audi
Lexus
Acura
Tesla
Suzuki
Kawasaki
Harley-Davidson|Harley Davidson
Buick
Cadillac
GMC
Pontiac
Mitsubishi
Land Rover
Porsche
Fiat
Peugeot
Renault
Infiniti
Lincoln
Mercury
Oldsmobile
Ducati
Triumph
DeWalt
Makita
Milwaukee
Ryobi
Craftsman
Husqvarna
Stihl
Toro
John Deere
Troy-Bilt
Skil
Porter-Cable
Ridgid
Poulan
Briggs & Stratton
Kubota
Snapper
Cub Cadet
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
IKEA
Ashley|Ashley Furniture
La-Z-Boy|La-Z-Boy Furniture
Sauder
Bush Furniture
Herman Miller
Steelcase
Flexsteel
Bassett
Broyhill
Serta
Sleep Number
Tempur-Pedic
Pottery Barn
Crate & Barrel|Crate and Barrel
Southern Enterprises
Prepac
`;

export const BRANDS = LIST.trim().split('\n').map((line, priority) => {
  const [name, ...also] = line.split('|');
  return { name, also, priority };
});
