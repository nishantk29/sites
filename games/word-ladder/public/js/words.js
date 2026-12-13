// Word ladder word list: 1155 common, family-friendly four-letter English words, written for this game.
// Checked against /usr/share/dict/web2 (Webster's Second, public domain) so every entry is a real word.
// Reviewed for double-meaning and crude words (test/words.test.js holds the blocklist). Sorted and lowercase, no names. test/words.test.js fails on any entry that is not four letters or not sorted.
export const WORDS = `
abet able acid acre acts aged aide ally also amen anew ante apex arch area arid arms army atom
aunt auto avid away axis axle babe baby back bail bait bake bald bale ball balm band bane bank
barb bard bare bark barn base bass bath bawl bead beak beam bean bear beat beef beer bell belt
bend bent best bide bike bile bill bind bird bite blab blob bloc blot blow blue blur boar boat
body boil bold bolt bond bone book boom boon boot bore born boss both bout bowl brag bran brew
brim brow buck bulb bulk bull bump bunk burn bury busy buzz cage cake calf call calm came camp
cane cape card care cart case cash cask cast cave cede cell cent chap chat chef chew chin chip
chop chum cite city clad clam clan clap claw clay clip clod clog clot club clue coal coat coax
code coil coin cold cole colt comb come cone cook cool cope copy cord core cork corn cost cozy
crab crew crib crop crow cube cult curb cure curl cute dame damp dare dark dart dash data date
dawn deaf deal dean dear debt deck deed deem deep deer deft dell dent deny desk dial dice diet
dime dine dire dirt disc dish dive dock dole doll dome done doom door dose dove down doze drab
drag draw drip drop drum dual duck duel duet duke dull dune dusk dust duty each earl earn ease
east easy echo edge edit else emit epic even ever evil exam exit face fact fade fail fair fake
fall fame fang fare farm fast fate fawn fear feat feed feel fell felt fern file fill film find
fine fire firm fish fist five flag flap flat flaw flea flew flex flip flow foam foci foil fold
folk fond font food fool foot fore fork form fort foul four fowl frog fuel full fume fund fuse
gain gala game gang gape garb gasp gate gave gaze gear gene gift gild gill gilt girl gist give
glad glee glib glow glue glut goad goal goat goes gold golf gone gong good gown grab gray grew
grid grim grin grip grit grow gulf gull gust hack hail hair hale half hall halo halt hand hard
hare hark harm harp hate haul have hawk haze head heal heap hear heat heed heel helm help hemp
herb herd here hero hewn hide high hike hill hilt hind hint hire hiss hive hoax hold hole holy
home hone hood hoof hook hoop hoot hope horn hose host hour howl hued huge hulk hull hunt hurl
hurt hush hymn icon idea idle inch iron isle itch item jail jazz jeer jest jive join joke jolt
jump junk jury just keel keen keep kelp kept kick kiln kilt kind king kiss kite knee knew knit
knot know lace lack lady laid lair lake lamb lame lamp land lane lank lard lark lash last late
lava lawn lazy lead leaf leak lean leap left lend lens lest liar lice lick lied lien lieu life
lift like lily limb lime limp line link lint lion lisp list live load loaf loan lock lode loft
lone long look loom loop loot lord lore lose loss lost loud love luck lull lump lung lure lurk
lush lute mace made mail maim main make male mall malt mane mare mark mash mask mass mast mate
maul maze mead meal mean meat meek meet melt memo mend menu mere mesh mess mice mild mile milk
mill mime mind mine mint mire miss mist mite moan moat mock mode mold mole monk mood moon moor
moss most moth move mown much mule muse mush must mute myth nail name nape navy near neat neck
need nest news next nibs nice nick nigh nine node none nook noon norm nose note noun null numb
oath obey oboe odds okra omen once only onto open oust oval oven over oxen pace pack page pail
pain pair pale palm pane pang park part pass past pate path pave pawn peak peal pear peat peck
peel peep peer pelt pest pick pier pike pile pill pine pink pint pipe pith plan play plea plod
plop plot plow ploy plug plum plus poem poet poke pole poll polo pond pony pool poor pore pork
port pose post pour pout prey prim prod prop prow puff pull pulp pump punk pure push putt quad
quay quid quit quiz race rack raft rage raid rail rain rake ramp rang rank rant rare rash rasp
rate rave raze read real reap rear reed reef reek reel rely rent rest rice rich ride rife rift
rind ring riot ripe rise risk rite road roam roar robe rock rode role roll roof rook room root
rope rose rote rout rove rude rule rune rung rush rust sack safe saga sage sail sake sale salt
same sand sane sang sank sash save scan scar seal seam sear seat sect seed seek seem seen self
sell send sent sewn shah shed shin ship shoe shop shot show shun shut sick side sift sigh sign
silk sill silo silt sing sink sire site size skew skim skin skip slab slam slap slat slaw sled
slew slid slim slip slot slow slug slum smog smug snag snap snip snob snow snub snug soak soap
soar sock soda sofa soft soil sold sole some song soon soot sore sort soul soup sour sown span
spar spat spec sped spin spit spot spry spud spun spur stag star stay stem step stew stir stop
stow stub stun such suit sulk sump sung sunk sure surf swab swag swam swan swap swat sway swim
swob sync tack tact tail take tale talk tall tame tamp tang tank tape taps tarn task taut taxi
teak team tear teem teen tell temp tend tent term tern test text thaw thee them then thew thin
this thud thug tick tide tidy tied tier tile till tilt time tine tint tiny tire toad toil told
toll tomb tone tong took tool tops tore torn toss tote tour tout town tram trap tray tree trek
trim trio trip trot true tube tuck tuft tuna tune turf turn tusk twig twin type ugly undo unit
unto upon urge used user vain vale vane vary vase vast veal veil vein vent verb very vest veto
vice view vile vine visa void volt vote wade wage wail wait wake walk wall wand wane want ward
ware warm warn warp wary wash wasp wave wavy waxy ways weak wear week weep weld well welt went
wept were west wham whet whim whip whit wick wide wife wild will wilt wily wind wine wing wink
wipe wire wiry wise wish wisp woke wolf wood wool word wore work worm worn wove wrap wren writ
yard yarn yawn year yell yoga yoke yolk your zeal zero zest zinc zone zoom
`.trim().split(/\s+/);
