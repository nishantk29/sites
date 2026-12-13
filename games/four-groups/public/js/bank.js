// Four groups: the category bank. Every category here was written by hand for this game.
// One line each: tier | id | title | items | optional rule.
//   tier   0 Easy, 1 Medium, 2 Hard, 3 Tricky (the order a puzzle lists them in)
//   items  comma separated, shown in capitals. "SCRAMBLE=ANSWER" and "WORD=BACKWARDS" show only the left side.
//   rule   has:a,b  any item containing one of these also fits this group (so a hidden-word group catches accidents)
//          starts:a,b  the same for the first letters
//          anagram:a,b  each answer is a rearrangement of its scramble, and is one of these
//          reverse  each answer is the item spelled backwards
// A group needs at least 4 items, and the more it has the more ways a puzzle can avoid clashes.
export const BANK = `
0|pasta|Types of pasta|PENNE, FUSILLI, LINGUINE, RIGATONI, FARFALLE, ORZO, MACARONI, SPAGHETTI
0|fruit|Fruits|APPLE, BANANA, GRAPE, PEAR, MANGO, CHERRY, PEACH, MELON
0|farm|Farm animals|COW, PIG, SHEEP, GOAT, HEN, DUCK, HORSE, TURKEY
0|colours|Colours|RED, BLUE, GREEN, PINK, BROWN, PURPLE, YELLOW, GREY
0|planets|Planets|MARS, VENUS, EARTH, JUPITER, SATURN, URANUS, NEPTUNE, MERCURY
0|days|Days of the week|MONDAY, TUESDAY, FRIDAY, SUNDAY, SATURDAY, THURSDAY, WEDNESDAY
0|months|Months|MARCH, APRIL, JUNE, JULY, AUGUST, MAY, OCTOBER, JANUARY
0|instruments|Musical instruments|PIANO, GUITAR, VIOLIN, DRUMS, FLUTE, TRUMPET, HARP, CELLO
0|ballsports|Ball sports|SOCCER, TENNIS, GOLF, RUGBY, CRICKET, BASKETBALL, VOLLEYBALL, BASEBALL
0|veg|Vegetables|CARROT, POTATO, ONION, PEA, LEEK, CELERY, BROCCOLI, SPINACH
0|breakfast|Breakfast foods|PANCAKE, WAFFLE, CEREAL, TOAST, BACON, OMELETTE, PORRIDGE, MUFFIN
0|bodyparts|Parts of the body|ARM, LEG, KNEE, ELBOW, ANKLE, WRIST, SHOULDER, THUMB
0|weather|Weather|RAIN, SNOW, WIND, FOG, HAIL, STORM, SUNSHINE, THUNDER
0|zoo|Zoo animals|LION, TIGER, ZEBRA, GIRAFFE, ELEPHANT, MONKEY, PANDA, HIPPO
0|pets|Common pets|DOG, CAT, RABBIT, HAMSTER, GOLDFISH, PARROT, GUINEA PIG, BUDGIE
0|icecream|Ice cream flavours|VANILLA, CHOCOLATE, STRAWBERRY, MINT, PISTACHIO, COOKIE DOUGH, CARAMEL, COFFEE
0|shapes|Shapes|CIRCLE, SQUARE, TRIANGLE, OVAL, STAR, HEART, DIAMOND, HEXAGON
0|fish|Fish to eat|SALMON, TUNA, COD, TROUT, HADDOCK, SARDINE, HERRING, MACKEREL
0|kitchen|Things in a kitchen|OVEN, FRIDGE, TOASTER, KETTLE, BLENDER, SINK, MICROWAVE, DISHWASHER
0|clothes|Clothes|SHIRT, SOCKS, JACKET, SCARF, GLOVES, TROUSERS, DRESS, SKIRT
0|birds|Birds|ROBIN, SPARROW, EAGLE, OWL, PIGEON, SWAN, CROW, FALCON
0|trees|Trees|OAK, MAPLE, PINE, BIRCH, WILLOW, ELM, CEDAR, ASH
0|flowers|Flowers|ROSE, TULIP, DAISY, LILY, ORCHID, POPPY, VIOLET, SUNFLOWER
0|usstates|US states|TEXAS, OHIO, UTAH, IDAHO, ALASKA, MAINE, OREGON, FLORIDA
0|capitals|European capitals|PARIS, ROME, MADRID, BERLIN, LISBON, VIENNA, DUBLIN, OSLO
0|continents|Continents|AFRICA, ASIA, EUROPE, ANTARCTICA, AUSTRALIA, NORTH AMERICA, SOUTH AMERICA
0|subjects|School subjects|MATH, HISTORY, ART, MUSIC, SCIENCE, GEOGRAPHY, PHYSICS, DRAMA
0|dances|Dances|WALTZ, TANGO, SALSA, BALLET, POLKA, FOXTROT, SWING, SAMBA
0|seaanimals|Sea animals|SHARK, WHALE, DOLPHIN, OCTOPUS, CRAB, SEAL, JELLYFISH, STARFISH
0|dogs|Dog breeds|POODLE, BEAGLE, BOXER, COLLIE, HUSKY, PUG, DALMATIAN, LABRADOR
0|transport|Ways to travel|CAR, BUS, TRAIN, BIKE, PLANE, FERRY, TRAM, TAXI
0|cheese|Cheeses|CHEDDAR, BRIE, FETA, GOUDA, MOZZARELLA, PARMESAN, SWISS, CAMEMBERT
0|nuts|Nuts|ALMOND, WALNUT, PECAN, CASHEW, PEANUT, HAZELNUT, PISTACHIO, BRAZIL
0|bread|Breads|BAGEL, BAGUETTE, CIABATTA, PITA, SOURDOUGH, NAAN, BRIOCHE, ROLL
0|sweets|Sweets|LOLLIPOP, TOFFEE, FUDGE, JELLY BEAN, GUMDROP, NOUGAT, LICORICE, MARSHMALLOW
0|desserts|Desserts|CAKE, PIE, TRIFLE, BROWNIE, SUNDAE, CUSTARD, CHEESECAKE, CUPCAKE
0|tools|Tools|HAMMER, SAW, DRILL, WRENCH, PLIERS, CHISEL, SCREWDRIVER, SPANNER
0|furniture|Furniture|SOFA, TABLE, CHAIR, DESK, BED, SHELF, STOOL, WARDROBE
0|hats|Hats|BERET, FEDORA, BEANIE, SOMBRERO, TOP HAT, CAP, BOWLER, TURBAN
0|shoes|Shoes|SNEAKER, LOAFER, SANDAL, BOOT, SLIPPER, HEEL, CLOG, FLIP-FLOP
0|cooking|Ways to cook|BOIL, FRY, BAKE, ROAST, GRILL, STEAM, POACH, SIMMER
1|before-ball|Words before BALL|FOOT, SNOW, EYE, MOTH, MEAT, FIRE, CRYSTAL, CANNON
1|before-fish|Words before FISH|GOLD, SWORD, STAR, JELLY, CAT, CRAY, SHELL, ANGEL
1|before-box|Words before BOX|MAIL, LUNCH, JUKE, SHOE, TOOL, MATCH, SAND, GIFT
1|before-light|Words before LIGHT|SUN, MOON, FLASH, SPOT, DAY, HEAD, LIME, CANDLE
1|after-black|Words after BLACK|BIRD, BOARD, BERRY, SMITH, OUT, MARKET, BELT, HOLE
1|after-fire|Words after FIRE|PLACE, FLY, WORKS, MAN, TRUCK, ALARM, WOOD, DRILL
1|before-house|Words before HOUSE|GREEN, LIGHT, DOG, TREE, FARM, WARE, PLAY, OUT
1|after-snow|Words after SNOW|MAN, FLAKE, DRIFT, BOARD, STORM, SHOE, DROP, GLOBE
1|before-book|Words before BOOK|TEXT, NOTE, SCRAP, COOK, STORY, PICTURE, ADDRESS, PASS
1|after-rain|Words after RAIN|BOW, COAT, DROP, FALL, FOREST, STORM, WATER, CLOUD
1|before-cake|Words before CAKE|CUP, PAN, CHEESE, FRUIT, CARROT, BIRTHDAY, FISH, SPONGE
1|before-berry|Words before BERRY|STRAW, BLUE, RASP, GOOSE, CRAN, BLACK, ELDER, LOGAN
1|before-work|Words before WORK|HOME, TEAM, NET, HOUSE, PATCH, FRAME, ART, WOOD
1|toms|Famous Toms|HANKS, CRUISE, HOLLAND, HARDY, BRADY, HIDDLESTON, PETTY, FELTON
1|johns|Famous Johns|LENNON, TRAVOLTA, LEGEND, CLEESE, WAYNE, CENA, KRASINSKI, DENVER
1|jacks|Famous Jacks|BLACK, NICHOLSON, SPARROW, WHITE, LEMMON, DANIELS, RYAN, SKELLINGTON
1|emmas|Famous Emmas|STONE, WATSON, THOMPSON, ROBERTS, BUNTON, RADUCANU, CORRIN, MACKEY
1|chrises|Famous Chrises|HEMSWORTH, EVANS, PRATT, ROCK, PINE, MARTIN, COLUMBUS, TUCKER
1|georges|Famous Georges|CLOONEY, WASHINGTON, HARRISON, LUCAS, ORWELL, MICHAEL, STRAIT, FOREMAN
1|detectives|Fictional detectives|HOLMES, POIROT, MARPLE, COLUMBO, MORSE, MONK, CLOUSEAU, CASTLE
1|greekgods|Greek gods|ZEUS, HERA, ATHENA, APOLLO, ARES, HADES, POSEIDON, HERMES
1|romangods|Roman gods|JUNO, MINERVA, VULCAN, CERES, BACCHUS, DIANA, JANUS, SATURN
1|bears|Fictional bears|PADDINGTON, BALOO, YOGI, POOH, FOZZIE, RUPERT, SMOKEY, LOTSO
1|pigs|Fictional pigs|PORKY, BABE, PEPPA, WILBUR, NAPOLEON, PUMBAA, HAMM, PIGLET
1|famousdogs|Fictional dogs|SNOOPY, LASSIE, SCOOBY, PLUTO, GROMIT, BEETHOVEN, TOTO, ODIE
1|famouscats|Fictional cats|GARFIELD, FELIX, SYLVESTER, SALEM, DUCHESS, LUCIFER, BAGHEERA
1|heroes|Superheroes|BATMAN, SUPERMAN, HULK, THOR, AQUAMAN, WOLVERINE, CATWOMAN, SPIDER-MAN
1|boardgames|Board games|CHESS, CHECKERS, LUDO, SCRABBLE, CLUE, RISK, BACKGAMMON, DOMINOES
1|cardgames|Card games|POKER, BRIDGE, RUMMY, SNAP, WHIST, SOLITAIRE, CRIBBAGE, BLACKJACK
1|shakespeare|Shakespeare plays|HAMLET, MACBETH, OTHELLO, KING LEAR, THE TEMPEST, TWELFTH NIGHT, JULIUS CAESAR, AS YOU LIKE IT
1|currencies|Currencies|DOLLAR, EURO, POUND, YEN, PESO, RUPEE, FRANC, KRONA
1|languages|Languages|FRENCH, SPANISH, GERMAN, ITALIAN, RUSSIAN, JAPANESE, HINDI, PORTUGUESE
1|carmakers|Car makers|FORD, TOYOTA, HONDA, VOLVO, AUDI, TESLA, FIAT, MAZDA
1|rivers|Rivers|NILE, AMAZON, THAMES, DANUBE, RHINE, SEINE, YANGTZE, MISSISSIPPI
1|gems|Gemstones|RUBY, EMERALD, SAPPHIRE, OPAL, TOPAZ, AMETHYST, GARNET, JADE
1|metals|Metals|IRON, COPPER, TIN, ZINC, LEAD, SILVER, GOLD, NICKEL
1|chess|Chess pieces|KING, QUEEN, ROOK, BISHOP, KNIGHT, PAWN
1|raptors|Birds of prey|HAWK, KITE, OSPREY, BUZZARD, VULTURE, HARRIER, KESTREL, CONDOR
1|coffee|Coffee drinks|LATTE, MOCHA, ESPRESSO, CAPPUCCINO, AMERICANO, MACCHIATO, FLAT WHITE, CORTADO
1|herbs|Herbs|BASIL, THYME, SAGE, PARSLEY, ROSEMARY, OREGANO, DILL, CORIANDER
1|teas|Types of tea|DARJEELING, ASSAM, OOLONG, MATCHA, CHAI, ROOIBOS, EARL GREY, PEPPERMINT
1|mountains|Famous mountains|EVEREST, KILIMANJARO, DENALI, MATTERHORN, FUJI, ELBRUS, ACONCAGUA, VESUVIUS
2|composers|Composers|BACH, MOZART, CHOPIN, HANDEL, VIVALDI, BRAHMS, HAYDN, VERDI
2|authors|Novelists|AUSTEN, TOLKIEN, ROWLING, TWAIN, HEMINGWAY, CHRISTIE, BRONTE, STEINBECK
2|scientists|Scientists|NEWTON, EINSTEIN, CURIE, GALILEO, HAWKING, FARADAY, PASTEUR, KEPLER
2|painters|Painters|MONET, PICASSO, DALI, VAN GOGH, REMBRANDT, MATISSE, RENOIR, WARHOL
2|explorers|Explorers|MAGELLAN, COOK, POLO, DRAKE, HILLARY, SHACKLETON, LIVINGSTONE, CABOT
2|uscities|US cities|DALLAS, DENVER, BOSTON, SEATTLE, CHICAGO, MIAMI, PHOENIX, ATLANTA
2|islands|Island countries|JAPAN, CUBA, ICELAND, MALTA, FIJI, SAMOA, IRELAND, CYPRUS
2|fabrics|Fabrics|COTTON, SILK, WOOL, LINEN, DENIM, VELVET, SATIN, TWEED
2|japanese|Japanese food|SUSHI, RAMEN, TEMPURA, MISO, UDON, TERIYAKI, WASABI, EDAMAME
2|indian|Indian food|CURRY, SAMOSA, DAL, BIRYANI, TIKKA, PANEER, CHUTNEY, KORMA
2|mexican|Mexican food|TACO, BURRITO, NACHOS, QUESADILLA, GUACAMOLE, ENCHILADA, FAJITA, TAMALE
2|italian|Italian food|PIZZA, LASAGNA, RISOTTO, GELATO, TIRAMISU, PANINI, GNOCCHI, BRUSCHETTA
2|blues|Shades of blue|NAVY, TEAL, CYAN, AZURE, COBALT, INDIGO, TURQUOISE, SKY
2|reds|Shades of red|CRIMSON, SCARLET, MAROON, BURGUNDY, CORAL, VERMILION, CARMINE, CERISE
2|greens|Shades of green|LIME, OLIVE, EMERALD, SAGE, FOREST, KHAKI, PISTACHIO, MOSS
2|yellows|Shades of yellow|LEMON, MUSTARD, AMBER, CANARY, SAFFRON, GOLDENROD, BUTTERCUP, SUNFLOWER
2|maths|Maths words|SUM, PRODUCT, QUOTIENT, DIFFERENCE, FACTOR, MEAN, MEDIAN, MODE
2|computer|Computer words|MOUSE, CURSOR, KEYBOARD, WINDOW, FOLDER, CLOUD, BROWSER, PIXEL
2|bones|Bones|FEMUR, TIBIA, FIBULA, HUMERUS, RADIUS, ULNA, STERNUM, PATELLA
2|greekletters|Greek letters|ALPHA, BETA, GAMMA, DELTA, OMEGA, SIGMA, THETA, ZETA
2|nato|Radio alphabet words|ECHO, FOXTROT, KILO, LIMA, HOTEL, JULIET, YANKEE, ROMEO, OSCAR, SIERRA
2|dwarfs|Seven dwarfs|DOPEY, GRUMPY, SLEEPY, SNEEZY, BASHFUL, HAPPY, DOC
2|reindeer|Santa's reindeer|DASHER, DANCER, PRANCER, VIXEN, COMET, CUPID, DONNER, BLITZEN
2|meat|Cuts of meat|SIRLOIN, BRISKET, RIBEYE, FILLET, T-BONE, CHUCK, SHANK, FLANK
2|clouds|Cloud types|CIRRUS, CUMULUS, STRATUS, NIMBUS, ALTOSTRATUS, CUMULONIMBUS
2|rocks|Rocks|GRANITE, MARBLE, BASALT, SLATE, LIMESTONE, SANDSTONE, OBSIDIAN, PUMICE
2|fonts|Typefaces|ARIAL, HELVETICA, TIMES, COURIER, VERDANA, GARAMOND, CALIBRI, FUTURA
2|knots|Knots|REEF, BOWLINE, GRANNY, SLIP, HITCH, SHEEPSHANK, FIGURE EIGHT, CLOVE HITCH
2|shoeparts|Parts of a shoe|SOLE, LACE, TONGUE, INSOLE, EYELET, UPPER, HEEL, VAMP
2|bookparts|Parts of a book|SPINE, COVER, CHAPTER, INDEX, PAGE, PREFACE, BLURB, GLOSSARY
2|shipparts|Parts of a ship|BOW, STERN, DECK, HULL, MAST, KEEL, GALLEY, RUDDER
2|eyeparts|Parts of the eye|IRIS, PUPIL, LENS, RETINA, CORNEA, LID
2|flowerparts|Parts of a flower|PETAL, STEM, STAMEN, SEPAL, POLLEN, ROOT, LEAF, BUD
2|castleparts|Parts of a castle|MOAT, TOWER, DRAWBRIDGE, KEEP, DUNGEON, BATTLEMENT, GATEHOUSE, RAMPART
2|guitarparts|Parts of a guitar|FRET, STRING, BRIDGE, PICKUP, HEADSTOCK, TUNER, NECK, BODY
2|punctuation|Punctuation marks|COMMA, COLON, HYPHEN, DASH, PERIOD, APOSTROPHE, SEMICOLON, ELLIPSIS
2|golfscores|Golf scores|BIRDIE, BOGEY, ALBATROSS, PAR, CONDOR, EAGLE, ACE
2|tennis|Tennis words|DEUCE, LOVE, ACE, SERVE, VOLLEY, LET, ADVANTAGE, SET
2|poker|Poker hands|FLUSH, STRAIGHT, FULL HOUSE, PAIR, ROYAL FLUSH, TWO PAIR, HIGH CARD, STRAIGHT FLUSH
2|yoga|Yoga poses|COBRA, DOWNWARD DOG, TREE, WARRIOR, CHILD, CAMEL, LOTUS, PIGEON
2|davids|Famous Davids|BOWIE, BECKHAM, TENNANT, ATTENBOROUGH, LETTERMAN, BLAINE, COPPERFIELD, SCHWIMMER
2|michaels|Famous Michaels|JACKSON, JORDAN, CAINE, PHELPS, BUBLE, FASSBENDER, DOUGLAS, SCOTT
2|pauls|Famous Pauls|MCCARTNEY, NEWMAN, RUDD, SIMON, WALKER, REVERE, BETTANY, GAUGUIN
2|harrys|Famous Harrys|STYLES, POTTER, KANE, HOUDINI, TRUMAN, BELAFONTE, REDKNAPP, CONNICK
2|bens|Famous Bens|AFFLECK, STILLER, FOLDS, KINGSLEY, STOKES, WHISHAW, FRANKLIN, JOHNSON
2|charleses|Famous Charleses|DARWIN, DICKENS, CHAPLIN, BRONSON, BABBAGE, LINDBERGH, SCHULZ, DE GAULLE
2|elements|Chemical elements|HELIUM, NEON, ARGON, OXYGEN, CARBON, SODIUM, IRON, SULFUR
2|roads|Types of road|AVENUE, BOULEVARD, LANE, STREET, ALLEY, HIGHWAY, CRESCENT, DRIVE
2|musicterms|Music words|TEMPO, PITCH, CHORD, SCALE, RHYTHM, MELODY, HARMONY, OCTAVE
3|hidden-body|Hidden body parts|CHAIRMAN, LEGEND, SLIPPER, SHINY, CHINA, PEARL, WHIPPED, FARMER, BRIBE|has:arm,leg,ear,hip,lip,toe,rib,shin,chin,eye,gum,hair,palm,knee,heel,brow,nose
3|hidden-animals|Hidden animals|PLANTER, BOWLING, SCATTER, SHAPE, PIRATE, WHENEVER, DOGMA, BATTERY, FOXGLOVE|has:ant,cat,bat,rat,eel,hen,ape,owl,elk,yak,cow,dog,pig,fox,emu,bee,asp,gnu,ram
3|hidden-numbers|Hidden numbers|STONE, LISTEN, FREIGHT, CANINE, NETWORK, MONEY, SIXTY, FOURTH|has:one,two,six,ten,four,five,nine,eight
3|anag-colours|Anagrams of colours|LEBU=BLUE, GEERN=GREEN, NIPK=PINK, LLWYOE=YELLOW, WRONB=BROWN, PLEURP=PURPLE, RGYE=GREY, TIWHE=WHITE, CABKL=BLACK|anagram:blue,green,pink,yellow,brown,purple,grey,white,black
3|anag-animals|Anagrams of animals|SHORE=HORSE, ANSKE=SNAKE, TIGRE=TIGER, MOUES=MOUSE, LEGAE=EAGLE, PADNA=PANDA, ONLI=LION, BAZER=ZEBRA|anagram:horse,snake,tiger,mouse,eagle,panda,lion,zebra
3|anag-countries|Anagrams of countries|CHAIN=CHINA, PLANE=NEPAL, PURE=PERU, MAIL=MALI, PAINS=SPAIN, LAITY=ITALY, RAIN=IRAN|anagram:china,nepal,peru,mali,spain,italy,iran
3|homo-numbers|Sound like numbers|WON, TOO, FOR, ATE
3|homo-letters|Sound like letters|BEE, SEA, TEA, PEA, ARE, WHY, JAY, OWE, QUEUE
3|silent|Words with a silent letter|KNIFE, GNOME, WRIST, HONEST, CASTLE, DEBT, ISLAND, PSALM
3|palindromes|Palindromes|LEVEL, RADAR, CIVIC, KAYAK, MADAM, REFER, ROTOR, NOON, STATS, TENET
3|reverse|Spell another word backwards|STRESSED=DESSERTS, DRAWER=REWARD, LIVE=EVIL, STOP=POTS, DENIM=MINED, TRAMS=SMART, DOOM=MOOD, LOOP=POOL, RAW=WAR, STRAP=PARTS, DIAPER=REPAID|reverse
3|starts-animal|Start with an animal|CATALOG, ANTHEM, BATON, RATIO, HENCE, COWARD, PIGMENT, APEX, DOGMA|starts:cat,ant,bat,rat,hen,cow,pig,ape,dog,owl,fox,elk,yak,bee
3|things-keys|Things with keys|PIANO, KEYBOARD, MAP, LOCK, TYPEWRITER, CALCULATOR, ORGAN, ACCORDION
3|things-teeth|Things with teeth|COMB, SAW, ZIPPER, GEAR, RAKE, FORK, SHARK, DRAGON
3|things-wings|Things with wings|PLANE, BIRD, BAT, ANGEL, BUTTERFLY, HOSPITAL, STAGE, BUILDING
3|things-spine|Things with a spine|BOOK, CACTUS, HEDGEHOG, PORCUPINE, SEA URCHIN, FISH
3|things-crack|Things you can crack|EGG, NUT, JOKE, WHIP, CODE, SAFE, KNUCKLES, SMILE
3|things-break|Things you can break|RECORD, PROMISE, NEWS, SILENCE, RULE, HEART, FAST, SWEAT
3|things-catch|Things you can catch|COLD, BALL, BUS, FISH, FIRE, BREATH, WAVE, THIEF
3|things-draw|Things you can draw|CURTAINS, BATH, STRAW, CONCLUSION, BLANK, CROWD, SWORD, LINE
3|things-run|Things that run|NOSE, RIVER, ENGINE, TAP, COMPANY, STOCKING, PAINT, FILM
3|things-shell|Things with a shell|EGG, TURTLE, SNAIL, TACO, OYSTER, WALNUT, TORTOISE, CLAM
3|things-crown|Things with a crown|KING, TOOTH, PINEAPPLE, HEAD, QUEEN, TREE, HAT
3|things-face|Things with a face|CLOCK, CLIFF, COIN, WATCH, DICE, MOUNTAIN, CARD, CUBE
3|things-legs|Things with legs|TABLE, CHAIR, TROUSERS, JOURNEY, RACE, TRIPOD, SPIDER, STOOL
3|things-eyes|Things with an eye|NEEDLE, POTATO, STORM, HURRICANE, PEACOCK
3|animal-verbs|Animals that are also verbs|DUCK, WOLF, BADGER, HOUND, PARROT, CROW, FERRET, BUG
3|fish-verbs|Fish that are also verbs|CARP, SKATE, PERCH, FLOUNDER, DAB
3|bird-verbs|Birds that are also verbs|SWALLOW, DUCK, CROW, HAWK, LARK, GULL, QUAIL
3|landlocked|Landlocked countries|SWITZERLAND, NEPAL, BOLIVIA, MONGOLIA, CHAD, LAOS, HUNGARY, AUSTRIA
3|triangles|Types of triangle|ISOSCELES, SCALENE, EQUILATERAL, ACUTE, OBTUSE, RIGHT-ANGLED
3|after-break|Words after BREAK|FAST, DOWN, THROUGH, WATER, OUT, UP, DANCE, NECK
3|after-sun|Words after SUN|FLOWER, BURN, DAY, SET, SHINE, GLASSES, RISE, DIAL
3|after-sea|Words after SEA|HORSE, SHELL, WALL, SIDE, FOOD, SICK, GULL, SHORE
3|after-hot|Words after HOT|DOG, SPOT, ROD, TUB, HEAD, HOUSE, PLATE, POT
3|before-paper|Words before PAPER|NEWS, WALL, SAND, TISSUE, WRAPPING, GRAPH, FLY, TRACING
3|before-room|Words before ROOM|BED, BATH, MUSH, CLASS, STOCK, ELBOW, SHOW, WAR
3|before-stone|Words before STONE|LIME, SAND, GRAVE, MILE, KEY, BRIM, FLAG, COBBLE
3|after-head|Words after HEAD|ACHE, LINE, LIGHT, PHONE, BAND, STONE, ROOM, WAY
3|before-band|Words before BAND|RUBBER, WRIST, HEAD, ARM, BROAD, ELASTIC, WAIST, SWEAT
3|before-bell|Words before BELL|DOOR, COW, BLUE, DUMB, HAND, BAR, TACO, JINGLE
3|before-print|Words before PRINT|FINGER, FOOT, BLUE, NEWS, THUMB, SCREEN, PAW, LARGE
3|before-board|Words before BOARD|SKATE, SURF, CHALK, DASH, KEY, SNOW, CARD, SCORE
3|before-time|Words before TIME|BED, SPRING, DAY, HALF, LUNCH, PAST, NIGHT, OVER
3|before-flower|Words before FLOWER|SUN, WILD, CORN, CAULI, WALL, MAY, PASSION, ELDER
3|before-fly|Words before FLY|BUTTER, DRAGON, HOUSE, FRUIT, HORSE, DAMSEL, GAD, MAY
3|before-pie|Words before PIE|APPLE, PUMPKIN, MUD, PORK, CHERRY, COTTAGE, HUMBLE, MINCE
3|before-pot|Words before POT|TEA, JACK, FLOWER, HOT, CROCK, PEPPER, COFFEE, STOCK
3|before-coat|Words before COAT|RAIN, OVER, TOP, PETTI, TURN, WAIST, LAB, SUGAR
3|before-day|Words before DAY|BIRTH, HOLI, WORK, DOOMS, PAY, TO, YESTER, SOME
`;

