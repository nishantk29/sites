# Redesign plan (work in progress, not built yet)

Status: design happens in Figma first ("Promise Tracker redesign"). No front-end code has changed. The live site is unchanged.

## Words
- Status labels: kept -> Done, in_progress -> Working on it, stalled -> Stuck, broken -> Broken, not_started -> Not started. Used in the UI, filters and legend. Stored values stay the same.
- Plain titles: new optional item field `plainTitle` (shown as the headline). The original `title` stays, shown under "See the details" with bill and order numbers.
- New optional item field `forYou`: one sentence, "What this means for you", written only from the item's own sourced summary/rationale. Items without one show nothing; the build reports the count.

## Promise score (deterministic, from published statuses only; never from the review queue)
- Counts platform + promise items. Actions are not counted on their own; they already move the status of the promise they advance (`advances`).
- Credit: Done 1, Working on it 0.5, Stuck 0, Broken 0.
- Not started counts in the bottom line with weight w = min(1, days in office / days in the full term).
- score = 10 * (Done + 0.5 * Working) / (Done + Working + Stuck + Broken + w * NotStarted), one decimal, 0-10.
- No score if the bottom line is 0. "Not enough data yet" under 5 reviewed promise-type items.
- As-of date = the politician's `reviewedThrough`, so the score never changes between reviews.
- Mamdani on 2026-11-22: Done 4, Working 55, Stuck 2, Broken 1, Not started 21; day 326 of 1,461; w = 0.223; score 4.7 / 10.
- `scoreAsOf(politician, date)` reads each item's status as of a date: the latest `history` entry on or before it. Items without `history` use one entry {date: dates.lastUpdated, status}. Before an item's first entry, platform items count as Not started (pledged before the term); in-office promises made after the date are left out.

## Data shape additions (all optional, schema-validated)
- Politician: `termEnd` (ISO), `seat` (slug), `photo` {src, alt, credit, license, sourceUrl}, `channels` [{kind, label, url, verifiedBy}].
- Item: `plainTitle`, `forYou`, `history` [{date, status, source?}].
- New `data/seats/<seat>.json`: {id, name, holders: [{name, politicianId?, termStart, termEnd, termSource}]} ordered newest first. A holder without a politician file renders "We haven't gathered and checked this person's promises yet."
  - nyc-mayor: Zohran Mamdani 2026-01-01..2029-12-31; Eric Adams 2022-01-01..2025-12-31; Bill de Blasio 2014-01-01..2021-12-31 (source: https://en.wikipedia.org/wiki/List_of_mayors_of_New_York_City).

## Official channels (Mamdani, verified)
| kind | url | verified by |
|---|---|---|
| Official site | https://www.nyc.gov/mayors-office | nyc.gov |
| Contact form | https://www.nyc.gov/mayors-office/contact-the-mayor | nyc.gov/mayors-office |
| Phone | 311 (the contact page says to call NYC 311) | nyc.gov/mayors-office/contact-the-mayor |
| X (office) | https://x.com/NYCMayor | nyc.gov/mayors-office footer |
| Instagram (office) | https://www.instagram.com/nycmayor/ | nyc.gov/mayors-office footer |
| Facebook (office) | https://www.facebook.com/NYCMayor/ | nyc.gov/mayors-office footer |
| YouTube (office) | https://www.youtube.com/nycmayorsoffice | nyc.gov/mayors-office footer |
| Campaign site | https://www.zohranfornyc.com/ | campaign platform archive 2025-11-01 |
| X (personal) | https://x.com/zohrankmamdani | campaign site archive 2025-11-01 |
| Instagram (personal) | https://www.instagram.com/zohrankmamdani/ | campaign site archive 2025-11-01 |
| Facebook (personal) | https://www.facebook.com/ZohranKMamdani | campaign site archive 2025-11-01 |
| TikTok | https://www.tiktok.com/@zohran_k_mamdani | campaign site archive 2025-11-01 |
| YouTube (campaign) | https://www.youtube.com/@ZohranforNYC | campaign site archive 2025-11-01 |
Bluesky: no verifying source found, so it's left out.
Weekly job: check a capped, rotating batch of channel links; 404/410/DNS failure -> "dead link" review entry. Never removes a link.

## Charts (inline SVG from the page data, no client JS, text fallbacks)
Score gauge (plain semicircle + number), status bar, progress over time, compare at the same day of term, topic breakdown. OG image 1200x630 per person rendered from SVG to PNG at build (resvg), refreshed on every deploy.

## Find a person
Big name search on the home page. Zip and map: NYC zip codes and an outline map of the five boroughs point to the mayor only (citywide office), stated plainly. Council, state and Congress lookups need district data the site doesn't have yet.

## Photos
- "Zohran Mamdani Inauguration.jpg", Nrbelex, CC BY 4.0, https://commons.wikimedia.org/wiki/File:Zohran_Mamdani_Inauguration.jpg
- "Mayor Zohran Mamdani October 2026.jpg", NYC Mayor's Office (video still), CC BY 4.0, https://commons.wikimedia.org/wiki/File:Mayor_Zohran_Mamdani_October_2026.jpg
