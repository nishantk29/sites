# Roster and legislation data layer

This is the Phase 1 (roster, seat history, official channels, indexes) and
Phase 2 (votes and bills) data layer. It does not change page templates.
The redesign branch owns the front end and should read this data through
`src/roster-data.js`.

Live Worker ingest is not deployed from this branch. A GitHub Action is
supposed to build the data and POST it to `POST /ingest`. The workflow file
is kept at `ci/weekly-ingest.yml` rather than `.github/workflows/` because
the local git token does not have the `workflow` scope needed to push a
workflow file. After a token with that scope is available, copy the file
into `.github/workflows/` and set the secrets listed there. Do not put
secret values in this repository.

## Sources (retrieved 2026-11-22)

Congress membership:

- [legislators-current.json](https://unitedstates.github.io/congress-legislators/legislators-current.json) and [legislators-historical.json](https://unitedstates.github.io/congress-legislators/legislators-historical.json) — term dates, official websites, contact forms, LIS ids
- [legislators-social-media.json](https://unitedstates.github.io/congress-legislators/legislators-social-media.json) — official social accounts
- [Senate senator contact list (XML)](https://www.senate.gov/general/contact_information/senators_cfm.xml) — current senators (list last-modified 2026-11-18)
- [House Clerk MemberData.xml](https://clerk.house.gov/xml/lists/MemberData.xml) — current representatives and delegates, plus vacant-seat footnotes (published November 3, 2026)
- Photos: [unitedstates/images](https://github.com/unitedstates/images/blob/gh-pages/README.md), URL `https://unitedstates.github.io/images/congress/450x550/{bioguide}.jpg`. These are public-domain GPO Member Guide photographs. A photo is listed only when that file exists in the repo tree.

NYC officials (mayor, public advocate, comptroller, five borough presidents, 51 Council members):

- [nyc.gov/main/your-government](https://www.nyc.gov/main/your-government)
- Official office sites linked from that page, plus the [NYC Green Book entry](https://a856-gbol.nyc.gov/GBOLWebsite/GreenBook/Details?orgId=2897) for the Staten Island Borough President site (`https://www.statenislandusa.com/`)
- [Council Members & Districts](https://council.nyc.gov/districts/) (print page dated November 21, 2026) and each member’s official `council.nyc.gov/{slug}/` site
- Social accounts are taken only from the official’s own office or Council site. The citywide Council footer accounts are not attributed to individual members. Handles that cannot be verified are omitted.

ZIP to congressional district:

- U.S. Census Bureau, [National 119th Congressional District to 2020 ZCTA relationship file](https://www2.census.gov/geo/docs/maps-data/data/rel2020/cd-sld/tab20_cd11920_zcta520_natl.txt), documented on the [Census relationship files page](https://www.census.gov/geographies/reference-files/2020/geo/relationship-files.html).
- Keys are 2020 ZCTAs, which often but do not always match USPS ZIP codes. Overlaps with no land area are dropped. When a ZCTA covers more than one district, every remaining district is listed; the first has the most land. This describes 119th Congress maps (currently sitting members), not 120th Congress maps. A 120th-Congress ZCTA file had not been published at build time.
- The Council site also ships a parcel-to-district `district_lookup.json`. It is not a ZIP index and is not used here.

Votes and bills:

- House Clerk roll-call XML: `https://clerk.house.gov/evs/{year}/roll{n}.xml` (GET; missing rolls may return HTTP 200 with an error stub, which is ignored). The 119th Congress snapshot used here covers 689 House rolls (2025: 1–362, 2026: 1–327).
- Senate LIS menus and vote XML under `https://www.senate.gov/legislative/LIS/` (938 votes: session 1 has 659, session 2 has 279, as of 2026-11-22).
- Member vote positions use the official recorded text (`Yea`/`Nay`/`Aye`/`No`/`Present`/`Not Voting`, or a named choice such as a Speaker vote). The vote question and result are copied from the official files, not rewritten. Each record cites its clerk.house.gov or senate.gov XML URL.
- Senate LIS ids in the official vote XML sometimes differ from `id.lis` in the unitedstates/congress-legislators dump (and some historical LIS ids appear to have been reused). Mapping prefers last name + state for 119th-Congress Senate terms, checked against the Senate `senators_cfm.xml` bioguide list.
- Congress.gov API v3 for the 119th bill catalog, the CRS summaries collection (`/summaries/119?fromDateTime=2025-01-01T00:00:00Z`), and each sitting member’s sponsored and cosponsored lists. Amendments in those lists are counted and dropped; only bills and resolutions are stored. Titles are the official Congress.gov display titles (the short title when the API has assigned one). CRS summaries are copied when present, with HTML tags stripped; no summary is invented. Each bill is cited to its congress.gov URL.
- `CONGRESS_GOV_API_KEY` is read from the environment (and is a repo secret). It is never logged, written to the cache, or committed. API responses are cached under `CONGRESS_CACHE_DIR` (default `/workspace/cache/congress-gov`), which is outside the git repo. Roll-call XML is cached under `ROLLCALL_CACHE_DIR` (default `/workspace/cache/rollcalls`). The client stays under 4,500 requests/hour (limit is 5,000).
- Output is compact JSON under `data/congress/`: `votes.json`, `votes-by-bill.json`, per-member `votes-by-member/{bioguide}.json`, `bills.json` (metadata only), sharded `bills-summaries/part-*.json`, and `bills-by-member/{bioguide}.json`. Files are kept under the Workers static-asset 25 MiB per-file limit. The 555 per-member vote shards are committed; a combined votes-by-member blob is assembled at ingest time (about 9 MiB) so a deploy uses a few large KV writes rather than one write per member. If a future snapshot exceeds 24 MiB, shard it under `congress:summaries:{n}` / `congress:votes-by-member:{n}` (the ingest cap is 40 writes and 24 MiB per value).
- Templates should use `src/roster-data.js` (`votesForMember`, `billsForMember`, `votesForBill`, `loadCongressFromKv`) to join a member’s position with the official question, result, date, and source URL.

## Notable data choices

- Current Congress is the 119th, still in session as of 2026-11-22. Members-elect of the 120th Congress are not listed.
- Two House seats are vacant, from Clerk footnotes: Florida’s 20th (resignation of Sheila Cherfilus-McCormick, April 21, 2026) and Texas’s 23rd (resignation of Tony Gonzales, April 14, 2026). They appear in `vacancies.json` and in seat history, not as invented members.
- Jon Husted (OH, class 3) and Ashley Moody (FL, class 3) have a `termEnd` of 2026-11-03 in congress-legislators (appointment until a special election). The official Senate contact list retrieved on 2026-11-22 still includes them, so they are listed as currently serving, with that note on the record.
- `promisesSourced` is true only for `zohran-mamdani`, who already has a reviewed promise file. Everyone else is flagged so pages can say promises have not been sourced yet.
- House redistricting flags: a seat is flagged when a predecessor served that district number before January 3, 2023, when post-2020 maps took effect. At-large states are not flagged on that basis. Mid-decade map changes after that date are not fully enumerated, so the flag understates those cases rather than guessing.
- NYC mayor predecessors are Eric Adams (term end 2025-12-31, cited from the successor’s official inaugural address) and Bill de Blasio (named; official term dates not attached to a primary source in this build, so dates are omitted). Other NYC seats say predecessors have not been gathered yet.
- Campaign sites, Bluesky, and TikTok appear only when an official page verifies them. Congress social-media data does not include Bluesky or TikTok.

## Build and ingest

```bash
node scripts/roster/build-roster.mjs --fetch
node scripts/congress/build-legislation.mjs --fetch   # bills need CONGRESS_GOV_API_KEY
# After Worker secret + repo secret INGEST_TOKEN are set (not in this PR):
INGEST_URL=https://policyreceipts.hatethespurs.com/ingest INGEST_TOKEN=... node scripts/ingest/post-ingest.mjs --roster --congress
```

The Worker stores the payload in a few large KV keys (`roster:*`, `congress:*`), well under the free-plan 1,000 writes/day limit. `INGEST_TOKEN` is compared in constant time. If the secret is unset, `/ingest` returns 503.

Templates should use `src/roster-data.js` (`getMember`, `getSeat`, `searchIndex`, `lookupZip`, `loadRosterFromKv`, `loadCongressFromKv`, `votesForMember`, `billsForMember`, `votesForBill`).