// Words that also fit a group in a way the bank's own lists do not show. One line each: ITEM: group ids.
// The puzzle builder will not put an item next to a group it is tagged for. Add to this list whenever a clash turns up.
export const TAGS = `
ORANGE: colours, fruit
PEACH: colours
PLUM: colours
CHERRY: colours, reds
LEMON: fruit
BANANA: yellows
MINT: greens, herbs
SAGE: herbs, greens
LIME: fruit
MELON: greens
ROSE: colours, flowers
VIOLET: colours
LILY: flowers
DAISY: flowers
GOLD: colours, yellows
SILVER: colours
AMBER: colours
IVORY: colours
CORAL: reds
RUBY: reds, gems
JADE: greens, gems
EMERALD: greens, gems
SAPPHIRE: blues, gems
STAR: shapes
HEART: shapes
DIAMOND: shapes, gems
EAGLE: birds, raptors, golfscores
OWL: birds
HAWK: birds, raptors
SWAN: birds
CROW: birds
PIGEON: birds
FALCON: birds, raptors
KITE: raptors
TURKEY: farm, birds
DUCK: farm, birds
PARROT: pets, birds
GOOSE: farm, birds
HEN: farm, birds
LARK: birds
GULL: birds
QUAIL: birds
CONDOR: raptors, golfscores
SEAL: seaanimals
CRAB: seaanimals
DOG: pets
CAT: pets
BAT: things-wings
BUG: pets
FISH: fish
PIKE: fish
CARP: fish
PERCH: fish
DAB: fish
SKATE: fish
SOLE: fish
TROUT: fish
MARS: planets, romangods
VENUS: planets, romangods
SATURN: planets, romangods
JUPITER: planets, romangods
NEPTUNE: planets, romangods
MERCURY: planets, romangods
URANUS: planets
EARTH: planets
PLUTO: planets, romangods
APOLLO: greekgods
CUPID: romangods, greekgods
COMET: weather
STORM: weather
SNOW: weather
RAIN: weather
HAIL: weather
FOG: weather
WIND: weather
THUNDER: weather
SUNSHINE: weather
TANGO: dances, nato
FOXTROT: dances, nato
SALSA: dances, mexican
SWING: dances
SAMBA: dances
POLKA: dances
WALTZ: dances
BALLET: dances
BRIDGE: cardgames, guitarparts
POKER: cardgames
HEARTS: cardgames
SNAP: cardgames
ROOK: chess
KING: chess
QUEEN: chess
KNIGHT: chess
BISHOP: chess
PAWN: chess
JACK: cardgames
CLUE: boardgames
RISK: boardgames
CHESS: boardgames
GOLF: ballsports, nato
TENNIS: ballsports
CRICKET: ballsports
ROMEO: nato
JULIET: nato
ECHO: nato
HOTEL: nato
LIMA: capitals, nato
DELTA: greekletters
OMEGA: greekletters
ALPHA: greekletters
BETA: greekletters
GAMMA: greekletters
ZETA: greekletters
THETA: greekletters
SIGMA: greekletters
TESLA: carmakers
DARWIN: scientists, charleses
DICKENS: authors, charleses
CHAPLIN: charleses
ORWELL: authors, georges
WASHINGTON: georges
HARRISON: georges
BLACK: colours, jacks
WHITE: colours, jacks
GREEN: colours
BROWN: colours
RED: colours
BLUE: colours
PINK: colours
GREY: colours
PURPLE: colours
YELLOW: colours
NAVY: blues
TEAL: blues
SKY: blues
MOSS: greens
OLIVE: greens
KHAKI: greens
MAROON: reds
CRIMSON: reds
SCARLET: reds
BEETHOVEN: composers, famousdogs
BACH: composers
MOZART: composers
TOM: toms
ROBIN: birds
PIGLET: pigs
HAMM: pigs
IRON: metals, elements
TIN: metals
LEAD: metals
ZINC: metals
COPPER: metals
NICKEL: metals
IRIS: flowers
POPPY: flowers
PINE: trees
ASH: trees
ELM: trees
OAK: trees
BIRCH: trees
CEDAR: trees
MAPLE: trees
WILLOW: trees
TREE: trees, yoga
SPRING: months
MAY: months, before-fly, before-flower
MARCH: months
AUGUST: months
JUNE: months
JULY: months
APRIL: months
OCTOBER: months
JANUARY: months
SUN: before-light, after-sun
MOON: before-light
SAND: before-box, before-paper, before-stone
BLUEBERRY: fruit
STRAWBERRY: fruit, icecream
STRAW: before-berry, things-draw
CRAN: before-berry
GRAVE: before-stone
DRILL: tools
SAW: tools
HAMMER: tools
FORK: kitchen
SINK: kitchen
PLANE: transport, tools
BUS: transport
CAR: transport
TRAIN: transport
TAXI: transport
FERRY: transport
BIKE: transport
TRAM: transport
SWEAT: bodyparts
HEEL: bodyparts, shoes
TONGUE: bodyparts
SOLE: shoeparts
NECK: bodyparts
BODY: bodyparts
LID: bodyparts
HEAD: bodyparts
FINGER: bodyparts
THUMB: bodyparts
ARM: bodyparts
LEG: bodyparts
LEGS: bodyparts
KNEE: bodyparts
ELBOW: bodyparts
ANKLE: bodyparts
WRIST: bodyparts
SHOULDER: bodyparts
TOOTH: bodyparts
NOSE: bodyparts
FOOT: bodyparts
HAND: bodyparts
SPINE: bodyparts
FACE: bodyparts
CHAIN: things-teeth
BOW: shipparts
STERN: shipparts
KEEL: shipparts
`;
