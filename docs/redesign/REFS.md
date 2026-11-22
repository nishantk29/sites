# Design references for the promise-tracker redesign (gathered Nov 22, 2026, ~3:05 PM ET)

Every item below was read directly (post text via the X API, pages via WebFetch, videos as 1-frame-per-3s contact sheets in refs/*-sheet.jpg). I can't watch video with sound or motion; I looked at extracted frames only.

## 1. Kev Kopp (@koppkev), "13 rules to unslop vibecoded websites" — https://x.com/koppkev/status/2124238399192060138
Post text (quoted exactly in the house design notes §3.3): 1 small consistent type scale; 2 card titles smaller than section headings; 3 400 body, 400 or 500 headings; 4 headings upright, no italics; 5 card text 1px smaller than outside; 6 button text 1px smaller than nearby text; 7 tighten tracking as type grows; 8 tight line height on large headings; 9 breathing room between sections; 10 balanced headings, no lone last word; 11 cut decorative labels, badges, redundant buttons; 12 one sans for body, one family for all headings; 13 high-quality real photos.
Video frames ((frame sheet kept outside the repo)): a hotel landing page ("Slow days by the sea, above the pines.") stepped through each rule. Start: bold serif heading with an italic phrase, a pill eyebrow tag, a generated sunset/palm image, three equal cards. Each step strips one tell: weight drops to regular, italic goes, eyebrow pill and badges go, spacing opens up, and the last frame swaps the generated image for a real full-bleed photo (curtain + sea).
APPLY: all 13, literally. Headings 400/500 weight, upright; body in a sans; no pill badges; real photo.

## 2. Meng To (@MengTo) — https://x.com/mengto/status/2124431846859813234
Text: a three.js recreation of a designer's desk ("Studio Glass", https://threeui.com/studio-glass); every object interactive; Liquid Glass control panel changes the room's lighting. Open-sourced 3 skills in github.com/MengTo/Skills: ui/refract-liquid-glass (WebGL refraction through a rounded glass lip, rendered from a backdrop texture; drag with damped spring), ui/shade-glass-button-press (shader press states), 3d/light-a-threejs-workspace (lighting a 3D room). Skill files saved in (kept outside the repo).
Frames ((frame sheet kept outside the repo)): dark teal room, wooden desk, window light, frosted glass control tiles top-left.
APPLY: lightly. The transferable ideas are craft ones from the skill text: test against a real backdrop, render type at display density, one physical light source. No WebGL or glass on an editorial news site; Nishant's own rule bans glass on content.

## 3. Lucas (@lucass0x) — https://x.com/lucass0x/status/2124254794114343111
Text (Spanish): "3 sites every UI/UX designer should bookmark": Scrolltide (600+ prompts with full code for 3D and scroll sites, plus components, shaders, UI screens), Snapblocks (a big library of UI blocks), Scroll Shaders (animated shader backgrounds for hero sections, as code, video or image).
Frames ((frame sheet kept outside the repo)): Snapblocks components: a receipt printer ("Clock the hours. Keep the change."), a crumpled paper map with a magnifier, a pamphlet, a glowing toggle, a cookie-consent frog. Common thread: physical, printed-paper objects (receipts, tickets, maps) instead of flat cards.
### 3a. Scrolltide — https://www.scrolltide.co ("Copy a prompt... launch a site that doesn't look AI-made"); 154 scroll-driven templates (3D sites, hero sections), components, shader backgrounds, "bands" (pricing, footers), app screens (dashboards, wallets). Paid prompt library.
### 3b. Snapblocks — https://www.snapblocks.site; 136 scroll-driven cinematic React components (Receipt Printer, Tear Ticket, Trail Pamphlet, Crumple Reveal, Ink Button...). Paid rebuild prompts.
### 3c. Scroll Shaders — https://scrollshaders.com; 164 seamless-loop WebGL backgrounds (mesh/grain gradients, dither, halftone, liquid metal, fluted glass), pause off-screen, still frame on reduced motion. $10.75/mo or $239 lifetime.
APPLY: the printed-paper idea (receipt/ticket/pamphlet) maps well to a civic record: rules, ledgers, dateline stamps, a "docket" look for sources. NOT applied: paid prompts/components (cost money; not bought), animated shader backgrounds (busy backgrounds; Nishant dislikes them, and a gradient mesh is itself an AI tell). Halftone appears only as an idea; real photo used instead.

## 4. Kombai Selects — https://x.com/kombaiselects/status/2124246474599096461
Text: "App animations by @aliszu. Find more tasteful designs on kombai.com/selects". Video I could not watch in motion; frames ((frame sheet kept outside the repo)) show an iOS onboarding for a colouring/puzzle app: white screens, heavy black grotesque headings set left, hand-drawn line illustrations with flat primary colour spots, one full-width black primary button, small grey support line, a "New York Minute" screen. kombai.com/selects is a curated gallery (museum redesign, muted architecture photo gallery, illustrated map).
APPLY: left-aligned headings, one primary action, lots of white, illustration/photo carries character; tight hierarchy. Not the animation (couldn't watch motion; frames only).

## 5. Liquid Glass Figma "Community X" (Divan Raj, @desdivj) — https://www.figma.com/design/BSDh5hOKuN9qnhm00WLiAQ/Community-X
Figma connector: "you don't have edit access to this file" (view-only community file), so not read. Context from DESIGN.md §325: "Liquid glass isn't one effect". APPLY: not used. An editorial tracker has no floating chrome that needs glass; Nishant's rule is glass only on floating bars, never content.

## 6. House notes and past design reviews
- Notes "Politician Promise Tracker Site": must not look AI-made; The Mamdani Meter is the benchmark.
- Notes "Daily Design Research Round": no AI-looking design; consistency; spacing first; glass only as chrome; animations once, <400 ms; fluid type; side-by-side phone-first visuals.
- DESIGN.md §1 / knowledge/design.md §7: glass banned on content; Nishant dislikes busy art/photo backdrops; flat content on a plain page.
- DESIGN.md §10 (games polish, "how mockups read as AI"): uniform outlined boxes, equal stat tiles, pill badges, same weight everywhere, no material. Fixes: rows with hairlines, one big number, status folded into the object, weight only where you read first.
- hand-made front-end checklist: no gradient cards, no centred hero + 3 cards, no emoji, no badges, 2 text weights, palette defined up front, tabular numbers, 13px floor, :focus-visible ring, banned-copy lint.
